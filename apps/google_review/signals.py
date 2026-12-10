from django.db import transaction
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from apps.google_review.models import GooglePlace, WidgetSetting
from apps.google_review.services.widget_cache import invalidate_widget_cache


def _cache_location_ids(instance):
    """
    Every identifier the widget cache may be keyed by for this instance's location.

    InstallationView keys the cache by the GHL location id from the request
    (GhlLocation.location_id, a string). `instance.location_id` on these models
    is the foreign-key value, i.e. GhlLocation's primary key, which can be a
    different value. Invalidate both so the right key is always cleared; deleting
    a key that does not exist is harmless.
    """
    ids = set()
    if instance.location_id is not None:
        ids.add(instance.location_id)
    try:
        ghl_location_id = instance.location.location_id
    except Exception:  # location already deleted (cascade) or not loadable
        ghl_location_id = None
    if ghl_location_id is not None:
        ids.add(ghl_location_id)
    return ids


def invalidate_after_commit(instance):
    # Resolve ids now (inside the signal), schedule the delete for after commit.
    for location_id in _cache_location_ids(instance):
        transaction.on_commit(
            lambda location_id=location_id: invalidate_widget_cache(location_id)
        )


@receiver([post_save, post_delete], sender=GooglePlace)
def invalidate_place_cache(sender, instance, **kwargs):
    invalidate_after_commit(instance)


@receiver([post_save, post_delete], sender=WidgetSetting)
def invalidate_widget_setting_cache(sender, instance, **kwargs):
    invalidate_after_commit(instance)
