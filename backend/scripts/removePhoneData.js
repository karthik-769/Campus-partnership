import "dotenv/config";
import mongoose from "mongoose";
import { execFile } from "node:child_process";
import { mkdir, stat } from "node:fs/promises";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { env } from "../src/config/env.js";

const execFileAsync = promisify(execFile);
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const backupDir = path.resolve(scriptDir, "../backups/phone-cleanup");

export async function createDatabaseBackup(uri = env.mongodbUri, now = new Date()) {
  if (!uri) throw new Error("MONGODB_URI is missing; no backup or cleanup was performed.");
  await mkdir(backupDir, { recursive: true });
  const stamp = now.toISOString().replace(/[:.]/g, "-");
  const archive = path.join(backupDir, `campusiq-before-phone-cleanup-${stamp}.archive.gz`);
  try {
    await execFileAsync("mongodump", ["--uri", uri, "--archive", archive, "--gzip"], { windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
  } catch {
    throw new Error("mongodump failed; install MongoDB Database Tools and confirm MongoDB is reachable. No database cleanup was performed.");
  }
  const details = await stat(archive);
  if (!details.size) throw new Error("mongodump created an empty archive; cleanup aborted.");
  return archive;
}

export async function removeDedicatedPhoneData(db, now = new Date()) {
  const colleges = await db.collection("colleges").updateMany(
    { "contacts.phone": { $exists: true } },
    { $unset: { "contacts.$[].phone": "" } }
  );
  const nonEmailChannels = await db.collection("colleges").updateMany(
    { "contacts.officialChannel": { $type: "string", $not: /^\s*[^@\s]+@[^@\s]+\.[^@\s]+\s*$/ } },
    { $unset: { "contacts.$[contact].officialChannel": "" } },
    { arrayFilters: [{ "contact.officialChannel": { $type: "string", $not: /^\s*[^@\s]+@[^@\s]+\.[^@\s]+\s*$/ } }] }
  );
  const companies = await db.collection("companies").updateMany(
    { "contact.phone": { $exists: true } },
    { $unset: { "contact.phone": "" } }
  );
  const outreach = await db.collection("outreachmessages").updateMany(
    { channel: { $in: ["call", "whatsapp"] }, archivedAt: null },
    { $set: { archivedAt: now } }
  );
  const legacyRecipients = await db.collection("outreachmessages").updateMany(
    { channel: { $in: ["call", "whatsapp"] }, recipient: { $exists: true } },
    { $unset: { recipient: "" } }
  );
  const partnerships = await db.collection("partnerships").updateMany(
    { "communicationHistory.channel": { $in: ["call", "whatsapp"] } },
    { $set: { "communicationHistory.$[activity].archivedAt": now } },
    { arrayFilters: [{ "activity.channel": { $in: ["call", "whatsapp"] }, "activity.archivedAt": null }] }
  );
  return {
    collegesMatched: colleges.matchedCount,
    nonEmailContactChannelsRemoved: nonEmailChannels.modifiedCount,
    companiesMatched: companies.matchedCount,
    outreachArchived: outreach.modifiedCount,
    legacyRecipientsRemoved: legacyRecipients.modifiedCount,
    partnershipsWithArchivedHistory: partnerships.modifiedCount
  };
}

export async function runAfterBackup({ backup, connect, cleanup, disconnect }) {
  const backupPath = await backup();
  await connect();
  try {
    return { backupPath, counts: await cleanup() };
  } finally {
    await disconnect();
  }
}

export async function runMigration() {
  if (!env.mongodbUri) throw new Error("MONGODB_URI is missing; no cleanup was performed.");
  const { backupPath, counts } = await runAfterBackup({
    backup: createDatabaseBackup,
    connect: () => mongoose.connect(env.mongodbUri),
    cleanup: () => removeDedicatedPhoneData(mongoose.connection.db),
    disconnect: () => mongoose.disconnect()
  });
  console.log(`Backup created: ${backupPath}`);
  console.log("Removed dedicated phone fields and archived existing call/WhatsApp activity:");
  console.log(JSON.stringify(counts, null, 2));
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  runMigration().catch(async (error) => {
    console.error(`Phone cleanup stopped safely: ${error.message}`);
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    process.exitCode = 1;
  });
}
