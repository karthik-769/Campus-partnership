import test from "node:test";
import assert from "node:assert/strict";
import { validateCollegePayload } from "../src/validators/college.validator.js";

test("requires identity fields and rejects phone data", () => {
  assert.ok(validateCollegePayload({ name: "", city: "", state: "" }).length >= 3);
  assert.match(validateCollegePayload({ phone: "555-0100" }).join(" "), /Phone numbers/);
  assert.match(validateCollegePayload({ contacts: [{ name: "Person", phone: "555-0100" }] }).join(" "), /phone numbers/);
});

test("accepts valid field provenance and rejects invalid status or date", () => {
  assert.deepEqual(validateCollegePayload({ fieldProvenance: { website: { sourceUrl: "https://example.edu", retrievedAt: "2026-01-01", verificationStatus: "verified" } } }, { partial: true }), []);
  assert.match(validateCollegePayload({ fieldProvenance: { website: { verificationStatus: "invented" } } }, { partial: true }).join(" "), /verificationStatus is invalid/);
});
