from django.http import HttpResponse
from django.views.decorators.csrf import csrf_exempt
from datetime import datetime, timezone
import logging
import json

from apps.plans.models import Plan
from apps.user_plan.models import UserPlan
from apps.plans.utils.plan_utils import PlanUtils
from apps.user_plan.utils.user_plan_utils import UserPlanUtils
from apps.plans.utils.stripe_utils import StripeUtils

from apps.user_plan.utils.user_plan_utils import UserPlanUtils
from apps.core.notifications.notifications import Notifications

logger = logging.getLogger(__name__)

@csrf_exempt
def stripe_webhook_handler(request):
    """
    Stripe webhook handler to handle the Stripe webhook events.
    """
    if request.method != "POST":
        return HttpResponse("Method not allowed", status=405)

    payload = request.body
    sig_header = request.META.get('HTTP_STRIPE_SIGNATURE')
    if not sig_header:
        logger.error("[stripe_webhook_handler] Missing Stripe signature header")
        return HttpResponse(status=400)

    event = StripeUtils.construct_webhook_event(payload, sig_header)
    if not event:
        logger.error("[stripe_webhook_handler] Failed to construct webhook event")
        return HttpResponse(status=400)
    
    handler = StripeWebhookHandler(event)
    handler.run()

    return HttpResponse(status=200)


