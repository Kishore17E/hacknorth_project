# CivicPulse – Frontend

React + Vite + TypeScript + Tailwind CSS v4, Recharts, React Router, Axios, Lucide icons.

## Run
```bash
cd frontend
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run dev               # http://localhost:5173
```
`npm run build` makes a production build in `dist/`.

## Sample data vs live backend
| `.env` | Behaviour |
|---|---|
| `VITE_USE_MOCK=true` (default) | Hand-written sample data in `src/services/mock/`. A yellow banner and **SAMPLE** tags show on every page. No AI runs in the browser: new complaints get an "Unassigned" placeholder. |
| `VITE_USE_MOCK=false` | Calls the FastAPI backend at `VITE_API_BASE_URL`. |

Your `localhost` is not the backend developer's machine. Point `VITE_API_BASE_URL` at their LAN IP
(e.g. `http://192.168.1.20:8000`, with uvicorn run using `--host 0.0.0.0`), a tunnel, or a deployed URL. Restart `npm run dev` after changing `.env`.

## API
Expected shapes: [`docs/API_CONTRACT_PROPOSAL.md`](docs/API_CONTRACT_PROPOSAL.md). All HTTP calls live in
`src/services/complaintService.ts`. If the backend's fields differ, map them there.

## Structure
```
src/
  components/layout      app shell, sidebar, data-mode banner
  components/common      badges, loading/error/empty states, stat card
  components/dashboard   charts, recent complaints, recurring hotspots
  components/complaints  table, filters, AI panel, similar complaints, officer review
  pages/                 Dashboard, Complaints, ComplaintDetails, SubmitComplaint
  services/              api.ts (axios + config), complaintService.ts, mock/
  types/complaint.ts     API types
```
