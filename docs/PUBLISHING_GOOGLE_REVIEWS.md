# Publishing Google Reviews for Real Users

This guide explains how to move the current GHL application from a working internal feature to a product that customers can install, publish on their websites, and use inside funnels.

## The product journey

The simplest user journey should be:

```text
Install in GHL
  -> Open app in a sub-account
  -> Connect Google Business place
  -> Sync reviews
  -> Choose a widget
  -> Customize it
  -> Create a publishable widget
  -> Copy embed code into a website or funnel
  -> Monitor and refresh reviews automatically
```

The current application covers the middle of this journey. Publishing requires a separate public delivery layer.

## Phase 1: Deploy the existing GHL app

### 1. Use production infrastructure

Use PostgreSQL for application data, Redis for Celery, and a managed HTTPS deployment for Django. The minimum runtime is:

```text
HTTPS reverse proxy
  -> Django web process
  -> PostgreSQL
  -> Redis
  -> Celery worker
  -> Celery beat or another scheduler
```

The frontend is built into `static/react/` and served by Django.

### 2. Configure production environment variables

Set real values for:

- `SECRET_KEY`, `DEBUG=False`, `ALLOWED_HOSTS`, and the canonical `BASE_URL`.
- PostgreSQL connection variables.
- `GHL_CLIENT_ID`, `GHL_CLIENT_SECRET`, `GHL_SSO_KEY`, `GHL_REDIRECT_URI`, `GHL_SCOPES`, and the GHL API settings.
- `SERPER_API_KEY`, `SERPER_PLACES_URL`, and `SERPER_REVIEW_URL`.
- Email and support settings.
- `REDIS_URL` and `REDIS_PORT`.
- Stripe keys and webhook secret if paid plans are enabled.
- `VITE_APP_URL` and `VITE_API_BASE_URL` in `frontend/.env`.

Never use the sample secret from `.env.example` in a deployed environment. Rotate any credential that has ever been committed or shared.

### 3. Harden the Django deployment

Before launch:

- Replace `ALLOWED_HOSTS = ["*"]` with the actual application domains.
- Replace broad CORS with an explicit allowlist of the GHL app origin and approved widget domains where needed.
- Force HTTPS and set secure session and CSRF cookie settings.
- Keep Django admin and log viewer private or protected by a separate access policy.
- Store secrets in the hosting provider's secret manager.
- Run `python manage.py check --deploy`.
- Run migrations and `python manage.py collectstatic --noinput`.
- Configure database backups, error tracking, request logs, and uptime checks.

### 4. Build and run

```bash
source .venv/bin/activate
make install
python manage.py migrate
cd frontend && yarn install && yarn build && cd ..
python manage.py collectstatic --noinput
make run
make worker
```

For production, replace the development server with Gunicorn or an equivalent WSGI/ASGI process manager, and run the Celery worker as a supervised service. Add a scheduler for review refresh jobs in Phase 3.

### 5. Configure the GHL Marketplace app

In the GHL developer or marketplace settings:

1. Set the production OAuth redirect URL to `/authorize-handler/`.
2. Set the production app URL and embedded app URL.
3. Register the install, uninstall, and plan-change webhook URL.
4. Request only the GHL scopes the app actually needs.
5. Configure marketplace plans and map their external IDs to local plans.
6. Test install, uninstall, re-install, plan upgrade, downgrade, and cancellation with a test sub-account.

## Phase 2: Build the public widget layer

Do not expose the internal location-based API directly to arbitrary websites. Add a publishable widget identity.

### Recommended data model

Add a `WidgetInstallation` model with fields similar to:

```text
id
location -> GhlLocation
public_token -> opaque, unique, non-sequential token
name
status -> draft | published | disabled
allowed_domains -> optional list of hostnames
last_published_at
created_at
updated_at
```

Keep the existing `WidgetSetting` as the source of design preferences, or associate settings with an installation if one location may publish multiple differently designed widgets.

