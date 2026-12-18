"""Offline Sentence Transformers MiniLM inference. No complaints leave this process."""
from functools import lru_cache
from hashlib import file_digest
from pathlib import Path
from threading import Lock
from urllib.request import urlopen
import logging
import os
import shutil
import tempfile

import numpy as np

CACHE = Path.home() / ".cache" / "civicpulse" / "minilm-v1"
URL = ("https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2/"
       "resolve/e8f8c211226b894fcb81acc59f3b34ba3efd5f42/")
FILES = {
    "tokenizer.json": "2c3387be76557bd40970cec13153b3bbf80407865484b209e655e5e4729076b8",
    "onnx/model_quint8_avx2.onnx": "98a01d88b7de996cdea58c32ca71208c09968d143798814b2ea09d3439dc334f",
}


def verified(path, digest):
    if not path.is_file():
        return False
    with path.open("rb") as stream:
        return file_digest(stream, "sha256").hexdigest() == digest


def install():
    CACHE.mkdir(parents=True, exist_ok=True)
    for name, digest in FILES.items():
        dest = CACHE / Path(name).name
        if verified(dest, digest):
            continue
        with tempfile.TemporaryDirectory(dir=CACHE) as tmp:
            part = Path(tmp) / dest.name
            with urlopen(URL + name, timeout=180) as src, part.open("wb") as out:
                shutil.copyfileobj(src, out)
            if not verified(part, digest):
                raise ValueError(f"Invalid download for {name}")
            part.replace(dest)


class Encoder:
    def __init__(self):
        import onnxruntime as ort
        from tokenizers import Tokenizer

        for name, digest in FILES.items():
            if not verified(CACHE / Path(name).name, digest):
                raise FileNotFoundError(name)
        self.tokenizer = Tokenizer.from_file(str(CACHE / "tokenizer.json"))
        self.tokenizer.enable_truncation(max_length=128)
        options = ort.SessionOptions()
        options.intra_op_num_threads = 2
        self.session = ort.InferenceSession(str(CACHE / "model_quint8_avx2.onnx"),
                                            options, providers=["CPUExecutionProvider"])
        self.lock = Lock()

    @lru_cache(maxsize=4096)
    def encode(self, text):
        tokens = self.tokenizer.encode(text)
        inputs = {"input_ids": tokens.ids, "attention_mask": tokens.attention_mask,
                  "token_type_ids": tokens.type_ids}
        feed = {i.name: np.array([inputs[i.name]], dtype=np.int64) for i in self.session.get_inputs()}
        with self.lock:
            hidden = self.session.run(None, feed)[0][0]
        vector = np.average(hidden, axis=0, weights=tokens.attention_mask)
        return (vector / max(np.linalg.norm(vector), 1e-12)).astype(np.float32)


@lru_cache(maxsize=1)
def get_encoder():
    if os.getenv("CIVICPULSE_MATCHER") == "tfidf":
        return None
    try:
        return Encoder()
    except Exception as exc:
        logging.getLogger(__name__).warning("MiniLM unavailable (%s), using TF-IDF", type(exc).__name__)
        return None


if __name__ == "__main__":
    install()
    print("MiniLM verified. Embedding dimensions:", Encoder().encode("Water supply").size)
