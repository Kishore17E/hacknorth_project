# Proposed SQLite schema

One petitions table for the first submission flow.

| Column | Type | Constraint |
| --- | --- | --- |
| id | INTEGER | Primary key |
| text | TEXT | Required, trimmed |
| reference | TEXT | Optional synthetic landmark |
| language | TEXT | Required |
| locality | TEXT | Required, trimmed |
| department | TEXT | Required, contract enum |
| urgency | TEXT | Required, contract enum |
| urgency_reason | TEXT | Required |
| summary | TEXT | Required |
| status | TEXT | Required, defaults to pending |
| created_at | DATETIME | Required, UTC |

Generate IDs on the server. Keep analysis and original submission in the same transaction. Compute similar from earlier records when matching is available. Exclude the current ID.
