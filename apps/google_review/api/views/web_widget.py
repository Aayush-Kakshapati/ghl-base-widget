from uuid import UUID

from django.db import transaction
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ghl.models import GhlLocation
from apps.google_review.models import GooglePlace, WidgetSetting
from apps.google_review.services.widget_cache import (
    get_cache_generation,
    get_widget_data,
    set_widget_data,
)

from ..serializers import (
    ResponseGooglePlaceSerializer,
    ReviewSerializer,
    WidgetSettingSerializer,
)


class WidgetSettingView(APIView):
    def get(self, request):
        location_id = request.query_params.get("location_id")
        if not location_id:
            return Response(
                {"error": "location id parameter is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            location = GhlLocation.objects.get(location_id=location_id)
        except GhlLocation.DoesNotExist:
            return Response(
                {"error": f"No GHL location found for location_id={location_id!r}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        display_type = request.query_params.get("display_type")
        if display_type and display_type not in WidgetSetting.DisplayType.values:
            return Response(
                {"error": "Invalid display_type"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if display_type:
            setting = WidgetSetting.objects.filter(
                location=location,
                display_type=display_type,
            ).first()
            if setting is None:
                setting = WidgetSetting(
                    location=location,
                    display_type=display_type,
                )
        else:
            setting = (
                WidgetSetting.objects.filter(
                    location=location,
                    display_type=WidgetSetting.DisplayType.CAROUSEL,
                ).first()
                or WidgetSetting.objects.filter(location=location)
                .order_by("display_type")
                .first()
                or WidgetSetting(location=location)
            )

        serializer = WidgetSettingSerializer(setting)
        data = serializer.data
        if setting._state.adding:
            data["id"] = None
        return Response(data)

    def patch(self, request):
        location_id = request.data.get("location_id")
        if not location_id:
            return Response(
                {"error": "location id is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            location = GhlLocation.objects.get(location_id=location_id)
        except GhlLocation.DoesNotExist:
            return Response(
                {"error": f"No GHL location found for location_id={location_id!r}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        display_type = (
            request.data.get("display_type") or WidgetSetting.DisplayType.CAROUSEL
        )

        if display_type not in WidgetSetting.DisplayType.values:
            return Response(
                {"error": "Invalid display type"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        update_only = request.data.get("update_only") is True
        if update_only:
            try:
                widget_setting_id = UUID(str(request.data.get("widget_setting_id")))
            except (TypeError, ValueError, AttributeError):
                return Response(
                    {"error": "A valid widget setting is required"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            setting = WidgetSetting.objects.filter(
                id=widget_setting_id,
                location=location,
                display_type=display_type,
            ).first()
            if setting is None:
                return Response(
                    {
                        "error": ("Configuration for this widget was not found. "),
                        "code": "widget_configuration_not_found",
                    },
                    status=status.HTTP_404_NOT_FOUND,
                )
        else:
            setting, _ = WidgetSetting.objects.get_or_create(
                location=location,
                display_type=display_type,
            )

        serializer_data = {
            key: value
            for key, value in request.data.items()
            if key not in {"update_only", "widget_setting_id"}
        }

        serializer = WidgetSettingSerializer(
            setting,
            data=serializer_data,
            partial=True,
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request):
        location_id = request.data.get("location_id") or request.query_params.get(
            "location_id"
        )
        display_type = request.data.get("display_type") or request.query_params.get(
            "display_type"
        )
        if not location_id or not display_type:
            return Response(
                {"error": "location_id and display_type are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            location = (
                GhlLocation.objects.select_for_update()
                .filter(
                    location_id=location_id,
                )
                .first()
            )
            settings_for_location = WidgetSetting.objects.filter(location=location)
            setting_to_delete = settings_for_location.filter(
                display_type=display_type,
            )
            if setting_to_delete.exists() and settings_for_location.count() <= 1:
                return Response(
                    {"error": "At least one widget layout must remain active."},
                    status=status.HTTP_409_CONFLICT,
                )

            deleted_count, _ = setting_to_delete.delete()
        return Response({"deleted": deleted_count > 0}, status=status.HTTP_200_OK)


class InstallationView(APIView):
    def get(self, request):
        location_id = request.query_params.get("location_id")
        widget_setting_id = request.query_params.get("widget_setting_id")
        display_type = request.query_params.get("display_type")

        if not location_id:
            return Response(
                {
                    "error": "Location is required",
                    "code": "missing_identifiers",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if widget_setting_id:
            try:
                widget_setting_id = UUID(widget_setting_id)
            except ValueError:
                return self._setting_not_found()
        elif display_type and display_type not in WidgetSetting.DisplayType.values:
            return self._setting_not_found()

        # Answered before the cache so it can never return widget data.
        if request.query_params.get("available_display_types") == "1":
            location = GhlLocation.objects.filter(location_id=location_id).first()
            if location is None:
                return self._invalid_location()
            return Response(
                {
                    "available_display_types": list(
                        WidgetSetting.objects.filter(location=location)
                        .order_by("display_type")
                        .values_list("display_type", flat=True)
                    )
                }
            )

        # One cache entry per requested layout.
        if widget_setting_id:
            variant = f"setting:{widget_setting_id}"
        else:
            variant = f"type:{display_type or 'default'}"

        generation = get_cache_generation(location_id)
        cached_data = get_widget_data(
            location_id,
            generation,
            variant,
            nocache=bool(request.query_params.get("nocache")),
        )
        if cached_data is not None:
            return Response(cached_data, status=status.HTTP_200_OK)

        location = GhlLocation.objects.filter(location_id=location_id).first()
        if location is None:
            return self._invalid_location()

        setting = self._find_setting(location, widget_setting_id, display_type)
        if setting is None:
            return self._setting_not_found()

        place = GooglePlace.objects.filter(location=location).first()
        if place is None:
            return Response(
                {
                    "error": "No Google place is connected to this location",
                    "code": "place_not_connected",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        response_data = {
            "place": ResponseGooglePlaceSerializer(place).data,
            "widget_settings": WidgetSettingSerializer(setting).data,
            "reviews": ReviewSerializer(
                place.reviews.filter(show_review=True),
                many=True,
            ).data,
        }
        set_widget_data(location_id, response_data, generation, variant)

        return Response(response_data, status=status.HTTP_200_OK)

    @staticmethod
    def _find_setting(location, widget_setting_id, display_type):
        """widget_setting_id wins, then display_type, then the default layout."""
        settings = WidgetSetting.objects.filter(location=location)
        if widget_setting_id:
            return settings.filter(id=widget_setting_id).first()
        if display_type:
            return settings.filter(display_type=display_type).first()
        return (
            settings.filter(display_type=WidgetSetting.DisplayType.CAROUSEL).first()
            or settings.order_by("display_type").first()
        )

    @staticmethod
    def _invalid_location():
        return Response(
            {
                "error": "The supplied location id is invalid",
                "code": "invalid_location",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    @staticmethod
    def _setting_not_found():
        return Response(
            {
                "error": "The widget setting is not found for this location",
                "code": "invalid_widget_settings",
            },
            status=status.HTTP_404_NOT_FOUND,
        )
