# CivicPulse AI: Frontend

**Turning citizen grievances into actionable intelligence.**
Team CODENOVA · HackNorth: Polar Edition · Track 1, PS 1.3 (Petition Triage Engine for Citizen Grievances)

React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · Recharts · React Leaflet (OpenStreetMap) · Framer Motion · Axios · Lucide icons

---

## 1. Run it (Windows PowerShell)

```powershell
cd ~\hacknorth_project\frontend
npm install
copy .env.example .env
npm run dev
```

Open **http://localhost:5173**. Teammates on the same Wi-Fi can use the “Network” address Vite prints.

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Type-check and production build into `dist/` |
| `npm run preview` | Serve the production build locally |

## 2. Demo mode vs API mode

Set in `.env` and restart `npm run dev` after changing it.

| `.env` | Behaviour |
|---|---|
| `VITE_DATA_MODE=mock` (default) | 110 **synthetic** petitions (`src/data/mockPetitions.ts`). New submissions are analysed by **labelled keyword rules** (`src/data/demoSimulator.ts`), never presented as the AI model. A “Demo mode” badge shows everywhere. Data lives in memory and resets on page reload. |
| `VITE_DATA_MODE=api` | Calls the FastAPI backend at `VITE_API_BASE_URL`. The header shows *API connected* / *API unreachable*. |

> Your `localhost` is **not** the backend developer’s computer. Use their LAN IP, e.g.
> `VITE_API_BASE_URL=http://192.168.1.20:8000`, and ask them to run `uvicorn main:app --host 0.0.0.0 --port 8000` and allow your origin in CORS.

## 3. Pages

| Route | Page |
|---|---|
| `/` | Landing page |
| `/submit` | Citizen petition submission (4 steps: describe → location → review → submitted) |
| `/track`, `/track/:ref` | Citizen tracking with status timeline |
| `/admin` | Government Intelligence Dashboard (command centre) |
| `/admin/petitions` | Petition management: search, filters, date range, sorting, pagination, table/card views |
| `/admin/petitions/:ref` | Petition detail: AI analysis, duplicate graph, officer review (human in the loop) |
| `/admin/map` | Intelligence Map: clusters, hotspots, filters, location search, map/list toggle |
| `/admin/analytics` | Analytics & generated insights |
| `/admin/recommendations` | Rule-based action recommendations (need human approval) |
| `/admin/settings` | Profile, notifications, dashboard, theme, department preferences, about |

## 4. Five-minute demo script

1. Open `/`, then click **Submit a Petition**.
2. Click the example **“Water pipe leaking near Central Bus Stand”** → Continue → Continue → tick the box → Submit.
3. Show department, urgency, explanation and summary on the success screen.
4. **Submit another** → example **“Broken pipeline at Gandhipuram bus stand”** → submit. The earlier petition appears under *Similar earlier petitions*.
5. Click **Open in official view** (or **Official login** → Petitions → the new row).
6. Show the AI analysis and the duplicate relationship graph; **Confirm duplicate**.
7. In *Officer review* set Status → Under Review, add a note, **Save decision** → confirm.
8. Sidebar → **Intelligence Map**: click the *Central Bus Stand* hotspot.
9. **Recommendations**: “Joint pipeline inspection: Central Bus Stand”.
10. Finish on **Analytics**.

Don’t reload the browser during a mock-mode demo: it resets the in-memory data.

## 5. Project structure

```
src/
  components/
    layout/      PublicLayout, AdminLayout (sidebar, top bar, profile menu), ConnectionPill, PageHeader
    landing/     HeroVisual (animated petition-flow illustration)
    petitions/   PetitionTable/Cards, AIAnalysisPanel, DuplicatePanel, HumanReviewPanel, StatusTimeline, RecommendationCard
    charts/      Recharts components with the dark theme
    maps/        BaseMap (OSM/CARTO dark), ClusteredMarkers, LocationPicker, MapLegend
    ui/          Badges, Modal, Panel, Segmented, Tooltip, StatCard, States (loading/error/empty)
    common/      ErrorBoundary
  context/       Petitions (shared list + connection), Settings, Toast, Confirm dialog
  data/          mockPetitions (synthetic), demoSimulator (labelled rules), locations (demo gazetteer)
  services/      config, petitionService, trackingService, analyticsService, recommendationService,
                 healthService, mockBackend, adapters/backendAdapter
  types/         petition.ts: the frontend data model
  utils/         analytics (aggregations + insights), recommendations (rules), meta (colours/icons), format
  pages/public/  Landing, SubmitPetition, TrackPetition
  pages/admin/   Dashboard, Petitions, PetitionDetail, IntelligenceMap, Analytics, Recommendations, SettingsPage
```

## 6. Backend integration

- Components never call axios or mock data directly; everything goes through `src/services/*`.
- **All backend responses are converted in `src/services/adapters/backendAdapter.ts`**. If the backend uses different field names, statuses (e.g. `"new"`) or shapes (`{matches: [...]}`), change only that file.
- Optional endpoints (`/api/analytics/hotspots`, `/api/petitions/{id}/recommendations`, `PATCH /api/petitions/{id}/review`) fall back gracefully if missing: hotspots and recommendations are computed from the petition list, and review changes are kept for the session with a warning toast.
- Full expected contract: [`docs/API_CONTRACT_PROPOSAL.md`](docs/API_CONTRACT_PROPOSAL.md).

## 7. Honesty rules built in

- Synthetic data, demo simulation and demo similarity are labelled in the UI.
- AI output is always shown as a **suggestion**; official decisions are separate and require confirmation.
- Recommendations are rule-based, list their related petitions, and require human approval.
- Map locations in demo mode are approximate and labelled.
- `localStorage` stores **UI preferences only**, never petitions.
