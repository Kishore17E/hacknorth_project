"""Same-locality candidates for officer review. Never automatically merge reports."""
from collections import defaultdict
import logging

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer

from app.services.encoder import get_encoder

SEMANTIC_THRESHOLD = 0.75
LEXICAL_THRESHOLD = 0.55


def normalise(value):
    return " ".join(value.casefold().split())


def matches_by_id(rows, targets):
    rows = list(rows)
    encoder = get_encoder()
    if encoder is not None:
        try:
            return "minilm", _rank(rows, targets, encoder)
        except Exception as exc:
            logging.getLogger(__name__).warning("MiniLM inference failed (%s), using TF-IDF",
                                                type(exc).__name__)
    return "tfidf", _rank(rows, targets, None)


def _rank(rows, targets, encoder):
    groups = defaultdict(list)
    for row in rows:
        lang = None if encoder else row["language"]
        groups[normalise(row["locality"]), lang].append(row)

    results = defaultdict(list)
    for group in groups.values():
        group.sort(key=lambda r: r["id"])
        if not any(row["id"] in targets for row in group[1:]):
            continue
        texts = [normalise(row["text"]) for row in group]
        if encoder:
            matrix = np.stack([encoder.encode(t) for t in texts])
            threshold = SEMANTIC_THRESHOLD
        else:
            matrix = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5)).fit_transform(texts)
            threshold = LEXICAL_THRESHOLD
        for index, row in enumerate(group):
            key = row["id"]
            if not index or key not in targets:
                continue
            if encoder:
                scores = matrix[:index] @ matrix[index]
            else:
                scores = (matrix[:index] @ matrix[index].T).toarray().ravel()
            for column in np.flatnonzero(scores >= threshold):
                other = group[column]
                if (row["department"] and other["department"]
                        and row["department"] != other["department"]):
                    continue
                code = f"CP-{other['id']:04d}"
                results[key].append(dict(
                    id=code, reference_code=code, summary=other["summary"],
                    similarity=round(min(float(scores[column]), 1.0), 4), status=other["status"],
                    locality=other["locality"], location_name=other["locality"],
                    latitude=other["latitude"], longitude=other["longitude"],
                    department=other["department"], created_at=other["created_at"],
                ))
            results[key].sort(key=lambda m: (-m["similarity"], m["id"]))
    return results
