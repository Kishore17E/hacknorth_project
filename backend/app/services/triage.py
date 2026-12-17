"""Temporary English rules for integration. No trained model or confidence scores."""
import re
from textwrap import shorten

CUES = {
    "Water": r"water supply|no water|taps?|pipeline|water pipes?|drinking water|water leak|burst pipe",
    "Roads": r"potholes?|road damage|broken road|damaged road|footpath|pavement",
    "Electricity": r"electricity|power (?:cut|outage|supply)|street ?lights?|live wires?|transformer|sparking",
    "Sanitation": r"garbage|rubbish|sewage|sewer|waste collection|overflowing drains?|trash",
    "Health": r"hospital|clinic|dengue|fever|mosquitoes|ambulance",
    "Police": r"theft|assault|robbery|stolen|harassment|burglary|threats?",
}


def analyse(text: str) -> dict:
    line = " ".join(text.split())
    lower = line.lower()
    matches = [name for name, cues in CUES.items() if re.search(rf"\b(?:{cues})\b", lower)]
    department = matches[0] if len(matches) == 1 else None
    hazard = re.search(r"\b(live wires?|electrocution|unconscious|on fire|armed assault)\b", lower)
    outage = re.search(r"\b(no water|no power|no electricity|power outage|dry taps?)\b", lower)
    if hazard:
        urgency, reason = "critical", f'Possible immediate danger from "{hazard[0]}". Verify urgently.'
    elif outage:
        urgency, reason = "high", f'The report mentions an essential service outage ("{outage[0]}").'
    elif re.search(r"\b(cosmetic|faded paint|minor scratch)\b", lower):
        urgency, reason = "low", "The report describes a minor cosmetic issue."
    else:
        urgency, reason = "medium", "No urgent rule matched. An officer should check the risk."
    return dict(department=department, urgency=urgency, urgency_reason=reason,
                summary=shorten(line, width=140, placeholder="…") if " " in line[:139] else line[:140])
