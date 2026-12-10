# GHL Base Project

A minimal **GoHighLevel (GHL) marketplace app** starter built with **Django + Django REST Framework** on the backend and **React (Vite + Tailwind + React Query)** on the frontend.

It handles everything a new GHL app needs on day one — nothing more — so you can clone it and start building your actual feature on top:

- **App install / uninstall** (OAuth + marketplace webhooks)
- **Auth** (GHL OAuth authorize flow + SSO token decryption)
- **Plan change** (install / uninstall / plan-change webhooks, Stripe upgrade flow, GHL plan upgrade redirect)
- **Core GHL plumbing** (users, locations, per-location plans, contact form, notifications)

## Google Reviews documentation

The current Google Reviews implementation and frontend are documented in [docs/GOOGLE_REVIEWS_STATUS.md](docs/GOOGLE_REVIEWS_STATUS.md). The production publishing plan, public widget architecture, funnels, and launch checklist are in [docs/PUBLISHING_GOOGLE_REVIEWS.md](docs/PUBLISHING_GOOGLE_REVIEWS.md).

Any project-specific feature (e.g. QR codes, calendars, reporting) is intentionally **not** included — add it as a new app.

For a detailed map of the repository, file/folder responsibilities, and the
development, deployment, GHL installation, and uninstall lifecycles, see
[APPLICATION_STRUCTURE.md](APPLICATION_STRUCTURE.md).

## Project structure

```
base/                     Django project config (settings, urls, celery, wsgi/asgi)
apps/
  core/                   Shared mixins, decorators, exceptions, utils, notifications
  ghl/                    GHL install/auth/SSO/webhooks + contact form
  plans/                  Plan definitions + upgrade (Stripe / GHL) endpoints
  user_plan/              Per-location plan state
frontend/                 React app (Vite). Builds into static/react/
templates/                Django templates (landing, auth, email)
static/                   Static assets + built React bundle
```

### Backend apps

| App         | Responsibility |
|-------------|----------------|
| `core`      | `ExtraFieldsModelsMixin`, base viewset, exception handling, email/notification helpers |
| `ghl`       | OAuth authorize handler, SSO decrypt endpoint, install/uninstall/plan-change webhooks + async tasks, contact form. GHL API/OAuth/SSO/persistence logic lives in `ghl/services/ghl_services.py` (`GhlService`, `GhlApiService`) |
| `plans`     | `Plan` (with `subscription_type`: none/monthly/yearly) + `PlanFeature` models, plan list + upgrade endpoints, plan-feature helpers |
| `user_plan` | `UserPlan` (a location's active plan, renew date, Stripe references) + location→feature resolvers |

### Plan-based features (with per-location overrides)

Features resolve in **two layers** — a plan default, optionally overridden for a
specific GHL location (user):

```
location  →  UserPlan  ├─ UserPlanFeature (per-location override)   ← wins
                       └─ Plan → PlanFeature (plan default)          ← fallback
```

- Declare well-known keys in [`apps/plans/constants.py`](apps/plans/constants.py) (`PlanFeatureKey`).
- **Plan default** — `PlanFeature` rows, inline on the Plan admin. Each carries a `label` + `description` (shown on the plans page), an `is_enabled` toggle, and an optional numeric `limit`. Changing one affects **every** location on that plan.
- The plans page renders these features per plan (title, description, and a check / cross / limit value) via the plans list API.
- **Per-location override** — `UserPlanFeature` rows, inline on the User Plan admin. This grants/revokes a feature for **one** location only, winning over the plan default. Because the `UserPlan` row is stable per location, an override survives plan changes.
- Check access in code (override-aware):
  - `UserPlanUtils.location_has_feature(location_id, key)` / `location_feature_limit(location_id, key)`
  - Plan-only: `PlanFeatureUtils.plan_has_feature(plan, key)` / `plan_feature_limit(plan, key)`
- Set/clear an override programmatically:
  - `UserPlanUtils.set_location_feature(location_id, key, is_enabled=True, limit=None)`
  - `UserPlanUtils.clear_location_feature(location_id, key)`
- The **effective** (merged) feature map is exposed to the frontend in the SSO payload and the user-plan API; gate UI with `useSSO().hasFeature(key)` / `featureLimit(key)`.

### Setting a plan: one common function

Every subscription lifecycle event — install, upgrade, downgrade, renew, cancel —
goes through **`UserPlanUtils.save_user_plan(location_id, plan, ...)`**. It upserts
the location's `UserPlan` and then **syncs the location's features to the plan**
(`sync_features_to_plan`), so plan state and feature state always move together.

```
install / auth ─┐
plan-change     ├─→ create_plan / update_location_plan ─┐
stripe webhook ─┘   (subscribe/renew/cancel/fail)       ├─→ save_user_plan ──→ upsert UserPlan
                                                          ┘                  └─→ sync features to plan
```

`sync_features_to_plan` materialises the plan's `PlanFeature` rows onto the location
as `UserPlanFeature` rows and removes overrides for keys the plan no longer defines.
**Apply manual per-location grants after the plan is saved** — they persist until the
next plan save re-syncs them. Pass `sync_features=False` to `save_user_plan` to skip
the feature sync for a given write.

### Frontend pages

Only the base pages are shipped: **Dashboard** (basic SSO/account info), **Plans**, **FAQ**, **Contact Us**.

## Getting started

### Backend

```bash
python -m venv .venv && source .venv/bin/activate
make install                 # pip install -r requirements.txt
cp .env.example .env         # fill in GHL / DB / email / Stripe values
make migrate
make seed_plans              # create Free + Basic plans (edit external_plan_id first)
make run                     # http://localhost:8000
```

### Frontend

```bash
cd frontend
cp .env.example .env         # set VITE_APP_NAME / VITE_API_BASE_URL
yarn install
yarn build                   # outputs to ../static/react (served by Django)
# or: yarn dev                for the Vite dev server
```

### Celery worker (webhooks are processed async)

```bash
make worker
```

## Extending the base

1. Create a new app under `apps/` and add it to `PROJECT_APPS` in [`base/settings.py`](base/settings.py).
2. Wire its API routes in [`base/api_urls.py`](base/api_urls.py).
3. Gate functionality by plan: add a key to `PlanFeatureKey`, toggle it per plan in the admin, and check it with `UserPlanUtils.location_has_feature(location_id, key)`. For downgrade cleanup (pruning resources over a limit), fill in the `__handleFreePlanSet` hook in [`apps/ghl/tasks.py`](apps/ghl/tasks.py) (currently a no-op).
4. Add frontend pages/routes in [`frontend/src/Routes.jsx`](frontend/src/Routes.jsx).
