# Google Reviews Widget Cache: Implementation Guide

This guide describes how to cache the public widget-data response with Django's
Redis cache. It is an implementation plan; the code blocks are examples to
apply to the project files named in each section.

The database remains the source of truth. A widget-data cache miss reads the
database. Place and widget-setting changes invalidate the cache after the
database transaction commits. Review refreshes can invalidate it once after a
successful sync when immediate review freshness is required. Cached data
expires after 15 minutes.

## What exists in this project

- `base/settings.py` already configures Django's `RedisCache`, but currently
  hard-codes `127.0.0.1:6379/1`.
- The existing Redis client dependency is `redis` in `requirements.txt`.
- `apps/google_review/api/views.py` implements `InstallationView`.
- The current response shape is `{ "place": ..., "widget_settings": ..., "reviews": [...] }`.
- `GooglePlace` and `WidgetSetting` each have one-to-one relationships with
  `GhlLocation`; each `Review` belongs to a `GooglePlace`.
- `WidgetSettingSerializer`, `ResponseGooglePlaceSerializer`, and
  `ReviewSerializer` define the response fields. Cache the serializer output,
  not model instances or every model field.
- `apps/google_review/services/widget_cache.py` is the intended cache-service
  module. Keep it focused on cache key/read/write/delete operations.
- `apps/google_review/apps.py` contains `GoogleReviewConfig`; use its `ready()`
  method to register model signals.

The older snippets that were in this file used unrelated app names, did not
preserve the current API response shape, and cached internal model fields.
Use the implementation structure below instead.

## Files to create or update

| File | Action | Purpose |
| --- | --- | --- |
| `base/settings.py` | Update | Configure the Redis cache using environment settings and a cache-specific Redis database. |
| `apps/google_review/services/widget_cache.py` | Implement | Provide a stable key, cache lookup, cache write, and invalidation helpers. |
| `apps/google_review/api/views.py` | Update | Serve a valid cached response or build/cache the existing response on a miss. |
| `apps/google_review/signals.py` | Create | Invalidate affected location cache entries after model changes commit. |
| `apps/google_review/apps.py` | Update | Import the signals once during app initialization. |
| `apps/google_review/tests.py` | Update | Cover cache hits/misses, invalidation, and transaction behavior. |
| `.env.example` | Optional update | Document cache Redis variables if they are not already listed. |

No new Python package is required for Django's built-in `RedisCache`; `redis`
is already in `requirements.txt`.

## Step 1: Configure Redis for Django caching

**File:** `base/settings.py`

The current setting points to a local Redis instance and uses database 1.
Configure it from the Redis host/port values already used for Celery, and give
the application cache its own Redis database so cache eviction does not evict
Celery broker data.

Replace the existing `CACHES` block with:

```python
REDIS_CACHE_DB = config("REDIS_CACHE_DB", default="2")

CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.redis.RedisCache",
        "LOCATION": f"redis://{REDIS_URL}:{REDIS_PORT}/{REDIS_CACHE_DB}",
        "TIMEOUT": 60 * 15,
        "KEY_PREFIX": config(
            "CACHE_KEY_PREFIX",
            default="ghl-google-reviews",
        ),
        "VERSION": 1,
    }
}
```

**What each setting does:**

- `LOCATION` connects Django to Redis. Set `REDIS_URL` and `REDIS_PORT` to the
  values appropriate for the environment.
- `REDIS_CACHE_DB` separates cached responses from Celery's Redis database.
  Ensure this database number differs from the Celery `CHANNEL`.
- `TIMEOUT` is the default TTL in seconds: 900 seconds, or 15 minutes.
- `KEY_PREFIX` avoids collisions when the same Redis server is shared. Set a
  different value for each environment if environments share Redis.
- `VERSION` provides a namespace for cache schema changes. Increment it when
  changing the cached response representation.

Add these to `.env.example` if they are not already documented:

```dotenv
REDIS_CACHE_DB=2
CACHE_KEY_PREFIX=ghl-google-reviews-local
```

Use an environment-specific `CACHE_KEY_PREFIX` in deployment configuration.
Do not commit credentials or production Redis URLs to `.env.example`.

## Step 2: Implement the cache service

**File:** `apps/google_review/services/widget_cache.py`

This service caches only the serialized response for the existing widget-data
endpoint. It does not own database reads or business validation. The view
continues to validate the supplied location and widget-setting identifiers on
a cache miss.

```python
import logging

from django.core.cache import cache

logger = logging.getLogger(__name__)

CACHE_TTL_SECONDS = 15 * 60
CACHE_KEY_VERSION = 1


def widget_data_cache_key(location_id):
    return f"google-review:widget:v{CACHE_KEY_VERSION}:location:{location_id}"


def get_widget_data(location_id, widget_setting_id):
    key = widget_data_cache_key(location_id)
    try:
        data = cache.get(key)
    except Exception:
        # Redis is an optimization; the view can still serve from the database.
        logger.exception("Could not read widget data from cache")
        return None

    if not isinstance(data, dict):
        return None

    # A cache key is location-scoped, but the request also supplies a setting
    # ID. Do not let an invalid/different ID reuse another setting's response.
    cached_setting = data.get("widget_settings")
    if not isinstance(cached_setting, dict):
        return None
    if str(cached_setting.get("id")) != str(widget_setting_id):
        return None

    return data


def set_widget_data(location_id, data):
    try:
        cache.set(
            widget_data_cache_key(location_id),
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
        cache.delete(widget_data_cache_key(location_id))
    except Exception:
        # Log explicitly; the old entry may remain until its TTL expires.
        logger.exception(
            "Could not invalidate widget cache for location %s",
            location_id,
        )
```

