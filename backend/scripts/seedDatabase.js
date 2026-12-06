import "dotenv/config";
import mongoose from "mongoose";
import colleges from "../seed/colleges.json" with { type: "json" };
import placementMetrics from "../seed/placementMetrics.json" with { type: "json" };
import trainingPrograms from "../seed/trainingPrograms.json" with { type: "json" };
import { env } from "../src/config/env.js";
import College from "../src/models/College.js";
import PlacementMetric from "../src/models/PlacementMetric.js";
import TrainingProgram from "../src/models/TrainingProgram.js";

if (!env.mongodbUri) {
  throw new Error("MONGODB_URI is missing. Create backend/.env first.");
}

await mongoose.connect(env.mongodbUri);

try {
  const collegeBySlug = new Map();

  for (const college of colleges) {
    const saved = await College.findOneAndUpdate(
      { slug: college.slug },
      { $setOnInsert: college },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    collegeBySlug.set(college.slug, saved);
  }

  for (const metric of placementMetrics) {
    const college = collegeBySlug.get(metric.collegeSlug);
    if (!college) throw new Error(`Unknown college slug: ${metric.collegeSlug}`);

    const { collegeSlug, ...metricData } = metric;
    await PlacementMetric.findOneAndUpdate(
      { collegeId: college._id, academicYear: metric.academicYear, branch: metric.branch },
      { $setOnInsert: { ...metricData, collegeId: college._id } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  for (const program of trainingPrograms) {
    await TrainingProgram.findOneAndUpdate(
      { slug: program.slug },
      { $setOnInsert: program },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  console.log(`Seed checked ${colleges.length} colleges (existing records were left unchanged).`);
  console.log(`Seeded ${placementMetrics.length} placement metrics.`);
  console.log(`Seeded ${trainingPrograms.length} training programs.`);
} finally {
  await mongoose.disconnect();
}
