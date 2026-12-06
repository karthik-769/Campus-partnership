import test from "node:test";
import assert from "node:assert/strict";
import { calculateOpportunityScore } from "../src/services/opportunityScoringService.js";

const completeFactors = [
  { name: "placement_gap", rating: 4, explanation: "Placement gap", evidence: ["placement_metrics[0].placementRate"] },
  { name: "student_opportunity", rating: 4, explanation: "Student volume", evidence: ["college.studentStrengthIndicators"] },
  { name: "data_freshness", rating: 4, explanation: "Recent data", evidence: ["placement_metrics[].retrievedAt"] },
  { name: "recruiter_activity", rating: 3, explanation: "Recruiter evidence", evidence: ["placement_metrics[].recruiterNames"] },
  { name: "training_need", rating: 5, explanation: "Training needs", evidence: ["college.trainingRequirements"] }
];

test("calculates a complete weighted score", () => {
  const result = calculateOpportunityScore(completeFactors);
  assert.equal(result.status, "complete");
  assert.equal(result.dataCoverage, 100);
  assert.equal(result.score, 81);
  assert.equal(result.category, "Strong");
});

test("does not treat an unknown factor as zero", () => {
  const result = calculateOpportunityScore(completeFactors.map((factor) => factor.name === "data_freshness" ? { ...factor, rating: 0, evidence: [] } : factor));
  assert.equal(result.status, "provisional");
  assert.equal(result.score, null);
  assert.equal(result.dataCoverage, 85);
  assert.equal(result.displayScore, 81.18);
});

test("rejects duplicate or missing factors", () => {
  assert.throws(() => calculateOpportunityScore(completeFactors.slice(0, 4)), /Missing/);
  assert.throws(() => calculateOpportunityScore([...completeFactors, completeFactors[0]]), /duplicates/);
});
