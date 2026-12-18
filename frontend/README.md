# CivicPulse AI: Frontend

**Turning citizen grievances into actionable intelligence.**
Team CODENOVA · HackNorth: Polar Edition · Track 1, PS 1.3 (Petition Triage Engine for Citizen Grievances)

React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · i18next · Recharts · React Leaflet + leaflet.heat (OpenStreetMap) · Framer Motion · Axios · Lucide. All free and open source.

---

## Design system (Almanac)

The interface is styled like a reference book. The paper is cool slate, and every working surface is a pale printed sheet with a firm ink rule at its top. Text is blue-black. Headings use Hanken Grotesk, body text uses Newsreader, and all figures use IBM Plex Mono so numbers line up. Corners are square. Deep magenta is the only colour; it marks the main action, link underlines and the one data series a chart is about. Dark mode is the same design on night slate.

- The tokens are in `src/styles/tokens.css`, and the base rules are in `src/styles/base.css`.
- `src/index.css` maps the app's colour names (`bg-card`, `text-muted`, `bg-cyan` and so on) onto those tokens. Its first lines record the design decisions.
- Urgency and status are shown by fill and outline, not colour.
- The home page is a set of questions a citizen would ask, each answered with real demo data:
  - the record of one petition, event by event
  - departments as a table
  - figures with one large chart of petitions received each day
  - the city map
  - recent reports as a table
  - the FAQ
- The hero is a desk where a citizen can track a petition by reference or start a report. The header has the same tracking search on every page.
- No invented quotes or testimonials are shown.

## 1. Install and run (Windows PowerShell)

```powershell
cd ~\hacknorth_project
git pull
cd frontend
npm install
copy .env.example .env
npm run dev
```
Open **http://localhost:5173**. For the command centre, click **Official login**, then **Enter command centre (demo)**.

| Command | Purpose |
|---|---|
| `npm run dev` | Development server (hot reload) |
| `npm run build` | Type-check + production build into `dist/` |
| `npm run preview` | Serve the production build |

## 2. Demo mode vs API mode (`.env`)

| Setting | Behaviour |
|---|---|
| `VITE_DATA_MODE=mock` (default) | 218 synthetic petitions (8 written in Indian languages, with English translations), illustrative evidence placeholders. New submissions are analysed by labelled keyword rules that read English only. Data lives in memory; reloading resets demo submissions. |
| `VITE_DATA_MODE=api` | Uses the FastAPI backend at `VITE_API_BASE_URL`. The header shows API connected / unreachable. |

Your `localhost` is not the backend developer’s computer: use their LAN IP (uvicorn `--host 0.0.0.0`), and ask them to allow your origin in CORS.

## 3. What’s implemented

**Foundation:** Light (white + dark red) and Dark (black + dark red) themes built on design tokens; 11 UI languages; responsive layouts; lazy-loaded pages; error boundary; offline banner; skip links and visible focus states.

**Multilingual:** English, Tamil, Hindi, Telugu, Malayalam, Kannada, Bengali, Marathi, Gujarati, Punjabi, Urdu (right-to-left). Language picker in the header, on the landing page and in Settings. The choice persists. Noto fonts load per script. All 11 languages cover every citizen-facing string (307 keys). Citizens submit in any language; staff always see the original text plus a translation **only when the backend/dataset provides one** (otherwise it says “Translation unavailable”).

**Citizen portal (`/`, `/submit`, `/track`, `/help`):**
- Landing: hero, live map preview, statistics (labelled demo), how it works, departments, capabilities, recently reported demo issues, illustrative quotes (labelled), FAQ, accessibility and contact.
- 5-step report: issue type (6 departments + “Not sure”) → describe (title, text, language, browser voice-to-text where supported) → photos (drag and drop, previews, remove/replace, type/size validation, optional video) → location (demo locality search, OpenStreetMap Nominatim search, map pin, browser geolocation, manual coordinates, address, confirmation) → review → submit with upload progress and a success screen.
- Tracking: location, submitted date, latest update, department and urgency classification reason side by side; timeline (Submitted → Under review → Assigned → In progress → Resolved → Closed); the citizen’s photos in a lightbox.
- **Citizen feedback:** on a resolved petition the citizen rates the fix (1–5 stars + comment) or clicks “Not fixed: reopen”. Reopened petitions go back to Under review, escalate, and appear first in the Pending queue (“Reopened by citizen” tab).
- **Drafts:** the petition form autosaves the citizen's unsent text on their own device and offers to restore it (photos are not kept). Cleared on submit.
- **Public transparency page** (`/transparency`): petitions received, resolution rate, median days to resolve, critical cases fixed on time, citizen satisfaction, per-department cards, trend, top issues and active areas. Aggregates only, no personal data.
- **Installable app (PWA):** manifest, icons and a service worker (production builds only) that caches the app shell; an “Install app” button appears where the browser supports it.
- **Guided demo tour:** “Take the 2-minute tour” (landing page, and the ▶ button in the command centre) walks through 10 steps across citizen and officer screens with a highlighted element and caption per step. ← → keys, Esc to exit.

