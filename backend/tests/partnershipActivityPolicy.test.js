import test from "node:test";
import assert from "node:assert/strict";
import { validatePartnershipActivity } from "../src/utils/partnershipActivityPolicy.js";

test("allows a manual note or email outcome", () => {
  assert.equal(validatePartnershipActivity({ summary: "Sent edited email", channel: "email" }), null);
  assert.equal(validatePartnershipActivity({ summary: "Meeting outcome" }), null);
});

test("rejects call/WhatsApp activities and invalid dates", () => {
  assert.match(validatePartnershipActivity({ summary: "Called", channel: "call" }), /Only email/);
  assert.match(validatePartnershipActivity({ summary: "Message", channel: "whatsapp" }), /Only email/);
  assert.match(validatePartnershipActivity({ summary: "Bad date", occurredAt: "not-a-date" }), /valid date/);
});
