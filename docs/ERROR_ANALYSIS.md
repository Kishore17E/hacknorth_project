# Error analysis

Where CivicPulse routes petitions correctly, where it fails and why. All test petitions are synthetic and were written by the team. Reproduce every number from `backend`:

```powershell
.\.venv\Scripts\python.exe evaluate_routing.py
.\.venv\Scripts\python.exe evaluate_multilingual.py holdout --failures
.\.venv\Scripts\python.exe evaluate_multilingual.py development --failures
.\.venv\Scripts\python.exe error_analysis.py
```

## Results

"Manual review" means the system declined to choose and sent the petition to an officer. "Wrong" means it confidently chose the wrong department, which is the costly error.

| Test set | Cases | Correct | Manual review | Wrong |
|---|---|---|---|---|
| English, classifier alone | 120 | 107 | n/a | 13 |
| English, full routing (rules + classifier) | 120 | 100 | 10 | 10 |
| Multilingual holdout, before regional rule changes | 30 | 14 | 15 | 1 |
| **Multilingual holdout, current rules** | **30** | **23** | **6** | **1** |
| Multilingual development set, before rule changes | 60 | 39 | 20 | 1 |
| Multilingual development set, current rules (tuned on this set) | 60 | 59 | 1 | 0 |

### How the test sets were made

- **English** (`tests/fixtures/matching_en.csv`): 120 petitions, 20 per department, from 30 scenarios that never appear in training. Each scenario has two paraphrases, so one weakness often fails twice. This set was also used during development, so it is not a pristine final exam.
- **Multilingual development set** (`tests/fixtures/multilingual_eval.csv`): 60 petitions, 10 per department, in Tamil, Hindi and Telugu script, Tamil and Hindi typed in Latin letters, and Tamil mixed with English words. It was written before any rule change and measured once (39/60). The regional rules were then improved while looking at its failures, so 59/60 is optimistic.
- **Multilingual holdout** (`tests/fixtures/multilingual_holdout.csv`): 30 new petitions written after the rule changes with different wording, run once and not used for tuning. **23/30 is the fair multilingual figure.**

Limits: the same team wrote the rules and the tests, every set is small (each English case is 0.8 percentage points), and synthetic text is cleaner than real petitions.

## English failures

Full routing, rows are the true department:

| Expected | Electricity | Health | Police | Roads | Sanitation | Water | Manual |
|---|---|---|---|---|---|---|---|
| Electricity | 14 | 2 | . | 2 | . | . | 2 |
| Health | . | 18 | . | . | . | . | 2 |
| Police | . | 4 | 14 | . | . | . | 2 |
| Roads | . | 2 | . | 16 | . | . | 2 |
| Sanitation | . | . | . | . | 18 | . | 2 |
| Water | . | . | . | . | . | 20 | . |

### 1. Landmarks that name a service pull petitions into Health (8 of 10 wrong)

The words hospital, clinic and ambulance are strong Health cues, but petitions often use them only to say where something is.

| Petition | Expected | Got |
|---|---|---|
| There is a growing crater in the road outside the hospital. | Roads | Health |
| A parked car blocks the ambulance lane. | Police | Health |
| A group is threatening people outside the clinic. | Police | Health |
| The clinic backup generator cannot start during power cuts. | Electricity | Health |

This is the same problem as "a live wire above the footpath", which used to go to manual review because footpath counted as a Roads cue. Footpath and pavement are now treated as location words and that case routes to Electricity. A similar fix for Health would ignore hospital, clinic and ambulance when they follow a place preposition ("outside the", "near the", "at the"). It is not applied yet because it needs its own test cases. The generator case is genuinely shared between two departments and manual review would be the better outcome.

### 2. Vocabulary the model has not seen

- "The lamp over the road keeps blinking" goes to Roads. "Lamp" is not an Electricity cue and "road" pulls towards Roads.
- "The street sweeper has stopped visiting" goes to manual review. Neither the cues nor the classifier link a sweeper to Sanitation.

### 3. Two departments in one sentence

"We need mosquito fogging beside the open sewer" mentions Health (mosquito) and Sanitation (sewer). The system sends it to manual review, which is the intended behaviour for mixed reports.

## Multilingual failures

