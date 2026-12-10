import logging
import time

from base.celery import app as celery_app
from apps.core.notifications.notifications import Notifications
from apps.ghl.services.ghl_services import GhlService
from apps.plans.models import Plan
from apps.user_plan.models import UserPlan
from apps.user_plan.utils.user_plan_utils import UserPlanUtils
from apps.plans.utils.plan_utils import PlanUtils

from .models import GhlLocation, GhlUser
from apps.plans.utils.stripe_utils import StripeUtils
from apps.core.exceptions import CustomException

logger = logging.getLogger(__name__)


def __handleFreePlanSet(locationId: str, is_uninstall: bool = False):
    """
    Hook for enforcing plan limits when a location is downgraded to the free plan
    or uninstalls the app.

    This is intentionally a no-op in the base project. Add project-specific cleanup
    (e.g. pruning resources that exceed the free plan's limits) here.

    :param locationId: The location ID.
    :param is_uninstall: Whether the plan is being uninstalled or changed to free plan.
    """
    return


@celery_app.task(name="process_ghl_install_webhook_task")
def process_ghl_install_webhook_task(data: dict) -> None:
    """
    Handle an install event from a webhook (async).

    Location/Sub-account Type data: {
        "type": "INSTALL",
        "installType": "Location",
        "appId": "APP_ID",
        "locationId": "LOCATION_ID",
        "companyId": "COMPANY_ID",
        "userId": "USER_ID",
        "planId": "PLAN_ID",
        "trial": {
                "onTrial": true/false,
                "trialDuration": 10,
                "trialStartDate": "2024-07-23T23:54:51.264Z"
            }
        }

    Company Type data: {
        "type": "INSTALL",
        "installType": "Company",
        "appId": "APP_ID",
        "companyId": "COMPANY_ID",
        "planId": "PLAN_ID",
        "trial": {
            "onTrial": true/false,
            "trialDuration": 10,
            "trialStartDate": "2024-07-23T23:54:51.264Z"
        }
    """
    userId = None
    try:
        logger.info(f"[process_ghl_install_webhook_task] Install event data: {data}")
        if not data:
            logger.error(f"[process_ghl_install_webhook_task] No data provided")
            return

        installType = data.get("installType")
        locationId = data.get("locationId")
        userId = data.get("userId")

        time.sleep(5)
        if installType in ["Company", "Location"] and locationId and userId:
            ghl_user = GhlUser.objects.get(user_id=userId)
            if not ghl_user.is_active:
                ghl_user.is_active = True
                ghl_user.save()

            userPlan = UserPlanUtils.get_user_plan_by_location_id(locationId)
            if userPlan:
                userPlan.is_active = True
                userPlan.save()

            GhlService.setLocationInfoToDB(ghl_user, locationId)
            ghlLocation = GhlLocation.objects.get(location_id=locationId)

            Notifications.install_notification(ghlLocation)

            logger.info(
                f"[process_ghl_install_webhook_task] Install event handled for location: {locationId}"
            )
        else:
            logger.error(
                f"[process_ghl_install_webhook_task] Missing installType or locationId or userId in the install event data: {data}"
            )
        return "Install event handled"
    except GhlUser.DoesNotExist:
        logger.error(
            f"[process_ghl_install_webhook_task] GhlUser not found for userId: {userId}"
        )
    except CustomException as e:
        logger.error(f"[process_ghl_install_webhook_task] CustomException: {e}")
    except Exception as e:
        logger.error(f"[process_ghl_install_webhook_task] Exception: {e}")


