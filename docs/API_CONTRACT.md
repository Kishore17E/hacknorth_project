# CivicPulse API v0.2

Local, unauthenticated demo. Use synthetic petitions and fictional locations only. Send JSON to http://127.0.0.1:8000. Swagger is at /docs.

## GET /api/health

Returns HTTP 200 with `{"status":"ok"}`.

## POST /api/petitions

Send [request.json](examples/request.json) or the React v2 body in [request-v2.json](examples/request-v2.json).

- Required text (1–5000 characters), language (en), and either locality or location_name (1–200 characters).
- Optional title and reference (1–200 characters), department_hint (up to 80 characters), latitude and longitude (both numeric degrees or both absent/null).
- Strings are trimmed. Unknown fields, blank required values and invalid coordinates return HTTP 422 with a FastAPI detail array. The backend ignores department_hint when routing.

HTTP 201 returns the [saved record](examples/created.json). The API normalises location_name to locality. Both id and reference_code use the same CP-0001 format. The server sets created_at in UTC and status to pending.

The temporary rules_v1 baseline selects Water, Roads, Electricity, Sanitation, Health or Police. A null department requires officer review when no department or multiple departments match. urgency is low, medium, high or critical. urgency_reason explains the rule. summary is a one-line extract of up to 140 characters. These rules have no trained confidence score.

When matching_available is false, similar is an empty placeholder. Hide duplicate conclusions. [matched.json](examples/matched.json) is a future illustration only.

## GET /api/petitions/{code}

Use reference_code. HTTP 200 returns the same record shape. Unknown codes return HTTP 404.

## Planned routes

- GET /api/petitions
- GET /api/petitions/{id}/duplicates
- PATCH /api/petitions/{id}/status
- GET /api/dashboard/stats

Keep full frontend mock mode enabled until the remaining dependencies are ready.
