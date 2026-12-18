"""Launch a separate, disposable synthetic demo. Never opens the normal database."""
import csv
from datetime import datetime, timedelta, timezone
from pathlib import Path
from tempfile import TemporaryDirectory

import uvicorn
from fastapi import HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.database.store import open_store, petitions, events
from app.main import create_app
from app.services.triage import DATA, analyse


def seed(path):
    if path.exists():
        raise FileExistsError(path)
    now = datetime.now(timezone.utc)
    with DATA.open(encoding="utf-8-sig", newline="") as source:
        cases = [r for r in csv.DictReader(source) if r["incident_id"].split("-")[-1] in {"1", "2"}]
    assert len(cases) == 240
    # Fictional map points for demonstrating clustering only.
    cases += [dict(locality="Demo Nagar", text=text, language=lang) for lang, text in [
        ("en", "No water supply for three days."),
        ("hi", "तीन दिनों से पानी की सप्लाई नहीं आ रही है।"),
        ("ta", "மூன்று நாட்களாக தண்ணீர் வரவில்லை."),
    ]]
    places = {}
    engine = open_store(path)
    try:
        with engine.begin() as conn:
            for i, row in enumerate(cases):
                idx = places.setdefault(row["locality"], len(places))
                lang = row.get("language", "en")
                created = now - timedelta(hours=(len(cases) - i) * 2)
                resolved = i % 4 == 0
                status = "resolved" if resolved else "pending"
                result = conn.execute(petitions.insert().values(
                    text=row["text"], language=lang, locality=row["locality"],
                    latitude=11 + (idx % 4) * .025, longitude=76.93 + (idx // 4) * .03,
                    created_at=created.isoformat(), status=status, **analyse(row["text"], lang)))
                if resolved:
                    conn.execute(events.insert().values(petition_id=result.inserted_primary_key[0],
                        status=status, at=(created + timedelta(hours=1)).isoformat(),
                        note="Synthetic resolution"))
    finally:
        engine.dispose()


if __name__ == "__main__":
    with TemporaryDirectory() as folder:
        db = Path(folder) / "demo.sqlite"
        seed(db)
        print("Synthetic demonstration. Changes disappear when this process stops.")
        app = create_app(db)
        dist = Path(__file__).resolve().parents[1] / "frontend" / "dist"
        if not (dist / "index.html").exists():
            raise SystemExit("Build the demo frontend first using npm run build:demo.")
        app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

        @app.get("/{route:path}", include_in_schema=False)
        def frontend(route: str):
            if route.startswith("api/"):
                raise HTTPException(404, "Unknown endpoint")
            public = (dist / route).resolve()
            if public.is_relative_to(dist) and public.is_file():
                return FileResponse(public)
            return FileResponse(dist / "index.html")

        uvicorn.run(app, host="127.0.0.1", port=8010)
