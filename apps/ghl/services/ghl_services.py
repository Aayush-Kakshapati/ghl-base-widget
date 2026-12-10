import ast
from base64 import b64decode
from django.utils import timezone
import hashlib
import json
from Crypto.Cipher import AES
from Crypto.Util.Padding import unpad
from django.db import IntegrityError, transaction
from django.conf import settings
import requests

from apps.core.decorators import retry
from apps.core.exceptions import CustomException
from apps.ghl.models import GhlLocation, GhlUser

import logging

from apps.core.utils.email import send_welcome_email

logger = logging.getLogger(__name__)


def derive_key_and_iv(password, salt, key_length, iv_length):
    d = d_i = b""
    while len(d) < key_length + iv_length:
        d_i = hashlib.md5(d_i + password + salt).digest()
        d += d_i
    return d[:key_length], d[key_length : key_length + iv_length]


class GhlService:
    """
    Core GoHighLevel service: OAuth token exchange/refresh, SSO decryption,
    and GhlUser / GhlLocation persistence.
    """

    def _exchange_authorization_code(code: str, user_type: str) -> dict:
        """
        Exchange OAuth authorization code for tokens (Location or Company user_type).
        """
        url = f"{settings.GHL_API_DOMAIN}/oauth/token"
        payload = {
            "client_id": settings.GHL_CLIENT_ID,
            "client_secret": settings.GHL_CLIENT_SECRET,
            "code": code,
            "grant_type": "authorization_code",
            "user_type": user_type,
        }
        headers = {
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/json",
            "Version": settings.GHL_API_VERSION,
        }
        response = requests.post(url, data=payload, headers=headers)
        json_response = response.json()
        logger.info(
            f"[_exchange_authorization_code] user_type={user_type} status={response.status_code}"
        )

        if response.status_code == 401:
            raise CustomException(401, "Unauthorized")
        if response.status_code != 200:
            msg = (
                json_response.get("error_description")
                or json_response.get("message")
                or str(json_response)
            )
            raise CustomException(response.status_code, msg)

        return json_response

    def getTokensFromCode(code: str, user_type: str | None = None) -> dict:
        """
        Get tokens from authorization code.

        Sub-account installs use user_type Location; agency / bulk installs use Company.
        When user_type is omitted, Location is tried first, then Company.

        https://marketplace.gohighlevel.com/docs/ghl/oauth/get-access-token
        https://marketplace.gohighlevel.com/docs/Authorization/TargetUserSubAccount/index.html
        """
        try:
            if user_type:
                if user_type not in ("Location", "Company"):
                    raise CustomException(400, "user_type must be Location or Company")
                return GhlService._exchange_authorization_code(code, user_type)

            last_error: CustomException | None = None
            for ut in ("Location", "Company"):
                try:
                    return GhlService._exchange_authorization_code(code, ut)
                except CustomException as e:
                    if e.status_code == 401:
                        raise
                    last_error = e
            if last_error:
                raise last_error
            raise CustomException(500, "Token exchange failed")

        except CustomException:
            raise
        except Exception as e:
            logger.error(f"[getTokensFromCode] Error occured in - {e}")
            raise

    def agency_token_to_location_token(
        agency_access_token: str, company_id: str, location_id: str
    ) -> dict:
        """
        POST /oauth/location-token — Sub-Account token from Agency (Company) token.
        """
        url = f"{settings.GHL_API_DOMAIN}/oauth/location-token"
        headers = {
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/json",
            "Authorization": f"Bearer {agency_access_token}",
            "Version": settings.GHL_API_VERSION,
        }
        payload = {"companyId": company_id, "locationId": location_id}
        response = requests.post(url, data=payload, headers=headers)
        data = response.json()
        if not response.ok:
            msg = data.get("message") or data.get("error_description") or str(data)
            logger.error(
                f"[agency_token_to_location_token] Failed for location {location_id}: {msg}"
            )
            raise CustomException(response.status_code, msg)
        if not data.get("access_token"):
            logger.error(
                f"[agency_token_to_location_token] Missing access_token for location {location_id}"
            )
            raise CustomException(502, "Invalid token response from location-token")
        return data

    def list_oauth_installed_location_ids(
        agency_access_token: str, company_id: str
    ) -> list[str]:
        """
        GET /oauth/installed-locations — locations where this marketplace app is installed.

        v3 paginates with pageSize/pageToken (AIP-158) and returns the sub-accounts
        under "items" with a "pagination" block, instead of skip/limit + "locations".
        """
        app_id = getattr(settings, "GHL_APP_ID", None)
        if not app_id:
            logger.warning("[list_oauth_installed_location_ids] GHL_APP_ID is not set")
            return []

        headers = {
            "Accept": "application/json",
            "Authorization": f"Bearer {agency_access_token}",
            "Version": settings.GHL_API_VERSION,
        }
        url = f"{settings.GHL_API_DOMAIN}/oauth/installed-locations"
        collected: list[str] = []
        page_size = 100
        page_token: str | None = None
        seen_tokens: set[str] = set()
        while True:
            params = {
                "companyId": company_id,
                "appId": app_id,
                "pageSize": page_size,
            }
            if page_token:
                params["pageToken"] = page_token
            response = requests.get(url, headers=headers, params=params)
            data = response.json()
            if response.status_code != 200:
                logger.error(
                    f"[list_oauth_installed_location_ids] HTTP {response.status_code}: {data}"
                )
                return collected

            items = data.get("items") or []
            for loc in items:
                if not isinstance(loc, dict):
                    continue
                lid = loc.get("_id") or loc.get("id") or loc.get("locationId")
                if not lid:
                    continue
                if loc.get("isInstalled", True):
                    collected.append(lid)

            pagination = data.get("pagination") or {}
            next_token = pagination.get("nextPageToken")
            if not pagination.get("hasNextPage") or not next_token:
                break
            if next_token in seen_tokens:
                logger.warning(
                    "[list_oauth_installed_location_ids] Repeated pageToken, stopping pagination"
                )
                break
            seen_tokens.add(next_token)
            page_token = next_token

        return list(dict.fromkeys(collected))

    def resolve_location_ids_for_company_install(
        ghl_user: GhlUser, tokens: dict
    ) -> list[str]:
        """
        After a Company (agency) OAuth callback, resolve sub-account IDs to provision.
        Uses installed-locations, then approvedLocations / locationId from the token payload.
        """
        ordered: list[str] = []
        if tokens.get("locationId"):
            ordered.append(tokens["locationId"])

        try:
            api_ids = GhlService.list_oauth_installed_location_ids(
                ghl_user.access_token, ghl_user.company_id
            )
            ordered.extend(api_ids)
        except Exception as e:
            logger.error(
                f"[resolve_location_ids_for_company_install] installed-locations failed: {e}"
            )

        raw_approved = tokens.get("approvedLocations") or []
        for x in raw_approved:
            if isinstance(x, str) and x:
                ordered.append(x)
            elif isinstance(x, dict):
                lid = x.get("locationId") or x.get("id") or x.get("_id")
                if lid:
                    ordered.append(lid)

        return list(dict.fromkeys(ordered))

    @retry(max_retries=3, delay=20)
    def _refreshToken(refresh_token: str) -> dict:
        """
        Refresh the access token using the refresh token by calling an external API.

        :param refresh_token: The refresh token to refresh the access token.
        :return: The new GhlUser if successful, otherwise None.
        """
        try:

            def get_refresh_token(value):
                if isinstance(value, dict):
                    return value.get("refreshToken") or value.get("refresh_token")
                if isinstance(value, str):
                    try:
                        return json.loads(value).get("refreshToken") or json.loads(
                            value
                        ).get("refresh_token")
                    except Exception:
                        if value.startswith("{") and value.endswith("}"):
                            return ast.literal_eval(value).get(
                                "refreshToken"
                            ) or ast.literal_eval(value).get("refresh_token")
                        return value
                return None

            refresh_token = get_refresh_token(refresh_token)
            if not refresh_token:
                raise CustomException(400, "Refresh token is not provided.")

            url = f"{settings.GHL_API_DOMAIN}/oauth/token"
            payload = {
                "client_id": settings.GHL_CLIENT_ID,
                "client_secret": settings.GHL_CLIENT_SECRET,
                "refresh_token": refresh_token,
                "grant_type": "refresh_token",
            }
            headers = {
                "Content-Type": "application/x-www-form-urlencoded",
                "Accept": "application/json",
                "Version": settings.GHL_API_VERSION,
            }
            response = requests.post(url, data=payload, headers=headers)
            tokens = response.json()

            if response.status_code == 401:
                raise CustomException(401, "Unauthorized")

            if response.status_code != 200:
                raise CustomException(
                    500, f"Failed to get tokens: {response.status_code}"
                )

            return tokens

        except Exception as e:
            logger.error(f"[_refreshToken] Error occured in - {e}")
            raise

    def decryptSsoToken(encrypted_data: str) -> dict:
        """
        Decrypt the SSO token using GHL_SSO_KEY
        return decrypted data
        """
        try:
            ghl_sso_key = settings.GHL_SSO_KEY

            encrypted_data_bytes = b64decode(encrypted_data)
            if encrypted_data_bytes[:8] != b"Salted__":
                raise ValueError("Invalid encrypted data format")

            salt = encrypted_data_bytes[8:16]
            ciphertext = encrypted_data_bytes[16:]

            key_bytes, iv = derive_key_and_iv(ghl_sso_key.encode(), salt, 32, 16)

            cipher = AES.new(key_bytes, AES.MODE_CBC, iv)
            decrypted_data = cipher.decrypt(ciphertext)
            decrypted_data = decrypted_data.rstrip(b"\0")

            decrypted_text = decrypted_data.decode("utf-8")
            cleaned_data_str = decrypted_text.rstrip("\x0f")
            data_json = json.loads(
                "".join(char for char in cleaned_data_str if ord(char) >= 32)
            )
            return json.dumps(data_json, indent=4)
        except Exception as e:
            logger.error(f"[decryptSsoToken] Error occured in - {e}")
            raise

    def createOrUpdateUserFromTokens(tokens: dict, is_refresh: bool = False) -> GhlUser:
        """
        Create or update a GhlUser instance from tokens.

        :param tokens: The tokens returned from the API.
        :return: The GhlUser instance.
        """
        try:
            logger.info(f"[createOrUpdateUserFromTokens] Tokens: {tokens}")
            user_id = tokens["userId"]
            access_token = tokens["access_token"]

            if not user_id or not access_token:
                raise ValueError(
                    "Missing required token fields: user_id and access_token."
                )

            with transaction.atomic():
                user = GhlUser.create_or_update_user(
                    tokens["userId"],
                    access_token=tokens["access_token"],
                    token_type=tokens["token_type"],
                    refresh_token=tokens["refresh_token"],
                    expires_in=tokens["expires_in"],
                    expires_in_dt=timezone.now()
                    + timezone.timedelta(seconds=tokens["expires_in"]),
                    scope=tokens["scope"],
                    user_type=tokens["userType"],
                    company_id=tokens["companyId"],
                    plan_id=tokens.get("planId", None),
                    location_id=tokens.get("locationId", None),
                    approved_locations=tokens.get("approvedLocations", []),
                    token_refreshed_at=timezone.now() if is_refresh else None,
                    is_active=True,
                )
                return user
        except IntegrityError as e:
            # Handle specific database integrity issues, e.g., duplicate entries
            logger.error(f"Database integrity error: {e}")
            raise CustomException(500, f"{e}")
        except Exception as e:
            logger.error(
                f"[createOrUpdateUserFromTokens] Failed to create or update GhlUser: {e}"
            )
            raise

    def getAccessToken(location_id) -> str | None:
        """
        Check if the access token is valid.
        If not, refresh the token and update the user.
        return the access token
        """
        try:
            user = GhlLocation.objects.get(location_id=location_id).ghl_user
            if not user:
                return None

            current_time = timezone.now()

            if user.user_type == "Company":
                if user.expires_in_dt:
                    time_diff = (user.expires_in_dt - current_time).total_seconds()
                else:
                    time_diff = -1
                if time_diff <= 0 and user.refresh_token:
                    updated_user: GhlUser | None = GhlService.refreshToken(user)
                    if updated_user:
                        user = updated_user
                    else:
                        logger.info(
                            f"[getAccessToken] Failed to refresh agency token for location {location_id}"
                        )
                        return None
                loc_tokens = GhlService.agency_token_to_location_token(
                    user.access_token, user.company_id, location_id
                )
                return loc_tokens.get("access_token")

            time_diff = (user.expires_in_dt - current_time).total_seconds()
            has_expired = time_diff <= 0
            if has_expired:
                updated_user: GhlUser | None = GhlService.refreshToken(user)
                if updated_user:
                    logger.info(
                        f"[getAccessToken] Token refreshed successfully for location {location_id}"
                    )
                    return updated_user.access_token
                logger.info(
                    f"[getAccessToken] Failed to refresh token for location {location_id}"
                )
                return None

            logger.info(
                f"[getAccessToken] Token still valid for location {location_id}"
            )
            return user.access_token
        except GhlLocation.DoesNotExist:
            logger.error(
                f"[getAccessToken] Location with id {location_id} does not exist."
            )
            return None
        except Exception as e:
            logger.error(f"[getAccessToken] Error checking access token: {e}")
            return None

    def refreshToken(user: GhlUser) -> GhlUser | None:
        """
        Refresh the access token for a GhlUser instance and return the updated instance.

        :param user: The GhlUser instance.
        :return: The updated GhlUser instance.
        """
        try:
            logger.info(
                f"[refreshToken] Refreshing access token for user {user.user_id}"
            )
            updated_tokens = GhlService._refreshToken(user.refresh_token)
            if updated_tokens:
                updated_tokens["userId"] = user.user_id
                updated_ghl_user = GhlService.createOrUpdateUserFromTokens(
                    updated_tokens, is_refresh=True
                )
                return updated_ghl_user
            return None
        except Exception as e:
            logger.error(f"[refreshToken] Error refreshing access token: {e}")
            return None

    def getUserFromUserId(user_id: str) -> GhlUser:
        """
        Get a GhlUser instance by user_id.

        :param user_id: The user_id of the GhlUser instance to retrieve.
        :return: The GhlUser instance.
        """
        try:
            user = GhlUser.objects.get(user_id=user_id)
            return user
        except Exception as e:
            raise

    def getUserFromCompanyId(company_id: str) -> GhlUser:
        """
        Get a GhlUser instance by company_id.

        :param company_id: The company_id of the GhlUser instance to retrieve.
        :return: The GhlUser instance if found, otherwise None.
        """
        try:
            user = GhlUser.objects.get(company_id=company_id)
            return user
        except GhlUser.DoesNotExist:
            raise CustomException(404, "User not found by company")
        except Exception as e:
            logger.error(f"[getUserFromCompanyId] Error getting user by company: {e}")
            raise

    def getUserFromLocationId(location_id: str) -> GhlUser:
        """
        Get a GhlUser instance by location_id.

        :param location_id: The location_id of the GhlUser instance to retrieve.
        :return: The GhlUser instance if found, otherwise None.
        """
        try:
            return GhlLocation.objects.get(location_id=location_id).ghl_user
        except GhlLocation.DoesNotExist:
            raise CustomException(404, "User not found by location")
        except Exception as e:
            logger.error(f"[getUserFromLocationId] Error getting user by location: {e}")
            raise

    def getLocationFromLocationId(location_id: str) -> GhlLocation:
        """
        Get a GhlLocation instance by location_id.

        :param location_id: The location_id of the GhlLocation instance to retrieve.
        :return: The GhlLocation instance if found, otherwise None.
        """
        try:
            return GhlLocation.objects.get(location_id=location_id)
        except GhlLocation.DoesNotExist:
            raise CustomException(404, "Location not found")
        except Exception as e:
            logger.error(
                f"[getLocationFromLocationId] Error getting location by location: {e}"
            )
            raise

    def setLocationInfoToDB(ghl_user: GhlUser | None, locationId: str | None) -> None:
        """
        Set the location info in the database.

        :param ghl_user: The GhlUser instance.

        :param locationId: The location id.

        :return: None
        """
        try:
            if not locationId or not ghl_user:
                return

            GhlLocation.objects.update_or_create(
                location_id=locationId, ghl_user=ghl_user, defaults={"is_active": True}
            )

            locationInfo = GhlApiService.getLocationDetailFromGhlAPI(locationId)
            if locationInfo:
                GhlLocation.objects.filter(location_id=locationId).update(
                    name=locationInfo.get("name"),
                    country=locationInfo.get("country"),
                    email=locationInfo.get("email"),
                    phone=locationInfo.get("phone"),
                )
                send_welcome_email(locationId)
        except Exception as e:
            logger.error(f"[setLocationInfoToDB] Error setting location info: {e}")


