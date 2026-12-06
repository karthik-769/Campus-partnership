import AgentRun from "../models/AgentRun.js";
import College from "../models/College.js";
import CollegeAnalysis from "../models/CollegeAnalysis.js";
import OutreachMessage from "../models/OutreachMessage.js";
import PlacementMetric from "../models/PlacementMetric.js";
import Proposal from "../models/Proposal.js";
import { matchesCriteria } from "../utils/agentRequest.js";
import { sameCollegeIdentity } from "../utils/collegeIdentity.js";
import { withDataQuality } from "../utils/dataQuality.js";
import { runCollegeAnalysis, saveScore } from "./analysis.service.js";
import { createEmailDraftFor, createProposalFor } from "./documents.service.js";

export const STEP_PLAN = [
  ["understand", "Understand the request"],
  ["shortlist", "Shortlist saved colleges"],
  ["evidence", "Check sources and missing data"],
  ["analyze", "Analyze needs with the AI model"],
  ["score", "Calculate opportunity scores"],
  ["draft", "Draft proposals and emails"],
  ["approval", "Wait for your approval"]
];

export function newSteps() {
  return STEP_PLAN.map(([key, label]) => ({ key, label, status: "pending", detail: "", log: [], startedAt: null, finishedAt: null }));
}

function tracker(run) {
  const find = (key) => run.steps.find((step) => step.key === key);
  const save = async () => { run.markModified("steps"); run.markModified("results"); await run.save(); };
  return {
    save,
    async start(key, detail = "") { Object.assign(find(key), { status: "running", detail, startedAt: new Date() }); await save(); },
    async note(key, line, detail) { find(key).log.push(line); if (detail) find(key).detail = detail; await save(); },
    async finish(key, detail, status = "done") { Object.assign(find(key), { status, detail, finishedAt: new Date() }); await save(); }
  };
}

function evidenceFor(college, metrics) {
  const quality = withDataQuality(college).dataQuality;
  const fieldsWith = (...statuses) => Object.entries(quality).filter(([, item]) => statuses.includes(item.status)).map(([field]) => field);
  const sources = [...Object.values(quality), ...metrics]
    .filter((item) => item.sourceUrl)
    .map((item) => ({ url: item.sourceUrl, retrievedAt: item.retrievedAt || null }));
  const latest = [...metrics].sort((a, b) => b.academicYear.localeCompare(a.academicYear));
  return {
    dataOrigin: college.source?.dataOrigin || "unknown",
    verificationStatus: college.source?.verificationStatus || "unknown",
    sources: [...new Map(sources.map((source) => [source.url, source])).values()],
    missingFields: fieldsWith("missing"),
    flaggedFields: fieldsWith("stale", "conflicting"),
    placement: latest.filter((metric) => metric.academicYear === latest[0]?.academicYear).map((metric) => ({ academicYear: metric.academicYear, branch: metric.branch, eligible: metric.eligibleCount, placed: metric.placedCount, rate: metric.placementRate }))
  };
}

// A saved analysis is reused only if nothing it was based on has changed since.
async function reusableAnalysis(college) {
  const analysis = await CollegeAnalysis.findOne({ collegeId: college._id }).sort({ createdAt: -1 }).lean();
  if (!analysis) return null;
  const changedMetric = await PlacementMetric.exists({ collegeId: college._id, updatedAt: { $gt: analysis.createdAt } });
  return changedMetric || college.updatedAt > analysis.createdAt ? null : analysis;
}

