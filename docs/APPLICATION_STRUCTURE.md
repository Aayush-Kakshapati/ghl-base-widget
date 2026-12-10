# Repository Structure and Application Lifecycle

This guide describes the maintained source tree, what its main files do, and how the
application moves from local setup or production deployment through a customer's
GoHighLevel (GHL) install and eventual removal.

The repository contains three cooperating applications:

1. **Django service** — APIs, OAuth/SSO, database models, webhooks, and admin.
2. **React app** (`frontend/`) — the GHL-embedded management interface.
3. **Widget builder** (`web-widget-app/`) — a small Vite app that runs in GHL's
   custom-widget editor and generates the HTML/JavaScript placed on a customer's
   page. The published widget is assembled as plain browser code; it is not the
   React app.

For production server provisioning, Nginx, systemd, TLS, and redeploy instructions,
see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Feature-specific notes are in
[docs/GOOGLE_REVIEWS_STATUS.md](docs/GOOGLE_REVIEWS_STATUS.md) and
[docs/PUBLISHING_GOOGLE_REVIEWS.md](docs/PUBLISHING_GOOGLE_REVIEWS.md).

## 1. Repository map

This is the maintained project tree. Dependency directories, local virtual
environments, logs, caches, and generated bundles are intentionally summarized
separately below rather than expanded file-by-file.

```text
.
├── apps/
│   ├── core/
│   ├── ghl/
│   ├── google_review/
│   ├── plans/
│   └── user_plan/
├── base/
├── docs/
├── frontend/
│   └── src/
├── static/
│   └── react/
├── templates/
├── web-widget-app/
│   ├── scripts/
│   └── src/
│       ├── settings/
│       └── widget/
│           └── runtime/
├── .env.example
├── commands.sh
├── Makefile
├── manage.py
├── requirements.txt
└── README.md
```

### Root-level files and directories

| Path | Responsibility |
| --- | --- |
| `apps/` | Django feature applications. Each app owns its models, API, migrations, tests, and related services. |
| `base/` | Django project configuration and process entry points; it combines the apps into one service. |
| `docs/` | Deployment and product/feature documentation. |
| `frontend/` | Source and build configuration for the React management UI. |
| `static/` | Static files collected or served by Django. `static/react/` is the output target for the React build. |
| `templates/` | Django-rendered pages and email templates, including the React application's HTML shell. |
| `web-widget-app/` | Vite-based GHL widget editor/builder and the code generator/runtime for the published widget. |
| `.env.example` | Example backend environment-variable names. Copy to `.env` for local work and supply private values locally. |
| `manage.py` | Django's command-line entry point for migrations, checks, admin users, static collection, and the development server. |
| `requirements.txt` | Pinned Python runtime dependencies. |
| `Makefile` | Shortcuts for backend development and operational commands. |
| `commands.sh` | Shell equivalents for common backend/frontend commands; invoke with a command name, for example `./commands.sh migrate`. |
| `.gitignore` | Keeps local secrets/environments, dependency folders, logs, caches, and generated files out of version control. |
| `ngrok.aayush.yml` | Local ngrok tunnel configuration used by the `ngrok` Makefile/script command during GHL development. |
| `README.md` | Short project introduction and getting-started summary. |

## 2. Django project: `base/`

| File | Main responsibility |
| --- | --- |
| `base/__init__.py` | Makes `base` an importable Python package and exposes the configured Celery app when imported. |
| `base/settings.py` | Loads environment configuration; registers Django, third-party, and project apps; configures middleware, templates, database, static files, CORS/CSRF, and security settings. |
| `base/urls.py` | Root URL router for the landing/auth pages, React shell, static files, admin, log viewer, API root, and Swagger schema/UI. |
| `base/api_urls.py` | Mounts API URL configurations for GHL, plans, location plans, and Google Reviews below `/api/v1/`. |
| `base/context_processors.py` | Adds project-level values to Django template contexts, including values needed by the frontend shell. |
| `base/logger.py` | Defines the logging configuration imported by settings. |
| `base/celery.py` | Creates/configures the Celery app and loads Django settings so webhook tasks can run in a worker. |
| `base/asgi.py` | ASGI application entry point for compatible application servers. |
| `base/wsgi.py` | WSGI application entry point used by the production Gunicorn service. |