For the first release, support one published widget per location. Add multiple installations later when customers need separate widgets for different websites or funnels.

### Public read endpoint

Add a read-only endpoint such as:

```text
GET /api/v1/public/widgets/{public_token}/
```

Return only the data needed by the widget:

```json
{
  "widget": {
    "display_type": "grid",
    "items_per_row": 3,
    "background_color": "#F6F6F8",
    "text_color": "#303030",
    "star_color": "#FFBB29",
    "max_reviews": 12,
    "min_rating": 4,
    "review_text_display": "read-more"
  },
  "place": {
    "title": "Example Business",
    "rating": 4.8,
    "rating_count": 142,
    "link": "https://www.google.com/maps/..."
  },
  "reviews": []
}
```

Do not return GHL credentials, internal database IDs unless needed, user-plan records, or unrestricted location identifiers.

### Protect the public endpoint

The endpoint is public by design, but it must still be controlled:

- Use a long random token, never a raw `location_id`.
- Allow only published and non-disabled installations.
- Rate-limit requests by token and IP.
- Cache the response for a short period, such as 5 to 15 minutes.
- Validate allowed domains when the customer has configured them.
- Add a disable or rotate-token action for compromised embeds.
- Escape review text and treat external names, links, and images as untrusted data.
- Add an attribution link back to the Google review source where appropriate.

### Choose the delivery format

The recommended first implementation is an iframe-based widget loader:

```html
<div data-ghl-reviews-widget="PUBLIC_TOKEN"></div>
<script async src="https://app.example.com/widgets/reviews.js"></script>
```

The small loader script finds the placeholder and creates an iframe pointing to:

```text
https://app.example.com/widgets/reviews/PUBLIC_TOKEN/
```

An iframe isolates widget CSS from the customer's website and makes the existing React rendering code easier to reuse. The loader can later support responsive height messages with `postMessage`.

An inline JavaScript widget can be added later for customers who need SEO-visible markup or deeper host-page integration, but it requires stronger CSS isolation and a separate production bundle.

### Add a publish page to the GHL frontend

Add a `/custompage/publish` route with:

- Widget name.
- Publish and unpublish controls.
- Allowed-domain input.
- Preview link.
- Copyable script snippet.
- Copyable iframe fallback.
- Token rotation and disable actions.
- Last published time and current sync status.

The page should clearly state that changes to a published widget are live after the public cache expires or is invalidated.

## Phase 3: Make data reliable

### Automatic review refresh

Create a Celery task that refreshes each active connected place on a controlled schedule. A practical first schedule is every 6 to 24 hours, depending on Serper quota and plan limits.

Track:

- `last_synced_at`.
- `last_sync_status`.
- `last_sync_error`.
- Number of reviews received.
- External API usage and remaining quota if available.

Keep old reviews when a refresh temporarily fails. A failed external request should not make a working widget blank.

### Add tests before public launch

At minimum, test:

- A location can connect only one place.
- A location cannot read or update another location's place or settings.
- Review upsert updates an existing review rather than duplicating it.
- Disconnect removes only the selected location's place and reviews.
- Widget settings validate invalid colors, ratings, counts, and layout values.
- Disabled or unpublished public tokens return `404` or an equivalent non-publishable response.
- Allowed-domain rules reject unapproved origins when enabled.
- The public response contains no internal credentials.

The current `apps/google_review/tests.py` is only a placeholder, so this test suite is a launch requirement rather than optional polish.

## Funnels: how the feature creates value

Treat the app as a reputation conversion tool, not only a review display.

### Funnel A: GHL marketplace acquisition

```text
Marketplace listing
  -> Install app
  -> Connect place in under two minutes
  -> See immediate review preview
  -> Publish first widget
  -> Upgrade for more locations, refresh frequency, or advanced layouts
```

Optimize this funnel around time-to-first-value. The first successful connection and first visible preview matter more than a long settings tour.

