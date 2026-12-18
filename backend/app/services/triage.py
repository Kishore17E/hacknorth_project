"""Local English classifier, explicit service cues and explainable urgency rules."""
import csv
from functools import lru_cache
from pathlib import Path
import re
from textwrap import shorten

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline, make_union

DATA = Path(__file__).resolve().parents[3] / "data" / "train.csv"
# Filtered synthetic rows generated with Adaption Labs (see prepare_adaption.py). Optional.
ADAPTED = DATA.with_name("adaption_train.csv")


def training_rows():
    rows = []
    for path in (DATA, ADAPTED):
        if path.exists():
            with path.open(encoding="utf-8-sig", newline="") as source:
                rows += list(csv.DictReader(source))
    return rows


@lru_cache(maxsize=1)
def classifier():
    return train(training_rows())


def train(rows):
    return make_pipeline(
        make_union(
            TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, stop_words="english"),
            TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True),
        ),
        LogisticRegression(max_iter=500, random_state=1317),
    ).fit([r["text"] for r in rows], [r["department"] for r in rows])


CUES = {
    "Water": r"water supply|no water|dry taps?|taps?|water pipes?|drinking water|water leak|burst pipe|water pressure|water tanker",
    # Footpath and pavement usually say where a problem is, so the classifier weighs them instead.
    "Roads": r"potholes?|road damage|broken road|damaged road|traffic signals?|speed breakers?|road repairs?",
    "Electricity": r"electricity|no power|power (?:cut|outage|supply)|street ?lights?|live wires?|transformer|sparking|exposed wires?|voltage",
    "Sanitation": r"garbage|rubbish|sewage|sewer|waste collection|(?:overflowing|blocked) drains?|trash|public toilets?",
    "Health": r"hospital|clinic|dengue|fever|mosquito(?:es)?|ambulance|vaccine|vaccination",
    "Police": r"theft|assault|robbery|stolen|harassment|burglary|threats?|illegal parking|vandalism",
}
# Service words in Tamil, Hindi and Telugu scripts, and common romanized Tamil and Hindi.
REGIONAL = {
    # "नल" (tap) must stand alone: it also occurs inside "सिग्नल" (signal).
    "Water": r"குடிநீர்|குழாய்|जलापूर्ति|(?<![ऀ-ॿ])नल(?![ऀ-ॿ])|మంచినీ|కుళాయి",
    "Roads": r"குண்டும் குழி|பள்ளம்|गड्ढ|ट्रैफिक सिग्नल|గుంత|gaddha|pallam",
    "Electricity": r"மின்சாரம்|மின்வெட்டு|மின் கம்பி|தெருவிளக்கு|बिजली|स्ट्रीट लाइट|bijli|కరెంట్|విద్యుత్|వీధి దీప",
    "Sanitation": r"குப்பை|கழிவுநீர்|சாக்கடை|कचरा|सीवर|नाली|kachra|kuppai|చెత్త|మురుగు|డ్రైనేజ",
    "Health": r"காய்ச்சல்|மருத்துவ|கொசு|बुखार|अस्पताल|मच्छर|डेंगू|bukhar|machhar|ఆసుపత్రి|జ్వరం|డెంగ్యూ|దోమ|వైద్య",
    "Police": r"திருட|கொள்ளை|மிரட்டல்|கேலி|தொந்தரவு|चोरी|धमकी|लूट|chori|thirud|దొంగ|వేధి|బెదిరి",
}
# "Water" and "road" often describe where something is ("sewage water on the road"),
# so they decide the department only when no more specific service word matches.
REGIONAL_GENERAL = {
    "Water": r"தண்ணீர்|पानी|నీరు|నీళ్ళు|thanni|paani",
    "Roads": r"சாலை|सड़क|రోడ్డు|sadak",
}
SUPPORTED = {"en", "ta", "hi", "te"}
RISKS = [
    ("critical", r"\b(?:live wires?|electrocution|unconscious|on fire|armed assault|exposed (?:electrical )?wires?|sparking)\b"
     r"|மின்சாரம் தாக்கி|மின் கம்பி அறுந்|करंट (?:लग|है|दौड़)|तार टूट|తీగ తెగి|కరెంట్ షాక్",
     "Possible immediate danger"),
    ("high", r"\b(?:no water|no power|no electricity|power (?:cut|outage)|dry taps?|taps? (?:are|have been) dry|sewage (?:overflow\w*|is overflowing)|contaminated drinking water|dengue|water supply (?:disruption|stopped)"
     r"|thanni varala|paani nahi|bijli nahi|current illa)\b"
     r"|(?:தண்ணீர்|குடிநீர்)\s*(?:வரவில்லை|இல்லை|வரல)|மின்சாரம் இல்லை|மின்வெட்டு|கழிவுநீர்.{0,30}(?:வழிந்|தேங்)|டெங்கு|கலங்கல்"
     r"|पानी.{0,25}नहीं|बिजली.{0,15}नहीं|(?:गंदा|बदबूदार) पानी|सीवर.{0,30}बह|डेंगू"
     r"|(?:నీరు|నీళ్ళు) రావడం లేదు|కరెంట్ లేదు|మురుగు.{0,30}పొంగ|మురికి నీరు|డెంగ్యూ",
     "Possible essential service disruption or public health risk"),
    ("low", r"\b(?:cosmetic|faded paint|minor scratch)\b", "Minor maintenance reported"),
]


