import test from "node:test";
import assert from "node:assert/strict";
import seedColleges from "../seed/colleges.json" with { type: "json" };
import College from "../src/models/College.js";
import { suggestFollowUp } from "../src/services/followUp.service.js";
import { buildEmailDraft } from "../src/services/outreach.service.js";
import { matchPrograms, normalizeSections } from "../src/services/proposal.service.js";
import { matchesCriteria, parseAgentRequest } from "../src/utils/agentRequest.js";
import { placementSummary } from "../src/utils/insights.js";

const known = { cities: ["Hyderabad", "Warangal"], districts: ["Rangareddy"], states: ["Telangana"] };

test("the brief's sample request finds five Hyderabad colleges with CSE or IT in the seed data", () => {
  const criteria = parseAgentRequest("Find 5 engineering colleges in Hyderabad with CSE/IT programs.", known);
  assert.deepEqual([criteria.limit, criteria.city, criteria.branches], [5, "Hyderabad", ["CSE", "IT"]]);
  assert.ok(seedColleges.filter((college) => matchesCriteria(college, criteria)).length >= 5);
});

test("request parsing caps volume, ignores the word 'it', and reports unknown places", () => {
  assert.equal(parseAgentRequest("find 20 colleges", known).limit, 5);
  assert.deepEqual(parseAgentRequest("find colleges and rank it", known).branches, []);
  assert.equal(parseAgentRequest("find colleges in Pune with CSE", known).unknownPlace, "Pune");
});

test("edited program text no longer breaks the email draft", () => {
  const sections = normalizeSections({ recommendedPrograms: "Python Bootcamp\nSQL Lab", nextSteps: "One\nTwo" });
  assert.deepEqual(sections.nextSteps, ["One", "Two"]);
  const email = buildEmailDraft({ college: { name: "X", branches: ["CSE"], trainingRequirements: ["Python"] }, proposal: { sections } });
  assert.match(email.body, /Python Bootcamp/);
  assert.match(email.body, /CSE students to strengthen Python/);
  assert.doesNotThrow(() => buildEmailDraft({ college: { name: "X" }, proposal: { sections: { recommendedPrograms: "Typed text" } } }));
});

test("contact address is stored", () => {
  const college = new College({ contacts: [{ name: "A", address: "Main block" }] });
  assert.equal(college.contacts[0].address, "Main block");
});

test("programs are matched on recorded training needs only", () => {
  const catalog = [{ name: "Python", skills: ["Python"] }, { name: "IoT", skills: ["Sensors"] }];
  assert.deepEqual(matchPrograms({ trainingRequirements: ["Python"] }, catalog).map((item) => item.program.name), ["Python"]);
});

test("placement rates leave unknown counts out instead of treating them as zero", () => {
  const summary = placementSummary([{ academicYear: "2025-26", branch: "CSE", eligibleCount: 100, placedCount: 60 }, { academicYear: "2025-26", branch: "CSE", eligibleCount: 100, placedCount: null }]);
  assert.equal(summary.trend[0].rate, 60);
});

test("follow-up suggestion follows the email state", () => {
  const now = new Date("2026-12-06T00:00:00Z");
  assert.equal(suggestFollowUp({ outreach: { approvalState: "sent" }, now }).date, "2026-12-11");
  assert.equal(suggestFollowUp({ status: "rejected", now }), null);
});
