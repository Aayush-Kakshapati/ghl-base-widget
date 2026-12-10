from django.db.models.signals import post_delete
from django.dispatch import receiver
import logging
from apps.user_plan.models import UserPlan
from apps.plans.models import Plan
from apps.plans.utils.stripe_utils import StripeUtils


logger = logging.getLogger(__name__)

@receiver(post_delete, sender=UserPlan)
def cancel_stripe_subscription(sender, instance: UserPlan, **kwargs):
    try:
        if instance.plan.provider == Plan.Provider.STRIPE and instance.stripe_subscription_id:
            StripeUtils.cancel_stripe_plan(instance.stripe_subscription_id) 
    except Exception as e:
        logger.error(f"[cancel_stripe_subscription] Error canceling stripe subscription: {e}")