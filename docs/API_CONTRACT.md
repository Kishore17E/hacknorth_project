# CivicPulse API v0.3

Local, unauthenticated demo. Use synthetic petitions and fictional locations only. Send JSON to http://127.0.0.1:8000. Swagger is at /docs.

## GET /api/health

Returns HTTP 200 with `{"status":"ok"}`.

## POST /api/petitions

Send [request.json](examples/request.json) or the React v2 body in [request-v2.json](examples/request-v2.json).

- Required text (1–5000 characters), language (en, ta, hi, te, ml, kn, bn, mr, gu, pa or ur), and either locality or location_name (1–200 characters).
- Optional address (up to 500 characters, nullable, synthetic only), title and reference (1–200 characters), department_hint (up to 80 characters), latitude and longitude (both numeric degrees or both absent/null).
- Strings are trimmed. Unknown fields, blank required values and invalid coordinates return HTTP 422 with a FastAPI detail array. The backend ignores department_hint when routing.

HTTP 201 returns the [saved record](examples/created.json). The API normalises location_name to locality. Both id and reference_code use the same CP-0001 format. The server sets created_at in UTC and status to pending.

Only English uses automatic triage. Other supported languages return analysis_method=manual_review, department=null, urgency=unassessed and a text excerpt. React displays Unassessed and leaves the demo SLA pending.

The temporary rules_v1 baseline selects Water, Roads, Electricity, Sanitation, Health or Police. A null department requires officer review when no department or multiple departments match. urgency is low, medium, high or critical. urgency_reason explains the rule. summary is a one-line extract of up to 140 characters. These rules have no trained confidence score.

The API sets matching_available to true. The similar array and duplicate_count describe candidate matches, never automatic merges.

## GET /api/petitions/{code}

Use reference_code. HTTP 200 returns the same record shape. Unknown codes return HTTP 404.

## GET /api/petitions

Returns HTTP 200 with an array, newest first. Optional limit is a positive integer. Each record includes address, timeline, updated_at, resolved_at and resolution_note. The first timeline event represents submission.

## PATCH /api/petitions/{code}/status

Send JSON such as `{"status":"in_progress","note":"Demo crew assigned"}`. Allowed statuses are pending, submitted (alias of pending), under_review, assigned, in_progress, resolved and closed. A note is optional and limited to 1000 characters. Notes appear in timeline on all reads, so use synthetic public details only.

HTTP 200 returns the updated record. An identical retry adds no extra event. Reopening clears current resolution fields and preserves history. Missing codes return 404. Invalid payloads return 422. There is no officer authentication in this local demo.

## GET /api/petitions/{code}/duplicates

Returns HTTP 200 with the same array as the record's similar field, or 404 for a missing record. Only earlier IDs in the same normalized locality qualify. Exclude conflicting known departments, using officer overrides when available. Each petition exposes matching_method. With minilm, compare across languages using cosine similarity of at least 0.75. With tfidf, compare only within a language using character 3–5 grams and a threshold of 0.55. Both thresholds are provisional. Results are sorted by descending score. Scores are similarities, not probabilities. No automatic merge occurs.

## PATCH /api/petitions/{code}/review

Send a partial officer decision, for example
`{"department":"Water","urgency":"high","status":"assigned","assignee":"Demo team","note":"Verify supply","author":"Demo officer"}`.

All fields are optional. Include at least one change beyond author (defaults to Officer).
Use the six department names, lowercase urgency and the same status values as the status endpoint.
Send duplicate_reference and duplicate_decision (confirmed or rejected) together for another existing petition.
Send escalation_acknowledged=true to record acknowledgement. Omitted and null fields preserve prior values.

HTTP 200 returns the updated petition. List and detail include the original triage, separate review overrides,
reviewed_at and duplicate_decisions inside review, top-level assignee and notes (text, at, author).
Status changes and review edits commit together. Review notes stay out of the citizen status timeline.
The demo API has no access control. Anyone with API access can read notes. Use only synthetic data.
Missing references return 404. Invalid payloads and self-references return 422.

## GET /api/dashboard/stats

Optional days (0 for all time, up to 36500) and repeated departments parameters filter by submission time and officer-corrected department. For example, /api/dashboard/stats?days=7&departments=Water&departments=Roads.

Returns total, open_count and repeat_groups. Each group includes locality, department, summary of the latest report, references, report_count, open_count, latest_at and reported_after_resolution. Open excludes resolved and closed. After-resolution flags compare the latest submission with earlier resolved_at times in the filtered group.

Process reports in ID order. Require the same normalized locality and an existing match or officer confirmation between every pair. Conflicting known departments and officer rejections block pairing. Prefer the group with the strongest weakest match. Groups are disjoint and need at least two reports. These are review candidates, not counts of distinct citizens or proof of a recurring incident. No records are merged.

Mock mode is the default. API mode supports submission, listing, tracking, status history and similarity search.
