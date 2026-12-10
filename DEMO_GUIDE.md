# 3–5 minute recording and interview guide

Record the actual locally running application. Do not claim features or tests you have not verified yourself. Begin with a clean database to reproduce the sample. The recruiter specifically requests a 3–5 minute recording; aim for four minutes.

## Walkthrough (approximately four minutes)

**0:00–0:25 — Introduction.** “Hi, I'm Ayush Goyal. This is Farm Water Log, a full-stack application that measures daily water use and calculates savings after irrigation automation. I used React and TypeScript for the UI, FastAPI for the REST API, and SQLite with SQLAlchemy for persistence.”

**0:25–1:05 — Farms.** Show the directory and register Green Acres using the sample details in README. Briefly demonstrate the crop filter and point out that the form validates the area and required fields. Open its dashboard; explain that insufficient data is shown before readings exist.

**1:05–2:05 — CSV import.** Select the supplied sample CSV. Show the report: 122 saved including two flagged, and four rejected. Explain the duplicate, malformed date, negative volume and future date. Explain that the median is evaluated using previously stored rows and that anomalies are retained for audit but excluded from calculations.

**2:05–3:00 — Dashboard.** Return to the dashboard. Point to the baseline 119.57, post average 82.03, reduction 31.39%, 2252.20 cubic metres saved and two credits. Show the automation marker and amber anomalous readings, toggle Flagged only, and demonstrate the CSV evidence download. Say that the savings are net differences, clamped at zero, and that credits are floored at 1000 cubic metres per credit.

**3:00–3:25 — Manual input.** Try the already existing date July 15, 2026 to show the duplicate error. Then add a valid reading on a different non-future date (e.g. December 1, 2026). The summary changes as expected. Do this after demonstrating the reference sample summary, not before.

**3:25–4:15 — Code and closing.** Show `services.py` (shared validation, sequential CSV import, calculate_summary), `models.py` (composite unique key), the typed API client, and the actual pytest result. Mention zero baseline handling and one improvement such as pagination or production PostgreSQL.

## Interview preparation

| Likely question | What to explain |
| --- | --- |
| Why FastAPI? | Typed request validation, automatic OpenAPI documentation, small REST service with straightforward testing. |
| Why SQLite? | Simple local setup and adequate workload; PostgreSQL would be better for concurrent production ingestion. |
| How do you stop duplicate dates? | Service check with 409 and a database-level composite unique constraint. Separate farms may have the same date. |
| Why not use the entire CSV median? | The assignment specifies previously stored readings; the threshold changes as each successful row is saved. |
| Why not drop anomalies? | Auditability: keep flagged data and reasons but exclude from summary and credits. |
| What if the farm has no pre-automation values? | `insufficient_data`; no invented averages or credits. |
| What if baseline is zero? | Percentage is undefined; return no reduction percentage, still compute other defined metrics. |
| What if post usage exceeds baseline? | Its negative contribution offsets savings; clamp the final sum to zero. |
| How are errors shown? | The API returns JSON detail; the typed client converts the detail to a readable message displayed by each form. |
| How is a live change made? | Locate the shared policy in `services.py` (e.g., change the threshold); update its test and rerun pytest. |

## Before submission

- Install both dependency sets and run both servers; run `npm run build` and `python -m pytest -q` on your own machine.
- Verify the three screens, both reading methods, all sample figures and export using the browser.
- Check the adapted shadcn components against the assignment's strict UI requirement; if necessary, regenerate the official registry components and re-test their integration.
- Initialize Git yourself, review the files and create truthful commits as you make and verify changes. Commit `package-lock.json` after npm install. Never fabricate dates or development history.
- Push to a public GitHub repository, or share a private repository with the reviewers. Do not commit `.venv`, `node_modules`, the SQLite database, or secrets.
- Record the verified walkthrough, upload to a shareable location and check the link permissions. Reply to the original email with both links before the deadline or request an extension.
