from django.contrib import admin

from apps.user_plan.models import UserPlan, UserPlanFeature


class UserPlanFeatureInline(admin.TabularInline):
    model = UserPlanFeature
    extra = 1
    fields = ("key", "is_enabled", "limit")


class UserPlanAdmin(admin.ModelAdmin):
    list_display = ("plan", "location", "renew_date", "created_at", "updated_at")
    list_filter = ("plan__name", "created_at", "renew_date",)
    search_fields = ('location__name', 'location__location_id')
    inlines = [UserPlanFeatureInline]


class UserPlanFeatureAdmin(admin.ModelAdmin):
    list_display = ("user_plan", "key", "is_enabled", "limit")
    list_filter = ("is_enabled", "key")
    search_fields = (
        "user_plan__location__name",
        "user_plan__location__location_id",
        "key",
    )


admin.site.register(UserPlan, UserPlanAdmin)
admin.site.register(UserPlanFeature, UserPlanFeatureAdmin)
