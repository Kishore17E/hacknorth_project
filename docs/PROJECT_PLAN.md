# First integration target

1. Agree on the draft request, response and error examples. Frontend can mock them while backend starts.
2. Verify GET /api/health locally. Implement POST /api/petitions with validation, department prediction, urgency reasoning, a summary and SQLite persistence. Mark any temporary stub explicitly.
3. Submit the synthetic sample from React. Verify the displayed fields against the API response and confirm the same ID and text survive a backend restart. Reject whitespace-only text without inserting a row.

Then add listing, details, similarity search, officer status changes and dashboard counts. Test recurrence separately with same-issue paraphrases in the same locality, the same issue elsewhere and unrelated issues nearby. Report only measured results.
