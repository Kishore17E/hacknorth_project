"""Read-only check and comparison for a prompt/completion export. No model is deployed."""
import argparse
from collections import Counter
import csv
from pathlib import Path
import re
import unicodedata

from sklearn.metrics import accuracy_score, f1_score

from app.services.triage import classifier, train, CUES

PREFIX = ("Route the following civic complaint. Reply only with Water, Roads, Electricity, "
          "Sanitation, Health or Police. Complaint:")


def key(text):
    return " ".join(unicodedata.normalize("NFKC", text).casefold().split())


def inspect_export(path, reserved):
    seen = {}
    flags, scripts = Counter(), Counter()
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        if not {"prompt", "completion"} <= set(reader.fieldnames or []):
            raise ValueError("Map the export columns to prompt and completion.")
        for row in reader:
            prompt, label = row.get("prompt") or "", row.get("completion")
            text = prompt.removeprefix(PREFIX).strip()
            normalized = key(text)
            if None in row or not prompt.startswith(PREFIX) or not text or len(text) > 5000:
                flags["prompt format"] += 1
            elif label not in CUES:
                flags["invalid label"] += 1
            elif normalized in reserved:
                flags["evaluation overlap"] += 1
            elif re.search(r"@|(?:\d[ ().+-]*){10}", text):
                flags["possible contact or ID"] += 1
            elif normalized in seen:
                flags["duplicate" if seen[normalized]["department"] == label else "conflict"] += 1
            else:
                script = ("Tamil" if re.search("[\u0b80-\u0bff]", text) else
                          "Devanagari" if re.search("[\u0900-\u097f]", text) else "other")
                scripts[script] += 1
                seen[normalized] = {"text": text, "department": label}
    return list(seen.values()), flags, scripts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    path = parser.parse_args().csv
    fixture = Path(__file__).parent / "tests/fixtures/matching_en.csv"
    with fixture.open(encoding="utf-8-sig") as stream:
        cases = list(csv.DictReader(stream))
    rows, flags, scripts = inspect_export(path, {key(r["text"]) for r in cases})
    labels = Counter(r["department"] for r in rows)
    print("Unique candidates", len(rows), labels, scripts, "flags", flags)
    if set(labels) != set(CUES) or set(flags) - {"duplicate"}:
        raise SystemExit("Resolve flagged rows and ensure all six departments are present.")
    for name, model in [("current", classifier()), ("candidate", train(rows))]:
        y = [r["department"] for r in cases]
        pred = model.predict([r["text"] for r in cases])
        print(name, "English accuracy", round(accuracy_score(y, pred), 3),
              "macro F1", round(f1_score(y, pred, average="macro"), 3))
    print("Review labels, translations and near-duplicates manually. No live data changed.")


if __name__ == "__main__":
    main()
