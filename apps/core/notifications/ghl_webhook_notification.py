import logging
from django.conf import settings
import requests


logger = logging.getLogger(__name__)
class GhlWebhookNotification:
    """
    This class represents a GHL webhook notification.
    It is used to send notification to GoHighLevel (GHL) webhook URL.
    """

    def __init__(self, type:str, data={}):
        self.webhook_url = settings.GHL_WEBHOOK_URL
        self.type = type
        self.data = data

    def __validate_data(self):
        if settings.DEBUG:
            raise ValueError("Debug mode is enabled. Notification will not be sent.")
        if not self.webhook_url:
            raise ValueError("Google Chat Webhook URL not found")
        if not self.data:
            raise ValueError("Data is required")
        
    def send(self):
        try:
            self.__validate_data()
            payload = {
                "app_name": settings.APP_NAME,
                "platform": "GoHighLevel",
                "type": self.type,
                **self.data,
            }
            response = requests.post(self.webhook_url, json=payload)
            response.raise_for_status()  # Raise an exception for HTTP errors
        except requests.exceptions.RequestException as e:
            logger.error("[GhlWebhookNotification] Error occurred while sending notification to GHL Webhook: %s", e)
        except Exception as e:
            logger.error(f"[GhlWebhookNotification] Error processing notification: {e}")