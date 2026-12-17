# Proposed architecture

React with Vite, TypeScript and Tailwind calls FastAPI through an Axios service. Pydantic validates input. A single backend coordinates analysis and stores results through SQLAlchemy in SQLite.

- Classify departments with TF-IDF and logistic regression.
- Apply transparent urgency rules and return the triggering evidence.
- Extract a one-line summary from the complaint.
- Compare multilingual sentence embeddings with NumPy cosine similarity against earlier petitions only. Evaluate paraphrase-multilingual-MiniLM-L12-v2 before choosing a threshold.
- Preserve locality separately for officer review. Test local recurrence before presenting it as a feature.

Evaluate on held-out synthetic examples. Show rule explanations separately from model outputs.
