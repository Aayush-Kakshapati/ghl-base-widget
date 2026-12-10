# Google Review API: Views and Services

Routes are declared in [`urls.py`](./urls.py). Views translate HTTP requests into
service/model calls; services handle provider calls and review synchronization.

## Request flows

```text
GET /places/search/
  -> PlaceSearchView.get()
  -> GooglePlaceSearchService.search()
  -> SerperService.search_places() -> _post()
```

```text
POST /places/{cid}/connect/
  -> PlaceConnectView.post()
  -> PlaceConnectionService.validate_can_connect()
  -> ReviewSearchService.fetch_reviews_for_place()       [outside transaction]
  -> transaction.atomic()
       -> PlaceConnectionService.connect()
       -> ReviewSearchService.save_reviews_for_place()
  -> serialize place and reviews
```

```text
POST /places/{cid}/reviews/refresh/
  -> ReviewRefreshView.post()
  -> get_location_place()
  -> ReviewSearchService.get_reviews_for_place()
       -> fetch_reviews_for_place()
       -> save_reviews_for_place()                       [atomic]
  -> invalidate_widget_cache()
```

```text
GET /places/{cid}/reviews/
  -> ReviewListView.get()
  -> get_location_place()
  -> place.reviews.all()
  -> ReviewSerializer

PATCH /places/{cid}/reviews/
  -> ReviewListView.patch()
  -> get_location_place()
  -> update review.show_review
  -> invalidate_widget_cache()
```

```text
GET /places/current/
  -> CurrentPlaceView.get()
  -> query GooglePlace by location

POST /places/{cid}/disconnect/
  -> PlaceDisconnectView.post()
  -> check connection
  -> PlaceConnectionService.disconnect()
```

```text
GET/PATCH/DELETE /widget-settings/
  -> WidgetSettingView.get() / patch() / delete()
  -> GhlLocation and WidgetSetting queries
  -> WidgetSettingSerializer (GET/PATCH)

GET /web-widget/data/
  -> InstallationView.get()
  -> get_cache_generation() -> get_widget_data()
  -> on cache miss: query location, settings, place, visible reviews
  -> serialize response -> set_widget_data()
```

## Main classes and methods

- **Place views** — `PlaceSearchView.get()` searches places; `CurrentPlaceView.get()`
  reads a connection; `PlaceConnectView.post()` coordinates validation, fetch, and
  initial save; `PlaceDisconnectView.post()` disconnects a location.
- **Review views** — `ReviewListView.get()` reads reviews and `patch()` changes
  visibility; `ReviewRefreshView.post()` runs a sync. `get_location_place()`
  validates the location/place pair for these endpoints.
- **Widget views** — `WidgetSettingView.get/patch/delete()` reads, saves, and deletes
  settings. `InstallationView.get()` returns cached or freshly assembled widget data.
- **`GooglePlaceSearchService.search()`** delegates place lookup to
  `SerperService.search_places()`.
- **`PlaceConnectionService.validate_can_connect()`** checks the GHL location and
  existing connection. `connect()` creates the place and default carousel setting;
  `disconnect()` removes place/settings.
- **`ReviewSearchService.fetch_reviews_for_place()`** fetches and caps the provider
  batch at 100 unique reviews. `save_reviews_for_place()` atomically upserts that
  batch and deletes stale rows, preserving `show_review` on matching records.
  `get_reviews_for_place()` runs fetch then save for refreshes.
- **`SerperService`** builds provider requests: `_post()` sends HTTP and checks the
  response; `search_places()` and `get_reviews()` build the respective payloads.
- **`widget_cache` functions** read the generation/data cache, write widget data,
  and invalidate cached data after changes.
