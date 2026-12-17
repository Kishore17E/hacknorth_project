# CivicPulse

AI-powered grievance triage and repeat-complaint intelligence for HackNorth, Track 1.3.

Start with [project context](docs/PROJECT_CONTEXT.md) and the [draft API contract](docs/API_CONTRACT.md). Read both before changing either application.

This initial scaffold contains design notes and synthetic JSON examples. The [React frontend](frontend/README.md) defaults to mock data. FastAPI supports submission, listing, lookup and status history with temporary English rules. Other supported languages require manual review. SQLite stores synthetic records in backend/civicpulse.sqlite3.

- [First integration target](docs/PROJECT_PLAN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Proposed database schema](docs/DATABASE_SCHEMA.md)

## Run the API locally

In PowerShell, start in the repository root. Create the environment once with Python 3.12.

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Open [Swagger UI](http://127.0.0.1:8000/docs) or [check API health](http://127.0.0.1:8000/api/health). Expect HTTP 200 and `{"status":"ok"}`. Press Ctrl+C to stop. Keep the frontend in mock mode for dashboard demos while duplicate matching and review overrides are pending.
