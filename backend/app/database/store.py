from pathlib import Path

from sqlalchemy import Column, Float, Integer, MetaData, Table, Text, URL, create_engine

DEFAULT_DB = Path(__file__).resolve().parents[2] / "civicpulse.sqlite3"
metadata = MetaData()
petitions = Table(
    "petitions", metadata,
    Column("id", Integer, primary_key=True),
    *(Column(name, Text, nullable=False) for name in (
        "text", "language", "locality", "urgency", "urgency_reason", "summary",
        "status", "created_at", "analysis_method",
    )),
    *(Column(name, Text) for name in ("title", "reference", "department_hint", "department")),
    Column("latitude", Float),
    Column("longitude", Float),
)


def open_store(path):
    engine = create_engine(URL.create("sqlite", database=str(path)))
    metadata.create_all(engine)
    return engine
