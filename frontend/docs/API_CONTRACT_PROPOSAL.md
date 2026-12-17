# CivicPulse API – frontend proposal (for backend review)

**Status: PROPOSAL.** There was no `docs/API_CONTRACT.md` when the frontend was started.
This is what the frontend currently expects (`src/types/complaint.ts`). Backend dev: please
confirm, or tell us what differs — we adapt in `src/services/complaintService.ts`, not in the UI.

Base URL comes from `VITE_API_BASE_URL`. All bodies JSON. Errors: FastAPI default `{"detail": ...}`.
**CORS:** please allow the frontend origin (dev: `http://localhost:5173` and the LAN IP of the frontend machine).

## Complaint object
```json
{
  "id": "CP-1048",
  "text": "There has been no water supply in our street for three days...",
  "summary": "No water supply on 3rd Main Road for three days.",
  "department": "Water Supply",
  "department_confidence": 0.94,
  "urgency": "critical",
  "urgency_reason": "Essential service outage for more than 48 hours.",
  "locality": "Velachery",
  "status": "pending",
  "language": "en",
  "reference": null,
  "created_at": "2026-12-17T09:39:00Z",
  "updated_at": null,
  "similar_count": 3
}
```
- `urgency`: `critical | high | medium | low`
- `status`: `pending | in_review | in_progress | resolved | rejected`
- Optional (nullable/omittable): `department_confidence`, `reference`, `updated_at`, `similar_count`

## Endpoints

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/api/health` | – | `{"status":"ok"}` |
| POST | `/api/petitions` | `{"text","locality","language":"en","reference"?}` | Complaint + `"similar": SimilarComplaint[]` |
| GET | `/api/petitions` | query `department`, `urgency`, `status`, `search` (all optional) | `Complaint[]` (newest first) |
| GET | `/api/petitions/{id}` | – | Complaint (404 if missing) |
| GET | `/api/petitions/{id}/duplicates` | – | `SimilarComplaint[]` sorted by similarity desc |
| PATCH | `/api/petitions/{id}/status` | `{"status","note"?}` | updated Complaint |
| GET | `/api/dashboard/stats` | – | DashboardStats |

### SimilarComplaint
```json
{ "id": "CP-1044", "summary": "...", "locality": "Velachery", "similarity": 0.86, "status": "pending", "created_at": "..." }
```
`similarity` = cosine score 0–1 from Sentence Transformers. The UI labels ≥0.80 "Likely duplicate", ≥0.65 "Closely related".

### DashboardStats
```json
{
  "total": 18, "pending": 8, "high_priority": 8, "resolved": 7,
  "by_department": [{"key": "Water Supply", "count": 4}],
  "by_urgency": [{"key": "critical", "count": 3}, {"key": "high", "count": 5}, {"key": "medium", "count": 8}, {"key": "low", "count": 2}],
  "repeat_hotspots": [{"locality": "Velachery", "department": "Water Supply", "count": 4, "latest_summary": "..."}]
}
```
- `pending` = pending + in_review; `high_priority` = critical + high.
- `repeat_hotspots` = locality+department groups with ≥3 related complaints (the repeat-grievance feature).

## Open questions for backend
1. Is the ID a string like `CP-1048` or an integer? (Frontend treats it as a string; either works.)
2. Is `locality` a field the backend stores? It is needed for repeat-grievance hotspots.
3. Is the officer `note` stored? If not, the frontend can drop it.
4. Which department names will the classifier output? (Filters are built from the data, so any set works.)
