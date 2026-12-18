# SQLite schema

The petitions table holds the latest state. Startup adds nullable address (TEXT) to older databases. The status_events table stores an integer primary key, petition_id referencing petitions.id, status, UTC timestamp at and optional note. Status and history writes share a transaction. The initial pending event derives from created_at.

| Column | Type | Constraint |
| --- | --- | --- |
| id | INTEGER | Primary key |
| text | TEXT | Required, trimmed |
| reference | TEXT | Optional synthetic landmark |
| language | TEXT | Required |
| locality | TEXT | Required, trimmed |
| department | TEXT | Nullable for officer review |
| urgency | TEXT | Required, including unassessed for manual review |
| urgency_reason | TEXT | Required |
| summary | TEXT | Required |
| status | TEXT | Required, defaults to pending |
| created_at | TEXT | Required, ISO 8601 UTC |

Additional fields include optional title and department_hint (TEXT), optional latitude and longitude (REAL), and required analysis_method (TEXT). Generate IDs on the server. Keep analysis and original submission in the same transaction. Compute similar from earlier records when matching is available. Exclude the current ID.

## Officer reviews

SQLite stores each submitted review in `review_events` with integer primary key `id`, indexed foreign key `petition_id`, UTC timestamp `at`, synthetic `author` and JSON `changes`. Reads apply the events in ID order. Later decisions override only the fields supplied, and notes accumulate. The original department and urgency remain unchanged. A simultaneous status change updates the petition and appends a status event in the same transaction.

## Incident links, citizen feedback and evidence

incident_members maps each linked petition to a lead petition. feedback stores one evaluation per resolution: a rating, a reopen request, or both. A reopen without a rating stores a null rating. Startup rebuilds an older feedback table whose rating column was NOT NULL and keeps its rows. evidence stores bounded binary attachments by generated key, media type, size and timestamp. These tables are created automatically on startup. Access is unauthenticated and intended only for local synthetic demos.
