"""Measure the English classifier and end-to-end routing, counting abstentions as misses."""
from pathlib import Path
import csv
from collections import Counter

from app.services.triage import analyse, classifier, DATA, training_rows

with (Path(__file__).parent / "tests/fixtures/matching_en.csv").open(encoding="utf-8-sig") as stream:
    cases = list(csv.DictReader(stream))
with DATA.open(encoding="utf-8-sig") as stream:
    original = list(csv.DictReader(stream))
training = training_rows()
assert {r['scenario'] for r in cases}.isdisjoint(r['scenario'] for r in original)
assert {r['text'] for r in cases}.isdisjoint(r['text'] for r in training)
print('Training rows', len(training), '(original', len(original), '+ Adaption', len(training) - len(original), ')')
predictions = classifier().predict([r["text"] for r in cases])
outcomes = [analyse(r["text"]) for r in cases]
for name, values in [('Classifier', predictions), ('API', [r['department'] for r in outcomes])]:
    print(name, sum(r['department'] == pred for r, pred in zip(cases, values)), '/', len(cases))
print(Counter(r['analysis_method'] for r in outcomes))
