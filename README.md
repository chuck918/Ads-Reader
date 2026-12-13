# AdsReader Frontend

A React + Tailwind CSS frontend for the AdsReader insights monitoring application.

## Features

- Sign-in with a JWT token that is checked on startup; you are signed out automatically when it expires
- Dashboard (Home): totals, daily reach, engagement, views and spend charts, PDF export
- Overview: daily metrics table with period totals and Excel export
- Analytics: engagement rate, weekday averages and top days, PDF export
- One page selector and date range, shared by every dashboard page
- Responsive sidebar navigation

## Tech Stack

React 18, React Router 7, Tailwind CSS 3, Vite 8, Axios, ApexCharts, jsPDF + html2canvas, SheetJS.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure the backend URL:
   ```bash
   cp .env.example .env.local
   ```
   Then set `VITE_API_URL` in `.env.local` to the backend's base URL.
   `.env.local` is git-ignored.
3. Start the development server:
   ```bash
   npm run dev
   ```

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Vitest) |

## Deployment

Vite reads `VITE_API_URL` when it builds the app, so set it as an environment variable in your hosting
provider (Vercel, Netlify, etc.) before building. If it is missing, every API call fails
with a "backend URL is not configured" message.

## Project Structure

```
src/
├── components/   # Shared UI: DashboardHeader, Dropdown, DateRangePicker, Chart, ChartCard, InsightsState, ...
├── contexts/     # AuthContext (sign-in), InsightsContext (filters + fetched insights), SidebarContext
├── hooks/        # usePdfExport
├── layouts/      # DashboardLayout
├── pages/        # auth/ and dashboard/ pages
├── services/     # api.js (axios instance, token handling), pages.js (page and insights endpoints)
└── utils/        # insights aggregation, formatting, PDF export, chart colors (with tests)
```

## Authentication

The token is stored in localStorage under `access_token` and sent as a `Bearer` header.
A 401 from the backend clears it and returns the user to the login page.

## Accounts and platforms

- Accounts are created by admins in **Settings** (`POST /admin/create-user`, roles `client` or `admin`).
  Sign-in tries `/admin/login` first, then `/api/signin`, so both admins and clients use the same login form.
- The backend has no self-service sign-up or password reset, so those screens tell the user to contact an admin.
- Facebook insights come from `/api/pages/{id}/facebook/insights`. Instagram comes from
  `/api/pages/{id}/instagram/insights` and currently reports reach only, so Instagram dashboards show
  "not available" for the other metrics.
