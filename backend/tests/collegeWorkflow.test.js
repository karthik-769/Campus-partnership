import test from "node:test";
import assert from "node:assert/strict";
import { calculateOpportunityScore, DEFAULT_SCORE_WEIGHTS } from "../src/services/opportunityScoringService.js";
import { buildProposal } from "../src/services/proposal.service.js";
import { buildEmailDraft } from "../src/services/outreach.service.js";

test("college evidence can flow through scoring, proposal, and verified-email draft", () => {
  const college = {
    name: "Demo Engineering College",
    city: "Hyderabad",
    state: "Telangana",
    departments: ["CSE", "ECE"],
    trainingRequirements: ["Python", "Cloud"],
    source: { dataOrigin: "synthetic_demo" },
    contacts: [{ officialChannel: "placement@example.edu", verificationStatus: "verified" }]
  };
  const score = calculateOpportunityScore(Object.keys(DEFAULT_SCORE_WEIGHTS).map((name) => ({ name, rating: 4, explanation: "Supported by supplied college data", evidence: ["college.trainingRequirements"] })));
  const analysis = { analysis: { identified_gaps: ["Cloud training requested"], recommended_programs: [{ name: "Cloud Foundations", description: "Introductory cloud training", relevant_departments: ["CSE"], evidence_status: "inferred" }], opportunities: [{ description: "Technical workshop" }] } };
  const sections = buildProposal({ college, analysis, score });
  const proposal = { sections };
  const email = buildEmailDraft({ college, proposal });

  assert.match(sections.collegeIntroduction, /Demo Engineering College/);
  assert.equal(sections.recommendedPrograms[0].name, "Cloud Foundations");
  assert.equal(email.recipient, "placement@example.edu");
  assert.match(email.body, /Cloud Foundations/);
  assert.match(sections.dataNote, /synthetic_demo/);
});
