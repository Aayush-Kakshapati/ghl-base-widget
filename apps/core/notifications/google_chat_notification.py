import requests
import logging
from django.conf import settings

logger = logging.getLogger(__name__)


class GoogleChatNotification:
    def __init__(self, type: str, data={}):
        self.webhook_url = settings.GOOGLE_CHAT_SPACE_WEBHOOK_URL
        self.image_url = "https://msgsndr-private.storage.googleapis.com/marketplace/apps/693be70c3fa7f464b9fe1a32/da1fabb3-c80a-43c8-824d-da14b6dc7c87.png"
        self.type = type
        self.data = data

    def __prepare_title(self):
        if self.type == "install":
            self.title = "New Installation ✅"
        elif self.type == "uninstall":
            self.title = "Uninstallation ❌"
        elif self.type == "plan_change":
            self.title = "Plan Change 🔄"
        else:
            self.title = "Notification"

    def __prepare_description(self):
        self.description = (
            f"<b>Location:</b> {self.data.get('location')}<br>"
            f"<b>Email:</b> {self.data.get('email', 'N/A')}<br>"
            f"<b>Phone:</b> {self.data.get('phone', 'N/A')}<br>"
        )
        if self.data.get("plan"):
            self.description += (
                f"<b>Plan:</b> {self.data.get('plan')} - ${self.data.get('price')}<br>"
            )
        self.description += f"<b>Date:</b> {self.data.get('date')}"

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
            self.__prepare_title()
            self.__prepare_description()

            # Webhook URL for Google Chat
            headers = {
                "Content-Type": "application/json",
                "Cookie": "COMPASS=dynamite-integration=CgAQzOv0swYaTQAJa4lX_NdV4rJipW13CpN-nupLL5tiiJr6ktAQUNZQBlKZ4VNt9i1g2ECtr5YoIufu8PKJDTCJIxHmYRF55M2ofYiHDH_6Q4W9dHk0MAE",
            }
            # Constructing the data payload
            data = {
                "cards": [
                    {
                        "header": {
                            "title": self.title,
                            "subtitle": f"{settings.APP_NAME} {'(DEV)' if settings.DEBUG else ''}",
                            "imageUrl": self.image_url,
                            "imageStyle": "IMAGE",
                        },
                        "sections": [
                            {
                                "widgets": [
                                    {"textParagraph": {"text": self.description}},
                                    {
                                        "buttons": [
                                            # {
                                            #     "textButton": {
                                            #         "text": "View Store",
                                            #         "onClick": {
                                            #             "openLink": {
                                            #                 "url": url
                                            #             }
                                            #         }
                                            #     }
                                            # }
                                        ]
                                    },
                                ]
                            }
                        ],
                    }
                ]
            }
            response = requests.post(self.webhook_url, headers=headers, json=data)
            response.raise_for_status()  # Raise an exception for HTTP errors
        except requests.exceptions.RequestException as e:
            logger.error(
                "[GoogleChatNotification] Error occurred while sending notification to Google Chat: %s",
                e,
            )
        except Exception as e:
            logger.error("[GoogleChatNotification] Error occurred: %s", e)
