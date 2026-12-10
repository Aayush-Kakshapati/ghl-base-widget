import logging
from django.utils import timezone

from apps.ghl.models import GhlLocation
from apps.core.exceptions import CustomException
from apps.plans.models import Plan
from apps.plans.utils.plan_utils import PlanUtils
from apps.plans.utils.plan_feature_utils import PlanFeatureUtils
from apps.user_plan.models import UserPlan

logger = logging.getLogger(__name__)

class UserPlanUtils:

    def get_user_plan_by_location_id(location_id: str) -> UserPlan | None:
        """
        Get the user plan by the provided GHL Location ID.
        
        :param location_id: The GHL Location ID.

        :return: The user plan.
        """
        try:
            return UserPlan.objects.get(location__location_id=location_id)
        except UserPlan.DoesNotExist:
            return  None
        except Exception as e:
            return None

    def location_has_feature(location_id: str, key: str) -> bool:
        """
        Whether a GHL location has the given feature enabled.

        Resolution order: per-location override (UserPlanFeature) -> plan default.

        :param location_id: The GHL Location ID.
        :param key: The feature key (see `PlanFeatureKey`).
        :return: True only when the location has an active plan and the resolved
            feature is enabled.
        """
        user_plan = UserPlanUtils.get_user_plan_by_location_id(location_id)
        if not user_plan or not user_plan.is_active:
            return False
        override = user_plan.feature_overrides.filter(key=key).first()
        if override is not None:
            return override.is_enabled
        return PlanFeatureUtils.plan_has_feature(user_plan.plan, key)

    def location_feature_limit(location_id: str, key: str) -> int | None:
        """
        The numeric limit of an enabled feature for a GHL location.

        Resolution order: per-location override (UserPlanFeature) -> plan default.

        :param location_id: The GHL Location ID.
        :param key: The feature key.
        :return: The limit, or None when unlimited / disabled / no plan.
        """
        user_plan = UserPlanUtils.get_user_plan_by_location_id(location_id)
        if not user_plan or not user_plan.is_active:
            return None
        override = user_plan.feature_overrides.filter(key=key).first()
        if override is not None:
            return override.limit if override.is_enabled else None
        return PlanFeatureUtils.plan_feature_limit(user_plan.plan, key)

    def get_effective_features_map(user_plan) -> dict:
        """
        The effective feature map for a user plan: plan defaults with any
        per-location overrides applied on top.

        :param user_plan: The UserPlan instance.
        :return: {feature_key: {"enabled": bool, "limit": int | None}}
        """
        if not user_plan:
            return {}
        merged = PlanFeatureUtils.get_plan_features_map(user_plan.plan)
        for override in user_plan.feature_overrides.all():
            merged[override.key] = {
                "enabled": override.is_enabled,
                "limit": override.limit,
            }
        return merged

    def get_location_features_map(location_id: str) -> dict:
        """
        A serialisable map of every effective feature for a location (plan
        defaults merged with per-location overrides).

        :param location_id: The GHL Location ID.
        :return: {feature_key: {"enabled": bool, "limit": int | None}}
        """
        user_plan = UserPlanUtils.get_user_plan_by_location_id(location_id)
        if not user_plan:
            return {}
        return UserPlanUtils.get_effective_features_map(user_plan)

    def set_location_feature(
        location_id: str,
        key: str,
        is_enabled: bool = True,
        limit: int | None = None,
    ):
        """
        Create or update a per-location feature override, granting or revoking a
        feature for one specific location regardless of its plan default.

        :param location_id: The GHL Location ID.
        :param key: The feature key (see `PlanFeatureKey`).
        :param is_enabled: Whether the feature is enabled for this location.
        :param limit: Optional numeric cap (None = unlimited when enabled).
        :return: The UserPlanFeature override instance.
        """
        from apps.user_plan.models import UserPlanFeature

        user_plan = UserPlanUtils.get_user_plan_by_location_id(location_id)
        if not user_plan:
            raise CustomException(404, "User plan not found for location")
        override, _ = UserPlanFeature.objects.update_or_create(
            user_plan=user_plan,
            key=key,
            defaults={"is_enabled": is_enabled, "limit": limit},
        )
        return override

    def clear_location_feature(location_id: str, key: str) -> None:
        """
        Remove a per-location feature override so the location falls back to its
        plan default for that feature.

        :param location_id: The GHL Location ID.
        :param key: The feature key.
        """
        user_plan = UserPlanUtils.get_user_plan_by_location_id(location_id)
        if not user_plan:
            return
        user_plan.feature_overrides.filter(key=key).delete()

    def save_user_plan(
        location_id: str,
        plan,
        is_active: bool = True,
        renew_date=None,
        stripe_customer_id: str | None = None,
        stripe_subscription_id: str | None = None,
        sync_features: bool = True,
    ) -> UserPlan:
        """
        The single entry point for setting a location's plan.

        Creates or updates the location's `UserPlan` to the given plan and, by
        default, syncs the location's features to that plan. Use this for every
        subscription lifecycle event — install, upgrade, downgrade, renew, cancel —
        so plan state and feature state always move together.

        :param location_id: The GHL Location ID.
        :param plan: The `Plan` instance to set (already resolved by the caller).
        :param is_active: Whether the resulting user plan is active.
        :param renew_date: The next renewal date (None to clear, e.g. on free plan).
        :param stripe_customer_id: Stripe customer id, or None for non-Stripe plans.
        :param stripe_subscription_id: Stripe subscription id, or None for non-Stripe.
        :param sync_features: When True (default), materialise the plan's features
            onto the location (see `sync_features_to_plan`).
        :return: The saved `UserPlan`.
        """
        if not plan:
            raise CustomException(400, "A plan is required to save the user plan")
        try:
            location = GhlLocation.objects.get(location_id=location_id)
        except GhlLocation.DoesNotExist:
            raise CustomException(404, f"Location not found for location id: {location_id}")

        user_plan, _ = UserPlan.objects.update_or_create(
            location=location,
            defaults={
                'plan': plan,
                'is_active': is_active,
                'renew_date': renew_date,
                'stripe_customer_id': stripe_customer_id,
                'stripe_subscription_id': stripe_subscription_id,
            },
        )
        if sync_features:
            UserPlanUtils.sync_features_to_plan(user_plan)
        return user_plan

    def sync_features_to_plan(user_plan) -> None:
        """
        Materialise the plan's features onto the location as per-location overrides
        so the location's effective features match its plan.

        Runs on every plan save (subscribe / change / renew / cancel): each of the
        plan's `PlanFeature` rows is written as a `UserPlanFeature` for the location,
        and overrides for keys the plan no longer defines are removed. Apply any
        manual per-location grants (`set_location_feature`) AFTER the plan is saved;
        they persist until the next plan save re-syncs them.

        :param user_plan: The `UserPlan` whose features should be synced.
        """
        from apps.user_plan.models import UserPlanFeature

        plan_features = {pf.key: pf for pf in user_plan.plan.features.all()}
        for key, plan_feature in plan_features.items():
            UserPlanFeature.objects.update_or_create(
                user_plan=user_plan,
                key=key,
                defaults={"is_enabled": plan_feature.is_enabled, "limit": plan_feature.limit},
            )
        # Drop overrides for features the current plan no longer defines.
        stale = user_plan.feature_overrides.all()
        if plan_features:
            stale = stale.exclude(key__in=list(plan_features.keys()))
        stale.delete()

    def create_plan(location_id: str, external_plan_id: str | None = None, provider: str = Plan.Provider.GHL) -> UserPlan:
        """
        Create the user plan by provider and external plan ID.

        If the external plan ID is not provided, or no matching plan is found,
        the free plan is used as the default. Delegates the write to
        `save_user_plan`, so the location's features are synced to the plan.

        :param location_id: The GHL Location ID.
        :param external_plan_id: The external plan ID for the provider. If None or
            not found, the free plan is used.
        :param provider: The provider name, defaults to GHL.

        :return: The user plan.
        """
        try:
            plan = None
            if external_plan_id:
                # Resolve the requested plan; fall back to free if it is unknown.
                plan = Plan.objects.filter(
                    external_plan_id=external_plan_id, provider=provider
                ).first()
                if not plan:
                    logger.warning(
                        f"[create_plan] Plan {external_plan_id} not found for location "
                        f"{location_id}; defaulting to free plan."
                    )

            if not plan:
                plan = PlanUtils.get_free_plan()
            if not plan:
                raise CustomException(404, "No plan found and no free plan is configured")

            return UserPlanUtils.save_user_plan(
                location_id=location_id,
                plan=plan,
                is_active=plan.is_active,
                renew_date=UserPlanUtils._get_date_after_a_month(),
            )
        except CustomException:
            raise
        except Exception as e:
            logger.error(f"[create_plan] Exception: {e}")
            raise
        
    def update_location_plan(
        location_id: str, 
        current_external_plan_id: str,  
        new_external_plan_id: str, 
        active: bool = True, 
        provider: str = Plan.Provider.GHL,
        stripe_customer_id: str | None = None,
        stripe_subscription_id: str | None = None,
        renew_date = None,
    ) -> UserPlan:
        """
        Update the location plan by the provided GHL location.

        :param location_id: The GHL location ID.
        :param new_external_plan_id: The external plan ID to be updated.
        :param provider: The provider name, defaults to GHL.
        :param active: The active status.

        :return: The user plan
        """
        try:
            isGhlProvider = provider == Plan.Provider.GHL
            oldPlan = PlanUtils.get_plan_by_external_id(current_external_plan_id) if current_external_plan_id else None
            if current_external_plan_id and not oldPlan:
                raise CustomException(404, f"Current plan not found for plan id: {current_external_plan_id} and location id: {location_id}")
            
            newPlan = PlanUtils.get_plan_by_external_id(new_external_plan_id)
            if new_external_plan_id and not newPlan:
                raise CustomException(404, f"New plan not found for plan id: {new_external_plan_id} and location id: {location_id}")

            renewDate = UserPlanUtils._get_date_after_a_month() if isGhlProvider else renew_date
            stripeCustomerId = None if isGhlProvider else stripe_customer_id
            stripeSubscriptionId = None if isGhlProvider else stripe_subscription_id

            return UserPlanUtils.save_user_plan(
                location_id=location_id,
                plan=newPlan,
                is_active=active,
                renew_date=renewDate,
                stripe_customer_id=stripeCustomerId,
                stripe_subscription_id=stripeSubscriptionId,
            )
        except CustomException:
            raise
        except GhlLocation.DoesNotExist:
            raise CustomException(404, f"Location not found for location id: {location_id}")
        except Plan.DoesNotExist:
            raise CustomException(404, f"Plan not found for plan id: {new_external_plan_id} and location id: {location_id}")
        except Exception as e:
            logger.error(f"[update_location_plan] Exception: {e}")
            raise
        
    
    def _get_date_after_a_month(date: timezone.datetime = None) -> timezone.datetime:
        """
        Get the date after a month.
        If the date is not provided, then use the current date.

        :param date: The date.

        :return: The date after a month.
        """
        if not date:
            date = timezone.now()

        year = date.year
        month = date.month
        day = date.day

        # Handle the year and month increment
        if month == 12:
            next_month = 1
            next_year = year + 1
        else:
            next_month = month + 1
            next_year = year

        # Calculate the number of days in the next month
        days_in_next_month = 30
        if next_month in [1, 3, 5, 7, 8, 10, 12]:
            days_in_next_month = 31
        elif next_month == 2:
            # Check for leap year
            if (next_year % 4 == 0 and next_year % 100 != 0) or (next_year % 400 == 0):
                days_in_next_month = 29
            else:
                days_in_next_month = 28

        # Ensure the day is valid for the next month
        next_day = min(day, days_in_next_month)

        # Create the next date
        next_date = timezone.datetime(next_year, next_month, next_day)

        # Make the datetime object timezone-aware
        next_date = timezone.make_aware(next_date)

        return next_date
