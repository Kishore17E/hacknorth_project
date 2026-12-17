# CivicPulse AI: API contract expected by the frontend

**Status: proposal for the backend developer to confirm.**
The frontend works with variations (see “Flexible parsing” below). Anything that differs is fixed in
`frontend/src/services/adapters/backendAdapter.ts`, not in the UI.

Base URL: `VITE_API_BASE_URL` (e.g. `http://192.168.1.20:8000`). JSON everywhere. Errors: FastAPI default `{"detail": ...}`.
**CORS:** allow the frontend origin (`http://localhost:5173` and the frontend machine’s LAN IP on port 5173).

## Initial contract (needed for the demo)

### `POST /api/petitions`
Request:
```json
{
  "text": "Water pipe leaking near Central Bus Stand. A water pipe is leaking near Central Bus Stand.",
  "title": "Water pipe leaking near Central Bus Stand",
  "department_hint": null,
  "location_name": "Central Bus Stand, Gandhipuram",
  "latitude": 11.0183,
  "longitude": 76.9682,
  "language": "en"
}
```
`text` already contains the title as its first sentence. `department_hint` is the citizen’s optional choice (one of the six departments, or null).

Response: a **Petition** (below), including the generated `reference_code`.

### `GET /api/petitions` → `Petition[]` (newest first)
Optional query params the frontend may send later: `department`, `urgency`, `status`, `search`, `limit`.

### `GET /api/petitions/{id}` → `Petition`
The frontend routes by `reference_code`. It first tries `/api/petitions/CP-XXXX`; on 404/422 it looks the code up in the list and retries with the numeric `id`. Accepting the reference code directly is simplest.

### `GET /api/petitions/{id}/duplicates`
```json
{ "matches": [ { "id": 2, "reference_code": "CP-EXAMPLE02", "similarity": 0.87, "department": "Water",
  "summary": "Pipeline leakage near the bus stand", "status": "assigned", "location_name": "Gandhipuram",
  "created_at": "2026-12-16T09:00:00" } ] }
```
`similarity` is the Sentence-Transformers cosine score (0–1). Sorted high → low. The UI labels ≥0.80 “Likely same incident” and ≥0.60 “Closely related”.

### `PATCH /api/petitions/{id}/status`
Request: `{ "status": "under_review", "note": "optional officer note" }`. Response: the updated Petition.
Status values sent: `submitted`, `under_review`, `assigned`, `in_progress`, `resolved`.

## Petition object
```json
{
  "id": 1,
  "reference_code": "CP-EXAMPLE01",
  "title": "Water pipe leaking near Central Bus Stand",
  "text": "Water pipe leaking near Central Bus Stand",
  "department": "Water",
  "department_confidence": 0.91,
  "urgency": "High",
  "urgency_reason": "The petition describes a potentially harmful service issue.",
  "summary": "Water pipe leaking near Central Bus Stand",
  "status": "New",
  "latitude": 11.0168,
  "longitude": 76.9558,
  "location_name": "Gandhipuram",
  "created_at": "2026-12-17T10:00:00",
  "updated_at": "2026-12-17T10:05:00",
  "resolved_at": null,
  "duplicate_count": 2,
  "timeline": [ { "status": "submitted", "at": "2026-12-17T10:00:00", "note": "Received" } ],
  "resolution_note": null
}
```
Required: `id`, `reference_code`, `text`, `department`, `urgency`, `urgency_reason`, `summary`, `status`, `created_at`.
Optional but used if present: `title`, `department_confidence`, `latitude`/`longitude`/`location_name` (map),
`updated_at`, `resolved_at` (resolution analytics), `duplicate_count` (lists and stats), `timeline` (tracking page),
`resolution_note`.

- Departments: `Water`, `Roads`, `Electricity`, `Sanitation`, `Health`, `Police`
- Urgency: `Critical`, `High`, `Medium`, `Low`

## Later / optional endpoints (frontend falls back if missing)

