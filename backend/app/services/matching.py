"""Small synthetic demo corpus. Similarity is a review cue, never an automatic merge."""
from collections import defaultdict

from sklearn.feature_extraction.text import TfidfVectorizer

THRESHOLD = 0.55


def normalise(value):
    return " ".join(value.casefold().split())


def matches_by_id(rows, targets):
    """Return only earlier reports in the same normalised locality and language."""
    groups = defaultdict(list)
    for row in rows:
        groups[normalise(row["locality"]), row["language"]].append(row)

    results = defaultdict(list)
    for group in groups.values():
        if len(group) < 2 or not any(row["id"] in targets for row in group):
            continue
        # Character n-grams tolerate spelling variation. L2-normalised dot product is cosine.
        matrix = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5)).fit_transform(
            normalise(row["text"]) for row in group
        )
        for index, row in enumerate(group):
            key = row["id"]
            if key not in targets:
                continue
            scores = (matrix[index:index + 1] @ matrix.T).tocoo()
            for column, score in zip(scores.col, scores.data):
                other = group[column]
                if other["id"] >= key or score < THRESHOLD:
                    continue
                code = f"CP-{other['id']:04d}"
                results[key].append(dict(
                    id=code, reference_code=code, summary=other["summary"],
                    similarity=round(min(float(score), 1.0), 4), status=other["status"],
                    locality=other["locality"], location_name=other["locality"],
                    latitude=other["latitude"], longitude=other["longitude"],
                    department=other["department"], created_at=other["created_at"],
                ))
            results[key].sort(key=lambda m: (-m["similarity"], m["id"]))
    return results
