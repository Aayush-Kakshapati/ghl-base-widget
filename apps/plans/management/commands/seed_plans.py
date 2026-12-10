from django.core.management.base import BaseCommand
from apps.plans.models import Plan, PlanFeature
from apps.plans.constants import PlanFeatureKey, SubscriptionType


# Shared display metadata for each feature key (label + description shown on the
# plans page). Per-plan rows below only set is_enabled / limit.
FEATURE_META = {
    PlanFeatureKey.PREMIUM_SUPPORT: {
        "label": "Premium Support",
        "description": "Priority email and chat support.",
    },
    PlanFeatureKey.ADVANCED_ANALYTICS: {
        "label": "Advanced Analytics",
        "description": "In-depth reports and dashboards.",
    },
    PlanFeatureKey.API_ACCESS: {
        "label": "API Access",
        "description": "Programmatic access via the API (monthly request cap).",
    },
}


class Command(BaseCommand):
    help = "Create sample Plans and their PlanFeatures"

    def handle(self, *args, **kwargs):
        # Sample tiers demonstrating the plan model:
        #   - subscription_type: `none` for free, monthly/yearly for paid
        #   - a feature can be off / on            (is_enabled)
        #   - an on feature can be capped or not   (limit: int | None = unlimited)
        # Each `features` entry is {feature_key: {"is_enabled": bool, "limit": int | None}}.
        ghl_plans = [
            {
                "name": "Free",
                "provider": Plan.Provider.GHL,
                "external_plan_id": "6973435bc39af8187acbda1b",
                "price": 0,
                "subscription_type": SubscriptionType.NONE,
                "features": {
                    PlanFeatureKey.PREMIUM_SUPPORT: {"is_enabled": False},
                    PlanFeatureKey.ADVANCED_ANALYTICS: {"is_enabled": False},
                    PlanFeatureKey.API_ACCESS: {"is_enabled": True, "limit": 1000},
                },
            },
            {
                "name": "Basic",
                "provider": Plan.Provider.GHL,
                "external_plan_id": "697345589a83808efa1ca7e9",
                "price": 10,
                "subscription_type": SubscriptionType.MONTHLY,
                "features": {
                    PlanFeatureKey.PREMIUM_SUPPORT: {"is_enabled": True},
                    PlanFeatureKey.ADVANCED_ANALYTICS: {"is_enabled": False},
                    PlanFeatureKey.API_ACCESS: {"is_enabled": True, "limit": 10000},
                },
            },
            {
                "name": "Pro",
                "provider": Plan.Provider.GHL,
                # Replace with the real GHL plan id for this tier.
                "external_plan_id": "pro-ghl-plan-id",
                "price": 30,
                "subscription_type": SubscriptionType.MONTHLY,
                "features": {
                    PlanFeatureKey.PREMIUM_SUPPORT: {"is_enabled": True},
                    PlanFeatureKey.ADVANCED_ANALYTICS: {"is_enabled": True},
                    # limit=None -> enabled and unlimited
                    PlanFeatureKey.API_ACCESS: {"is_enabled": True, "limit": None},
                },
            },
        ]
        stripe_plans = []

        plans = ghl_plans + stripe_plans

        for plan in plans:
            features = plan.pop("features", {})
            plan_obj, _ = Plan.objects.update_or_create(
                name=plan["name"],
                provider=plan["provider"],
                defaults=plan,
            )
            for key, cfg in features.items():
                meta = FEATURE_META.get(key, {})
                PlanFeature.objects.update_or_create(
                    plan=plan_obj,
                    key=key,
                    defaults={
                        "label": meta.get("label", ""),
                        "description": meta.get("description", ""),
                        "is_enabled": cfg.get("is_enabled", True),
                        "limit": cfg.get("limit"),
                    },
                )

        return "Successfully created or updated Plans"