| Endpoint | Used for | Fallback when missing |
|---|---|---|
| `GET /api/health` | Connection badge | Tries `GET /api/petitions` |
| `GET /api/analytics/overview` | Not required | Computed from the petition list |
| `GET /api/analytics/hotspots` → `[{location_name, department, count, open_count, latitude, longitude, top_urgency, petition_refs[]}]` | Map hotspots | Computed from the petition list |
| `GET /api/petitions/{id}/recommendations` → `[{title, department, priority, reason, action, related[], requires_approval}]` | Detail page | Rule-based suggestions in the browser |
| `PATCH /api/petitions/{id}/review` with `{department?, urgency?, note?, duplicate_reference?, duplicate_decision?: "confirmed"\|"rejected", author}` | Officer overrides, duplicate decisions, notes | Applied for the session only; UI warns “Saved for this session only” |

## Flexible parsing already handled by the adapter
- Lists as a bare array or `{items|petitions|results: [...]}`; duplicates as an array or `{matches|duplicates: [...]}`.
- Case-insensitive enums; `"new"/"open"/"pending"` → Submitted, `"closed"/"done"` → Resolved, `"urgent"` → Critical.
- Department aliases such as `"Water Supply"`, `"Public Health"`, `"Law and Order"`, `"Street Lighting"`, `"Drainage"`.
- Confidence as `0.91` or `91`; `lat`/`lng`; `description` instead of `text`; `one_line_summary` instead of `summary`.

## Questions for the backend developer
1. Does `GET /api/petitions/{id}` accept the reference code, or only the numeric id?
2. Will petitions include `latitude`, `longitude` and `location_name`? (Needed for the map and hotspots.)
3. Is there a `timeline`/history per petition? Otherwise the tracking page shows only the current stage’s time.
4. Can `PATCH /api/petitions/{id}/review` be added for officer overrides and duplicate decisions?

---

## v2 additions (multilingual, evidence, assignment)

### Extra petition fields (all optional)
```json
{
  "language": "ta",
  "translated_text": "The drinking water pipe near the Central Bus Stand is broken…",
  "category": "Pipeline leak",
  "assignee": "Water field team · Zone 2",
  "address": "Near platform 3",
  "evidence": [ { "id": "e1", "kind": "image", "url": "https://…/e1.jpg", "thumb_url": "https://…/e1_t.jpg",
                  "file_name": "leak.jpg", "size_bytes": 482133, "width": 1600, "height": 1200, "uploaded_at": "2026-12-17T10:02:00" } ]
}
```
- `language`: ISO 639-1 code of the original text. The frontend never machine-translates; it shows `translated_text` only if the backend provides it.
- `address` is shown only to staff, never on public pages or the map.
- New status value: `closed` (after `resolved`).

### `POST /api/petitions` request: extra fields
`language` (e.g. `"ta"`), `address` (optional). Classification should work on non-English text (or on the backend's own translation).

### `POST /api/petitions/{id}/evidence` (multipart/form-data)
Field `files` (one or more JPG/PNG/WebP up to 8 MB; optional MP4/WebM up to 25 MB). Response: `Evidence[]` as above.
If missing (404/405/501), the UI keeps files in the browser and warns the user.

### `PATCH /api/petitions/{id}/review`: extra field
`assignee` (string team/officer name). Assigning moves a Submitted/Under-review petition to `assigned` via the status endpoint.

### Questions
5. Will the backend translate non-English petitions and return `translated_text`?
6. Can evidence be stored (local disk/S3-compatible) and served with access control?


## v3 additions (frontend features waiting for endpoints)

### `POST /api/incidents`
Officer confirmed that several petitions describe one incident.
```json
{ "lead_reference": "CP-26Q2J6", "member_references": ["CP-26WS05"], "author": "Demo Officer" }
```
Response: the updated petitions (array, or `{ "petitions": [...] }`), each with `incident_id` and `incident_primary` (lead reference).
Expected server behaviour: members take the lead's `assignee` and `status`; later team/status changes to any member apply to all open members.

### `DELETE /api/incidents/{incident_id}/members/{reference}`
Removes one petition from an incident. Response: the updated petition.

### `POST /api/petitions/{id}/feedback`
```json
{ "rating": 2, "comment": "Still leaking near the gate", "reopen": true }
```
Response: the updated petition with `feedback: { rating, comment, reopened, at }` and, when `reopen` is true, `status: "under_review"` plus `reopened_count`.

### `PATCH /api/petitions/{id}/review`: extra field
`escalation_acknowledged: true` records that a supervisor has seen an overdue escalation (`review.escalation_ack_at`, `review.escalation_ack_by` in the response).

All three are optional: until they exist, the frontend applies the change for the session only and tells the officer/citizen so.
