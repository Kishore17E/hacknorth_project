from pathlib import Path

from sqlalchemy import JSON, Column, Float, Integer, MetaData, Table, Text, URL, create_engine, ForeignKey, inspect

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
    Column("address", Text),
    Column("latitude", Float),
    Column("longitude", Float),
)


events = Table(
    "status_events", metadata,
    Column("id", Integer, primary_key=True),
    Column("petition_id", ForeignKey("petitions.id"), nullable=False, index=True),
    Column("status", Text, nullable=False),
    Column("at", Text, nullable=False),
    Column("note", Text),
)


def open_store(path):
    engine = create_engine(URL.create("sqlite", database=str(path)))
    metadata.create_all(engine)
    # create_all creates missing tables but leaves the original v0.2 schema intact.
    with engine.begin() as conn:
        columns = inspect(conn).get_columns("petitions")
        if not any(column["name"] == "address" for column in columns):
            conn.exec_driver_sql("ALTER TABLE petitions ADD COLUMN address TEXT")
    return engine


reviews = Table(
    "review_events", metadata,
    Column("id", Integer, primary_key=True),
    Column("petition_id", ForeignKey("petitions.id"), nullable=False, index=True),
    Column("at", Text, nullable=False),
    Column("author", Text, nullable=False),
    Column("changes", JSON, nullable=False),
)