### Funnel B: Website conversion

```text
Visitor lands on customer website
  -> Sees social proof widget
  -> Opens selected Google reviews
  -> Clicks call-to-action
  -> Books, calls, submits a form, or starts checkout
```

The widget should support an optional customer-defined call-to-action, but do not make the review content misleading. Keep the Google source link visible and let customers choose whether the call-to-action appears below the reviews.

### Funnel C: Review request and recovery

This is a natural future expansion:

```text
Customer completes service
  -> GHL workflow sends review request
  -> Positive feedback goes to Google
  -> Private negative feedback goes to support/recovery
  -> New Google reviews appear in the widget after sync
```

The first release can link out to a Google review URL. A later release can integrate with GHL workflows, contacts, triggers, and reporting. Keep review gating compliant with Google's policies and do not offer incentives for positive reviews.

## Widgets: what to ship first

### First release

Ship these widget capabilities first:

1. Grid and list layouts for normal page sections.
2. Carousel for homepages and landing pages.
3. Rating badge for headers, pricing sections, and checkout reassurance.
4. Floating launcher for sites that want persistent social proof.
5. Minimum rating, review count, text mode, colors, spacing, and responsive behavior.
6. Google source link and accessible labels.
7. A stable embed snippet and iframe fallback.

### Later releases

Add these only after the public delivery path is stable:

- Multiple widgets per location.
- Per-widget review filters and ordering.
- Custom call-to-action buttons.
- Schema.org review markup where legally and technically appropriate.
- WordPress, Webflow, Shopify, and HighLevel-specific install helpers.
- Analytics for views, expansion clicks, source-link clicks, and CTA clicks.
- White-label controls for agency plans.

## Suggested plans and limits

Use the existing plan-feature system to control resource usage:

| Plan | Example limits |
| --- | --- |
| Free | One widget, manual refresh, basic layouts, attribution required. |
| Basic | Automatic refresh, all layouts, custom colors, one domain. |
| Pro | Multiple widgets, advanced filters, analytics, multiple domains. |
| Agency | Many locations, white label, priority support, higher refresh quota. |

Enforce limits on the backend as well as hiding controls in React. A frontend-only feature gate is not sufficient for a public product.

## Launch checklist

### Product

- [ ] A new user can install the app and connect the correct place without support.
- [ ] The publish page creates a token and produces working script and iframe snippets.
- [ ] A customer can revoke or rotate a widget token.
- [ ] Published widgets work on mobile and on a second domain.
- [ ] Review source attribution and links are present.

### Security

- [ ] Location ownership is enforced on every authenticated API endpoint.
- [ ] Public endpoints expose only published, sanitized widget data.
- [ ] Rate limits and caching are active.
- [ ] Production secrets are outside the repository.
- [ ] HTTPS, CSRF, CORS, host validation, and secure cookies are configured.

### Operations

- [ ] PostgreSQL backups are tested.
- [ ] Celery worker and scheduler restart automatically.
- [ ] Review sync failures are observable and do not blank widgets.
- [ ] Serper quota and cost are monitored.
- [ ] Error tracking and uptime monitoring are configured.

### GHL marketplace

- [ ] OAuth and SSO work in a production sub-account.
- [ ] Install, uninstall, and plan-change webhooks are verified.
- [ ] Marketplace listing includes setup steps, pricing, support contact, privacy policy, and terms.
- [ ] Test plans and upgrade redirects work.

## Recommended implementation order

1. Add object-level authorization and tests to the existing Google Review API.
2. Add automatic review refresh and sync status fields.
3. Add `WidgetInstallation` and the public read endpoint.
4. Build the iframe renderer and loader script.
5. Add the GHL publish page and install snippets.
6. Deploy with production security settings and observability.
7. Test the full install-to-publish funnel with real customer domains.
8. Add analytics, multiple widgets, and review-request workflows after the core publishing path is dependable.