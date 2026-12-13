# AdsReader Frontend

A React + Tailwind CSS frontend for AdsReader: live ad dashboards and monthly client reports across Meta
(Facebook + Instagram), Google Ads, TikTok and LinkedIn. It talks to the AdsReader backend (the separate
`AdsReader-Backend` project, FastAPI).

## Features

- **All clients** (staff, the landing page): every client's spend, conversions, cost per conversion and return
  on ad spend side by side, budget pacing, latest report, and a "Needs attention" list (drafts to review,
  failing syncs, rising costs, over- or underspending). Needs backend `GET /portfolio`.
- **Dashboard, Daily breakdown, Campaigns & trends**: spend, impressions, clicks, conversions, cost per click and
  per conversion, and return on ad spend for any client, platform and date range, compared with the days just
  before. Trend sparklines, a switchable chart, plain-language "What stands out" notes, sortable tables,
  campaign search, date presets (last 7/30/90 days, this or last month, ...), PDF and Excel export.
- **Benchmarks** (staff): how opted-in clients in an industry perform (typical range and median per metric), with
  a prospect check: enter a prospect's numbers to see where they sit. Useful for pitching new clients.
- **Reports**: monthly reports drafted by the backend (rule checks plus an AI write-up). Staff review the
  checks, edit the write-up, approve, then share a web link, email the PDF, or download PDF, PowerPoint
  or Excel. Clients see only their approved reports.
- **Shared report page** (`/reports/shared/<token>`): the public page behind a report's share link. No sign-in needed.
- **Clients** (admins and managers): client details, linked ad accounts and syncing.
- **Users & access** (admins): users and their roles, and the ad platform logins.
- **Profile**: account details, appearance (light, dark or match the device) and password change.

The interface uses one set of color tokens (`src/index.css`, `tailwind.config.js`) for light and dark mode,
Inter for type and [Lucide](https://lucide.dev) icons. Chart colors (`src/utils/chartColors.js`) keep each
platform the same color everywhere and were checked for color-blind separation and contrast in both modes.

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
   Then set `VITE_API_URL` in `.env.local` to the backend's base URL, e.g. `http://localhost:8000`.
   On the backend, add this app's address (`http://localhost:5173` in development) to `CORS_ORIGINS`, and set
   `PUBLIC_REPORT_BASE_URL` to `http://localhost:5173/reports/shared` so share links open the shared report page.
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
├── contexts/     # AuthContext (sign-in), InsightsContext (client, platform and date filters + fetched metrics), SidebarContext
├── hooks/        # usePdfExport
├── layouts/      # DashboardLayout
├── pages/        # auth/, dashboard/, reports/ (list, review, shared link) and clients/
├── services/     # api.js (axios instance, token handling), clients.js, reports.js, users.js
└── utils/        # date and metric helpers, formatting, PDF export, chart colors (with tests)
```

## Authentication

The token is stored in localStorage under `access_token` and sent as a `Bearer` header.
A 401 from the backend clears it and returns the user to the login page.

## Roles

- **Admin**: everything, including users and platform logins (Settings).
- **Manager**: clients, ad accounts, syncing, and reviewing, approving and sending reports.
- **Client**: dashboards and approved reports for their own clients only.

The backend enforces these; the app only hides what a role can't use.
There is no self-service sign-up or password reset: admins create accounts, and users change their
password on the Profile page.