`base/urls.py` includes the GHL page and webhook routes from `apps/ghl/urls.py`.
The React app is served as a Django template at `/custompage` and its nested routes.
The API namespaces are mounted under `/api/v1/`, with each app defining its own
endpoints.

## 3. Django applications: `apps/`

All Django apps are registered in `PROJECT_APPS` in `base/settings.py`.
Migrations in each app are the versioned schema history; `manage.py migrate`
applies them to the selected database.

### `apps/core/` — shared Django infrastructure

| File or directory | Main responsibility |
| --- | --- |
| `apps.py` | Django app configuration. |
| `admin.py` | Shared/admin-site registrations, if any. |
| `models.py` | Shared abstract/base model definitions. |
| `mixins.py` | Reusable model/view behavior such as extra-field handling. |
| `constants.py` | Shared constants and enumerated values. |
| `decorators.py` | Reusable decorators, including retry support used by service calls. |
| `exceptions.py` | Application-specific exception types and status/message handling. |
| `pagination.py` | Shared API pagination behavior. |
| `serializers.py` | Common serializer helpers. |
| `views.py` | Shared view behavior. |
| `tests.py` | Tests for shared core behavior. |
| `migrations/` | Schema history for core-owned database models. |
| `notifications/notifications.py` | Coordinates notification helpers used by lifecycle events. |
| `notifications/ghl_webhook_notification.py` | Formats/sends GHL lifecycle notifications. |
| `notifications/google_chat_notification.py` | Sends notifications to the configured Google Chat integration. |
| `templatetags/frontend.py` | Django template tags used to load the Vite manifest/build assets or dev server. |
| `templatetags/custom_filters.py` | Custom filters available in Django templates. |
| `utils/aws.py` | Shared AWS integration helpers. |
| `utils/email.py` | Email sending and welcome/contact email helpers. |

### `apps/ghl/` — GHL identity, OAuth, SSO, and lifecycle webhooks

| File or directory | Main responsibility |
| --- | --- |
| `apps.py` | Django app configuration. |
| `models.py` | Persists GHL users and locations and their active/account state. |
| `admin.py` | Admin registration and management for GHL records. |
| `serializers.py` | GHL-related serialization shared outside the API package. |
| `views.py` | Landing/auth pages and the OAuth callback. The callback exchanges the code, persists the user/location, initializes location plans, and returns to the auth page. |
| `urls.py` | Maps the landing page, auth page, OAuth callback, and webhook receiver. |
| `webhooks.py` | Accepts GHL webhook POSTs and dispatches install, uninstall, and plan-change events to Celery. |
| `tasks.py` | Asynchronous install, uninstall, and plan-change processing; updates active state/plans and sends notifications. The free-plan cleanup hook is intentionally a no-op until product-specific cleanup is added. |
| `services/ghl_services.py` | OAuth token exchange, company/location handling, GHL API calls, SSO key decryption, and GHL user/location persistence. |
| `api/urls.py` | Routes the GHL API endpoints. |
| `api/serializers.py` | Shapes GHL API request/response data. |
| `api/views/sso_handler.py` | Receives embedded-app SSO data, validates/decrypts it, and returns location/user/plan context to the frontend. |
| `api/views/contact_form.py` | Handles contact/support submissions from the frontend. |
| `api/views/__init__.py` | Package initializer for API views. |
| `migrations/` | Schema history for GHL user/location models. |
| `tests.py` | Tests for OAuth, SSO, webhook, and GHL behavior. |

### `apps/plans/` — catalog, feature defaults, and billing

| File or directory | Main responsibility |
| --- | --- |
| `apps.py` | Django app configuration. |
| `models.py` | Plan and plan-feature definitions, including external provider identifiers and subscription metadata. |
| `admin.py` | Admin configuration for plans and their feature defaults. |
| `constants.py` | Recognized plan-feature keys. |
| `signals.py` | Model lifecycle hooks for plan-related behavior. |
| `views.py` and `urls.py` | Server-rendered plan routes, if used. |
| `api/urls.py` | Plan API routes. |
| `api/views.py` | Plan listing and upgrade-related API handlers. |
| `api/serializers.py` | Plan and feature API response serializers. |
| `utils/plan_utils.py` | Resolves plans, including free/default plans and external plan IDs. |
| `utils/plan_feature_utils.py` | Reads plan-level feature defaults and produces feature maps/limits. |
| `utils/stripe_utils.py` | Stripe checkout, subscription upgrades/cancellations, and webhook event verification. |
| `webhook.py` | Stripe webhook request handler. |
| `management/commands/seed_plans.py` | Creates/updates development plan records. |
| `management/commands/seed_plans_prod.py` | Production-oriented plan seeding command. |
| `migrations/` | Schema history for plans and plan features. |
| `tests.py` | Tests for plan, feature, and billing behavior. |

