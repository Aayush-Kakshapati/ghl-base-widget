from django.db import transaction

from apps.ghl.models import GhlLocation
from apps.google_review.models import GooglePlace, WidgetSetting
from .serper_service import SerperService


class LocationNotFoundError(Exception):
    """Raised when the supplied location_id does not match a GhlLocation."""


class AlreadyConnectedError(Exception):
    """Raised when the location already has a connected place."""


class PlaceConnectionService(SerperService):

    def validate_can_connect(self, location_id):
        try:
            location = GhlLocation.objects.get(location_id=location_id)
        except GhlLocation.DoesNotExist:
            raise LocationNotFoundError(
                f"No GHL location found for location_id={location_id!r}"
            )

        existing = GooglePlace.objects.filter(location=location).first()
        if existing:
            raise AlreadyConnectedError(
                f"Location already has a connection to {existing.title!r}. "
                "Disconnect it before connecting a new place."
            )

        return location

    @transaction.atomic
    def connect(self, cid, place_data, location_id):
        location = self.validate_can_connect(location_id)

        google_place = GooglePlace.objects.create(
            place_id=cid,
            location=location,
            title=place_data.get("title", ""),
            address=place_data.get("address", ""),
            latitude=place_data.get("latitude"),
            longitude=place_data.get("longitude"),
            rating=place_data.get("rating"),
            rating_count=place_data.get("ratingCount"),
            category=place_data.get("category", ""),
            phone_number=place_data.get("phoneNumber"),
            thumbnailUrl=place_data.get("thumbnailUrl", "")
        )

        WidgetSetting.objects.get_or_create(
            location=location,
            display_type=WidgetSetting.DisplayType.CAROUSEL,
        )

        return google_place

    @transaction.atomic
    def disconnect(self, location_id):
        try:
            location = GhlLocation.objects.get(location_id=location_id)
        except GhlLocation.DoesNotExist:
            raise LocationNotFoundError(
                f"No GHL location found for location_id={location_id!r}"
            )

        deleted_settings, _ = WidgetSetting.objects.filter(
            location=location,
        ).delete()
        deleted_places, _ = GooglePlace.objects.filter(
            location=location).delete()

        return deleted_places > 0 or deleted_settings > 0
