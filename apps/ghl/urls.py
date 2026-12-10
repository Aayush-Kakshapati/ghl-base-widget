from django.urls import path

from .webhooks import webhookHandler

from .views import (
    landingPage,
    authorizeDhlHandler,
    authPage,
)

pageUrls = [
    path("", landingPage, name="/"),
    path("auth/page/", authPage, name="authPage"),
    path("authorize-handler/", authorizeDhlHandler),
]

webhookUrls = [
    path("webhook-handler/", webhookHandler),
]


urlpatterns = pageUrls + webhookUrls