**Why the cache key contains the location ID:** all widget data is scoped to
one GHL location, so a change can invalidate one entry without clearing other
tenants' cache. The key prefix, version, and resource name separate the entry
from other applications and future cache formats.

**Why the cache helper checks `widget_setting_id`:** `InstallationView` accepts
both `location_id` and `widget_setting_id`. A location-only cache key must not
make a request with a wrong setting ID appear valid.

**Cache outage behavior:** reads, writes, and deletes log failures. A read or
write failure falls back to the database response. A failed delete can leave
stale data in Redis until its 15-minute TTL; monitor these logged errors.

## Step 3: Read and populate the cache in the widget endpoint

**File:** `apps/google_review/api/views.py`

Import the service functions:

```python
from apps.google_review.services.widget_cache import (
    get_widget_data,
    set_widget_data,
)
```

In `InstallationView.get`, after checking that both query parameters are
present, attempt a cache read before database lookups:

```python
cached_data = get_widget_data(location_id, widget_setting_id)
if cached_data is not None:
    return Response(cached_data, status=status.HTTP_200_OK)
```

Keep the existing location, setting, and connected-place validation below the
cache lookup. This is important: an uncached invalid location, setting ID, or
missing place must still return the endpoint's existing 404 response.

After those checks, build exactly the same payload currently returned by the
view, then cache it before returning:

```python
response_data = {
    "place": ResponseGooglePlaceSerializer(place).data,
    "widget_settings": WidgetSettingSerializer(setting).data,
    "reviews": ReviewSerializer(
        place.reviews.all(),
        many=True,
    ).data,
}
set_widget_data(location_id, response_data)

return Response(response_data, status=status.HTTP_200_OK)
```

The cache value is serializer output, not `GooglePlace`, `Review`, or
`WidgetSetting` objects. This retains the current API keys and field selection.
The model's existing review ordering remains in effect.

The setting ID is checked against the cached payload by `get_widget_data`.
If it does not match, the view treats the request as a cache miss and performs
the normal database validation.

## Step 4: Invalidate the cache for place and setting changes

**File:** create or update `apps/google_review/signals.py`

`InstallationView` caches one response per GHL location. A location can have
one connected `GooglePlace` and one `WidgetSetting`, so save/delete signals on
those models can invalidate the relevant location key directly. Deleting a
place also cascades to its reviews; the place signal invalidates the response,
so separate review delete signals are not needed for this path.

Schedule invalidation with `transaction.on_commit()`. If the transaction rolls
back, the cached response remains correct because the database change did not
commit.

```python
from django.db import transaction
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from apps.google_review.models import GooglePlace, WidgetSetting
from apps.google_review.services.widget_cache import invalidate_widget_cache


def invalidate_after_commit(location_id):
    if location_id is not None:
        transaction.on_commit(
            lambda: invalidate_widget_cache(location_id)
        )


@receiver([post_save, post_delete], sender=GooglePlace)
def invalidate_place_cache(sender, instance, **kwargs):
    invalidate_after_commit(instance.location_id)


@receiver([post_save, post_delete], sender=WidgetSetting)
def invalidate_setting_cache(sender, instance, **kwargs):
    invalidate_after_commit(instance.location_id)
```

**What this covers:**

- Saving or deleting a place invalidates the location's widget response.
- Saving or deleting widget settings invalidates the location's widget
  response.
- Deleting a place invalidates its location even when its reviews are deleted
  by cascade.
- `transaction.on_commit()` leaves the cache unchanged when a write rolls back.

Reviews are fetched from the external API and upserted during an explicit
refresh. Do not add per-review save/delete/move signals for this workflow:
they would invalidate repeatedly while one refresh processes many reviews.
Instead, if reviews must appear in the widget immediately after a refresh,
invalidate once after the refresh service has completed successfully:

```python
from apps.google_review.services.widget_cache import invalidate_widget_cache

# In ReviewRefreshView.post(), after get_reviews_for_place() succeeds:
invalidate_widget_cache(place.location_id)
```

If review staleness of up to the 15-minute TTL is acceptable, omit this call
and let the cached response expire naturally. If refresh writes are later
moved into an explicit transaction, schedule invalidation with
`transaction.on_commit()` instead.

## Step 5: Register signals once

**File:** `apps/google_review/apps.py`

Import the signal module in `ready()` so Django connects the receivers when
the application starts:

```python
from django.apps import AppConfig


class GoogleReviewConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.google_review"

    def ready(self):
        from . import signals  # noqa: F401
```

