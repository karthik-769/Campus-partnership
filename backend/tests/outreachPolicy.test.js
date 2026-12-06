import test from "node:test";
import assert from "node:assert/strict";
import { emailOnlyRequestError, isArchivedOutreach } from "../src/utils/outreachPolicy.js";

test("accepts valid email-only outreach input", () => {
  assert.equal(emailOnlyRequestError({ channel: "email", recipient: "office@example.edu" }), null);
});

test("rejects call, WhatsApp, phone fields, and non-email recipients", () => {
  assert.match(emailOnlyRequestError({ channel: "call" }), /Only email/);
  assert.match(emailOnlyRequestError({ channel: "whatsapp" }), /Only email/);
  assert.match(emailOnlyRequestError({ phone: "555-0100" }), /Phone numbers/);
  assert.match(emailOnlyRequestError({ recipient: "555-0100" }), /email address/);
});

test("legacy non-email messages are immutable", () => {
  assert.equal(isArchivedOutreach({ channel: "call" }), true);
  assert.equal(isArchivedOutreach({ channel: "whatsapp", archivedAt: new Date() }), true);
  assert.equal(isArchivedOutreach({ channel: "email", archivedAt: null }), false);
});
