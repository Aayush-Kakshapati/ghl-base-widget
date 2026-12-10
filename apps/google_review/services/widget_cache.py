import logging
import uuid

from django.core.cache import cache

logger = logging.getLogger(__name__)

CACHE_TTL_SECONDS = 15 * 60
CACHE_KEY_VERSION = 1


def _location_prefix(location_id):
    """
    creates a prefix to cache key for a location
    """
    return f"google-review:widget:v{CACHE_KEY_VERSION}:location:{location_id}"


def _generation_key(location_id):
    """
    creates a key to identify the current generation token
    """
    return f"{_location_prefix(location_id)}:generation"


def _new_token():
    return uuid.uuid4().hex


def widget_data_cache_key(location_id, generation, variant):
    """
    create a cache key to store one widget response
    (variant identifies which layout was requested)
    """
    return f"{_location_prefix(location_id)}:g{generation}:{variant}"


def get_cache_generation(location_id):
    """The location's current generation token (None if the cache is down)."""
    key = _generation_key(location_id)
    try:
        generation = cache.get(key)
        if generation is None:
            cache.add(key, _new_token(), timeout=None)
            generation = cache.get(key)
        return generation
    except Exception:
        logger.exception("Could not read widget cache generation")
        return None


def get_widget_data(location_id, generation, variant, nocache=False):
    if nocache or generation is None:
        return None

    try:
        data = cache.get(widget_data_cache_key(location_id, generation, variant))
    except Exception:
        logger.exception("Could not read widget data from cache")
        return None

    return data if isinstance(data, dict) else None


def set_widget_data(location_id, data, generation, variant):
    """Store `data` under the generation that was read BEFORE the DB query."""
    if generation is None:
        return

    try:
        cache.set(
            widget_data_cache_key(location_id, generation, variant),
            data,
            timeout=CACHE_TTL_SECONDS,
        )
    except Exception:
        # A cache write failure must not turn a valid database response into
        # an endpoint failure.
        logger.exception("Could not write widget data to cache")


def invalidate_widget_cache(location_id):
    if location_id is None:
        return

    try:
        # Replacing the token orphans every entry stored under the old one and
        # makes in-flight requests write to a key that is never read again.
        cache.set(_generation_key(location_id), _new_token(), timeout=None)
    except Exception:
        # Log explicitly; the old entries stay readable until the TTL expires.
        logger.exception(
            "Could not invalidate widget cache for location %s",
            location_id,
        )