### `apps/user_plan/` — per-location subscriptions and effective features

| File or directory | Main responsibility |
| --- | --- |
| `apps.py` | Django app configuration. |
| `models.py` | A location's selected plan, activation/renewal state, Stripe references, and per-location feature overrides. |
| `admin.py` | Admin interface for location plan and feature override records. |
| `signals.py` | Subscription-related model hooks, including Stripe cancellation behavior. |
| `views.py` | Server-rendered user-plan route, if used. |
| `api/urls.py`, `api/views.py`, `api/serializers.py` | API routing, current-plan behavior, and response representation. |
| `utils/user_plan_utils.py` | Creates/updates a location plan, synchronizes plan features, and resolves per-location overrides over plan defaults. |
| `migrations/` | Schema history for location plans and overrides. |
| `tests.py` | Tests for plan state and feature resolution. |

`UserPlanUtils.save_user_plan()` is the common plan write path. By default it
updates the location's plan and synchronizes its effective features. A location
override takes precedence over a plan default; a plan save re-syncs the keys
defined by that plan.

### `apps/google_review/` — Google places, reviews, and widget configuration

| File or directory | Main responsibility |
| --- | --- |
| `apps.py` | Django app configuration. |
| `models.py` | Google place connections, reviews, and per-location widget settings. |
| `admin.py` | Admin interface for Google Reviews records and settings. |
| `views.py` and `urls.py` | App-level HTML routing; API routes are currently defined in `api/urls.py`. |
| `api/urls.py` | Routes place search/connect/disconnect, review list/refresh, widget settings, and published-widget data requests. |
| `api/views.py` | API handlers for those operations and the public widget data response. |
| `api/serializers.py` | Input validation and JSON representations for places, reviews, and widget settings. |
| `validators.py` | Validation for widget configuration values, including custom CSS. |
| `pydantic_model.py` | Typed validation/normalization models used for external review/provider data. |
| `signals.py` | Invalidates cached widget data when related settings change. |
| `services/place_search.py` | Place search provider integration and normalization. |
| `services/place_connect.py` | Connects/disconnects a selected place to a GHL location and manages associated records. |
| `services/review_search.py` | Fetches and stores reviews for a connected place. |
| `services/serper_service.py` | Low-level Serper API client for place/review requests. |
| `services/widget_cache.py` | Caches published-widget data and invalidates it when necessary. |
| `services/base_cache_structure.md` | Notes on the widget cache data shape. |
| `migrations/` | Schema history for places, reviews, and widget settings. |
| `tests.py` | Tests for Google Reviews APIs, persistence, cache behavior, and validation. |

The Google Reviews API namespace is `/api/v1/google-review/`. The public
widget-data endpoint is separate from the embedded React APIs and supplies the
place, saved widget settings, and reviews required by a published widget.

## 4. React management app: `frontend/`

### Root/configuration files

| File or directory | Main responsibility |
| --- | --- |
| `.env.example` | Frontend environment-variable template. |
| `.env.production` | Production Vite values such as app/API URLs and optional support/analytics IDs. |
| `package.json` and lockfile(s) | JavaScript dependencies and Vite/build/lint scripts. |
| `vite.config.js` | Vite dev-server proxy and production build settings. Builds into `../static/react/` and emits the manifest Django uses. |
| `eslint.config.js` | ESLint rules. |
| `tailwind.config.js` | Tailwind content scanning and theme configuration. |
| `postcss.config.js` | PostCSS/Tailwind processing setup. |
| `Makefile` | Frontend command shortcuts. |
| `README.md` | Frontend-specific setup and development notes. |
| `public/` | Static files copied as-is into the frontend build, such as the favicon. |
| `src/index.html` | Vite HTML entry template containing the React mount element. |

### `frontend/src/` files and directories

