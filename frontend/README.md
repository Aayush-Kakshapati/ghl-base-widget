# GHL Base — Frontend

React frontend for the GHL Base project. Built with **React 19**, **Vite**, **Tailwind CSS**, and **React Query**. It renders inside a GoHighLevel custom page (iframe) and authenticates via the GHL SSO token.

## Pages

- **Dashboard** — basic account/SSO info and current plan
- **Plans** — plan comparison + upgrade
- **FAQ**
- **Contact Us**

## Tech stack

- **React 19** with hooks
- **Vite** for build/dev
- **Tailwind CSS** for styling
- **React Query** for data fetching
- **React Router** for routing

## Scripts

```bash
yarn install
yarn dev       # Vite dev server
yarn build     # build into ../static/react (served by Django)
yarn lint      # eslint
```

## Environment

Copy `.env.example` to `.env` and set:

- `VITE_APP_NAME` — app name shown in the header
- `VITE_APP_URL` / `VITE_API_BASE_URL` — backend origin + API base
- `VITE_LOGROCKET_ID`, `VITE_CRISP_WEBSITE_ID` — optional integrations

## Structure

```
src/
  pages/          Dashboard, plan, faq, contact-us, NotFound
  layouts/        MainLayout (topbar + nav)
  providers/      SSO, userPlan, toast contexts
  hooks/          React Query hooks (plan list, user plan info)
  services/       api.js — fetch wrappers
  constants/      api endpoints, env vars, icons, images
  components/     shared UI components
```
