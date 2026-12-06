import test from "node:test";
import assert from "node:assert/strict";
import { removeDedicatedPhoneData, runAfterBackup } from "../scripts/removePhoneData.js";

test("cleanup unsets dedicated phone fields and archives old channels without touching message text", async () => {
  const calls = [];
  const db = { collection(name) { return { async updateMany(filter, update, options) { calls.push({ name, filter, update, options }); return { matchedCount: 1, modifiedCount: 1 }; } }; } };
  const now = new Date("2026-01-02T00:00:00Z");
  const result = await removeDedicatedPhoneData(db, now);
  assert.equal(calls.find((call) => call.name === "colleges").update.$unset["contacts.$[].phone"], "");
  assert.equal(calls.find((call) => call.name === "companies").update.$unset["contact.phone"], "");
  assert.deepEqual(calls.find((call) => call.name === "outreachmessages" && call.update.$set).update.$set, { archivedAt: now });
  assert.equal(calls.some((call) => JSON.stringify(call.update).includes("body")), false);
  assert.equal(result.legacyRecipientsRemoved, 1);
});

test("backup failure prevents the database cleanup from starting", async () => {
  const steps = [];
  await assert.rejects(runAfterBackup({
    backup: async () => { steps.push("backup"); throw new Error("backup unavailable"); },
    connect: async () => steps.push("connect"),
    cleanup: async () => steps.push("cleanup"),
    disconnect: async () => steps.push("disconnect")
  }), /backup unavailable/);
  assert.deepEqual(steps, ["backup"]);
});

test("successful backup is required before connect and cleanup", async () => {
  const steps = [];
  const result = await runAfterBackup({
    backup: async () => { steps.push("backup"); return "archive.gz"; },
    connect: async () => steps.push("connect"),
    cleanup: async () => { steps.push("cleanup"); return { modified: 2 }; },
    disconnect: async () => steps.push("disconnect")
  });
  assert.deepEqual(steps, ["backup", "connect", "cleanup", "disconnect"]);
  assert.deepEqual(result, { backupPath: "archive.gz", counts: { modified: 2 } });
});
