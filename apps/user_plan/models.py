from django.db import models
from django.utils.translation import gettext_lazy as _
from apps.core.models import ExtraFieldsModelsMixin
from apps.ghl.models import GhlLocation
from apps.plans.models import Plan
from apps.plans.constants import PlanFeatureKey

class UserPlan(ExtraFieldsModelsMixin, models.Model):
    plan = models.ForeignKey(
        Plan, 
        on_delete=models.CASCADE,
        verbose_name=_("Subscription Plan"),
    )
    location = models.ForeignKey(
        GhlLocation, 
        on_delete=models.CASCADE,
        verbose_name=_("Location"),
    )
    renew_date = models.DateTimeField(
        _("Renew Date"),
        blank=True,
        null=True,
    )
    stripe_customer_id = models.CharField(
        _("Stripe Customer ID"),
        max_length=100,
        null=True,
        blank=True,
        db_index=True,
    )
    stripe_subscription_id = models.CharField(
        _("Stripe Subscription ID"),
        max_length=100,
        null=True,
        blank=True,
        db_index=True,
    )


    def __str__(self) -> str:
        return f"Location: {self.location} | Plan: {self.plan}"

    class Meta:
        ordering = ["-created_at"]
        verbose_name = _("User Plan")
        verbose_name_plural = _("User Plans")


class UserPlanFeature(ExtraFieldsModelsMixin, models.Model):
    """
    A per-location override of a plan feature.

    `PlanFeature` sets the default for every location on a plan; a row here
    overrides that default for one specific location (user). This is how you grant
    or revoke a feature for certain locations only without affecting everyone else
    on the same plan.

    Feature resolution for a location is: this override (if present) -> plan default.
    Because a `UserPlan` row is stable per location (only its `plan` FK changes on
    upgrade/downgrade), an override persists across plan changes.
    """

    user_plan = models.ForeignKey(
        UserPlan,
        on_delete=models.CASCADE,
        related_name="feature_overrides",
        verbose_name=_("User Plan"),
    )
    key = models.CharField(
        _("Feature Key"),
        max_length=100,
        choices=PlanFeatureKey.choices,
        help_text=_("A well-known key from PlanFeatureKey, or a custom feature key."),
    )
    is_enabled = models.BooleanField(
        _("Is Enabled"),
        default=True,
    )
    limit = models.IntegerField(
        _("Limit"),
        null=True,
        blank=True,
        help_text=_("Optional numeric cap for the feature. None = unlimited when enabled."),
    )

    def __str__(self) -> str:
        state = "on" if self.is_enabled else "off"
        return f"{self.user_plan.location} · {self.key} ({state})"

    class Meta:
        ordering = ["user_plan", "key"]
        verbose_name = _("User Plan Feature Override")
        verbose_name_plural = _("User Plan Feature Overrides")
        constraints = [
            models.UniqueConstraint(
                fields=["user_plan", "key"], name="uniq_user_plan_feature_key"
            ),
        ]
        indexes = [
            models.Index(fields=["user_plan", "key"]),
        ]