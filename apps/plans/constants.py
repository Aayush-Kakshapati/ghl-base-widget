from django.db import models
from django.utils.translation import gettext_lazy as _


class SubscriptionType(models.TextChoices):
    """
    Billing interval for a plan. `NONE` is used for the free plan; paid plans
    must use `MONTHLY` or `YEARLY`.
    """

    NONE = "none", _("None")
    MONTHLY = "monthly", _("Monthly")
    YEARLY = "yearly", _("Yearly")


class PlanFeatureKey(models.TextChoices):
    """
    Canonical list of feature keys that a plan can toggle.

    Add your project's features here. The value (left side) is what gets stored
    on `PlanFeature.key` and checked in code / exposed to the frontend, e.g.:

        PlanFeatureUtils.plan_has_feature(plan, PlanFeatureKey.PREMIUM_SUPPORT)

    Keys are intentionally open-ended — `PlanFeature.key` is a plain CharField, so
    a project can add feature rows without editing this enum. This enum simply
    documents the well-known keys and powers admin dropdowns.
    """

    PREMIUM_SUPPORT = "premium_support", _("Premium Support")
    ADVANCED_ANALYTICS = "advanced_analytics", _("Advanced Analytics")
    API_ACCESS = "api_access", _("API Access")
