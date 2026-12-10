from django.contrib import admin
from apps.plans.models import Plan, PlanFeature


class PlanFeatureInline(admin.TabularInline):
    model = PlanFeature
    extra = 1
    fields = ("key", "label", "description", "is_enabled", "limit")


class PlanAdmin(admin.ModelAdmin):
    list_display = ("name", "provider", "subscription_type", "external_plan_id", "price", "is_active")
    list_filter = ("provider", "subscription_type", "is_active")
    inlines = [PlanFeatureInline]


class PlanFeatureAdmin(admin.ModelAdmin):
    list_display = ("plan", "key", "label", "is_enabled", "limit")
    list_filter = ("is_enabled", "key", "plan")
    search_fields = ("plan__name", "key", "label")


admin.site.register(Plan, PlanAdmin)
admin.site.register(PlanFeature, PlanFeatureAdmin)
