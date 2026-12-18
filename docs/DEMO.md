# CivicPulse local demo

Run the backend and frontend using the README. To use a disposable populated database alongside the regular server, run the following from the repository root after installing dependencies and MiniLM.

```powershell
Set-Location frontend
npm run build:demo
Set-Location ../backend
.\.venv\Scripts\python.exe demo.py
```

Open http://127.0.0.1:8010/login in a separate tab. This build always uses its own local API. The regular servers on ports 5173 and 8000 are independent. All 243 reports, resolutions, locations and map points are synthetic. The first 240 reports come from the training corpus and demonstrate the interface only. The last three describe a service interruption in Demo Nagar in English, Hindi and Tamil. Closing this process discards its changes.

## Three-minute walkthrough

1. Open the officer dashboard in API mode, select all time and clear any department filters. Open Repeat reports by locality. Review the Demo Nagar reports and the after-resolution flag. The grouping concerns reports rather than unique citizens.
2. Submit a fresh synthetic report with the title "Power failure" and description "A transformer is sparking near the school." Pick a demo location. Expect Electricity and a critical rule with the matched phrase. Keep the returned reference.
3. Enter the command centre as a demo administrator. Find the new reference. Review its suggested department and urgency, assign a team and save a note. Refresh and check that the original suggestion and officer edits both remain.
4. Resolve the report. Track it by reference as a citizen and request another review. Verify the status changes to Under Review. Do not upload real images, personal details or confidential notes.

## Evidence and limitations

Use `python evaluate_routing.py` and `python evaluate_matching.py` from backend. Training and English evaluation use different scenarios. The benchmark was used during development and is not an independent final evaluation. Synthetic results do not establish field accuracy. The local classifier is trained on the original synthetic set plus 4,898 filtered rows generated with Adaption Labs. Reports already in a running database keep the predictions made when they were submitted. Tamil and Hindi routing have limited keyword coverage. Cosine scores are review cues. The urgency and extractive summary rules can miss context or negation. Local demo roles provide no access control.

## Adaption Labs export

Download only synthetic rows as a CSV with prompt and completion columns. From backend run `python check_adaption.py "C:\path\export.csv"`. The check expects the agreed English routing prefix. It strips that prefix, reports script counts, skips identical rows, rejects conflicting labels, potential contacts and exact evaluation overlap, and compares both models on the English fixture. It does not change the server. Then run `python prepare_adaption.py "C:\path\export.csv"` to rebuild data/adaption_train.csv and restart the API. Require human review of localized examples and a fresh multilingual test set before promoting them.
