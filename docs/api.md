# API overview

## Health

```text
GET /api/health
GET /health
```

## Colleges and placement data

```text
GET    /api/colleges
POST   /api/colleges
GET    /api/colleges/:id
PUT    /api/colleges/:id
DELETE /api/colleges/:id
GET    /api/colleges/:collegeId/placement-metrics
POST   /api/colleges/:collegeId/placement-metrics
```

## AI, scoring, and proposals

```text
POST /api/colleges/:collegeId/analyses
GET  /api/colleges/:collegeId/analyses
POST /api/colleges/:collegeId/scores
GET  /api/colleges/:collegeId/scores
GET  /api/settings/scoring
PUT  /api/settings/scoring
POST /api/colleges/:collegeId/proposals/generate
GET  /api/colleges/:collegeId/proposals
PUT  /api/proposals/:id
GET  /api/proposals/:id/pdf
```

## Agent

```text
POST /api/agent/runs        { "request": "...", "reuse": true }  -> 202, runs in the background
GET  /api/agent/runs
GET  /api/agent/runs/:id    poll until status is no longer "running"
```

Also: `POST /api/outreach/:id/reject` rejects a draft or cancels an approval. `PUT /api/proposals/:id` accepts `sections` and/or `status`; section edits keep the previous version. `GET /api/partnerships` lists the pipeline.

## Outreach and CRM

```text
POST /api/colleges/:collegeId/outreach/email-draft
PUT  /api/outreach/:id
POST /api/outreach/:id/approve
POST /api/outreach/:id/send
GET  /api/colleges/:collegeId/partnership
PUT  /api/colleges/:collegeId/partnership
POST /api/colleges/:collegeId/partnership/activities
GET  /api/dashboard/summary
```

College list filters include `q`, `city`, `district`, `state`, `institutionType`, and `branch`. College responses include derived `dataQuality` statuses. Profile updates may include `fieldProvenance` keyed by profile field, with `sourceUrl`, `retrievedAt`, `verificationStatus`, and `dataOrigin`.

Scoring settings use `{ "weights": { "placement_gap": 30, "student_opportunity": 20, "data_freshness": 15, "recruiter_activity": 15, "training_need": 20 } }`. All five weights must be integers that sum to 100.

New outreach is email-only. Non-email records are retained with `archivedAt` and cannot be updated, approved, or sent. Contact and outreach write endpoints reject phone-number fields.
