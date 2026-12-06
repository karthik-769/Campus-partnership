import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCollegeIdentity, sameCollegeIdentity } from "../src/utils/collegeIdentity.js";

test("normalizes equivalent identity text", () => {
  assert.equal(normalizeCollegeIdentity("  St. Ánne   College "), "st anne college");
});

test("deduplicates only when normalized name, city, and state match", () => {
  const existing = { name: "ABC Engineering College", city: "Hyderabad", state: "Telangana" };
  assert.equal(sameCollegeIdentity(existing, { name: " abc-engineering college ", city: "HYDERABAD", state: "Telangana" }), true);
  assert.equal(sameCollegeIdentity(existing, { ...existing, city: "Warangal" }), false);
});
