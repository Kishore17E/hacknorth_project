"""Measure routing and urgency on synthetic Tamil, Hindi, Telugu and code-mixed petitions.

The 60-case development set was used to write the regional rules. The 30-case holdout set was
written afterwards and never used for tuning. Manual review counts as an abstention, not an
error; "wrong" means a confident wrong department.
Run from backend: python evaluate_multilingual.py [holdout|development] [--failures]
"""
from collections import Counter, defaultdict
import csv
from pathlib import Path
import sys

from app.services.triage import analyse

FIXTURES = {"development": "multilingual_eval.csv", "holdout": "multilingual_holdout.csv"}


def main():
    name = next((a for a in sys.argv[1:] if a in FIXTURES), "holdout")
    print(f"{name} set ({FIXTURES[name]})")
    with (Path(__file__).parent / "tests/fixtures" / FIXTURES[name]).open(encoding="utf-8-sig", newline="") as stream:
        cases = list(csv.DictReader(stream))
    groups, failures = defaultdict(Counter), []
    for case in cases:
        result = analyse(case["text"], case["language"])
        dept, urgency = result["department"], result["urgency"]
        outcome = "correct" if dept == case["department"] else "manual" if dept is None else "wrong"
        urgent = "unassessed" if urgency == "unassessed" else "match" if urgency == case["urgency"] else "mismatch"
        for key in (case["group"], "All"):
            groups[key][outcome] += 1
            groups[key]["urgency " + urgent] += 1
            groups[key]["n"] += 1
        if outcome != "correct" or urgent != "match":
            failures.append((case, dept, urgency, result["analysis_method"]))
    print(f"{'Group':28} {'n':>3} {'correct':>8} {'manual':>7} {'wrong':>6} {'urg ok':>7} {'urg off':>8} {'unassessed':>11}")
    for name, c in groups.items():
        print(f"{name:28} {c['n']:>3} {c['correct']:>8} {c['manual']:>7} {c['wrong']:>6} "
              f"{c['urgency match']:>7} {c['urgency mismatch']:>8} {c['urgency unassessed']:>11}")
    if "--failures" in sys.argv:
        print("\nid     expected -> got (method) | urgency expected -> got | text")
        for case, dept, urgency, method in failures:
            print(f"{case['id']}  {case['department']} -> {dept} ({method}) | {case['urgency']} -> {urgency} | {case['text']}")


if __name__ == "__main__":
    main()
