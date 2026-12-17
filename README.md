# CivicPulse AI

Team CODENOVA · HackNorth Polar Edition · Track 1, Problem 1.3

CivicPulse helps officers triage citizen grievances and investigate repeated reports of the same local issue. For example, three reports of a leaking pipe near a bus stop may describe one incident. An officer should check the location before grouping them.

## Initial review

Use synthetic examples only. The frontend demo and FastAPI currently run independently.

- **React demo** — Explore citizen submission, tracking and the officer dashboard with mock data. The demo does not measure model performance.
- **FastAPI** — Submit an English complaint and retrieve it by reference code. SQLite stores the record locally. Temporary rules suggest a department and explain urgency. The API returns a one-line extract.
- **In progress** — The v3 form sends an address and supports additional languages, while the API accepts the documented English payload. Keep mock mode enabled. Trained classification, semantic matching and repeat-incident evaluation are pending.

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

Open [Swagger UI](http://127.0.0.1:8000/docs) or [check API health](http://127.0.0.1:8000/api/health). Expect HTTP 200 and `{"status":"ok"}`. Press Ctrl+C to stop. Keep the frontend in mock mode until the list and review routes are available.