async function execute(run, { reuse }) {
  const steps = tracker(run);
  const criteria = run.criteria;

  await steps.start("understand");
  const filters = [criteria.city, criteria.district, criteria.state].filter(Boolean).join(", ") || "any location";
  const capped = criteria.requested > criteria.limit ? ` (asked for ${criteria.requested}; limited to ${criteria.limit} per run)` : "";
  await steps.finish("understand", `Up to ${criteria.limit} colleges in ${filters}; branches: ${criteria.branches.join(", ") || "any"}${capped}`);

  await steps.start("shortlist");
  const all = await College.find().sort({ name: 1 }).lean();
  const matching = all.filter((college) => matchesCriteria(college, criteria));
  const unique = matching.filter((college, index) => matching.findIndex((other) => sameCollegeIdentity(other, college)) === index);
  const metrics = await PlacementMetric.find({ collegeId: { $in: unique.map((college) => college._id) } }).lean();
  const metricsFor = (college) => metrics.filter((metric) => String(metric.collegeId) === String(college._id));
  const shortlist = unique.sort((a, b) => metricsFor(b).length - metricsFor(a).length || a.name.localeCompare(b.name)).slice(0, criteria.limit);
  if (!shortlist.length) {
    await steps.finish("shortlist", "No saved college matches. Add colleges or change the request.", "failed");
    throw new Error("No saved college matches this request.");
  }
  run.results = shortlist.map((college) => ({ collegeId: String(college._id), name: college.name, city: college.city, branches: college.branches, error: null }));
  for (const college of shortlist) await steps.note("shortlist", `${college.name} (${college.city})`);
  await steps.finish("shortlist", `${shortlist.length} of ${unique.length} matching colleges selected, most placement records first${shortlist.length < criteria.limit ? `; fewer than the ${criteria.limit} requested exist` : ""}`);

  await steps.start("evidence");
  shortlist.forEach((college, index) => Object.assign(run.results[index], evidenceFor(college, metricsFor(college))));
  for (const result of run.results) await steps.note("evidence", `${result.name}: ${result.sources.length} source link(s), ${result.missingFields.length} missing field(s), ${result.placement.length ? "placement data found" : "placement data unknown"}`);
  const unsourced = run.results.filter((result) => !result.sources.length).length;
  await steps.finish("evidence", unsourced ? `${unsourced} college(s) have no source link; treat their facts as unverified` : "Every shortlisted college has at least one source link");

  await steps.start("analyze");
  const analyses = new Map();
  let serviceDown = null;
  for (const [index, college] of shortlist.entries()) {
    const result = run.results[index];
    await steps.note("analyze", `${college.name}: starting`, `${index + 1} of ${shortlist.length}: ${college.name}`);
    try {
      let analysis = reuse ? await reusableAnalysis(college) : null;
      const reused = Boolean(analysis);
      if (!analysis) {
        if (serviceDown) throw new Error(serviceDown);
        analysis = await runCollegeAnalysis(college);
      }
      analyses.set(result.collegeId, analysis);
      result.analysisReused = reused;
      result.evidenceConfidence = analysis.evidenceConfidence;
      const fallback = analysis.analysis?.fallback_reason ? ` (${analysis.analysis.fallback_reason}; local model used)` : "";
      result.modelName = analysis.modelName;
      await steps.note("analyze", `${college.name}: ${reused ? "reused saved analysis (data unchanged)" : `analyzed by ${analysis.modelName}${fallback}`}`);
    } catch (error) {
      if (error.status === 503) serviceDown = error.message;
      result.error = error.message;
      await steps.note("analyze", `${college.name}: failed - ${error.message}`);
    }
  }
  await steps.finish("analyze", `${analyses.size} of ${shortlist.length} analyzed`, analyses.size ? "done" : "failed");
  if (!analyses.size) throw new Error(run.results[0].error || "Analysis failed for every college.");

  await steps.start("score");
  for (const result of run.results) {
    const analysis = analyses.get(result.collegeId);
    if (!analysis) continue;
    try {
      const score = await saveScore(result.collegeId, analysis);
      Object.assign(result, { score: score.displayScore, category: score.category, scoreStatus: score.status, dataCoverage: score.dataCoverage, factors: score.factors.map(({ name, weight, weightedScore, unknown }) => ({ name, weight, weightedScore, unknown })) });
      await steps.note("score", `${result.name}: ${score.displayScore ?? "unknown"} (${score.dataCoverage}% data coverage)`);
    } catch (error) {
      result.error = error.message;
      await steps.note("score", `${result.name}: failed - ${error.message}`);
    }
  }
  run.results = [...run.results].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  await steps.finish("score", "Ranked by opportunity score using your saved weights");

  await steps.start("draft");
  let drafted = 0;
  for (const result of run.results) {
    const analysis = analyses.get(result.collegeId);
    if (!analysis) continue;
    try {
      const college = shortlist.find((item) => String(item._id) === result.collegeId);
      // Reuse an existing proposal and unsent email so a person's edits are not duplicated.
      let proposal = await Proposal.findOne({ collegeId: college._id, analysisId: analysis._id, status: { $nin: ["rejected", "cancelled"] } }).sort({ createdAt: -1 });
      proposal ||= await createProposalFor(college, analysis, run.createdBy);
      let message = await OutreachMessage.findOne({ proposalId: proposal._id, channel: "email", archivedAt: null, approvalState: { $in: ["draft", "approved"] } }).sort({ createdAt: -1 });
      message ||= await createEmailDraftFor(college, proposal, { createdBy: run.createdBy });
      Object.assign(result, { proposalId: String(proposal._id), outreachId: String(message._id), programs: (proposal.sections.recommendedPrograms || []).map((program) => program.name || program) });
      drafted += 1;
      await steps.note("draft", `${result.name}: proposal and email draft saved`);
    } catch (error) {
      result.error = error.message;
      await steps.note("draft", `${result.name}: failed - ${error.message}`);
    }
  }
  await steps.finish("draft", `${drafted} proposal(s) and email draft(s) ready`, drafted ? "done" : "failed");
  if (!drafted) throw new Error("No drafts could be created.");

  await steps.finish("approval", "Nothing has been sent. Review each email, then approve or reject it.", "waiting");
  run.status = drafted === shortlist.length ? "awaiting_approval" : "completed_with_errors";
  run.finishedAt = new Date();
  await steps.save();
}

export async function executeRun(run, options) {
  try {
    await execute(run, options);
  } catch (error) {
    console.error("Agent run failed:", error.message);
    for (const step of run.steps) if (step.status === "running") Object.assign(step, { status: "failed", detail: step.detail || error.message, finishedAt: new Date() });
    run.status = "failed";
    run.error = error.message;
    run.finishedAt = new Date();
    run.markModified("steps");
    await run.save().catch((saveError) => console.error("Could not save failed agent run:", saveError.message));
  }
}

export async function failInterruptedRuns() {
  await AgentRun.updateMany({ status: "running" }, { $set: { status: "failed", error: "Interrupted by a server restart. Start the run again.", finishedAt: new Date() } });
}
