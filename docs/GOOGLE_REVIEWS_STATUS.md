# Google Reviews: Current Status

This document describes what is currently implemented in the GHL application for Google Reviews and the frontend that manages it.

## Product boundary

The current product is a GHL Marketplace application. A GHL sub-account installs the app, opens it inside GHL, connects one Google Business place, syncs reviews, and configures a review widget.

The current frontend is an authenticated configuration console. It is not yet a public website embed builder or a copy-and-paste widget distribution system.

## Implemented backend

### Tenant model

`GhlLocation` is the tenant boundary. The following records belong to a location:

```text
GhlLocation
  ├── GooglePlace (one connected place)
  │     └── Review (many synced reviews)
  └── WidgetSetting (one configuration)
```

This means each GHL sub-account location has its own connected place, reviews, and widget settings.

### Google place search and connection

The backend uses `SerperService` to call the configured Serper places and reviews APIs. The flow is:

1. Search by business name, address, or another place query.
2. Return normalized place results to the React app.
3. Connect one result to the current GHL location.
4. Store the place metadata in `GooglePlace`.
5. Fetch reviews immediately after connection.
6. Upsert reviews by the external review ID.

Only one place can be connected to a location at a time. The user must disconnect the existing place before connecting another one.

### Review synchronization

`ReviewSearchService` requests reviews from Serper, follows one `nextPageToken`, and saves the returned records with `update_or_create`.

Stored review data includes:

- Review ID, rating, date, and ISO date.
- Review text, likes, and source link.
- Reviewer name and thumbnail.
- Reviewer review and photo counts.

The current sync is user-triggered from the dashboard. There is no scheduled review refresh job yet.

### Current API

All endpoints are mounted below `/api/v1/google_review/`.

| Method | Endpoint | Current purpose |
| --- | --- | --- |
| GET | `places/search/?q=...` | Search Serper for places. |
| GET | `places/current/?location_id=...` | Return the connected place for a GHL location. |
| POST | `places/{cid}/connect/` | Connect a place and fetch its initial reviews. |
| POST | `places/{cid}/disconnect/` | Delete the connected place and its reviews. |
| GET | `places/{cid}/reviews/` | Return the stored place and reviews. |
| POST | `places/{cid}/reviews/refresh/` | Fetch and save current reviews. |
| GET | `widget-settings/?location_id=...` | Return or create widget settings. |
| PATCH | `widget-settings/` | Update widget settings. |

The widget settings endpoint stores layout, content, animation, color, spacing, height, rating, and review-text preferences. Django model validation limits values such as rating, item count, font size, padding, radius, and maximum reviews.

## Implemented frontend

### Authentication and routing

The React application runs under `/custompage`. It receives GHL SSO data through the existing SSO provider and uses the returned `location_id` for Google Review API calls.

The relevant routes are:

| Route | Purpose |
| --- | --- |
| `/custompage` | Search for a place, connect or disconnect it, view reviews, and refresh reviews. |
| `/custompage/layouts` | Choose a widget display type. |
| `/custompage/layout-settings` | Customize the selected widget and preview changes. |

### Dashboard connection experience

The dashboard supports:

- Searching for a Google place.
- Preventing a second connection while a place is already connected.
- Connecting a selected place.
- Viewing synchronized reviews in a modal.
- Refreshing reviews on demand.
- Disconnecting a place and deleting its stored review data.
- Placeholder reviews when no real reviews are available, so the preview is not blank.

### Available widget layouts

The frontend currently renders these layout types:

- **List:** vertical review list.
- **Grid:** multi-column review cards.
- **Carousel:** sliding or continuously scrolling cards.
- **Floating:** a page-overlay style review launcher.
- **Card:** a static card-style presentation.
- **Rating Badge:** a compact rating presentation.

The shared `WidgetPreview` component filters reviews by minimum rating, optionally requires review text, limits the number of reviews, and delegates rendering to the selected layout component.

### Customization controls

The layout settings screen has two groups of controls:

**Customization**

- Background, text, star, and border colors.
- Card padding and border radius.
- Font size and grid spacing.
- Custom viewport height and fixed item height.

**Preferences**

- Maximum reviews.
- Minimum rating.
- Show only reviews with text.
- Scroll, read-more, or truncate review text.
- Review text character limit.
- Animation type and speed.
- Carousel load-more behavior.
- Floating widget position.

Changes update the local preview immediately and are then persisted with `PATCH /widget-settings/`. The preview uses connected reviews when available and sample reviews otherwise.

### Frontend implementation locations

| Area | Location |
| --- | --- |
| API client | `frontend/src/services/api.js` |
| API endpoint constants | `frontend/src/constants/api_endpoints.js` |
| Dashboard connection flow | `frontend/src/pages/dashboard/` |
| Layout selector | `frontend/src/pages/widget-layouts/` |
| Preview dispatcher | `frontend/src/pages/widget-layouts/components/WidgetPreview.jsx` |
| Review card | `frontend/src/pages/widget-layouts/components/ReviewCard.jsx` |
| Settings controls | `frontend/src/pages/layout-settings/` |
| Backend models | `apps/google_review/models.py` |
| Backend API | `apps/google_review/api/` |
| External service integration | `apps/google_review/services/` |

## Current limitations

These are important before describing the product as a generally installable website widget:

1. There is no public widget token or `WidgetInstallation` model.
2. There is no public read-only widget endpoint that returns sanitized settings and reviews.
3. There is no generated embed script, iframe URL, or installation snippet.
4. Widget settings and review endpoints do not yet enforce a dedicated object-level permission layer. They rely on the application flow to provide the location ID, so this must be fixed before exposing public or partner-facing APIs.
5. Review refresh is manual; stale-data detection and scheduled refresh are not implemented.
6. There are currently no meaningful automated tests in `apps/google_review/tests.py` for place isolation, API permissions, syncing, or widget settings.
7. The frontend preview is not the same thing as a production embed. The production widget needs a stable, isolated runtime that works on arbitrary customer websites.

## Definition of done for the current GHL feature

The GHL configuration experience is functionally complete when a location can:

1. Install and open the app through GHL SSO.
2. Connect the correct Google place.
3. See and refresh stored reviews.
4. Choose a layout.
5. Customize the layout and see the preview update.
6. Publish the configuration to a website through the public widget workflow described in the companion publishing guide.