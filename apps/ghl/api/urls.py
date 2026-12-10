from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    SsoHandlerViewSet,
    ContactFormViewSet,
)


router = DefaultRouter()
router.register(r"sso", SsoHandlerViewSet, basename="sso")
router.register(r"contact-form", ContactFormViewSet, basename="contact-form")


urlpatterns = [
    path("", include(router.urls)),
]
    