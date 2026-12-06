import test from "node:test";
import assert from "node:assert/strict";
import PlacementMetric from "../src/models/PlacementMetric.js";
import College from "../src/models/College.js";
import { CLEARED, buildRecords, replaceData } from "../scripts/replaceWithKurnoolData.js";

function stub(t) {
  const calls = [];
  for (const model of CLEARED) {
    t.mock.method(model, "find", () => ({ lean: async () => [] }));
    t.mock.method(model, "deleteMany", async () => calls.push(`delete ${model.modelName}`));
  }
  for (const model of [College, PlacementMetric]) t.mock.method(model, "insertMany", async () => calls.push(`insert ${model.modelName}`));
  return calls;
}

test("Kurnool records are valid, public-sourced and unverified", () => {
  const { colleges, metrics } = buildRecords();
  assert.ok(colleges.every((item) => item.district === "Kurnool" && item.source.sourceUrl && item.source.verificationStatus === "unverified"));
  assert.ok(metrics.every((item) => item.collegeId && item.sourceUrl && item.dataOrigin === "public_source"));
  assert.ok(colleges.every((item) => item.contacts.every((contact) => contact.verificationStatus === "unverified")));
});

test("preview changes nothing; confirm backs up before deleting", async (t) => {
  const calls = stub(t);
  const saveBackup = async (name) => calls.push(`backup ${name}`);
  await replaceData({ confirm: false, saveBackup, log: () => {} });
  assert.deepEqual(calls, []);
  await replaceData({ confirm: true, saveBackup, log: () => {} });
  assert.ok(calls.findLastIndex((c) => c.startsWith("backup")) < calls.findIndex((c) => c.startsWith("delete")));
  assert.equal(calls.filter((c) => c.startsWith("insert")).length, 2);
});
