from apps.core.views import BaseViewSet
from rest_framework.decorators import action
from apps.core.decorators import api_exception_handler
from apps.user_plan.models import UserPlan
from apps.ghl.models import GhlLocation
from apps.core.exceptions import CustomException
from apps.user_plan.utils.user_plan_utils import UserPlanUtils
from apps.user_plan.api.serializers import UserPlanRequestSerializer

class UserPlanViewSet(BaseViewSet):
    serializer_action_classes = {
        "get_user_plan": UserPlanRequestSerializer,
    }

    def get_queryset(self):
        return UserPlan.objects.all()

    @api_exception_handler
    @action(
        detail=False, 
        methods=["POST"], 
        url_path="user-plan", 
        url_name="user-plan"
    )
    def get_user_plan(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        location_id = serializer.validated_data.get("location_id")

        location = None
        if location_id:
            try:
                location = GhlLocation.objects.get(location_id=location_id)
            except GhlLocation.DoesNotExist:
                raise CustomException(400, "Invalid location.")
        
        userPlan = UserPlan.objects.filter(location=location).first()
        if not userPlan:
            return self.return_response({})

        data = {
            "plan": userPlan.plan.slug,
            "plan_name": userPlan.plan.name,
            "next_renew_date": userPlan.renew_date.strftime("%B %d, %Y") if userPlan.renew_date else None,
            "features": UserPlanUtils.get_effective_features_map(userPlan),
        }
        return self.return_response(data)