**Design:** two themes with a clear Light/Dark switch in every header: Dark (black `#0a0a0a` with dark red `#c8102e`, default) and Light (white with dark red `#a4161a`). The command centre uses a horizontal tab bar; map tiles default to the OpenStreetMap street map.

**Command centre dashboard (Municipal Triage Overview):** Total Petitions, New Submissions, Critical Priority, Pending / Assigned, Resolved / Closed, Duplicate Linked; Urgent Triage Queue (Critical & High); Department Workload vs Resolved; Resolution Pipeline; Latest Triage Activity; Petition Volume Over Time; Grievance Operations Queue with CSV download.

**Command centre (`/admin/*`, demo sign-in):**
- Top tab bar: Command Centre, Emergency, Pending queue, Escalations, Petitions, History, Intelligence Map, AI Insights, Analytics, Departments, Evidence Centre, Weekly brief, Settings, with live count badges.
- **Why this decision:** on each petition the words that drove the department and urgency are highlighted in the (translated) text, with the confidence bar, the runner-up department and urgency trigger words. Labelled as a browser keyword check (or as the exact demo rules for simulated petitions).
- **Merge into one incident:** officers confirm that similar petitions describe the same incident and merge them. Members get one lead petition, one team and one status; assigning or changing status on any member updates every open member. Members can be removed. Each citizen keeps their own reference.
- **Escalation board:** open petitions past the demo target escalate to a supervisor, past 2× to the department head; citizen-reopened petitions also escalate. Supervisors acknowledge from the board.
- **Department officer view:** profile menu → “View as” any department officer; every page then shows only that department's petitions, with a banner and one-click switch back.
- **Weekly brief:** one-page printable summary (received/resolved vs last week, open, past target, escalated, department table, critical petitions, hotspots, suggested actions). Print / Save as PDF with print-specific styles.
- Emergency desk: critical / high / past-SLA / unassigned tabs, triage cards showing the urgency reason, SLA countdown and one-click Accept AI / Assign / Escalate / next-status actions, an emergency map, a department breakdown.
- Pending queue: resolution status pipeline, stage tabs (Awaiting triage, Under review, Assigned, In progress), sort by urgency or age.
- History: resolved and closed petitions with time to resolve, expandable lifecycle, resolution notes, per-department averages, CSV.
- Settings → FastAPI connection: switch mock/live, set the backend URL, test the connection without editing `.env`.
- Dashboard: needs-attention strip (overdue, unassigned high-priority, nearing the demo SLA), 7 KPIs, map, priority queue with SLA countdown, trend/urgency/department/status/workload charts, recent petitions, activity, department performance.
- Petitions: search, department/urgency/status/date/area/complaint-type/bookmarked/has-similar filters, sorting, pagination, table and card views, bulk selection and bulk status update, CSV export (filtered or selected; addresses and evidence excluded), saved filter views.
- Petition detail: original text + language + translation, AI analysis with provenance (model output / rule-based demo simulation / synthetic record / unavailable), suggested next action, duplicate relationship graph with confirm / not-duplicate, officer review (department, urgency, assignment, status, internal notes; AI suggestion and official decision side by side), evidence gallery with staff upload, status history, recommendations, location, bookmark.
- Departments: overview of all six, plus a workspace per department (priority queue with quick assign, team workload, map, trend, recurring complaint types).
- Intelligence map: clustered markers, heatmap, hotspots, layer toggles, filters (department, urgency, status, date, area, complaint type), locality search, side panel for petitions and cluster details, density by area, department patterns, map/list view.
- Evidence centre: editorial gallery, filters, lightbox with metadata, attach evidence to a petition with progress and retry.
- Analytics: generated insights, trends (daily/weekly/monthly), urgency, department volume, workload, hotspots, resolution performance, area density, recurring categories, duplicate statistics; date and department filters.
- Recommendations: transparent rules (critical electricity → safety inspection; water cluster → inspect shared pipeline; road/pothole cluster → prioritise road inspection; sanitation cluster → area-level cleaning; health cluster → public health assessment; other critical → faster human review). Each shows its rule and supporting petitions, with approve, mark-reviewed and dismiss.
- Notification centre (derived from data), Ctrl/⌘+K search, recently viewed and bookmarks, settings (profile, language, theme, accessibility: text size, high contrast, underline links, reduced motion; notifications; dashboard; departments).

