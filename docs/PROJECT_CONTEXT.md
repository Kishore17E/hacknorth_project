# CivicPulse project context

HackNorth Polar Edition, 17–18 December 2026. Track 1, problem 1.3.

Help officers review citizen grievances. The backend recommends a department, urgency and reason, a short summary and possible earlier matches. An officer decides how to handle the report. Similarity alone cannot establish that two petitions describe the same incident.

Use synthetic petitions only. Never store real citizen personal data, including in examples, logs or test fixtures.

## Team handoff

- Backend developer owns backend/ and coordinates changes to docs/API_CONTRACT.md.
- Frontend developer owns frontend/ on the frontend branch. Use the JSON examples through a mock service until the API is verified. Keep all triage decisions on the server.
- ML teammate coordinates service interfaces with backend before editing shared code. Evaluate the six departments and semantic matching separately.
- Dataset teammate owns data/ and prepares at least 200 synthetic petitions, labeled paraphrases, different-locality comparisons and held-out cases. Keep paraphrase groups together when splitting data.

Read this file and API_CONTRACT.md before significant changes. Coordinate contract edits immediately. Work on separate branches and merge reviewed changes into main. Never commit directly to main. Only one coding agent should edit a given file at a time.

Localhost refers to each developer's own computer. For integration, run both services on one machine or agree on a reachable API base URL.
