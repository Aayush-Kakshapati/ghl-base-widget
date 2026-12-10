from django.contrib import admin

from .models import (
    GooglePlace,
    Review,
    WidgetSetting,
)

# Register your models here.


@admin.register(WidgetSetting)
class WidgetSettingAdmin(admin.ModelAdmin):
    list_display = (
        "location",
        "display_type",
        "created_at",
        "updated_at",
    )


@admin.register(GooglePlace)
class PlaceAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "location",
        "rating",
        "rating_count",
        "phone_number",
        "category",
        "place_id",
        "is_active",
        "created_at",
    )
    list_filter = (
        "rating",
        "is_active",
    )
    search_fields = (
        "title",
        "address",
        "place_id",
        "phone_number",
    )


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = (
        "google_place",
        "rating",
        "show_review",
        "date",
        "created_at",
    )
    list_filter = (
        "rating",
        "show_review",
        "created_at",
    )
    search_fields = ("id", "google_place__title",)
