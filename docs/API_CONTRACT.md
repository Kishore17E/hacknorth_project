# CivicPulse API draft v0.1

Proposed for frontend review. No routes have been implemented or verified. All examples are synthetic. IDs, predictions and scores are illustrative.

Use JSON and a configurable server origin. Paths below include /api.

## GET /api/health

Proposed success is HTTP 200 with `{"status":"ok"}`. This checks that the API responds.

## POST /api/petitions

Send [request.json](examples/request.json). text, locality and language are required strings. An optional reference string may identify a synthetic landmark. Trim whitespace and reject blank values. Use en for the first demo. Other language support is unverified. The client supplies no analysis or status fields.

Return HTTP 201 after saving. See [created.json](examples/created.json) for the first flow and [matched.json](examples/matched.json) for a future matching example.

| Response field | Proposed meaning |
| --- | --- |
| id | Public string such as CP-0101, derived from the database ID |
| text, locality | Trimmed input strings |
| department | Water, Roads, Electricity, Sanitation, Health or Police |
| urgency | low, medium, high or critical |
| urgency_reason | Explanation grounded in the complaint |
| summary | One line of text |
| status | pending on creation, then in_review, in_progress, resolved or rejected |
| language | en for the first demo, ta support pending evaluation |
| created_at | UTC timestamp in ISO 8601 format |
| similar | Array of earlier matches ordered by descending cosine similarity |

Each match contains id, summary, locality, similarity and status. Return only nonnegative cosine matches in [0, 1]. A score is not a probability. Never include the new petition itself. For the first milestone return an empty array and hide the matching panel until search is implemented. Do not interpret an empty placeholder as evidence of no duplicates.

Return HTTP 422 for invalid input. See [invalid.json](examples/invalid.json). Read detail as an array of errors. Use loc to identify the field and msg for the explanation. Exact wording can vary.

## Later routes

See the [frontend proposal](../frontend/docs/API_CONTRACT_PROPOSAL.md) for candidate payloads. Officer note persistence remains undecided. These paths are proposals only. Agree on payloads before integration.

- GET /api/petitions
- GET /api/petitions/{id}
- GET /api/petitions/{id}/duplicates
- PATCH /api/petitions/{id}/status
- GET /api/dashboard/stats