class StripeWebhookHandler:
    def __init__(self, event):
        self.event_type = event.get('type')
        self.event_data = event.get('data').get('object')

    def run(self):
        logger.info(f"[StripeWebhookHandler] Event type: {self.event_type} | Event data: {self.event_data}")

        match self.event_type:
            case 'checkout.session.completed':
                self.handle_checkout_session_completed(self.event_data)
            case 'customer.subscription.deleted':
                self.handle_subscription_deleted(self.event_data)
            case 'customer.subscription.updated':
                self.handle_subscription_updated(self.event_data)
            case 'invoice.payment_succeeded':
                self.handle_invoice_payment_succeeded(self.event_data)
            case 'invoice.payment_failed':
                self.handle_invoice_payment_failed(self.event_data)
            case _:
                logger.error(f"[StripeWebhookHandler] Invalid event type: {self.event_type}")

    def handle_checkout_session_completed(self, session):
        try:
            # Fetch all the required data from session
            location_id = self.event_data.get('client_reference_id') # location_id
            stripe_customer_id = session.get('customer')
            stripe_subscription_id = session.get('subscription')
            metadata = session.get('metadata') # location_id and plan_id
            plan_id = metadata.get('plan_id')
            user_plan = UserPlan.objects.select_related('location', 'plan').get(location__location_id=location_id)
            currentPlanId = user_plan.plan.external_plan_id

            # Fetch subscription to derive period end
            renew_dt = None
            try:
                if stripe_subscription_id:
                    subscription = StripeUtils.get_subscription(stripe_subscription_id)
                    period_end = subscription.get('current_period_end')
                    if not period_end:
                        try:
                            items = (subscription.get('items') or {}).get('data') or []
                            if len(items) > 0:
                                period_end = items[0].get('current_period_end')
                        except Exception:
                            period_end = None
                    if period_end:
                        renew_dt = datetime.fromtimestamp(period_end, tz=timezone.utc)
            except Exception as e:
                logger.error(f"[__handle_checkout_session_completed] Failed to fetch subscription info: {e}")
            
            updatedUserPlan = UserPlanUtils.update_location_plan(
                location_id, 
                currentPlanId, 
                plan_id, 
                provider=Plan.Provider.STRIPE, 
                stripe_customer_id=stripe_customer_id, 
                stripe_subscription_id=stripe_subscription_id, 
                renew_date=renew_dt
            )
            Notifications.plan_change_notification(updatedUserPlan)
        except Exception as e:
                logger.error(f"[__handle_checkout_session_completed] Failed to persist user plan: {e}")

    def handle_subscription_deleted(self, session):
        """
        Handle the customer.subscription.deleted event. This is called when the user cancels the subscription.

        :param session: The Stripe session object.

        """
        try:
            # Best-effort identification using subscription/customer; fallback to metadata location
            stripe_subscription_id = session.get('id') or session.get('subscription')
            stripe_customer_id = session.get('customer')
            plan = session.get('plan') or {}
            plan_id = plan.get('id')
            if not plan_id:
                logger.error(f"[__handle_subscription_deleted] Missing plan_id")
                return

            user_plan = None
            if stripe_subscription_id:
                user_plan = UserPlan.objects.select_related('location', 'plan').filter(stripe_subscription_id=stripe_subscription_id).first()
            if not user_plan and stripe_customer_id:
                user_plan = UserPlan.objects.select_related('location', 'plan').filter(stripe_customer_id=stripe_customer_id).first()
            if not user_plan:
                return

            location_id = user_plan.location.location_id
            free_plan = PlanUtils.get_free_plan()
            user_plan = UserPlanUtils.save_user_plan(
                location_id=location_id,
                plan=free_plan,
                is_active=True,
                renew_date=None,
                stripe_customer_id=None,
                stripe_subscription_id=None,
            )
            logger.info(f"[__handle_subscription_deleted] User plan deleted for subscription={stripe_subscription_id} customer={stripe_customer_id} plan_id={plan_id} location_id={location_id}")
        except Exception as e:
            logger.error(f"[__handle_subscription_deleted] Failed to persist user plan: {e}")

    def handle_subscription_updated(self, session):
        """
        Handle the customer.subscription.updated event. This is called when the user updates the subscription.

        :param session: The Stripe session object.
        """
        try:
            stripe_subscription_id = session.get('id') or session.get('subscription')
            stripe_customer_id = session.get('customer')
            metadata = session.get('metadata') or {}
            location_id = metadata.get('location_id')
            plan = session.get('plan') or {}
            plan_id = plan.get('id')
            if not plan_id:
                plan_id = metadata.get('plan_id')
                
            if not location_id or not plan_id:
                logger.error(f"[__handle_subscription_updated] Missing location_id or plan_id")
                return
            plan = PlanUtils.get_plan_by_external_id(plan_id)

            user_plan = None
            if stripe_subscription_id:
                user_plan = UserPlan.objects.select_related('location', 'plan').filter(stripe_subscription_id=stripe_subscription_id).first()
            if not user_plan and stripe_customer_id:
                user_plan = UserPlan.objects.select_related('location', 'plan').filter(stripe_customer_id=stripe_customer_id).first()
            if not user_plan and location_id:
                user_plan = UserPlan.objects.select_related('location', 'plan').filter(location__location_id=location_id).first()
            if not user_plan:
                logger.error(f"[__handle_subscription_updated] User plan not found for subscription={stripe_subscription_id} customer={stripe_customer_id}")
                return

            renew_dt = None
            try:
                period_end = session.get('current_period_end')
                if period_end:
                    renew_dt = datetime.fromtimestamp(period_end, tz=timezone.utc)
            except Exception as e:
                logger.error(f"[__handle_subscription_updated] Failed to derive renewal date: {e}")

            is_canceled = session.get('canceled_at') is not None
            if is_canceled:
                UserPlanUtils.save_user_plan(
                    location_id=user_plan.location.location_id,
                    plan=PlanUtils.get_free_plan(),
                    is_active=True,
                    renew_date=None,
                    stripe_customer_id=None,
                    stripe_subscription_id=None,
                )
                logger.info(f"[__handle_subscription_updated] User plan canceled for subscription={stripe_subscription_id} customer={stripe_customer_id} location_id={location_id}")
                return
            else:
                if user_plan.plan != plan or user_plan.renew_date != renew_dt:
                    UserPlanUtils.save_user_plan(
                        location_id=user_plan.location.location_id,
                        plan=plan,
                        is_active=True,
                        renew_date=renew_dt,
                        stripe_customer_id=user_plan.stripe_customer_id,
                        stripe_subscription_id=user_plan.stripe_subscription_id,
                    )
                logger.info(f"[__handle_subscription_updated] User plan updated for subscription={stripe_subscription_id} customer={stripe_customer_id} location_id={location_id} plan={plan.name} renew_dt={renew_dt if renew_dt else 'None'} UTC")
        except Exception as e:
            logger.error(f"[__handle_subscription_updated] Failed to persist user plan: {e}")

    def handle_invoice_payment_succeeded(self, invoice):
        """
        Handle the invoice.payment_succeeded event for subscription renewals.

        Resets monthly allowances and updates the next renew date.

        :param invoice: The Stripe invoice object.

        """
        try:
            billing_reason = invoice.get('billing_reason')
            if billing_reason and billing_reason not in ['subscription_cycle', 'subscription_update']:
                # Ignore non-subscription invoices
                logger.info(f"[__handle_invoice_payment_succeeded] Ignoring invoice with billing_reason={billing_reason}")
                return

            stripe_subscription_id = invoice.get('subscription')
            stripe_customer_id = invoice.get('customer')

            # Locate the user plan by subscription first, then by customer; optionally constrain by location if present
            user_plan = None
            if stripe_subscription_id:
                user_plan = UserPlan.objects.select_related('location', 'plan').filter(stripe_subscription_id=stripe_subscription_id).first()
            if not user_plan and stripe_customer_id:
                user_plan = UserPlan.objects.select_related('location', 'plan').filter(stripe_customer_id=stripe_customer_id).first()
            if not user_plan:
                logger.error(f"[__handle_invoice_payment_succeeded] User plan not found for subscription={stripe_subscription_id} customer={stripe_customer_id}")
                return

            # Compute renewal date from the invoice line period or subscription
            renew_dt = None
            plan = None
            try:
                lines = (invoice.get('lines') or {}).get('data') or []
                period_end = None
                plan_id = None
                for line in lines:
                    period = line.get('period') or {}
                    if period.get('end'):
                        period_end = period.get('end')
                        plan_id = line.get('plan').get('id')
                        break
                if period_end:
                    renew_dt = datetime.fromtimestamp(period_end, tz=timezone.utc)
                if not renew_dt and stripe_subscription_id:
                    subscription = StripeUtils.get_subscription(stripe_subscription_id)
                    if subscription:
                        period_end = subscription.get('current_period_end')
                        if period_end:
                            renew_dt = datetime.fromtimestamp(period_end, tz=timezone.utc)
            except Exception as e:
                logger.error(f"[__handle_invoice_payment_succeeded] Failed to derive renewal date: {e}")

            if plan_id:
                plan = PlanUtils.get_plan_by_external_id(plan_id)
            if not plan:
                logger.error(f"[__handle_invoice_payment_succeeded] Missing plan for subscription={stripe_subscription_id} customer={stripe_customer_id}")
                return

            # Re-sync the plan (and its features) and update renew info.
            location_id = user_plan.location.location_id

            user_plan = UserPlanUtils.save_user_plan(
                location_id=location_id,
                plan=plan,
                is_active=True,
                renew_date=renew_dt,
                stripe_customer_id=stripe_customer_id,
                stripe_subscription_id=stripe_subscription_id,
            )
            logger.info(f"[__handle_invoice_payment_succeeded] User plan updated for subscription={stripe_subscription_id} customer={stripe_customer_id} location_id={user_plan.location.location_id} plan={plan.name} renew_dt={renew_dt if renew_dt else 'None'} UTC")

        except Exception as e:
            logger.error(f"[__handle_invoice_payment_succeeded] Failed to persist user plan: {e}")

    def handle_invoice_payment_failed(self, invoice):
        """
        Handle the invoice.payment_failed event. This is called when the user fails to pay the invoice.

        :param invoice: The Stripe invoice object.
        """
        try:
            stripe_subscription_id = invoice.get('subscription')
            stripe_customer_id = invoice.get('customer')
            user_plan = None
            if stripe_subscription_id:
                user_plan = UserPlan.objects.select_related('location', 'plan').filter(stripe_subscription_id=stripe_subscription_id).first()
            if not user_plan and stripe_customer_id:
                user_plan = UserPlan.objects.select_related('location', 'plan').filter(stripe_customer_id=stripe_customer_id).first()
            if not user_plan:
                logger.error(f"[__handle_invoice_payment_failed] User plan not found for subscription={stripe_subscription_id} customer={stripe_customer_id}")
                return
            
            free_plan = PlanUtils.get_free_plan()
            user_plan = UserPlanUtils.save_user_plan(
                location_id=user_plan.location.location_id,
                plan=free_plan,
                is_active=True,
                renew_date=None,
                stripe_customer_id=None,
                stripe_subscription_id=None,
            )

            logger.info(f"[__handle_invoice_payment_failed] User plan deactivated for subscription={stripe_subscription_id} customer={stripe_customer_id} location_id={user_plan.location.location_id} plan={free_plan.name}")
        except Exception as e:
            logger.error(f"[__handle_invoice_payment_failed] Failed to handle invoice payment failed: {e}")