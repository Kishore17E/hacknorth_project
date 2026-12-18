"""Print confusion matrices and every misrouted petition for the English and multilingual test sets.

Run from backend: python error_analysis.py
"""
from collections import Counter
import csv
from pathlib import Path

from app.services.triage import CUES, analyse, classifier

FIXTURES = Path(__file__).parent / "tests/fixtures"
DEPTS = sorted(CUES)


def load(name):
    with (FIXTURES / name).open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def matrix(title, pairs, columns):
    counts = Counter(pairs)
    print(f"\n{title} (rows: expected, columns: predicted)\n")
    print("| Expected | " + " | ".join(columns) + " |")
    print("|---" * (len(columns) + 1) + "|")
    for d in DEPTS:
        print(f"| {d} | " + " | ".join(str(counts[(d, c)] or ".") for c in columns) + " |")


def main():
    english = load("matching_en.csv")
    predicted = classifier().predict([c["text"] for c in english])
    matrix("English classifier alone, 120 cases", [(c["department"], p) for c, p in zip(english, predicted)], DEPTS)
    routed = [(c, analyse(c["text"])) for c in english]
    matrix("English API routing, 120 cases", [(c["department"], r["department"] or "Manual") for c, r in routed],
           [*DEPTS, "Manual"])
    print("\nEnglish API misroutes and manual reviews\n")
    print("| Case | Expected | Got | Method | Text |\n|---|---|---|---|---|")
    for c, r in routed:
        if r["department"] != c["department"]:
            print(f"| {c['incident_id']} | {c['department']} | {r['department'] or 'Manual'} | {r['analysis_method']} | {c['text']} |")
    for name in ("multilingual_eval.csv", "multilingual_holdout.csv"):
        cases = load(name)
        results = [(c, analyse(c["text"], c["language"])) for c in cases]
        matrix(f"{name}, {len(cases)} cases", [(c["department"], r["department"] or "Manual") for c, r in results],
               [*DEPTS, "Manual"])


if __name__ == "__main__":
    main()