| File or directory | Main responsibility |
| --- | --- |
| `main.jsx` | Browser entry point. Sets up React Query, routing, SSO/plan/toast providers, and optional analytics/support integrations. |
| `App.jsx` | Root app component and shared layout boundary. |
| `Routes.jsx` | Lazy-loaded page registry and URL-to-page mapping under `/custompage`. |
| `index.css` | Global styles, Tailwind layers, and application-wide defaults. |
| `services/api.js` | Shared API client and endpoint methods used by pages/hooks. |
| `constants/api_endpoints.js` | Central API path constants. |
| `constants/env_variables.js` | Frontend environment-value accessors. |
| `constants/icons.jsx`, `constants/images.js` | Shared icon and image references. |
| `hooks/queries.js` | React Query hooks for fetching and mutating application data. |
| `providers/sso/` | SSO context, provider, and hook; holds the current GHL user/location context and exposes feature checks. |
| `providers/userPlan/` | User plan context/provider/hook for plan-related UI state. |
| `providers/toast/` | Toast context, provider/UI, and hook for transient success/error messages. |
| `layouts/MainLayout.jsx` | Shared navigation and content shell for embedded pages. |
| `components/common/` | Shared presentation controls: alerts, badges, buttons, cards, dialogs, headers, loaders, inputs, and upgrade indicators. |
| `pages/dashboard/` | Main connected-place and review management screen, including search, connected place, and review dialogs. |
| `pages/connections/` | Displays/manages connected review sources and their review details. |
| `pages/widget-layouts/` | Widget layout selection and preview; `components/` contains layout-specific preview renderers and common preview utilities. |
| `pages/layout-settings/` | Widget appearance editor; `components/` contains style controls, CSS editor, preferences, and review-card preview. |
| `pages/installation/` | Shows information used to configure the HighLevel widget builder for the current location. |
| `pages/plan/` | Plan comparison and feature display components. The route is currently commented out in `Routes.jsx`. |
| `pages/contact-us/` | Support/contact form UI. |
| `pages/faq/` | Help and frequently asked questions. |
| `pages/NotFound.jsx` | Fallback page for unmatched routes. |
| `utils/crisp.jsx` and `utils/logrocket.jsx` | Optional support-chat and session-recording initialization. |
| `utils/utils.js` | Shared formatting and general UI helpers. |

The reusable common components are `AlertBox.jsx` (inline alert), `Badge.jsx`
(status/label), `Button.jsx` (shared button), `Card.jsx` (content container),
`ConfirmDialog.jsx` (confirmation modal), `Header.jsx` (page title/description),
`IconButton.jsx` and `IconOptionPopover.jsx` (icon controls and option picker),
`Loader.jsx` and `OverlayLoader.jsx` (loading indicators), and
`upgrade_plan_badge.jsx` (plan-upgrade affordance). `components/common/Input/`
contains `index.jsx` (input exports/wrapper), `InputCheckbox.jsx`,
`InputColor.jsx`, `InputText.jsx`, and `InputTextArea.jsx`.

The page-specific component directories keep UI close to the page that uses it:

* `pages/dashboard/components/`: `ConnectedPlace.jsx` and `PlaceCard.jsx`
  render place connection states/results; `SearchBox.jsx` handles place search;
  `ReviewModal/ReviewItem.jsx` and `ReviewModal/ReviewsModal.jsx` render review
  details.
* `pages/connections/components/`: `ConnectionRow.jsx` presents a connection;
  `ReviewsModal.jsx` presents its reviews.
* `pages/widget-layouts/components/`: individual `*Preview.jsx` files render
  badge, card, carousel, floating, grid, list, and content preview variants.
  `WidgetPreview.jsx` composes the active preview; `PlaceHeading.jsx` displays
  the place summary; `placeholderReviews.js` supplies preview-only examples;
  `styleUtils.js` and `widgetTheme.js` share preview styling/theme logic.
* `pages/layout-settings/components/`: `ComponentStyles.jsx`, `Customization.jsx`,
  and `CustomCSS.jsx` group editor sections; `EditorField.jsx`,
  `NumberField.jsx`, `RangeField.jsx`, `SegmentedField.jsx`, and
  `SelectField.jsx` are setting controls; `Preference.jsx` and
  `SectionHeader.jsx` structure settings; `ReviewCard.jsx` and `StarRating.jsx`
  preview review appearance.
