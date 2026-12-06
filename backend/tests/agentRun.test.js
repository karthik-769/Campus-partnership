import test, { mock } from "node:test";
import assert from "node:assert/strict";
import AgentRun from "../src/models/AgentRun.js";
import College from "../src/models/College.js";
import CollegeAnalysis from "../src/models/CollegeAnalysis.js";
import OpportunityScore from "../src/models/OpportunityScore.js";
import OutreachMessage from "../src/models/OutreachMessage.js";
import Partnership from "../src/models/Partnership.js";
import PlacementMetric from "../src/models/PlacementMetric.js";
import Proposal from "../src/models/Proposal.js";
import ScoreConfiguration from "../src/models/ScoreConfiguration.js";
import TrainingProgram from "../src/models/TrainingProgram.js";
import { executeRun, newSteps } from "../src/services/agent.service.js";
import { parseAgentRequest } from "../src/utils/agentRequest.js";

// Database and AI calls are stubbed, so this checks the agent's own steps and decisions.
const query = (value) => { const chain = { sort: () => chain, select: () => chain, lean: async () => value, then: (ok, bad) => Promise.resolve(value).then(ok, bad) }; return chain; };
const college = { _id: "65f000000000000000000001", name: "Demo College", city: "Hyderabad", state: "Telangana", branches: ["CSE"], trainingRequirements: ["Python"], contacts: [], source: { dataOrigin: "synthetic_demo" }, updatedAt: new Date(0) };
const factors = ["placement_gap", "student_opportunity", "data_freshness", "recruiter_activity", "training_need"].map((name) => ({ name, rating: 4, explanation: "x", evidence: ["college"] }));

function stub(aiResponse) {
  mock.restoreAll();
  const created = (id) => async (data) => ({ _id: id, ...data });
  mock.method(College, "find", () => query([college]));
  mock.method(PlacementMetric, "find", () => query([]));
  mock.method(PlacementMetric, "exists", () => query(null));
  mock.method(TrainingProgram, "find", () => query([{ name: "Python Lab", skills: ["Python"], duration: "4 weeks" }]));
  mock.method(CollegeAnalysis, "findOne", () => query(null));
  mock.method(CollegeAnalysis, "create", created("a1"));
  mock.method(ScoreConfiguration, "findOne", () => query(null));
  mock.method(OpportunityScore, "create", created("s1"));
  mock.method(OpportunityScore, "findOne", () => query(null));
  mock.method(Proposal, "findOne", () => query(null));
  mock.method(Proposal, "create", created("p1"));
  mock.method(OutreachMessage, "findOne", () => query(null));
  mock.method(OutreachMessage, "create", created("m1"));
  mock.method(Partnership, "findOneAndUpdate", async () => ({}));
  mock.method(Partnership, "updateOne", async () => ({}));
  mock.method(globalThis, "fetch", aiResponse);
}

function newRun() {
  const request = "Find 5 colleges in Hyderabad with CSE";
  return new AgentRun({ request, criteria: parseAgentRequest(request, { cities: ["Hyderabad"], districts: [], states: [] }), steps: newSteps() });
}

test("a run completes every step and stops for approval without sending", async () => {
  stub(async () => ({ ok: true, json: async () => ({ score_factors: factors, evidence_confidence: "medium" }) }));
  const run = newRun();
  mock.method(run, "save", async () => run);
  await executeRun(run, { reuse: true });
  assert.equal(run.status, "awaiting_approval");
  assert.deepEqual(run.steps.map((step) => step.status), ["done", "done", "done", "done", "done", "done", "waiting"]);
  assert.equal(run.results[0].outreachId, "m1");
  assert.deepEqual(run.results[0].programs, ["Python Lab"]);
  assert.equal(run.results[0].score, 80);
});

test("an unreachable AI service fails the run with a clear message and no drafts", async () => {
  stub(async () => { throw new TypeError("fetch failed"); });
  const run = newRun();
  mock.method(run, "save", async () => run);
  mock.method(console, "error", () => {});
  await executeRun(run, { reuse: true });
  assert.equal(run.status, "failed");
  assert.match(run.error, /not reachable/);
  assert.equal(Proposal.create.mock.callCount(), 0);
});
