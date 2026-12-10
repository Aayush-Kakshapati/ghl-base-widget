from django.contrib import admin

from apps.plans.models import Plan
from apps.user_plan.models import UserPlan

from .models import GhlUser, GhlLocation

class GhlLocationAdmin(admin.ModelAdmin):
    list_display = ('location_id','name',  'email', 'phone', 'ghl_user', 'is_active', "created_at")
    search_fields = ('name','location_id')
admin.site.register(GhlLocation, GhlLocationAdmin)


class GhlLocationInline(admin.TabularInline):
    model = GhlLocation
    extra = 0
    fields = ('location_id', 'name', 'email', 'phone', 'country', 'is_active', 'created_at')
    readonly_fields = ('location_id', 'name', 'email', 'phone', 'country', 'created_at')
    can_delete = False
    show_change_link = True

class GhlUserAdmin(admin.ModelAdmin):
    inlines = [GhlLocationInline]
    list_display = ('user_id', 'user_type', 'company_id', 'get_location_name', 'get_plan_name','is_active', 'token_refreshed_at', "expires_in_dt", "created_at" )
    search_fields = ('location_id', 'user_id', 'company_id', 'plan_id')
    list_filter = ('created_at',)

    def get_location_name(self, obj):
        locations = GhlLocation.objects.filter(ghl_user=obj)
        if locations.count() > 1:
            return f"{locations.count()} locations"
        else:
            location = locations.first()
            return location.name if location else "-"
    get_location_name.short_description = "Location(s)"

    def get_plan_name(self, obj):
        plan = None
        if obj.plan_id:
            plan = Plan.objects.filter(external_plan_id=obj.plan_id).first()
        return plan if plan else "-"
    get_plan_name.short_description = "Plan"


admin.site.register(GhlUser, GhlUserAdmin)