* `pages/plan/components/`: `desktop_plan_table.jsx`,
  `mobile_plan_card_item.jsx`, and `feature_list_item.jsx` render responsive
  plan/feature comparisons.

The React app starts at `main.jsx`; providers establish the shared data/auth
contexts before `App.jsx` renders the route registry. In the GHL iframe, the SSO
provider obtains embedded user/location information from the Django SSO API.
Pages then use the API client and React Query hooks to read/update backend state.

## 5. GHL widget builder and published widget: `web-widget-app/`

The builder and its generated customer-facing widget are separate execution
contexts:

* The **builder** is the settings form loaded in HighLevel's editor.
* The **published widget** is generated HTML and JavaScript placed on a customer's
  page. It fetches the latest saved data from Django when the page loads.

### Builder project files

| File or directory | Main responsibility |
| --- | --- |
| `.env.example` and `.env.production` | Builder API URL configuration for local and production builds. |
| `.gitignore` | Excludes local dependencies, environment files, and generated output. |
| `package.json` and `package-lock.json` | Builder dependencies and `dev`, `build`, `preview`, and smoke-test commands. |
| `vite.config.js` | Vite port/base path and local API proxy configuration. |
| `index.html` | Builder page shell and mount point. |
| `public/favicon.svg` | Builder favicon. |
| `README.md` | Customer/operator-oriented builder setup and usage. |
| `STRUCTURE.md` | Detailed builder and generated-widget flow reference. |
| `scripts/smoke-test.mjs` | Node/jsdom smoke tests for the builder/widget behaviors without a live GHL session. |
| `src/main.js` | Loads builder styles and starts the builder UI. |
| `src/builder.js` | Validates IDs, coordinates builder state, displays errors, handles preview, and emits generated code to GHL. |
| `src/config.js` | Reads the configured API URL and constructs endpoint URLs. |
| `src/installation.js` | Validates submitted widget/location identifiers against the backend installation/data endpoint. |
| `src/ghl.js` | Bridges to GHL's embedded editor through Postmate, reads saved element data, and emits generated widget code. |
| `src/style.css` | Styles the builder interface; these styles are not the published widget's styles. |
| `src/settings/panel.js` | Builds and manages the builder's settings UI and reports settings edits. |
| `src/settings/schema.js` | Defines settings fields, defaults, and allowed values. |
| `src/settings/dom.js` | DOM helpers used by the settings panel. |
| `src/settings/api.js` | Loads/saves the settings used in the builder. |
| `src/settings/autosave.js` | Coordinates deferred/draft settings persistence and related save behavior. |

### Widget generation and runtime files

| File or directory | Main responsibility |
| --- | --- |
| `src/widget/generateWidget.js` | Coordinates generation and returns the HTML, JavaScript, and GHL element-store values. |
| `src/widget/createHtml.js` | Creates the widget's root HTML container. |
| `src/widget/createCss.js` | Loads the runtime stylesheet for embedding in generated widget code. |
| `src/widget/createJs.js` | Assembles runtime modules and configuration into the generated JavaScript. |
| `src/widget/runtime/api.js` | Requests widget data from the backend. |
| `src/widget/runtime/bootstrap.js` | Starts the published widget, retrieves data, and applies eligible draft preview configuration. |
| `src/widget/runtime/renderer.js` | Selects and invokes a layout renderer. |
| `src/widget/runtime/filters.js` | Filters reviews according to widget settings. |
| `src/widget/runtime/helpers.js` | Shared rendering, DOM, and formatting helpers. |
| `src/widget/runtime/jquery.js` | Supplies/isolates jQuery for the generated runtime when needed. |
| `src/widget/runtime/theme.js` | Converts saved style settings into runtime theme behavior. |
| `src/widget/runtime/components/` | Shared pieces: avatar, content, header, review card, review text, and star rating. |
| `src/widget/runtime/layouts/` | Separate layout renderers for card, carousel, collection, floating, grid, list, and rating badge. |
| `src/widget/runtime/styles/widget.css` | CSS scoped to the widget's own root/classes so it can coexist with customer-page styles. |

Within those runtime directories, `components/avatar.js`,
`components/content.js`, `components/header.js`, `components/review-card.js`,
`components/review-text.js`, and `components/stars.js` build the reusable widget
elements. `layouts/card.js`, `carousel.js`, `collection.js`, `floating.js`,
`grid.js`, `list.js`, and `rating-badge.js` implement the individual display
types. These modules are assembled into the generated script; they are not
loaded as separate scripts by a customer's page.