class GhlApiService:
    """
    Client for GoHighLevel REST API resources (locations, etc.).
    """

    def getLocationDetailFromGhlAPI(location_id: str) -> dict:
        """
        Get location/sub-account details from the GHL API.

        :param location_id: The location_id of the store.
        :return: The location details.
        """
        try:
            access_token = GhlService.getAccessToken(location_id)
            if not access_token:
                raise CustomException(401, "Unauthorized")

            url = f"{settings.GHL_API_DOMAIN}/locations/{location_id}"
            headers = {
                "Authorization": f"Bearer {access_token}",
                "Version": settings.GHL_API_VERSION,
                "Accept": "application/json",
            }
            response = requests.get(url, headers=headers)
            jsonResponse = response.json()

            if response.status_code == 401:
                logger.info("[getLocationDetailFromGhlAPI] Unauthorized")
                raise CustomException(401, "Unauthorized")
            if response.status_code != 200:
                logger.info(
                    f"[getLocationDetailFromGhlAPI] | {location_id} | {jsonResponse['statusCode']} {jsonResponse['message']}"
                )
                raise CustomException(
                    jsonResponse["statusCode"], jsonResponse["message"]
                )

            return jsonResponse.get("location")
        except Exception as e:
            logger.info(
                f"[getLocationDetailFromGhlAPI] Exception for {location_id}:  {e}"
            )
            raise
