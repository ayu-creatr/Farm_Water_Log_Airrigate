# Farm Water Log

**Airrigate · WaterOps | Full Stack Engineer Intern Assignment**

A full-stack application for registering farms, recording daily water consumption, identifying anomalous meter readings, and estimating water savings and credits after irrigation automation. The application keeps questionable readings available for review while excluding them from savings calculations.

**Reference result:** Green Acres saves **2,252.20 m³** of water, reduces average daily usage by **31.39%**, and earns **2 water credits** using the supplied dataset as of 10 December 2026.

## Contents

- [Quick start](#quick-start)
- [Reproduce the sample results](#reproduce-the-sample-results)
- [Features](#features)
- [Architecture and data model](#architecture-and-data-model)
- [REST API](#rest-api)
- [Validation and calculations](#validation-and-calculations)
- [Assumptions and trade-offs](#assumptions-and-trade-offs)
- [Testing and verification](#testing-and-verification)
- [Bonus features](#bonus-features)
- [With another week](#with-another-week)

## Quick start

### Prerequisites

- Python 3.11 or newer (Python 3.12 used for local testing)
- Node.js 20.19+ or 22.x (LTS recommended) and npm
- Git, a browser, and two terminals
- Internet access for the initial dependency installation

SQLite is included with Python. No API keys, login, external database, or cloud deployment are required.

Clone or download this repository and open its root directory (the folder containing `backend/`, `frontend/` and `data/`).

### 1. Run the backend

From the repository root:

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment using the command for your operating system:

**Windows PowerShell**

```powershell
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux**

```bash
source .venv/bin/activate
```

Install dependencies and start FastAPI:

```bash
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

| Service | URL |
| --- | --- |
| Health check | http://127.0.0.1:8000/health |
| Interactive API documentation | http://127.0.0.1:8000/docs |
| OpenAPI specification | http://127.0.0.1:8000/openapi.json |

The database (`backend/farm_water.db`) and tables are created automatically on startup. Keep this terminal running.

### 2. Run the frontend

Open a second terminal at the repository root:

```bash
cd frontend
npm install
npm run dev
```

Open **http://127.0.0.1:5173**. The Vite development proxy forwards `/api` requests to FastAPI on port 8000. No environment file is needed for local development.

### 3. Run tests and build

In a backend terminal with the virtual environment active:

```bash
python -m pytest -q
```

In a frontend terminal:

```bash
npm run build
```

The expected backend result is `9 passed` for the current version. The frontend build checks TypeScript and produces optimized assets in `frontend/dist/`.

### Troubleshooting

| Problem | Solution |
| --- | --- |
| PowerShell blocks activation | Use `.\.venv\Scripts\python.exe -m pip install -r requirements.txt` and `.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload` directly. |
| pip cannot find a dependency (e.g. `colorama` on Windows) | Retry with `python -m pip install -r requirements.txt --index-url https://pypi.org/simple`. Check network access. |
| npm reports `ECONNRESET` | Verify connectivity and retry `npm install --no-audit --no-fund`. |
| UI cannot reach the API | Check that the backend is running on port 8000 and that the health URL works. |
| Vite warns about a chunk over 500 kB | This is a non-blocking bundle-size warning, not a compilation error. |

To reset demo data, stop the backend, back up the SQLite file if needed, and delete `backend/farm_water.db`. Restart the backend to create an empty database. **This removes all locally stored farms and readings.**

## Reproduce the sample results

1. Open **Farms → Add farm** and register the farm below.
2. Open the farm and select **Add readings**.
3. Upload [`data/green_acres_readings.csv`](data/green_acres_readings.csv) once, into the empty farm.
4. Review the import report, then return to the dashboard.
5. Inspect the chart, apply a date filter, toggle **Flagged only**, navigate the readings pages, and download the evidence CSV.

| Field | Value |
| --- | --- |
| Farm name | Green Acres |
| Owner | R. Sharma |
| Area | 4.5 hectares |
| Crop | sugarcane |
| Irrigation type | drip |
| Automation installation date | 2026-09-01 |

### What the application found in the supplied CSV

Reference results on an empty farm, as of **10 December 2026**:

| Import metric | Result |
| --- | ---: |
| Input data rows | 126 |
| Saved (including flagged) | 122 |
| Valid, unflagged readings | 120 |
| Flagged (subset of saved) | 2 |
| Rejected | 4 |

| CSV line (header = 1) | Finding | Result |
| ---: | --- | --- |
| 22 | Duplicate date `2026-07-15` | Rejected |
| 47 | Malformed date `2026-08-12x` | Rejected |
| 54 | `2026-08-20`: 395 m³ exceeds 3 × 119.3 = 357.9 m³ | Saved and flagged |
| 62 | `2026-08-28`: negative volume of −14 m³ | Rejected |
| 92 | Future date `2027-01-15` | Rejected |
| 101 | `2026-10-05`: 365 m³ exceeds 3 × 113.7 = 341.1 m³ | Saved and flagged |

The import continues after individual invalid rows. The response includes saved and flagged counts and rejected line numbers with reasons. Flagged readings remain in the table and chart, but do not contribute to the following summary.

### Expected dashboard

| Summary field | Expected result |
| --- | ---: |
| Baseline valid readings | 60 |
| Post-automation valid readings | 60 |
| `baseline_daily` | 119.57 m³/day |
| `post_daily` | 82.03 m³/day |
| `reduction_percent` | 31.39% |
| `water_saved_m3` | 2,252.20 m³ |
| `credits` | 2 |

> **Time-dependent sample:** The future-date row is rejected relative to the server's actual date. On or after 15 January 2027, it can become valid, so a fresh import may yield different live results. The automated reference test fixes the clock to 10 December 2026. Re-uploading into the same farm will also produce duplicate errors; use an empty farm to reproduce these results.

## Features

| Screen | Functionality |
| --- | --- |
| Farm directory | Register farms, view owner/crop/area/installation date, filter by crop, see directory statistics, navigate to details and delete with confirmation. |
| Farm detail | Edit farm details; view five summary metrics, before/after comparison, daily usage chart with installation marker, flagged readings with reasons, inclusive date filtering, flagged-only table, pagination and evidence export. |
| Add readings | Manual daily entry and CSV upload, client/server validation, success and warning messages, and a row-level import report. |

Additional UI refinements include responsive layouts, distinct valid/flagged states, loading/empty/error feedback, and table pagination with 10, 25 or 50 rows per page. Pagination affects only the table; date filtering affects the chart and table; the summary and evidence export use the farm's complete history.

Farm deletion is an extension beyond the eight mandatory endpoints. The confirmation dialog explains that deletion removes the farm and its associated readings permanently. Export evidence before deletion if a backup is required.

## Architecture and data model

### Technology choices

| Layer | Technology | Reason |
| --- | --- | --- |
| Frontend | React, TypeScript, Vite | Typed components, simple routing and fast development/build workflow. |
| UI | Tailwind CSS, locally adapted shadcn/ui-style source components | Consistent, reusable interface without a separate component/styling framework. |
| Chart | Recharts with adapted shadcn chart container/tooltip pattern | Responsive daily-usage chart with flagged values and installation marker. |
| Backend | Python, FastAPI, Pydantic | Clear REST routes, validated input, typed response models and generated OpenAPI docs. |
| Persistence | SQLAlchemy, SQLite | Relational constraints and minimal setup for a local application. |
| Tests | pytest, FastAPI TestClient | Repeatable checks of API behavior, calculations and the supplied CSV. |

The UI primitives and chart are locally maintained adaptations rather than a verified installation from the official shadcn registry. No Bootstrap, MUI, Ant Design or styled-components are used. The API client is manually typed; it is not generated from OpenAPI.

```mermaid
flowchart LR
    UI[React UI] --> API[Typed HTTP client]
    API --> R[FastAPI routes]
    R --> S[Pydantic and services]
    S --> ORM[SQLAlchemy]
    ORM --> DB[(SQLite)]
```

Business rules live in the backend, not in the presentation layer. Both manual entry and CSV import share the same reading service. The frontend displays the server-calculated summary rather than maintaining a competing calculation.

### Entity relationship

```mermaid
erDiagram
    FARM ||--o{ METER_READING : contains
    FARM {
        int id PK
        string name
        string owner_name
        float area_hectares
        string crop
        string irrigation_type
        date automation_installed_on
    }
    METER_READING {
        int id PK
        int farm_id FK
        date reading_date
        float volume_m3
        string source
        boolean is_flagged
        string flag_reason
    }
```

- `Farm`: positive area; irrigation type restricted to `flood`, `drip`, or `sprinkler`.
- `MeterReading`: non-negative daily volume; source is `manual` or `csv`; `flag_reason` is nullable.
- One farm has many readings. `UNIQUE(farm_id, reading_date)` guarantees one reading per farm per day, even if the API-level duplicate check is bypassed.
- Indexed `farm_id` and `crop` support common queries. Foreign keys are enabled in SQLite; cascade deletion removes dependent readings in the same transaction.

### Repository layout

```text
backend/
  app/
    main.py          # REST endpoints and application lifecycle
    database.py      # Database engine and request-scoped sessions
    models.py        # ORM entities and relational constraints
    schemas.py       # Pydantic validation and response models
    services.py      # Shared reading rules, CSV import and calculations
  tests/
    conftest.py      # Isolated test database and client
    test_api.py      # Core API and business-rule tests
    test_delete_farm.py
  requirements.txt
frontend/
  src/
    pages/           # Farms, FarmDetail, AddReadings
    components/      # Forms, charts, summary cards, deletion dialog
    components/ui/   # Local UI primitives
    lib/api.ts       # Typed HTTP client and error handling
    App.tsx          # Navigation and routing
    index.css        # Tailwind theme
  components.json
  package.json
  vite.config.ts
data/
  green_acres_readings.csv
README.md
```

## REST API

Base URL: `http://127.0.0.1:8000`. The eight required endpoints and additional endpoints are listed below.

| Method | Endpoint | Purpose | Success |
| --- | --- | --- | --- |
| POST | `/farms` | Register a farm | 201 |
| GET | `/farms?crop=sugarcane` | List/filter farms | 200 |
| GET | `/farms/{id}` | Farm details | 200 |
| PATCH | `/farms/{id}` | Update farm fields | 200 |
| POST | `/farms/{id}/readings` | Add one reading | 201 |
| GET | `/farms/{id}/readings?from=2026-09-01&to=2026-09-30` | Readings sorted by date; inclusive filters | 200 |
| POST | `/farms/{id}/readings/upload` | Multipart CSV upload (`file`) | 200 |
| GET | `/farms/{id}/summary` | Summary and reading counts | 200 |
| GET | `/farms/{id}/export` | Evidence CSV (bonus) | 200 |
| DELETE | `/farms/{id}` | Delete farm and readings (extension) | 204 |
| GET | `/health` | API health | 200 |

Errors are returned as JSON `detail` messages: 400 for invalid CSV structure/date range, 422 for invalid request fields, 404 for an unknown farm, and 409 for duplicate readings. CSV row failures are listed in the upload report rather than failing the complete import. Swagger UI provides executable examples for every endpoint.

Example manual reading body:

```json
{
  "reading_date": "2026-12-03",
  "volume_m3": 80.5
}
```

## Validation and calculations

### Reading validation

| Condition | Behavior |
| --- | --- |
| Negative or non-finite volume; invalid or future date | Reject, do not store |
| Existing reading for the same farm and date | Reject with HTTP 409 for manual requests |
| Fewer than five stored readings | Skip anomaly detection |
| Volume strictly greater than 3 × median of stored farm readings | Save and flag, with a readable reason |
| Otherwise | Save as valid |

During import, CSV rows are processed in file order. Earlier successfully stored rows participate in later median checks, including flagged rows. Rejected rows do not. Savepoints and a database uniqueness constraint protect against duplicate inserts. Frontend validation improves usability; server validation and database constraints remain authoritative.

### Summary formulas

Let `B` and `P` be the sets of **unflagged** readings before and on/after `automation_installed_on`, respectively.

```text
baseline_daily    = sum(B) / count(B)
post_daily        = sum(P) / count(P)
reduction_percent = 100 * (baseline_daily - post_daily) / baseline_daily
water_saved_m3    = max(0, count(P) * baseline_daily - sum(P))
credits           = floor(water_saved_m3 / 1000)
```

Savings are clamped at zero **after summing** the post-period differences, not separately per day. Decimal arithmetic is used on stored numeric values, with credits floored before presentation rounding. If either period is empty, the API returns `status: insufficient_data` and the available counts instead of misleading metrics. If the baseline is zero, percentage reduction is undefined and omitted.

**Worked example:** Baseline readings 100, 110 and 90; post readings 70 and 80. The means are 100 and 75 m³/day, reduction is 25%, savings are 50 m³ and credits are 0. This example is also covered by an automated test.

## Assumptions and trade-offs

- **Measurement:** Inputs represent daily water volumes in m³, not cumulative meter values. Missing days are not interpolated, and farm area does not scale the assignment's formulas. Only recorded, unflagged days count.
- **Dates:** Reading dates are validated against the server calendar. The installation date belongs to the post period; future installation dates are allowed. Historical dates use ISO `YYYY-MM-DD` in the API/CSV.
- **Anomalies:** All previously stored readings are used in the median, including flagged readings, as specified in the brief. Flags are evaluated at insertion, not retroactively recalculated. Editing installation date repartitions periods without changing flags.
- **CSV contract:** UTF-8 (optional BOM), exactly `reading_date,volume_m3` columns in either order, maximum 2 MB. `saved` includes flagged rows. Rejected row numbers refer to physical CSV lines including the header. A malformed quoted record may span multiple lines.
- **Farm identity:** Crop values are normalized to lowercase and filtered by exact case-insensitive matching. Farm names are not required to be unique; IDs identify records.
- **Filtering and scale:** The summary is all-time. The table paginates locally after filtering; the backend date query limits the returned history. This avoids a separate pagination API for the small assignment dataset. Very large histories would benefit from server pagination and an optimized median pipeline.
- **Persistence and scope:** SQLite is suitable for this local, low-concurrency demonstration. Login, deployment, formal credit issuance, and integration with actual meters are outside scope. Credits are illustrative estimates, not certified credits.
- **Evidence and deletion:** The evidence CSV contains a summary block and a readings block, including flagged rows/reasons. Confirmed deletion permanently removes farm data; exports can be retained separately for reference.

## Testing and verification

The backend suite uses isolated in-memory databases and checks:

| Coverage | Test scenario |
| --- | --- |
| Farm management | Create, retrieve, update, crop filtering, missing farm |
| Correctness | Worked example, real sample dataset, baseline/post counts |
| Input validation | Negative/future readings and per-farm duplicate rejection |
| Data quality | Five-reading minimum and strict median threshold |
| Edge cases | Insufficient data, zero baseline, net savings clamp, credit boundaries |
| CSV | Mixed valid/invalid rows, bad headers and evidence export |
| Deletion | HTTP 204, physical dependent-row removal, other farms preserved and CORS |

**Verification record (10 December 2026):**

- Latest backend source with deletion: **9 automated tests passed** in the development environment.
- Initial local Windows build: **8 backend tests passed** and `npm run build` succeeded with no TypeScript errors. The frontend emitted a non-blocking bundle-size warning.
- Local browser checks confirmed the sample summary, CSV import/export, date filters, chart/installation marker, anomaly display, duplicate rejection, future/negative input validation and manual anomaly feedback.
- The later UI, pagination and deletion changes have been incorporated in the supplied source updates. A full production build and browser regression run of the final merged frontend are not confirmed by the earlier build output; rerun the commands above on that revision.

### Manual acceptance checks for the final revision

| Action | Expected behavior |
| --- | --- |
| Load the Green Acres sample | 122 stored; 2 flagged; 4 rejected; dashboard matches reference values |
| Filter 1–30 September 2026 | 30 readings, zero flagged; all-time summary unchanged |
| Toggle Flagged only with no date filters | Two flagged readings: 20 August and 5 October |
| Select 10 rows per page | 13 pages; last page contains two rows; filters reset page index |
| Submit a duplicate date | Readable error; no new row |
| Export evidence | Download CSV with summary and all 122 stored readings |
| Delete a separate test farm | Cancel preserves the farm; confirm removes it and its readings; other farms remain unchanged |

## Bonus features

The brief recommends one or two optional features after the core is complete. This project implements:

1. **Automated tests:** pytest coverage for the calculations, validation and integration behavior described above.
2. **CSV evidence pack:** downloadable farm summary and reading history, including anomaly flags and reasons, accessible from the dashboard or export endpoint.

Responsive layout, table pagination and confirmed farm deletion are additional usability improvements. Mobile layouts have not received comprehensive device testing. Docker Compose, map view and an OpenAPI-generated client are not implemented or claimed as completed bonuses.

## With another week

- **Reliability:** Add database migrations, PostgreSQL integration for concurrent use, CI for lint/build/test, and automated browser regression tests.
- **Scalability:** Move pagination to the API, improve median computation for bulk imports, and split the chart bundle to reduce initial load.
- **Data quality workflows:** Add reading correction and flag review with an audit trail, while retaining original observations and evidence.
- **Usability and delivery:** Test keyboard navigation and mobile breakpoints thoroughly, align adapted UI components with official shadcn registry sources, add Docker Compose for one-command setup, and generate the TypeScript API client from OpenAPI.

These are deliberate next steps rather than dependencies for the current assignment.

---

Prepared by **Ayush Goyal** for the Airrigate / Cloudnebula Enterprises Full Stack Engineer Intern assignment. AI-assisted development was used, as permitted by the brief; the implementation and test results are documented for review.
#   F a r m _ W a t e r _ L o g _ A i r r i g a t e  
 #   F a r m _ W a t e r _ L o g _ A i r r i g a t e  
 #   F a r m _ W a t e r _ L o g _ A i r r i g a t e  
 