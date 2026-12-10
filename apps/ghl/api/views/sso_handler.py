
import json
from apps.core.decorators import api_exception_handler
from apps.ghl.services.ghl_services import GhlService
from apps.ghl.models import GhlLocation
from apps.user_plan.utils.user_plan_utils import UserPlanUtils
from django.conf import settings
from apps.core.exceptions import CustomException
from apps.core.views import BaseViewSet
from rest_framework.decorators import action
from apps.plans.models import Plan

class SsoHandlerViewSet(BaseViewSet):
    authentication_classes = []

    @api_exception_handler
    @action(
        detail=False,
        methods=["POST"],
        url_path="decrypt",
        url_name="decrypt-sso",
    )
    def decrypt_sso(self, request):
        """
        Decrypts the SSO token from the GHL API.

        This endpoint is used to decrypt the SSO token from the GHL API and return the decrypted data
        """

        data = json.loads(request.body)
        ssoToken = data.get("key")
        if ssoToken is None:
            raise CustomException(400, "Bad Request")

        decryptedSso = GhlService.decryptSsoToken(ssoToken)
        decryptedSso = json.loads(decryptedSso)
        location_id = decryptedSso.get("activeLocation")
        location = GhlLocation.objects.filter(location_id=location_id).first()
        userPlan = UserPlanUtils.get_user_plan_by_location_id(location_id)
        if userPlan and not userPlan.is_active:
            raise CustomException(400, "User plan is not active")

        plan_upgrade_url = None
        if settings.GHL_APP_ID:
                plan_upgrade_url = f"v2/location/{location_id}/integration/{settings.GHL_APP_ID}/upgrade-plans" 


        is_free_plan =  False
        is_ghl_provider = False
        next_plan_renew_date = None
        features = {}

        if userPlan:
            is_free_plan = userPlan.plan.slug == "free"
            is_ghl_provider = userPlan.plan.provider == Plan.Provider.GHL
            next_plan_renew_date = userPlan.renew_date.strftime("%B %d, %Y") if (userPlan.renew_date and not is_free_plan) else None
            features = UserPlanUtils.get_effective_features_map(userPlan)


        payload = {
                **decryptedSso,
                "location_name": location.name if location else "",
                "location_id": location_id,
                "plan": userPlan.plan.name if userPlan else "",
                "provider": userPlan.plan.provider if userPlan else "",
                "is_ghl_provider": is_ghl_provider,
                "is_free_plan": is_free_plan,
                "plan_upgrade_url": plan_upgrade_url,
                "next_plan_renew_date": next_plan_renew_date,
                "features": features,
            }

        return self.return_response(payload)