The builder verifies the provided installation information before sending code to
GHL. Generated widget code stores identifiers, not a snapshot of reviews. A
published page requests current place/review/settings data from Django so updates
made in the management app can take effect without rebuilding the element.

## 6. Templates, static files, and runtime outputs

### `templates/`

| File or directory | Main responsibility |
| --- | --- |
| `templates/index.html` | Django landing page. |
| `templates/auth/page.html` | OAuth/authentication status page shown after authorization. |
| `templates/react/index.html` | React shell rendered for `/custompage` and nested frontend routes; template tags select dev-server assets or the built manifest. |
| `templates/email/welcome.html` | Welcome email body. |
| `templates/email/contact-us.html` | Contact/support email body. |

### `static/`

| Path | Main responsibility |
| --- | --- |
| `static/react/` | Vite's output directory for the React app: manifest, HTML/CSS/JS chunks, compressed variants, and fonts/images. Django's template tag references these assets in production. Rebuild this directory from `frontend/`; hashed bundle filenames are generated, not hand-maintained source. |
| `static/react/index.js` | Current built entry asset in the checked-in output; treat it as generated output rather than the source of UI behavior. |

Production `collectstatic` copies Django-discoverable static assets into
`STATIC_ROOT` (configured as `assets/`). `static/react/` is the frontend build
input to that collection step. The widget builder's production build is output
under `web-widget-app/dist/`, which the deployment's Nginx configuration serves
at `/widget/`.

### Local/generated directories

These are not application source and should not be edited as the source of truth:

| Path | Purpose |
| --- | --- |
| `.venv/` | Local Python virtual environment. Recreated from `requirements.txt`. |
| `frontend/node_modules/`, `web-widget-app/node_modules/` | Installed JavaScript dependencies. Recreated from the respective package manifest/lockfile. |
| `web-widget-app/dist/`, `static/react/`, `assets/` | Built or collected static output. Recreated by frontend builds and `collectstatic`. |
| `logs/` | Local/deployment application and request logs. Preserve separately if required for operations/audit. |
| `db.sqlite3` | Local database file when SQLite is selected; production commonly uses PostgreSQL. Database data is not a disposable build artifact. |

## 7. Install and start the application

There are two meanings of "install" in this repository: installing dependencies
and starting the hosted service, and installing the app into a customer's GHL
account. The steps below cover both.

### A. Local developer installation

Prerequisites: a supported Python runtime, Node.js, the package manager used by
the frontend, and optionally PostgreSQL/Redis for local integration testing.

1. Create and activate a Python environment, then install backend dependencies:

   ```bash
   python -m venv .venv
   source .venv/bin/activate
   make install
   ```

   `make install` installs `requirements.txt` using `.venv/bin/python`.

2. Copy `.env.example` to `.env` and set valid local values. At minimum the
   backend needs `SECRET_KEY`, `BASE_URL`, and a working database configuration.
   GHL OAuth/SSO, email, Redis, Stripe, AWS, and Serper settings are needed for
   the corresponding integrations. Do not commit real credentials.

3. Prepare the database:

   ```bash
   make migrate
   make seed_plans
   ```

   If new model fields have been added during development, first run
   `make migrations` and review the generated migration, then apply it with
   `make migrate`.

4. Install frontend dependencies in `frontend/`, copy its `.env.example` to
   `.env`, then run the dev server or build the production bundle:

   ```bash
   cd frontend
   yarn install
   yarn dev
   # or: yarn build
   ```

   The production build writes to `static/react/`. For a built frontend served
   by Django, run the backend and use `make collect` when required.

5. In another terminal, activate the Python environment and start Django:

   ```bash
   source .venv/bin/activate
   make run
   ```

   `make run` invokes Django's development server. For webhook integration
   testing, run Redis and a separate worker with `make worker`.

6. To develop the GHL widget builder, configure `web-widget-app/.env`, install
   its dependencies, and run it independently:

   ```bash
   cd web-widget-app
   npm ci
   npm run dev
   npm test
   ```

   The builder runs on its own Vite port and is not launched by Django.

### B. Production service installation

The detailed, executable server setup is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
At a high level, installation provisions:

1. A Linux host, Python/Node toolchains, PostgreSQL, Redis, Nginx, and TLS/DNS.
2. The code and a Python virtual environment populated from `requirements.txt`.
3. A private backend `.env` with production URL, GHL credentials, database,
   Redis, and integration settings.
4. The React build (`frontend/` → `static/react/`) and widget builder build
   (`web-widget-app/` → `web-widget-app/dist/`).
5. Database migrations, plan seed data, and a Django admin account.
6. `collectstatic`, which stages Django static assets under `assets/`.
7. Gunicorn/systemd for Django, a separate Celery worker/systemd service for
   asynchronous webhook jobs, and Nginx routing for Django, static assets, and
   the widget builder.

For changes after initial setup, use the redeployment sequence in the deployment
guide: update code/dependencies, rebuild both frontends, apply migrations,
collect static files, then restart the services.

## 8. Customer installation in GoHighLevel

The application's **customer install** is separate from installing Python/npm
dependencies or deploying the server.

1. A user starts the app's GHL Marketplace OAuth flow and chooses a location (or
   installs at company level, depending on the app configuration).
2. GHL redirects to `/authorize-handler/` with an OAuth code.
3. `apps/ghl/views.py` exchanges that code through `GhlService`, creates or
   updates the GHL user, and resolves the location(s). It persists location
   details and creates/updates a per-location plan record.
4. GHL also sends an `INSTALL` event to `/webhook-handler/`. The webhook handler
   selects the matching Celery task and responds before the task completes.
5. The install task reactivates the user and, when the event includes a
   `locationId` and `userId`, the location's plan; it refreshes that location's
   information and sends the install notification. The OAuth callback handles
   company installs by resolving/provisioning their installed locations. Redis
   must be reachable and a Celery worker must be running for queued lifecycle
   work to complete.
6. When the user opens `/custompage`, the React app requests embedded SSO data.
   Django validates the SSO payload and provides the location context and
   effective plan features. The UI then calls the location-scoped APIs.
7. To publish a review widget, connect a Google place in the app, configure the
   desired layout/settings, open the GHL widget builder, and verify the
   location/widget configuration. The builder emits the widget code to GHL;
   the published page fetches saved review data from the backend at runtime.

### Important routes

| Route | Responsibility |
| --- | --- |
| `/` | Django landing page. |
| `/auth/page/` | OAuth result/authentication page. |
| `/authorize-handler/` | GHL OAuth callback. |
| `/webhook-handler/` | GHL install, uninstall, and plan-change webhook receiver. |
| `/custompage` and nested paths | React management application. |
| `/api/v1/ghl/` | SSO and contact-form API namespace. |
| `/api/v1/plans/` | Plan API namespace. |
| `/api/v1/user-plan/` | Current location plan API namespace. |
| `/api/v1/google-review/` | Place, review, settings, and public widget-data API namespace. |
| `/admin/` | Django admin. |
| `/swagger/` | API schema UI. |
| `/widget/` | Widget builder in the production Nginx setup. |

The exact leaf endpoints are defined by each app's `api/urls.py`. The
Google Reviews routes include place search/current/connect/disconnect, review
list/refresh, widget settings, and the public widget-data request.

## 9. Customer uninstall and hosted-service removal

These are different operations and have different data consequences.

### A. Customer removes the app from GHL

GHL sends an `UNINSTALL` webhook to `/webhook-handler/`; the receiver queues
`process_ghl_uninstall_webhook_task`:

* **Location-level uninstall:** the location is marked inactive and its welcome
  email flag is reset. If a location plan exists, an associated Stripe
  subscription is canceled when applicable, the location is moved to the free
  plan with an inactive status, plan features are synchronized, and an
  uninstall notification is sent.
* **Company-level uninstall:** the company user and its locations are marked
  inactive.
* The task does **not** generally delete the GHL user/location, Google place,
  review, widget settings, or database rows. The free-plan cleanup hook is
  currently a no-op, so product-specific resource pruning is not performed
  automatically.

Webhook processing is asynchronous. A successful HTTP response means the event
was accepted for processing, not necessarily that the Celery task has completed.
Check worker logs when the expected state change or notification is missing.

Uninstalling the marketplace app is also not a substitute for removing widget
elements from already-published customer pages or for applying a data-retention
policy. Remove those page elements and handle retained data according to the
product's operational/privacy requirements.

### B. Operator decommissions the hosted application

