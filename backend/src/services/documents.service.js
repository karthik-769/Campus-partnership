import OpportunityScore from "../models/OpportunityScore.js";
import OutreachMessage from "../models/OutreachMessage.js";
import Partnership from "../models/Partnership.js";
import PlacementMetric from "../models/PlacementMetric.js";
import Proposal from "../models/Proposal.js";
import TrainingProgram from "../models/TrainingProgram.js";
import { buildEmailDraft } from "./outreach.service.js";
import { recordPartnershipActivity } from "./partnershipActivity.js";
import { buildProposal } from "./proposal.service.js";

export async function createProposalFor(college, analysis, createdBy) {
  const [score, catalog, metrics] = await Promise.all([
    OpportunityScore.findOne({ collegeId: college._id }).sort({ createdAt: -1 }).lean(),
    TrainingProgram.find({ status: "active" }).lean(),
    PlacementMetric.find({ collegeId: college._id }).lean()
  ]);
  const proposal = await Proposal.create({
    collegeId: college._id,
    analysisId: analysis._id,
    scoreId: score?._id || null,
    title: `Industry Partnership Proposal - ${college.name}`,
    sections: buildProposal({ college, analysis, score, catalog, metrics }),
    createdBy
  });
  await recordPartnershipActivity(college._id, "proposal_drafted", `Proposal drafted: ${proposal.title}`, { referenceId: proposal._id, createdBy, channel: "note", advanceTo: "proposal_drafted" });
  await Partnership.updateOne({ collegeId: college._id }, { $addToSet: { proposalHistory: proposal._id } });
  return proposal;
}

export async function createEmailDraftFor(college, proposal, { createdBy, recipient } = {}) {
  const metrics = await PlacementMetric.find({ collegeId: college._id }).lean();
  const draft = buildEmailDraft({ college, proposal, metrics });
  const message = await OutreachMessage.create({
    collegeId: college._id,
    proposalId: proposal._id,
    channel: "email",
    recipient: recipient || draft.recipient,
    subject: draft.subject,
    body: draft.body
  });
  await recordPartnershipActivity(college._id, "email_draft", `Email draft created: ${draft.subject}`, { referenceId: message._id, createdBy });
  return message;
}
