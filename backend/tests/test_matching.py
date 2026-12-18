import pytest

from app.services import matching
from app.services.encoder import get_encoder


def row(i, text, lang="en", area="Demo Nagar", dept=None):
    return dict(id=i, text=text, summary=text, language=lang, locality=area, department=dept,
                latitude=None, longitude=None, status="pending", created_at="2026-12-17")


def test_fallback(monkeypatch):
    monkeypatch.setattr(matching, "get_encoder", lambda: None)
    rows = [row(1, "Road blocked"), row(2, "Road blocked", "ta"), row(3, "Road blocked")]
    method, found = matching.matches_by_id(rows, {3})
    assert method == "tfidf"
    assert [m["id"] for m in found[3]] == ["CP-0001"]


def test_encoder_failure(monkeypatch):
    class Broken:
        def encode(self, text):
            raise RuntimeError("unavailable")
    monkeypatch.setattr(matching, "get_encoder", Broken)
    method, found = matching.matches_by_id([row(1, "Power cut"), row(2, "Power cut")], {2})
    assert method == "tfidf" and found[2][0]["similarity"] == 1


def test_real_multilingual_candidates():
    if get_encoder() is None:
        pytest.skip("Run python -m app.services.encoder to install MiniLM")
    rows = [
        row(1, "We have had no drinking water for three days.", dept="Water"),
        row(2, "तीन दिनों से पानी की सप्लाई नहीं आ रही है।", "hi"),
        row(3, "மூன்று நாட்களாக தண்ணீர் வரவில்லை.", "ta"),
        row(4, "No power supply for three days.", dept="Electricity"),
        row(5, "No water supply for three days.", area="Other ward"),
        row(6, "Drinking water is dirty.", dept="Water"),
        row(7, "No water supply for three days.", area=" DEMO   Nagar ", dept="Water"),
        row(8, "No water supply for three days."),
    ]
    method, found = matching.matches_by_id(reversed(rows), {1, 7})
    assert method == "minilm"
    assert found[1] == []
    assert {m["id"] for m in found[7]} == {"CP-0001", "CP-0002", "CP-0003"}
    scores = [m["similarity"] for m in found[7]]
    assert scores == sorted(scores, reverse=True)
