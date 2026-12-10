from django.urls import path, include


urlpatterns = [
    path("ghl/", include("apps.ghl.api.urls")),
    path("plans/", include("apps.plans.api.urls")),
    path("user-plan/", include("apps.user_plan.api.urls")),
    path("google-review/", include("apps.google_review.api.urls"))
]
