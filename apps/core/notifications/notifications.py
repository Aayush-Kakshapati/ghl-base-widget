import logging

from datetime import datetime, timezone
from apps.core.notifications.ghl_webhook_notification import GhlWebhookNotification
from apps.core.notifications.google_chat_notification import GoogleChatNotification
from apps.ghl.models import GhlLocation
from apps.user_plan.models import UserPlan

logger = logging.getLogger(__name__)

class Notifications:
    @staticmethod
    def install_notification(location: GhlLocation):
        try:
            if not location or not location.name:
                raise ValueError("Location or Location name not found")
            
            date = location.created_at.strftime("%Y-%m-%d %H:%M:%S")
            data = {
                "location": location.name,
                "email": location.email,
                "phone": location.phone,
                "date": f"{date}",
            }
            user_plan = UserPlan.objects.filter(location=location).first()
            if user_plan:
                data["plan"] = user_plan.plan.name
                data["price"] = f"{user_plan.plan.price}"
                
            GoogleChatNotification(type='install', data=data).send()
            GhlWebhookNotification(type='install', data=data).send()
        except Exception as e:
            logger.error(f"[install_notification] Error: {e}")

    @staticmethod
    def uninstall_notification(location: GhlLocation, user_plan: UserPlan | None):
        try:
            if not location or not location.name:
                raise ValueError("Location or Location name not found")
            
            date= datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
            data= {
                "location": location.name,
                "email": location.email,
                "phone": location.phone,
                "date": f"{date}",
            }
            if user_plan:
                data["plan"] = user_plan.plan.name
                data["price"] = f"{user_plan.plan.price}"

            GoogleChatNotification(type='uninstall', data=data).send()
            GhlWebhookNotification(type='uninstall', data=data).send()
        except Exception as e:
            logger.error(f"[uninstall_notification] Error: {e}")

    @staticmethod
    def plan_change_notification(user_plan: UserPlan):
        try:
            if not user_plan or not user_plan.location.name:
                raise ValueError("UserPlan or Location name not found")
            
            date = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
            data= {
                "location": user_plan.location.name,
                "email": user_plan.location.email,
                "phone": user_plan.location.phone,
                "plan": user_plan.plan.name,
                "price": f"{user_plan.plan.price}",
                "date": f"{date}",
            }
            GoogleChatNotification(type='plan_change', data=data).send()
            GhlWebhookNotification(type='plan_change', data=data).send()
        except Exception as e:
            logger.error(f"[plan_change_notification] Error: {e}")