def route(text, language):
    specific = {d for d, pattern in REGIONAL.items() if re.search(pattern, text)}
    if language != "en":
        # Code-mixed petitions often name the service in English ("street light", "garbage").
        specific |= {d for d, pattern in CUES.items() if re.search(rf"\b(?:{pattern})\b", text)}
    regional = sorted(specific) or [d for d, pattern in REGIONAL_GENERAL.items() if re.search(pattern, text)]
    if language != "en" or regional:
        if language in SUPPORTED and len(regional) == 1:
            return regional[0], "regional_rules"
        return None, "manual_review"
    hits = [d for d, pattern in CUES.items() if re.search(rf"\b(?:{pattern})\b", text)]
    if not hits and len(text.split()) < 3:
        return None, "manual_review"
    if len(hits) > 1:
        return None, "manual_review"
    model = classifier()
    probabilities = model.predict_proba([text])[0]
    best = int(probabilities.argmax())
    # A near-tie needs human review unless one clear service cue disambiguates it.
    margin = probabilities[best] - sorted(probabilities)[-2]
    if margin >= 0.04 and (not hits or hits[0] == model.classes_[best]):
        return str(model.classes_[best]), "tfidf_logistic"
    return (hits[0], "rules_v1") if hits else (None, "manual_review")


def analyse(text: str, language="en") -> dict:
    line = " ".join(text.split())
    department, method = route(line.casefold(), language)
    urgency, reason = "unassessed", "Manual review required. No supported risk cue."
    if language == "en":
        urgency, reason = "medium", "No urgent rule matched. An officer should check the risk."
    if language in SUPPORTED:
        for level, pattern, description in RISKS:
            hit = re.search(pattern, line, re.I)
            if hit:
                urgency, reason = level, f'{description} ("{hit[0]}"). Verify with an officer.'
                break
    sentences = re.split(r"(?<=[.!?।])\s+", line)
    def relevance(sentence):
        cues = sum(bool(re.search(p, sentence, re.I)) for p in (*CUES.values(), *REGIONAL.values()))
        risk = sum(bool(re.search(p, sentence, re.I)) for _, p, _ in RISKS)
        return bool(cues or risk), risk, min(len(sentence), 135)
    sentence = max(sentences, key=relevance)
    summary = shorten(sentence, width=140, placeholder="…") if " " in sentence[:139] else sentence[:140]
    return dict(department=department, urgency=urgency, urgency_reason=reason,
                summary=summary, analysis_method=method)
