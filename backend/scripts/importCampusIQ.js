import "dotenv/config";
import mongoose from "mongoose";
import colleges from "../imports/campusiq/colleges.json" with { type: "json" };
import placementMetrics from "../imports/campusiq/placementMetrics.json" with { type: "json" };
import trainingPrograms from "../imports/campusiq/trainingPrograms.json" with { type: "json" };
import companies from "../imports/campusiq/companies.json" with { type: "json" };
import { env } from "../src/config/env.js";
import College from "../src/models/College.js";
import PlacementMetric from "../src/models/PlacementMetric.js";
import TrainingProgram from "../src/models/TrainingProgram.js";
import Company from "../src/models/Company.js";

if (!env.mongodbUri) throw new Error("MONGODB_URI is missing. Configure backend/.env first.");
await mongoose.connect(env.mongodbUri);

try {
  const collegeIdsBySlug = new Map();
  let insertedColleges = 0;
  for (const sourceRecord of colleges) {
    const { contacts: _contacts, ...record } = sourceRecord;
    const existing = await College.findOne({ slug: record.slug }).select("_id").lean();
    const saved = await College.findOneAndUpdate(
      { slug: record.slug },
      { $set: record },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    if (!existing) insertedColleges++;
    collegeIdsBySlug.set(record.slug, saved._id);
  }

  let upsertedMetrics = 0;
  for (const metric of placementMetrics) {
    const collegeId = collegeIdsBySlug.get(metric.collegeSlug) || (await College.findOne({ slug: metric.collegeSlug }).select("_id").lean())?._id;
    if (!collegeId) throw new Error(`No college found for metric collegeSlug '${metric.collegeSlug}'`);
    const { collegeSlug, ...values } = metric;
    await PlacementMetric.findOneAndUpdate(
      { collegeId, academicYear: values.academicYear, branch: values.branch },
      { $set: { ...values, collegeId } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    upsertedMetrics++;
  }

  for (const program of trainingPrograms) {
    await TrainingProgram.findOneAndUpdate({ slug: program.slug }, { $set: program }, { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true });
  }

  let upsertedCompanies = 0;
  for (const company of companies) {
    await Company.findOneAndUpdate(
      { name: company.name, location: company.location || "" },
      { $set: { ...company, dataOrigin: company.dataOrigin || "synthetic_demo", verificationStatus: company.verificationStatus || "unverified" } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    upsertedCompanies++;
  }

  console.log(`Imported ${colleges.length} colleges (${insertedColleges} new; existing contacts preserved).`);
  console.log(`Upserted ${upsertedMetrics} placement metrics.`);
  console.log(`Upserted ${trainingPrograms.length} training programs.`);
  console.log(`Upserted ${upsertedCompanies} companies (synthetic demo records).`);
} finally {
  await mongoose.disconnect();
}
