import logging

from apps.plans.models import Plan, PlanFeature

logger = logging.getLogger(__name__)


class PlanFeatureUtils:
    """
    Helpers for reading a plan's features.

    These operate on a `Plan` instance. To resolve features for a GHL location,
    use the location-based helpers on `UserPlanUtils`, which look up the
    location's active `UserPlan` and delegate here.
    """

    def plan_has_feature(plan: Plan, key: str) -> bool:
        """
        Whether the given plan has the feature enabled.

        :param plan: The plan instance.
        :param key: The feature key (see `PlanFeatureKey`).
        :return: True if a PlanFeature row exists for the key and is enabled.
        """
        if not plan:
            return False
        feature = PlanFeature.objects.filter(plan=plan, key=key).first()
        return bool(feature and feature.is_enabled)

    def plan_feature_limit(plan: Plan, key: str) -> int | None:
        """
        The numeric limit for an enabled feature on the plan.

        :param plan: The plan instance.
        :param key: The feature key.
        :return: The limit, or None when the feature is unlimited / disabled / absent.
        """
        if not plan:
            return None
        feature = PlanFeature.objects.filter(plan=plan, key=key, is_enabled=True).first()
        return feature.limit if feature else None

    def get_plan_features_map(plan: Plan) -> dict:
        """
        A serialisable map of every feature configured on the plan.

        :param plan: The plan instance.
        :return: {feature_key: {"enabled": bool, "limit": int | None}}
        """
        if not plan:
            return {}
        return {
            feature.key: {"enabled": feature.is_enabled, "limit": feature.limit}
            for feature in plan.features.all()
        }
