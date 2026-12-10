from apps.core.views import BaseViewSet
from rest_framework.decorators import action
from apps.plans.api.serializers import PlanListRequestSerializer, PlanUpgradeRequestSerializer
from apps.core.decorators import api_exception_handler
from apps.plans.models import Plan
from apps.plans.utils.stripe_utils import StripeUtils
from apps.user_plan.models import UserPlan
from apps.ghl.models import GhlLocation
from django.utils.text import slugify
from apps.core.exceptions import CustomException
from apps.user_plan.utils.user_plan_utils import UserPlanUtils
from apps.core.notifications.notifications import Notifications

class PlanViewSet(BaseViewSet):
    serializer_action_classes = {
        "get_plans": PlanListRequestSerializer,
        "upgrade_plan": PlanUpgradeRequestSerializer,
    }

    def get_queryset(self):
        return Plan.objects.filter(is_active=True)

    @api_exception_handler
    @action(
        detail=False, 
        methods=["POST"], 
        url_path="list", 
        url_name="list"
    )
    def get_plans(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        location_id = serializer.validated_data.get("location_id")
        provider = serializer.validated_data.get("provider", Plan.Provider.GHL)

        location = None
        if location_id:
            try:
                location = GhlLocation.objects.get(location_id=location_id)
            except GhlLocation.DoesNotExist:
                raise CustomException(400, "Invalid location.")
        
        active_plan = None
        if location:
            active_plan = UserPlan.objects.filter(location=location).first()
        
        plans = self.get_queryset().filter(provider=provider).order_by("price").prefetch_related("features")
        plans_data = []
        for plan in plans:
            plans_data.append({
                "id": plan.external_plan_id,
                "name": plan.name,
                "slug": plan.slug,
                "price": plan.price,
                "subscription_type": plan.subscription_type,
                "is_active_plan": active_plan.plan.slug == plan.slug if active_plan else False,
                "provider": plan.provider,
                # Real, per-plan features (toggle them in the admin / seeds).
                "services": [feature.to_service() for feature in plan.features.all()],
            })
        return self.return_response(plans_data)


    @api_exception_handler
    @action(
        detail=False, 
        methods=["POST"], 
        url_path="upgrade-plan", 
        url_name="upgrade-plan"
    )
    def upgrade_plan(self, request):
        """
        Upgrade the user plan to the specified plan.
        Returns the checkout session ID to redirect the user to the Stripe checkout page.
        """
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        location_id = serializer.validated_data.get("location_id")
        provider = serializer.validated_data.get("provider")
        plan_id = serializer.validated_data.get("plan_id")

        location = GhlLocation.objects.filter(location_id=location_id).first()
        if not location:
            raise CustomException(400, "Invalid location.")
            
        plan=Plan.objects.filter(external_plan_id=plan_id).first()
        if not plan:
            raise CustomException(400, "Invalid plan selected.")

        user_plan = UserPlan.objects.filter(location=location).first()
        if not user_plan:
            raise CustomException(400, "No active plan found.")

        if user_plan.plan.external_plan_id == plan.external_plan_id:
            raise CustomException(400, "You are already on this plan.")

        # If the selected plan is free, cancel the current plan and create a new one
        if slugify(plan.name) == "free":
            if user_plan.stripe_subscription_id and plan.provider == Plan.Provider.STRIPE:
                StripeUtils.cancel_stripe_plan(user_plan.stripe_subscription_id)

            updatedUserPlan = UserPlanUtils.update_location_plan(
                location_id, 
                user_plan.plan.external_plan_id, 
                plan_id, 
                provider=getattr(Plan.Provider, provider), 
            )
            Notifications.plan_change_notification(updatedUserPlan)

            return self.return_response({'msg': 'Plan cancelled successfully.'})

        #  If selected plan is others, the provider must be Stripe
        if provider != Plan.Provider.STRIPE:
            raise CustomException(400, "Invalid provider. Only Stripe is supported for plan upgrade.")


        # See if user already has a Stripe subscription to update
        if user_plan and user_plan.stripe_subscription_id:
            try:
                renew_dt = StripeUtils.upgrade_stripe_plan(location_id, plan_id)
                # Update local plan and renew_date immediately
                try:
                    new_plan = Plan.objects.get(external_plan_id=plan_id, provider=Plan.Provider.STRIPE)
                except Plan.DoesNotExist:
                    raise CustomException(400, "Invalid plan.")
                
                updatedUserPlan = UserPlanUtils.update_location_plan(
                    location_id, 
                    user_plan.plan.external_plan_id, 
                    plan_id, 
                    provider=Plan.Provider.STRIPE, 
                    stripe_customer_id=user_plan.stripe_customer_id, 
                    stripe_subscription_id=user_plan.stripe_subscription_id, 
                    renew_date=renew_dt
                )
                Notifications.plan_change_notification(updatedUserPlan)
                return self.return_response({'msg': 'Plan upgraded successfully.'})
            except Exception as e:
                # Fall back to a new checkout session if modify fails
                pass

        # Otherwise start a checkout to create subscription
        checkout_session_url= StripeUtils.create_stripe_checkout_session(location_id, plan_id)
        return self.return_response({'url': checkout_session_url})

    