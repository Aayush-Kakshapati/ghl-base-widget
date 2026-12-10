from django.core.exceptions import ValidationError
from django.db import models
from django.utils.translation import gettext_lazy as _
from apps.core.models import ExtraFieldsModelsMixin
from apps.plans.constants import PlanFeatureKey, SubscriptionType

class Plan(ExtraFieldsModelsMixin, models.Model):
    class Provider(models.TextChoices):
        GHL = "GHL", _("GoHighLevel")
        STRIPE = "STRIPE", _("Stripe")

    name = models.CharField(
        verbose_name=_("Subscription Plan Name"),
        max_length=50,
        blank=False,
        null=False,
        error_messages={"blank": "Please Provide plan name"},
    )
    slug = models.SlugField(
        verbose_name=_("Subscription Plan Slug"),
        max_length=50,
        blank=True,
        null=True,
        unique=True,
        help_text=_("This field is automatically generated and should not be modified manually."),
    )
    provider = models.CharField(
        max_length=20,
        choices=Provider.choices,
        default=Provider.GHL,
        db_index=True,
    )
    external_plan_id = models.CharField(
        _("External Plan ID"), max_length=100, null=True, blank=True, db_index=True
    )
    price = models.DecimalField(
        _("Plan subscription Price Amount"), max_digits=10, decimal_places=2
    )
    subscription_type = models.CharField(
        _("Subscription Type"),
        max_length=10,
        choices=SubscriptionType.choices,
        default=SubscriptionType.NONE,
        help_text=_("Billing interval. `none` for the free plan; paid plans require monthly or yearly."),
    )

    @property
    def is_free(self) -> bool:
        return self.slug == "free" or self.price == 0

    def clean(self):
        # None for the free plan, required (monthly/yearly) for paid plans.
        if self.is_free:
            if self.subscription_type != SubscriptionType.NONE:
                raise ValidationError(
                    {"subscription_type": _("The free plan must have subscription type 'none'.")}
                )
        else:
            if self.subscription_type == SubscriptionType.NONE:
                raise ValidationError(
                    {"subscription_type": _("Paid plans require a monthly or yearly subscription type.")}
                )

    def __str__(self) -> str:
        return f"{self.name} plan | {self.provider}"

    class Meta:
        ordering = ["-created_at"]
        verbose_name = _("Plan")
        constraints = [
            models.UniqueConstraint(
                fields=["provider", "external_plan_id"], name="uniq_provider_external_plan_id",
                condition=models.Q(external_plan_id__isnull=False)
            ),
            models.UniqueConstraint(
                fields=["name", "provider"], name="uniq_name_provider",
                condition=models.Q(name__isnull=False)
            ),
        ]


class PlanFeature(ExtraFieldsModelsMixin, models.Model):
    """
    A single toggleable feature belonging to a plan.

    Because every `UserPlan` is attached to a GHL location, a location's feature
    access is resolved as: location -> user_plan -> plan -> plan features.
    Toggle a feature for a plan by adding/editing a row here (inline on the Plan
    admin). `is_enabled` is the on/off switch; `limit` optionally caps a numeric
    feature (None = unlimited when enabled).
    """

    plan = models.ForeignKey(
        Plan,
        on_delete=models.CASCADE,
        related_name="features",
        verbose_name=_("Plan"),
    )
    key = models.CharField(
        _("Feature Key"),
        max_length=100,
        choices=PlanFeatureKey.choices,
        help_text=_("A well-known key from PlanFeatureKey, or a custom feature key."),
    )
    label = models.CharField(
        _("Label"),
        max_length=150,
        blank=True,
        help_text=_("Display name shown to users. Falls back to the feature key's label when blank."),
    )
    description = models.CharField(
        _("Description"),
        max_length=255,
        blank=True,
        help_text=_("Short description shown next to the feature on the plans page."),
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

    @property
    def display_label(self) -> str:
        """Human-friendly name: explicit label, else the key's choice label, else the key."""
        if self.label:
            return self.label
        return dict(PlanFeatureKey.choices).get(self.key) or self.key.replace("_", " ").title()

    def to_service(self) -> dict:
        """Serialise this feature for the plans page (title/description/value/status)."""
        value = str(self.limit) if (self.is_enabled and self.limit is not None) else None
        return {
            "key": self.key,
            "title": self.display_label,
            "description": self.description or None,
            "value": value,
            "status": self.is_enabled,
        }

    def __str__(self) -> str:
        state = "on" if self.is_enabled else "off"
        return f"{self.plan.name} · {self.key} ({state})"

    class Meta:
        ordering = ["plan", "key"]
        verbose_name = _("Plan Feature")
        verbose_name_plural = _("Plan Features")
        constraints = [
            models.UniqueConstraint(fields=["plan", "key"], name="uniq_plan_feature_key"),
        ]
        indexes = [
            models.Index(fields=["plan", "key"]),
        ]