Petitions that are not in English skip the classifier. Keyword lists in Tamil, Hindi and Telugu decide the department, and a petition goes to manual review unless exactly one department matches. The classifier is English-only because there is no labelled multilingual training data yet. The Adaption Labs job was configured for Tamil and Hindi localization, but its export contains no Tamil or Hindi rows.

Holdout, current rules:

| Group | Cases | Correct | Manual review | Wrong |
|---|---|---|---|---|
| Tamil script | 6 | 5 | 1 | 0 |
| Hindi script | 6 | 2 | 4 | 0 |
| Telugu script | 6 | 5 | 1 | 0 |
| Tamil in Latin letters | 4 | 4 | 0 | 0 |
| Hindi in Latin letters | 5 | 4 | 0 | 1 |
| Tamil mixed with English | 3 | 3 | 0 | 0 |

### What the rule changes fixed

Measured on the development set before and after:

- **Telugu** went from 0/12 to 12/12. There were no Telugu keywords before.
- **Generic words.** "Water" and "road" often describe a place or a medium ("sewer water is flowing on the road"). They now decide only when no more specific service word matches.
- **English inside Tamil text.** Words such as "street light", "garbage" and "hospital" are now recognised when the petition is marked as Tamil, Hindi or Telugu.

### Remaining failures

| Petition | Expected | Got | Cause |
|---|---|---|---|
| Kachre ki gaadi teen din se nahi aayi | Sanitation | **Police** | "kachre" is an inflected form of "kachra", so the keyword missed and the English classifier guessed |
| ट्रांसफार्मर से धुआँ निकल रहा है और चिंगारियाँ उड़ रही हैं | Electricity, critical | Manual, unassessed | "Transformer" and "sparks" are missing in Devanagari |
| पाइपलाइन फट गई है और सड़क पर पानी बह रहा है | Water | Manual | Only generic words (water, road) match, and they tie |
| प्राथमिक स्वास्थ्य केंद्र में टीके खत्म हो गए हैं | Health | Manual | "Health centre" and "vaccines" are missing in Hindi |
| रात में कुछ लोग शराब पीकर झगड़ा करते हैं | Police | Manual | "Fighting" and "drunk" are missing |
| ఆంబులెన్స్ కి ఫోన్ చేసినా గంట వరకు రాలేదు | Health | Manual | "Ambulance" is missing in Telugu |
| இரண்டு நாட்களாக எங்கள் வீட்டுக் குழாயில் ஒரு சொட்டு நீர் கூட வரவில்லை | Water | Manual | The formal word for water and the pipe word did not match in this inflected form |

Keyword lists miss inflections and synonyms. This is the main limit of the rule-based approach and the reason most failures end in manual review rather than a wrong department.

A bug found during development: the Hindi word for tap, नल, also appears inside सिग्नल ("signal"), so "traffic signal" was routed to Water. नल now matches only as a whole word.

### Urgency

The English fixture has no urgency labels, so urgency is measured only on the multilingual sets. On the holdout, 11 of 30 urgency labels match, 2 differ and 17 are "unassessed".

"Unassessed" is deliberate. For petitions that are not in English, the system assigns urgency only when a known danger or service-loss phrase appears, and otherwise asks an officer. Of the 17 unassessed holdout cases, 11 are medium-urgency petitions. The other 6 should have been flagged: the Hindi transformer fire (critical), and five high-urgency reports (no water in Tamil, mosquitoes and fever in Tamil, an overflowing drain and a late ambulance in Telugu, and a water tanker that has not come for a week in mixed Tamil and English).

The 2 wrong urgency labels are petitions in Latin letters, which fall back to the English default of medium. A Tamil report of a hanging wire that could give a shock should be critical, and a Hindi report of undrinkable tank water should be high.

## What would improve this

1. Treat hospital, clinic and ambulance as locations when they follow "outside", "near" or "at", as was done for footpath.
2. Match word stems instead of exact words in Indian languages, for example with IndicNLP normalisation.
3. Translate the 1,200 English training rows with IndicTrans2, have native speakers review a sample, and train a multilingual classifier (MuRIL or IndicBERT) to replace the keyword lists. The repeat-complaint matcher already uses a multilingual model.
4. Label urgency in the English test set so that urgency accuracy can be measured in English.
5. Collect real, anonymised petitions with consent before trusting any of these figures in the field.
