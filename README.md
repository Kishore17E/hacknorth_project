# CivicPulse AI

Team CODENOVA · HackNorth Polar Edition · Track 1, Problem 1.3

CivicPulse helps officers triage citizen grievances and investigate repeated reports of the same local issue. For example, three reports of a leaking pipe near a bus stop may describe one incident. An officer should check the location before grouping them.

## Initial review

Use synthetic examples only. The app starts in **mock mode** with sample data so reviewers can explore the dashboard without a server. Changes in this mode reset on reload.

In **API mode**, FastAPI accepts complaints and SQLite stores them locally. Officers can list cases, look up a reference code and update status with a note. English keyword rules suggest one of six departments and explain the priority. Other supported languages go to manual review with urgency marked unassessed.

The API compares each report with earlier reports in the same locality and language using character TF-IDF and cosine similarity. Similar wording can flag a candidate for review. Different wording can hide a real match. Trained classification, semantic embeddings and validated repeat-incident detection are still pending.

## Run the frontend demo

From the repository root in PowerShell with Node.js and npm installed, run the following commands.

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open the URL printed by Vite. See the [frontend guide](frontend/README.md) for the demo officer login.

## Project documentation

- [Project context](docs/PROJECT_CONTEXT.md)
- [API contract](docs/API_CONTRACT.md) and [sample submission](docs/examples/request.json)
- [Project plan](docs/PROJECT_PLAN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database schema](docs/DATABASE_SCHEMA.md)

## Run the API locally

In PowerShell, start in the repository root. Create the environment once with Python 3.12.

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Open [Swagger UI](http://127.0.0.1:8000/docs) or [check API health](http://127.0.0.1:8000/api/health). Expect HTTP 200 and `{"status":"ok"}`. Press Ctrl+C to stop.

## Try the live API from React

Keep the API running. In a second terminal, run the frontend on http://localhost:5173. Under Settings, select FastAPI connection and use http://127.0.0.1:8000 in API mode. Alternatively, set VITE_DATA_MODE=api in frontend/.env before starting Vite. A saved browser setting takes precedence.

1. Submit a synthetic English report such as “No water supply for three days” in Anna Nagar. Save its reference code.
2. Submit the same complaint again with a punctuation change in the same locality. Check the second report for the earlier match.
3. Set the status to In Progress. Reload the case and check the timeline.

The API is an unauthenticated local prototype. Use only fictional addresses and notes. Officer overrides beyond status updates may be session-only. The mock dashboard is for demonstration and does not represent measured model performance.