## 4. Needs backend support

| Feature | Endpoint (proposed in `docs/API_CONTRACT_PROPOSAL.md`) | Behaviour until available |
|---|---|---|
| AI classification, urgency, explanation, summary | `POST /api/petitions` | Demo keyword rules (labelled) |
| Duplicate matching (semantic) | `GET /api/petitions/{id}/duplicates` | Demo keyword + distance similarity (labelled) |
| Translation of non-English complaints | `translated_text` on petitions | “Translation unavailable” |
| Photo/video upload | `POST /api/petitions/{id}/evidence` (multipart) | Files kept in this browser only, with a warning |
| Officer overrides, assignment, duplicate decisions, notes | `PATCH /api/petitions/{id}/review` | Kept for the session, with a warning |
| Status changes | `PATCH /api/petitions/{id}/status` | Works in demo mode |
| Hotspots / per-petition recommendations | `GET /api/analytics/hotspots`, `GET /api/petitions/{id}/recommendations` | Computed in the browser (labelled) |
| Authentication and roles | none | Demo sign-in only, clearly labelled |
| Merge duplicates into an incident | `POST /api/incidents`, `DELETE /api/incidents/{id}/members/{ref}` | Kept for the session, with a warning |
| Citizen feedback / reopen | `POST /api/petitions/{id}/feedback` | Kept for the session, with a warning |
| Escalation acknowledgement | `escalation_acknowledged` on `PATCH /api/petitions/{id}/review` | Kept for the session, with a warning |
| Notifications to citizens (SMS/email) | none | Not implemented |

## 5. Honest list of unfinished or limited features
- **Translations are AI-drafted.** All 11 languages cover every citizen-facing string, but they have not been reviewed by native speakers yet. Command-centre pages are mostly English.
- **Urdu right-to-left** sets `dir="rtl"`, but some layouts use left/right spacing and are not fully mirrored.
- **No real authentication** or role-based access. The demo sign-in only changes the UI.
- **Image analysis is not implemented** (by design). Photos are displayed, not analysed.
- **Demo evidence** consists of generated illustrative placeholders, not photographs.
- **SLA targets** (Critical 24h, High 72h, Medium 7d, Low 14d) are illustrative, not an official policy.
- **Recommendation decisions** (approve/dismiss/reviewed) last only for the session. No backend endpoint exists for them.
- **Voice input** depends on the browser (works in Chrome/Edge; not Firefox).
- **Nominatim place search** depends on the public OpenStreetMap service, which is rate-limited.
- **Demo-mode data resets** on page reload, because the brief rules out using browser storage as a database. This includes merges, feedback, reopens and acknowledgements. (Only UI preferences and the citizen's own unsent draft are kept on the device.)
- **Escalation rules** (past target → supervisor, past 2× → department head) are demo rules, not policy.
- **The service worker** runs only in production builds (`npm run build && npm run preview`), not in `npm run dev`.
- **Not tested against a live backend yet.**

## 6. Project structure
```
src/
  i18n/            index.ts (setup, lazy locale loading, fonts, RTL), languages.ts, locales/*.ts
  components/
    layout/        PublicLayout, AdminLayout (sidebar, header tools), ConnectionPill, PageHeader
    common/        LanguageSelector, ThemeToggle, NotificationCenter, CommandPalette, OfflineBanner, ThemeApplier, ErrorBoundary
    evidence/      EvidenceUploader, EvidencePanel, Lightbox
    maps/          BaseMap (theme tiles), ClusteredMarkers, HeatLayer, LocationPicker, MapLegend
    petitions/     PetitionTable/Cards, AIAnalysisPanel, DuplicatePanel, HumanReviewPanel, StatusTimeline, RecommendationCard
    charts/        Recharts components
    landing/       HeroVisual
    ui/            Badges, Modal, Panel, Segmented, Tooltip, StatCard, States, Logo, AnimatedNumber
  context/         Petitions, Settings, Workspace (bookmarks/recent/saved views), Toast, Confirm
  data/            mockPetitions, illustrativeEvidence, demoSimulator, locations (all synthetic / demo)
  services/        config, petitionService, trackingService, analyticsService, recommendationService, healthService, geocodingService, mockBackend, adapters/backendAdapter
  hooks/           useSpeechInput
  types/           petition.ts
  utils/           analytics, recommendations, sla, csv, meta, format
  pages/public/    Landing, SubmitPetition, TrackPetition, DemoLogin, HelpCentre
  pages/admin/     Dashboard, Petitions, PetitionDetail, Departments, IntelligenceMap, EvidenceCentre, Analytics, Recommendations, SettingsPage
```

All backend responses pass through `src/services/adapters/backendAdapter.ts`. If field names differ, change only that file.