The installed app in `base/settings.py` is currently `"apps.google_review"`.
Django discovers this app config, and `ready()` imports the receivers. Do not
also import `signals` from models or views; duplicate registration can cause
repeated invalidation.

## Step 6: Cover the cache behavior with tests

**File:** `apps/google_review/tests.py`

Use Django's local-memory cache in unit tests so the test suite does not need
a running Redis server. Example setup:

```python
from django.test import override_settings


@override_settings(
    CACHES={
        "default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
            "LOCATION": "google-review-widget-tests",
        }
    }
)
```

Add focused tests for the following behavior:

1. **Cache miss:** request widget data once; assert the endpoint returns the
   existing `place`, `widget_settings`, and `reviews` keys and stores the
   response.
2. **Cache hit:** request again with the same location and setting IDs; assert
   database serialization/review query work is skipped and the same JSON is
   returned.
3. **Wrong setting ID:** populate a cache entry, request the same location
   with a different setting ID, and assert it is not served from cache and
   returns the existing invalid-setting 404.
4. **Place and setting changes:** save or delete a `GooglePlace` or
   `WidgetSetting`; after commit, assert the location cache entry is deleted.
5. **Review refresh (only if immediate freshness is required):** refresh a
   place's reviews and assert the location cache is invalidated once after the
   successful refresh, not once per saved review.
6. **Rollback:** within a transaction that rolls back, assert the
   `on_commit()` invalidation did not run.
7. **Cache unavailable:** simulate `cache.get`, `cache.set`, and
   `cache.delete` raising a Redis/cache exception; assert the database
   response still succeeds and the failure is logged.
8. **TTL:** assert `cache.set` is called with `CACHE_TTL_SECONDS` (900).
9. **Bulk/raw place or setting writes:** verify any bulk update, raw SQL, or
   external write to these models explicitly invalidates the affected
   location because these paths may not emit model save signals. Review sync
   already has the explicit refresh boundary described in Step 4 if immediate
   freshness is needed.

When using `TestCase`, callbacks passed to `transaction.on_commit()` do not
normally run because each test is wrapped in a transaction. Use
`captureOnCommitCallbacks(execute=True)` for invalidation tests, or
`TransactionTestCase` where a real commit/rollback is required.

## Important limitations and follow-up

### Writes that bypass model signals

`QuerySet.update()`, `bulk_create()`, `bulk_update()`, raw SQL, and changes made
outside Django do not reliably run `post_save` for each changed object. Django
`QuerySet.delete()` does emit delete signals, but bulk operations should still
be verified against the Django version and code path used.

For any sync or bulk-write code that changes a place or widget setting, call
`invalidate_widget_cache(location_id)` explicitly after the database
transaction commits. For review sync, invalidate once after a successful
refresh only if immediate freshness is required. Do not assume model signals
cover external changes.

### Concurrent cache rebuilds

The simple cache-aside implementation can have a race: a request starts
building old data, a write commits and invalidates the key, then the first
request stores the old data after invalidation. The TTL bounds how long that
stale value can survive, but the value can be stale for up to 15 minutes.

Start with this simple strategy if widget data changes infrequently. If
strict read-after-write freshness is required, use versioned/generation cache
keys or a per-location lock and test the race explicitly. Do not add a lock
without measured cache-stampede or freshness requirements.

### Review count and response size

The existing endpoint returns every review. Caching reduces repeated database
work but does not reduce the initial query or Redis payload size. Changing to
only the widget's visible review count would change API behavior; treat that
as a separate, explicitly tested product decision.

### Cache is not authorization

Never use a cache hit as proof that a caller is authorized to access a
location. The current public widget endpoint is location-keyed; if it becomes
user-specific or permission-protected, authorization must still happen on
every request and the cache key must include all response-varying inputs.

## Implementation order

1. Configure the Redis cache and verify Redis is reachable from the Django
   runtime.
2. Implement and unit-test `widget_cache.py`.
3. Add cache lookup and cache population to `InstallationView`, preserving
   current error statuses and response keys.
4. Add `signals.py` for place/settings invalidation and register it from
   `GoogleReviewConfig.ready()`.
5. Add invalidation tests for settings, places, and transaction rollbacks;
   test one post-refresh invalidation only if immediate review freshness is
   required.
6. Find and explicitly invalidate after any bulk or external writes.
7. Run the focused tests, then manually verify two widget requests: the first
   should be a cache miss; the next should be a hit; a model update should
   force the following request to rebuild the response.
8. In production, monitor Redis availability, cache hit rate, Redis memory,
   evictions, and invalidation failure logs.

## Production recommendation

This is a suitable baseline for a public widget response when Redis is
available, invalidation is wired for all write paths, and its serialized
payload is bounded. It is not a guarantee of immediate consistency under
concurrent writes; the simple strategy permits a stale rebuild race until TTL
expiry. Before production, verify the external/bulk sync paths and monitor
cache deletion failures. If strict freshness is a requirement, implement
generation-based versioned keys and test the write/read race before rollout.
