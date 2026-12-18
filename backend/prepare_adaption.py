"""Build data/adaption_train.csv from an Adaption Labs export. Keeps only new, valid, on-topic synthetic rows.

Usage from backend: python prepare_adaption.py "C:\\path\\export.csv"
"""
import argparse
from collections import Counter
import csv
from pathlib import Path
import re
import unicodedata

from app.services.triage import ADAPTED, CUES, DATA

FIXTURE = Path(__file__).parent / "tests/fixtures/matching_en.csv"
# Generated rows that drifted from municipal complaints into national politics, courts or foreign settings.
OFF_TOPIC = re.compile(
    r"federal|ministry|minister|parliament|court|judicial|election|immigra|human rights|evict|corrupt|bureaucra|"
    r"tax|customs|passport|visa|senat|congress|governor|decree|kampala|manaus|nairobi|lagos|brazil|uganda|kenya|"
    r"cyber|fraud|embezzl|protest|journalist|refugee", re.I)


def key(text):
    return " ".join(unicodedata.normalize("NFKC", text).casefold().split())


def keys(path, column="text"):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return {key(r[column]) for r in csv.DictReader(stream)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path)
    export = parser.parse_args().export
    csv.field_size_limit(2**31 - 1)
    seen, held_out = keys(DATA), keys(FIXTURE)
    kept, dropped = [], Counter()
    with export.open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            if row.get("expand_row_source") != "similar":
                dropped["original row"] += 1
                continue
            label = (row.get("enhanced_completion") or "").strip()
            text = " ".join((row.get("prompt") or "").partition("Complaint:")[2].split())
            normalized = key(text)
            reason = ("invalid label" if label not in CUES else
                      "empty or long" if not text or len(text) > 1000 else
                      "encoding damage" if "\ufffd" in text else
                      "contact or ID" if re.search(r"@\w|(?:\d[ ().+-]*){10}", text) else
                      "evaluation overlap" if normalized in held_out else
                      "duplicate" if normalized in seen else
                      "off-topic" if OFF_TOPIC.search(text) else None)
            if reason:
                dropped[reason] += 1
                continue
            seen.add(normalized)
            kept.append({"text": text, "department": label})
    with ADAPTED.open("w", encoding="utf-8", newline="") as out:
        writer = csv.DictWriter(out, fieldnames=["text", "department"])
        writer.writeheader()
        writer.writerows(kept)
    print("Kept", len(kept), dict(Counter(r["department"] for r in kept)))
    print("Dropped", dict(dropped))
    print("Wrote", ADAPTED)


if __name__ == "__main__":
    main()