@celery_app.task(name="process_ghl_uninstall_webhook_task")
def process_ghl_uninstall_webhook_task(data: dict) -> None:
    """
    Handle an uninstall event from a webhook (async).

    data: {
            "type": "UNINSTALL",
            "appId": "APP_ID",
            "locationId": "LOCATION_ID", #present only if app type is location
            "companyId": "COMPANY_ID", #present only if app type is agency
        }
    """
    try:
        logger.info(
            f"[process_ghl_uninstall_webhook_task] Uninstall event data: {data}"
        )
        if not data:
            logger.error(f"[process_ghl_uninstall_webhook_task] No data provided")
            return

        companyId = data.get("companyId")
        locationId = data.get("locationId")

        if companyId is not None:
            ghlUser = GhlUser.objects.get(company_id=companyId)
            ghlUser.is_active = False
            ghlUser.save()
            GhlLocation.objects.filter(ghl_user=ghlUser).update(is_active=False)
        elif locationId is not None:
            ghlLocation = GhlLocation.objects.get(location_id=locationId)
            ghlLocation.is_active = False
            ghlLocation.welcome_email_sent = False
            ghlLocation.save()

            user_plan = UserPlan.objects.filter(location=ghlLocation).first()
            if user_plan is not None:
                if (
                    user_plan.stripe_subscription_id
                    and user_plan.plan.provider == Plan.Provider.STRIPE
                ):
                    StripeUtils.cancel_stripe_plan(user_plan.stripe_subscription_id)

                freePlan = PlanUtils.get_free_plan()
                UserPlanUtils.update_location_plan(
                    location_id=locationId,
                    current_external_plan_id=user_plan.plan.external_plan_id,
                    new_external_plan_id=freePlan.external_plan_id,
                    provider=freePlan.provider,
                    stripe_customer_id=None,
                    stripe_subscription_id=None,
                    renew_date=None,
                    active=False,
                )
                __handleFreePlanSet(locationId, is_uninstall=True)

            Notifications.uninstall_notification(ghlLocation, user_plan)
        else:
            logger.info(
                f"[process_ghl_uninstall_webhook_task] Company and location are missing from the uninstall event data: {data}"
            )
        return "Uninstall event handled"
    except CustomException as e:
        logger.error(f"[process_ghl_uninstall_webhook_task] CustomException: {e}")
    except Exception as e:
        logger.error(f"[process_ghl_uninstall_webhook_task] Exception: {e}")


@celery_app.task(name="process_ghl_plan_change_webhook_task")
def process_ghl_plan_change_webhook_task(data: dict) -> None:
    """
    Handle a plan change event from a webhook (async).

    data: {
        "type": "PLAN_CHANGE",
        "appId": "APP_ID",
        "locationId": "LOCATION_ID",
        "companyId": "COMPANY_ID",
        "userId": "USER_ID",
        "currentPlanId":  "CURRENT_PLAN_ID",
        "newPlanId": "NEW_PLAN_ID"
    }
    """
    try:
        logger.info(
            f"[process_ghl_plan_change_webhook_task] Plan change event data: {data}"
        )
        if not data:
            logger.error(f"[process_ghl_plan_change_webhook_task] No data provided")
            return

        locationId = data.get("locationId")
        userId = data.get("userId")
        currentPlanId = data.get("currentPlanId")
        newPlanId = data.get("newPlanId")
        if locationId and userId and newPlanId:
            updatedUserPlan = UserPlanUtils.update_location_plan(
                locationId, currentPlanId, newPlanId, provider=Plan.Provider.GHL
            )
            if updatedUserPlan.plan.slug == "free":
                __handleFreePlanSet(locationId)

            Notifications.plan_change_notification(updatedUserPlan)
            logger.info(
                "Plan changed successfully to %s in %s",
                updatedUserPlan.plan.name,
                updatedUserPlan.location.name,
            )
        else:
            logger.error(
                f"[process_ghl_plan_change_webhook_task] Missing locationId or userId or newPlanId in the plan change event data: {data}"
            )

        return "Plan change event handled"

    except CustomException as e:
        logger.error(f"[process_ghl_plan_change_webhook_task] CustomException: {e}")
    except Exception as e:
        logger.error(f"[process_ghl_plan_change_webhook_task] Exception: {e}")