This repository does not provide a one-command server uninstall. A controlled
decommission should be performed by the deployment operator:

1. Announce downtime and decide whether customer GHL installs should first be
   uninstalled or migrated.
2. Disable/retire the GHL Marketplace app and webhook/redirect configuration,
   and remove external integrations that should no longer call this service.
3. Stop and disable the Django/Gunicorn and Celery systemd services using the
   service names from the deployment guide. Remove or disable the associated
   Nginx site only after confirming traffic has moved or is no longer needed.
4. Decide how to retain or export the PostgreSQL database, logs, static files,
   uploads, and backups. These contain operational/customer data and are not
   equivalent to generated build files.
5. Revoke/rotate GHL, Stripe, Serper, email, AWS, Redis/database, and TLS-related
   credentials as appropriate. Remove DNS and cloud resources only after
   dependencies and retention requirements have been checked.
6. Delete the application checkout and provisioned infrastructure only after
   backups and data-retention decisions have been verified.

Removing `.venv/`, `node_modules/`, or generated bundles only removes local
dependencies/output; it does not uninstall a GHL customer's app, stop a
production service, or erase database records.

## 10. Plan and feature lifecycle

Plan state is per GHL location. `PlanFeature` defines a default feature set for a
plan; `UserPlanFeature` can override a feature for one location. The location
override wins when present. `UserPlanUtils.save_user_plan()` is the normal
subscription write path for installs, plan changes, renewals, and cancellation
flows, and synchronizes the feature set unless explicitly told not to.

```text
GHL OAuth / webhook ─┐
GHL plan change ─────┼─> resolve Plan -> save UserPlan -> sync effective features
Stripe event ────────┘
```

Feature checks are made server-side with `UserPlanUtils` helpers. The SSO/user
plan APIs also return feature data for UI gating; frontend gating is not a
replacement for backend authorization.

Stripe subscription utilities and a webhook handler exist under `apps/plans/`,
but `apps/plans/urls.py` is not included by the root URL configuration shown in
`base/urls.py`. Do not assume Stripe webhook events are reachable in a deployed
environment until the intended route is explicitly mounted and verified.

## 11. Where to make common changes

| Change | Primary locations |
| --- | --- |
| Add a backend feature/app | Create `apps/<feature>/`, register it in `PROJECT_APPS`, add migrations/API URLs, include its API URL module in `base/api_urls.py`, and add tests. |
| Change a GHL OAuth/webhook flow | `apps/ghl/views.py`, `apps/ghl/webhooks.py`, `apps/ghl/tasks.py`, and `apps/ghl/services/ghl_services.py`. |
| Add/change a plan feature | `apps/plans/constants.py`, plan feature model/admin/utilities, `apps/user_plan/utils/user_plan_utils.py`, API/SSO serializers, and corresponding tests. |
| Change Google place/review behavior | `apps/google_review/api/`, `apps/google_review/services/`, models/serializers, and `frontend/src/pages/dashboard/`. |
| Change the embedded UI | `frontend/src/pages/`, `components/`, `services/api.js`, `hooks/queries.js`, and `Routes.jsx` as appropriate. |
| Change builder behavior or GHL editor communication | `web-widget-app/src/builder.js`, `src/ghl.js`, or `src/installation.js`. |
| Change the generated published widget | `web-widget-app/src/widget/` and especially its runtime modules/styles. Rebuild the builder and run `npm test`. |
| Change production hosting | `docs/DEPLOYMENT.md`, server environment/configuration, systemd, and Nginx—not the generated bundles alone. |

## 12. Useful commands

| Command | Purpose |
| --- | --- |
| `make install` | Install Python dependencies into `.venv`. |
| `make migrations` | Generate Django migrations for model changes. |
| `make migrate` | Apply database migrations. |
| `make seed_plans` | Seed plan records. |
| `make superuser` | Create a Django admin account. |
| `make run` | Start the local Django development server. |
| `make worker` | Start a local Celery worker with file watching for development. |
| `make build` | Build the React app into `static/react/`. |
| `make collect` | Run Django `collectstatic` into `assets/`. |
| `cd frontend && yarn lint` | Lint the React application. |
| `cd web-widget-app && npm test` | Run widget builder/runtime smoke tests. |

`make worker` is a development convenience; production uses a dedicated
supervised Celery service as described in the deployment guide.
