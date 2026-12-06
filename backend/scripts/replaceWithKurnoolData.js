// Replaces demo data with the sourced Kurnool records. Previews by default; changes need --confirm.
import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import mongoose from "mongoose";
import colleges from "../seed/kurnool/colleges.json" with { type: "json" };
import metrics from "../seed/kurnool/placementMetrics.json" with { type: "json" };
import { env } from "../src/config/env.js";
import AgentRun from "../src/models/AgentRun.js";
import College from "../src/models/College.js";
import CollegeAnalysis from "../src/models/CollegeAnalysis.js";
import Company from "../src/models/Company.js";
import OpportunityScore from "../src/models/OpportunityScore.js";
import OutreachMessage from "../src/models/OutreachMessage.js";
import Partnership from "../src/models/Partnership.js";
import PlacementMetric from "../src/models/PlacementMetric.js";
import Proposal from "../src/models/Proposal.js";

// Training programs and score settings are your own configuration, so they are kept.
export const CLEARED = [College, PlacementMetric, CollegeAnalysis, OpportunityScore, Proposal, OutreachMessage, Partnership, AgentRun, Company];

export function buildRecords() {
  const ids = new Map(colleges.map((item) => [item.slug, new mongoose.Types.ObjectId()]));
  const records = {
    colleges: colleges.map((item) => new College({ ...item, _id: ids.get(item.slug) })),
    metrics: metrics.map(({ collegeSlug, ...item }) => new PlacementMetric({ ...item, collegeId: ids.get(collegeSlug) }))
  };
  // Check everything before anything is deleted.
  for (const document of [...records.colleges, ...records.metrics]) {
    const error = document.validateSync();
    if (error) throw error;
  }
  return records;
}

export async function replaceData({ confirm, saveBackup, log = console.log }) {
  const records = buildRecords();
  const existing = [];
  for (const model of CLEARED) existing.push([model, await model.find().lean()]);
  for (const [model, rows] of existing) log(`${model.modelName}: ${rows.length} record(s) ${confirm ? "being replaced" : "would be deleted"}`);
  log(`Then add ${records.colleges.length} colleges and ${records.metrics.length} placement records.`);
  if (!confirm) return log("Preview only. Nothing changed. Run again with --confirm to apply.");

  for (const [model, rows] of existing) await saveBackup(model.modelName, rows);
  for (const model of CLEARED) await model.deleteMany({});
  await College.insertMany(records.colleges);
  await PlacementMetric.insertMany(records.metrics);
  log("Done.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!env.mongodbUri) throw new Error("MONGODB_URI is missing. Configure backend/.env first.");
  const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "backups", new Date().toISOString().replace(/[:.]/g, "-"));
  const saveBackup = async (name, rows) => {
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, `${name}.json`), mongoose.mongo.BSON.EJSON.stringify(rows, null, 2));
  };
  await mongoose.connect(env.mongodbUri);
  try {
    const confirm = process.argv.includes("--confirm");
    await replaceData({ confirm, saveBackup });
    if (confirm) console.log(`Backup of the old data: ${folder}`);
  } finally {
    await mongoose.disconnect();
  }
}
