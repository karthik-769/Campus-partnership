# System architecture and data model

CampusIQ is a local MERN application with a separate Python AI service. Express is the only service that reads or writes MongoDB. FastAPI receives the college and evidence payload from Express and calls the local Ollama API.

```mermaid
flowchart LR
  Admin[Administrator in browser] --> React[React + Vite]
  React -->|JWT REST requests| Express[Node.js + Express]
  Express --> Mongo[(MongoDB)]
  Express -->|College, metrics, training programs| FastAPI[Python + FastAPI + Pydantic]
  FastAPI -->|HTTPS, no contacts or notes| Gemini[Google Gemini API]
  FastAPI -->|Fallback| Ollama[Local Ollama model]
  Ollama --> FastAPI
  FastAPI -->|Validated structured analysis| Express
  Express -->|Persisted analysis and deterministic score| Mongo
  Express -->|Approved email only| SMTP[Configured SMTP]
  React -->|Review, edit, approve| Admin
```

## Main workflow

1. Administrator searches, creates, or edits a college and records source, retrieval date, and verification state for its profile facts.
2. Express serves the profile and placement indicators. The UI flags missing, stale, conflicting, and unverified evidence.
3. Express sends college data, placement metrics, and active training programs to FastAPI. Ollama returns structured analysis; Pydantic validates it.
4. Express calculates the score using the saved score configuration. Unknown factors stay unknown and reduce data coverage.
5. The administrator reviews recommendations, edits a proposal, and downloads a PDF.
6. The administrator drafts and edits an email, approves it, and sends only to a verified email contact. Drafts, approvals, sends, and manual outcomes appear in the CRM timeline.
7. The dashboard shows overdue and seven-day follow-ups. Legacy call/WhatsApp records remain archived and read-only.

## Agent run

The `AGENTRUNS` collection stores the request, parsed criteria, each step with its log, and per-college results with references to the proposal and email created.

```mermaid
flowchart LR
  A[Request] --> B[Shortlist saved colleges] --> C[Check sources and gaps] --> D[Analyze] --> E[Score] --> F[Draft proposal and email] --> G{Human approval}
```

## MongoDB collections (ERD)

```mermaid
erDiagram
  COLLEGES ||--o{ PLACEMENT_METRICS : has
  COLLEGES ||--o{ COLLEGE_ANALYSES : analyzed_as
  COLLEGES ||--o{ OPPORTUNITY_SCORES : scored_as
  COLLEGE_ANALYSES ||--o{ OPPORTUNITY_SCORES : supports
  COLLEGES ||--o{ PROPOSALS : receives
  COLLEGE_ANALYSES ||--o{ PROPOSALS : informs
  OPPORTUNITY_SCORES o|--o{ PROPOSALS : informs
  COLLEGES ||--o{ OUTREACH_MESSAGES : contacted_by_email
  PROPOSALS o|--o{ OUTREACH_MESSAGES : attached_to
  COLLEGES ||--o| PARTNERSHIPS : tracked_by
  TRAINING_PROGRAMS }o--o{ COLLEGE_ANALYSES : considered_by_ai
  SCORE_CONFIGURATION ||--o{ OPPORTUNITY_SCORES : weights
    AGENT_RUNS }o--o{ COLLEGES : shortlists
```

`COLLEGES` embeds contacts and per-field provenance. `PARTNERSHIPS` embeds its activity timeline and follow-up dates. `COMPANIES` remains an API/data collection for imported demo data but is not in the app navigation. Administrator credentials remain in environment variables; Express verifies JWT sessions.

## APIs added or extended

- `PUT /api/colleges/:id` saves edited profile fields and `fieldProvenance` keyed by profile field.
- `GET /api/colleges?q=&city=&district=&state=&institutionType=&branch=` supports discovery filters and returns derived `dataQuality` statuses.
- `GET|PUT /api/settings/scoring` reads or saves the five score weights; the sum must equal 100.
- `POST /api/colleges/:collegeId/partnership/activities` records an email outcome or manual note.
- `GET /api/dashboard/summary` includes due and upcoming follow-ups.
- Outreach endpoints create, edit, approve, and send email only. Archived call/WhatsApp records can be listed but cannot be changed or sent.

## Local data migration

Run `npm.cmd run migrate:remove-phones --prefix backend` only after MongoDB is running and `mongodump` from MongoDB Database Tools is on `PATH`. The script creates a compressed backup under the ignored `backend/backups/phone-cleanup/` folder and aborts before modifying MongoDB if backup creation fails. It removes dedicated college/company contact phone fields and non-email contact channels/recipients, then marks legacy non-email activity archived. It leaves free-text notes and archived message bodies unchanged.
