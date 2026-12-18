"""Evaluate synthetic candidate retrieval without using ground-truth departments."""
import csv
from pathlib import Path

from app.services.matching import matches_by_id
from app.services.triage import analyse


def main():
    path = Path(__file__).parent / "tests" / "fixtures" / "matching_en.csv"
    with path.open(encoding="utf-8-sig", newline="") as stream:
        data = list(csv.DictReader(stream))
    rows = [
        dict(id=i, text=r["text"], locality=r["locality"], language="en",
             latitude=None, longitude=None, status="pending", created_at="",
             **analyse(r["text"]))
        for i, r in enumerate(data, 1)
    ]
    expected = {(i, j) for i, a in enumerate(data, 1) for j, b in enumerate(data, 1)
                if j < i and a["incident_id"] == b["incident_id"]}
    method, matches = matches_by_id(rows, {row["id"] for row in rows})
    found = {(i, int(match["id"][3:])) for i, group in matches.items() for match in group}
    print(f"{method}: {len(found & expected)}/{len(expected)} intended pairs found, "
          f"{len(found - expected)} additional candidates requiring review")


if __name__ == "__main__":
    main()
