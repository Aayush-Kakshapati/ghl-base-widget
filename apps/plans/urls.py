from django.urls import path

from .views import get_plans, payment_callback
from .webhook import stripe_webhook_handler

pageUrls = [
    path(
        "payments/callback/<str:type>/<str:sts>/<str:session_id>",
        payment_callback,
        name="payments_callback",
    ),
]

webhookUrls = [
    path("webhook/stripe/handler/", stripe_webhook_handler, name="stripe_webhook_handler"),
]

apiUrls = [
    path("list/", get_plans, name="get_plans"),
]

urlpatterns = pageUrls + apiUrls + webhookUrls