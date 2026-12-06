import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SCORE_WEIGHTS, calculateOpportunityScore, validateScoreWeights } from "../src/services/opportunityScoringService.js";

const factors = Object.keys(DEFAULT_SCORE_WEIGHTS).map((name) => ({ name, rating: 5, explanation: "supported", evidence: ["college.trainingRequirements"] }));

test("default weights total 100 and validate", () => {
  assert.equal(Object.values(validateScoreWeights(DEFAULT_SCORE_WEIGHTS)).reduce((a,b)=>a+b,0), 100);
});

test("calculates using saved configurable weights", () => {
  const weights = { placement_gap: 40, student_opportunity: 15, data_freshness: 10, recruiter_activity: 10, training_need: 25 };
  const result = calculateOpportunityScore(factors, weights);
  assert.equal(result.score, 100);
  assert.deepEqual(result.weights, weights);
  assert.equal(result.factors.find((factor) => factor.name === "placement_gap").weight, 40);
});

test("rejects invalid configurations", () => {
  assert.throws(() => validateScoreWeights({ ...DEFAULT_SCORE_WEIGHTS, training_need: 19 }), /total 100/);
  assert.throws(() => validateScoreWeights({ ...DEFAULT_SCORE_WEIGHTS, training_need: 20.5 }), /integer/);
  assert.throws(() => validateScoreWeights({ ...DEFAULT_SCORE_WEIGHTS, extra: 0 }), /unexpected/);
});
