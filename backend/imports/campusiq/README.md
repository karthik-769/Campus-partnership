# CampusIQ demo seed data

All records are for demonstration. Companies and the added placement years are fictional/synthetic. Do not present them as real.

- colleges.json: your existing records, unchanged
- placementMetrics.json: your records plus synthetic earlier years (for trend charts)
- trainingPrograms.json: your 3 programmes plus 5 more
- companies.json: NEW, 15 companies matching backend/src/models/Company.js

Copy these into backend/seed/. Your current seed script does not load companies.json; the upgrade prompt adds that.
Re-running the seed overwrites edits you made to seeded records.
