from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import UserPlanViewSet


router = DefaultRouter()
router.register(r"", UserPlanViewSet, basename="user-plan")

urlpatterns = [
    path("", include(router.urls)),
]
    