import stripe
import logging
from django.conf import settings
from datetime import datetime, timezone
from apps.plans.models import Plan
from apps.user_plan.models import UserPlan
from apps.ghl.models import GhlLocation

logger = logging.getLogger(__name__)

class StripeUtils:

    def get_subscription(stripe_subscription_id: str) -> stripe.Subscription | None:
        """
        Get the Stripe subscription by the provided Stripe subscription ID.
        Returns the Stripe subscription object.
        """
        try:
            stripe.api_key = settings.STRIPE_SECRET_KEY
            return stripe.Subscription.retrieve(stripe_subscription_id)
        except Exception as e:
            logger.error(f"[get_subscription] Exception: {e}")
            return None

    def create_stripe_checkout_session(location_id: str, plan_id: str) -> str:
        """
        Create a Stripe checkout session for the user plan.
        Returns the checkout session ID to redirect the user to the Stripe checkout page.
        """
        try:
            location = GhlLocation.objects.get(location_id=location_id)
            plan = Plan.objects.get(external_plan_id=plan_id)
            stripe.api_key = settings.STRIPE_SECRET_KEY
            checkout_session = stripe.checkout.Session.create(
                client_reference_id=location_id,
                customer_email=location.email,
                success_url=f'{settings.BASE_URL}/plan/payments/callback/stripe/s/'+'{CHECKOUT_SESSION_ID}',
                cancel_url=f'{settings.BASE_URL}/plan/payments/callback/stripe/c/na',
                payment_method_types=['card'],
                allow_promotion_codes=True,
                mode='subscription',
                line_items=[
                    {
                        'price': plan_id,
                        'quantity': 1,
                    }
                ],
                metadata={
                    'location_id': location_id,
                    'plan_id': plan_id,
                    'location_name': location.name,
                    'location_email': location.email,
                    'plan_name': plan.name,
                    'plan_price': plan.price,
                },
            )
            checkout_session_url = checkout_session.get('url') 
            return checkout_session_url
        except Exception as e:
            logger.error(f"[create_stripe_checkout_session] Exception: {e}")
            return None

    def upgrade_stripe_plan(location_id: str, upgrade_plan_id: str) -> datetime | None:
        """
        Upgrade the user plan to the specified plan.
        Returns the checkout session ID to redirect the user to the Stripe checkout page.
        """
        try:
                # Get current subscription and update the price
                user_plan = UserPlan.objects.get(location__location_id=location_id)
                stripe.api_key = settings.STRIPE_SECRET_KEY
                subscription = stripe.Subscription.retrieve(user_plan.stripe_subscription_id)
                new_plan = Plan.objects.get(external_plan_id=upgrade_plan_id)
                # Replace items with the new price, proration handled by Stripe
                updated = stripe.Subscription.modify(
                    user_plan.stripe_subscription_id,
                    cancel_at_period_end=False,
                    items=[{
                        'id': subscription['items']['data'][0]['id'],
                        'price': upgrade_plan_id,
                    }],
                    proration_behavior='create_prorations',
                    metadata={
                        'location_id': location_id,
                        'plan_id': upgrade_plan_id,
                        'location_name': user_plan.location.name,
                        'location_email': user_plan.location.email,
                        'plan_name': new_plan.name,
                        'plan_price': new_plan.price,
                    },
                )
                period_end = updated.get('current_period_end')
                if not period_end:
                    try:
                        items = (updated.get('items') or {}).get('data') or []
                        if len(items) > 0:
                            period_end = items[0].get('current_period_end')
                    except Exception:
                        period_end = None
                renew_dt = datetime.fromtimestamp(period_end, tz=timezone.utc) if period_end else None

                return renew_dt
        except Exception as e:
                logger.error(f"[upgrade_stripe_plan] Exception: {e}")
                return None

    def cancel_stripe_plan(stripe_subscription_id: str) -> bool:
        """
        Cancel the user plan.
        Returns True if the plan is cancelled successfully, False otherwise.
        """
        try:
            stripe.api_key = settings.STRIPE_SECRET_KEY
            stripe.Subscription.cancel(stripe_subscription_id)
            return True
        except Exception as e:
            logger.error(f"[cancel_stripe_plan] Exception: {e}")
            return False

    def construct_webhook_event(payload: bytes, sig_header: str) -> stripe.Event | None:
        """
        Construct a Stripe webhook event from the payload and signature header.
        Returns the Stripe event object.
        """
        try:
            endpoint_secret = getattr(settings, "STRIPE_WEBHOOK_SECRET", None)
            if not endpoint_secret:
                logger.error("[construct_webhook_event] Missing STRIPE_WEBHOOK_SECRET in settings")
                return None
                
            event = stripe.Webhook.construct_event(payload, sig_header, endpoint_secret)
            return event
        except ValueError as e:
            logger.error(f"[construct_webhook_event] Invalid payload: {e}")
            return None
        except stripe._error.SignatureVerificationError as e:
            logger.error(f"[construct_webhook_event] Invalid signature: {e}")
            return None
        except Exception as e:
            logger.error(f"[construct_webhook_event] Exception: {e}")
            return None