import logging

from django.http import HttpResponse
from django.shortcuts import redirect


from apps.ghl.services.ghl_services import GhlService, GhlApiService
from apps.user_plan.utils.user_plan_utils import UserPlanUtils
from django.template import loader
from apps.core.exceptions import CustomException
from django.conf import settings
from apps.ghl.models import GhlUser

logger = logging.getLogger(__name__)


def landingPage(request):
    """
    Landing page for the app.
    """
    template = loader.get_template("index.html")
    context = {}
    return HttpResponse(template.render(context, request))

def authPage(request):
    """
    Page for authorizing the app with the user's GHL account.

    If the user is not authenticated, the page will display a link to authorize
    the app with the user's GHL account. If the user is authenticated, the page
    will display the user and company information.
    """
    if request.method != "GET":
        return HttpResponse("Method not allowed", status=405)

    template = loader.get_template("auth/page.html")
    authUrl = f"https://marketplace.gohighlevel.com/oauth/chooselocation?response_type=code&client_id={settings.GHL_CLIENT_ID}&scope={settings.GHL_SCOPES}&redirect_uri={settings.GHL_REDIRECT_URI}"

    userId = request.session.get("user_id")
    isAuthenticated = userId is not None

    try:
        context = {}
        if not isAuthenticated:
            raise CustomException(401, "Unauthorized")

        else:
            user = GhlService.getUserFromUserId(userId)

            locationDetail = None
            if user.location_id is not None:
                locationDetail = GhlApiService.getLocationDetailFromGhlAPI(user.location_id)

            context = {
                "authenticated": isAuthenticated,
                "location": locationDetail,
            }
        return HttpResponse(template.render(context, request))

    except GhlUser.DoesNotExist:
        request.session.flush()
        context = {
            "error": "User not found",
            "authUrl": authUrl,
            "authenticated": isAuthenticated,
        }
        return HttpResponse(template.render(context, request))
    except CustomException as e:
        request.session.flush()
        context = {
            "error": e.message,
            "authUrl": authUrl,
            "authenticated": isAuthenticated,
        }
        return HttpResponse(template.render(context, request))

def authorizeDhlHandler(request):
    """
    Callback Handler for authorizing the app with the user's GHL account.

    Once the user authorizes the app with their GHL account, the user will be redirected
    the the auth page.
    """
    try:
        method = request.method
        if method != "GET":
            raise CustomException(405, "Method not allowed")

        code = request.GET.get("code")
        if code is None:
            raise CustomException(400, "Bad Request")

        user_type_override = request.GET.get("user_type") or request.GET.get("userType")
        tokens = GhlService.getTokensFromCode(code, user_type=user_type_override)

        user = GhlService.createOrUpdateUserFromTokens(tokens)

        if tokens.get("userType") == "Company" or user.user_type == "Company":
            location_ids = GhlService.resolve_location_ids_for_company_install(user, tokens)
            plan_external_id = tokens.get("planId") or user.plan_id
            for lid in location_ids:
                GhlService.setLocationInfoToDB(user, lid)
                UserPlanUtils.create_plan(
                    location_id=lid,
                    external_plan_id=plan_external_id,
                )
        else:
            GhlService.setLocationInfoToDB(user, user.location_id)
            if user.location_id:
                UserPlanUtils.create_plan(
                    location_id=user.location_id,
                    external_plan_id=user.plan_id,
                )

        request.session["user_id"] = user.user_id

        return redirect("authPage")

        # return redirect(f'/user/{user.user_id}/')
        # return redirect(f'/company/{user.company_id}/')

    except CustomException as e:
        return HttpResponse(e.message, status=e.status_code)
    except Exception as e:
        logger.error(f"[authorizeDhlHandler] An error occurred: {e}")
        return HttpResponse("Something went wrong", status=500)
