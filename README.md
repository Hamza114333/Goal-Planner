# Goal Planner (2027) — Personal Growth & Ibadah Dashboard

A clean, installable personal planner for **2027** with a dedicated **executive infographic dashboard**, **separate data entry modules**, a **live REST API backed by external MongoDB Atlas (`goplanner`)**, and **PWA + Android APK install support**.

## Features Included

1. **Dashboard (Executive Infographic Overview)** — Pure visual analytics with zero form clutter:
   - Overall 2027 score ring & pillar breakdown
   - 12-Month Books Reading shelf (per-book % ring & bar + monthly pages chart)
   - Daily Prayers consistency graph (Full Year monthly stacked chart + Daily per-month view + Fajr/Dhuhr/Asr/Maghrib/Isha breakdown + 365-day heatmap)
   - Quran Hifz 10-Para × 18-Page visual matrix (180 total pages)
   - Tahajjud, Walk & Dars-e-Quran grouped monthly bar chart + 12-month day-by-day calendars
   - YouTube Audio Books 6-book dual-stage pipeline (Uploaded vs Recorded vs Pending)
   - **Sample Preview Mode** to explore populated infographics without affecting real saved data
2. **Books Reading** — Add 1 book per month, log pages read, and review session history.
3. **Daily Prayers** — Fast day logger (`Jama'ah`, `Prayed`, `Qaza`, `Missed`) plus full-month interactive matrix.
4. **Quran Hifz** — Customize 10 Paras (1–30), each with 18 interactive page tiles (`Pending → Memorized → In Progress`).
5. **Tahajjud · Walk · Dars-e-Quran** — Dedicated tabs with interactive 2027 month calendars and history log.
6. **YouTube Audio Books** — Track 6 books with chapter counters, status chips (`Todo → Rec → Live`), and playlist link.
7. **Weight Goal (75 kg)** — Track start/target weight, weigh-ins, live trend chart, and progress ring.
8. **Family & Outings** — Track outings with wife and wife's parents visits with auto-calculated stay days.
9. **Monthly New Skills (2/month)** — Track 24 skills/year with category, status, and takeaway notes.
10. **Backup, Settings & Install** — Theme toggle, live API health check, optional API access token, JSON export/import backup, **Install Web App (PWA)**, and configurable **Android APK download** slot.

## Live API & External MongoDB Storage

The app exposes two serverless/Node API endpoints shared by Vercel (`api/`), `server.mjs`, and Vite dev middleware:

- `GET /api/health` — Reports API status, storage mode (`mongodb`, `disk`, or `unconfigured`), external database connectivity, latency, and whether `API_ACCESS_TOKEN` is enabled.
- `GET /api/data` — Reads the saved planner document from MongoDB (`goplanner.planner_documents`).
- `POST /api/data` and `PUT /api/data` — Validates schema & payload size (4 MB cap) and upserts the planner document to MongoDB.

### Environment Variables

See [`.env.example`](.env.example):

```env
MONGODB_URI=mongodb://USER:PASSWORD@HOST:27017/goplanner?ssl=true&authSource=admin&retryWrites=true&w=majority
MONGODB_DB=goplanner
# Optional: protect /api/data with Bearer token authentication
API_ACCESS_TOKEN=your-random-secret
# Optional: enable Android APK download button once you provide an APK file or release link
VITE_APK_URL=
```

> Never commit `.env.local` or real database credentials to Git. Local personal planner data in `data/planner-2027.json` is also excluded via `.gitignore`.

## Install as App (Website PWA & Android APK)

- **Website Install (PWA)**: Ships with `public/manifest.webmanifest`, `public/sw.js` (offline app shell, never caches `/api/*`), and PNG/SVG app icons. Open the deployed HTTPS site in Chrome/Edge (Android or Desktop) to click **Install Planner App**, or on iOS Safari use **Share → Add to Home Screen**.
- **Android APK Download**: Place your APK file in `public/downloads/` (or host it on GitHub Releases) and set `VITE_APK_URL` before building/deploying to activate the **Download Android APK** button in **Backup & Settings**.

## Local Run & Testing

```powershell
npm.cmd install
npm.cmd test
npm.cmd run build
npm.cmd start
```

Or double-click **`Start-Planner.bat`** on Windows (starts at `http://localhost:4173` and saves locally to `data/planner-2027.json` when `MONGODB_URI` is unset).

For development:

```powershell
npm.cmd run dev
```
