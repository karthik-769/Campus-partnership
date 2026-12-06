import mongoose from "mongoose";
import PDFDocument from "pdfkit";
import College from "../models/College.js";
import CollegeAnalysis from "../models/CollegeAnalysis.js";
import Proposal from "../models/Proposal.js";
import { createProposalFor } from "../services/documents.service.js";
import { recordPartnershipActivity } from "../services/partnershipActivity.js";
import { normalizeSections } from "../services/proposal.service.js";

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function validId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export const generateProposal = asyncRoute(async (req, res) => {
  if (!validId(req.params.collegeId)) return res.status(400).json({ error: "Invalid college id" });
  const college = await College.findById(req.params.collegeId).lean();
  if (!college) return res.status(404).json({ error: "College not found" });
  const analysis = await CollegeAnalysis.findOne({ collegeId: college._id }).sort({ createdAt: -1 }).lean();
  if (!analysis) return res.status(404).json({ error: "Run an AI analysis before generating a proposal" });
  res.status(201).json(await createProposalFor(college, analysis, req.admin.email));
});

export const listProposals = asyncRoute(async (req, res) => {
  if (!validId(req.params.collegeId)) return res.status(400).json({ error: "Invalid college id" });
  const items = await Proposal.find({ collegeId: req.params.collegeId }).sort({ createdAt: -1 }).lean();
  res.json({ items });
});

export const updateProposal = asyncRoute(async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "Invalid proposal id" });
  const { sections, status } = req.body;
  if (sections !== undefined && (!sections || typeof sections !== "object" || Array.isArray(sections))) return res.status(400).json({ error: "sections must be an object" });
  if (status !== undefined && !["draft", "under_review", "approved", "rejected", "cancelled"].includes(status)) return res.status(400).json({ error: "Invalid proposal status" });

  const proposal = await Proposal.findById(req.params.id);
  if (!proposal) return res.status(404).json({ error: "Proposal not found" });

  if (sections !== undefined) {
    proposal.versions = [...proposal.versions, { version: proposal.version, sections: proposal.sections, status: proposal.status, savedAt: new Date(), savedBy: req.admin.email }].slice(-20);
    proposal.sections = normalizeSections(sections);
    proposal.version += 1;
  }
  const nextStatus = status || (sections !== undefined ? "draft" : proposal.status);
  proposal.status = nextStatus;
  proposal.approvedBy = nextStatus === "approved" ? req.admin.email : null;
  proposal.approvedAt = nextStatus === "approved" ? new Date() : null;
  await proposal.save();
  if (status && status !== "draft") await recordPartnershipActivity(proposal.collegeId, `proposal_${status}`, `Proposal v${proposal.version} marked ${status.replace("_", " ")} by ${req.admin.email}`, { referenceId: proposal._id, createdBy: req.admin.email, channel: "note" });
  res.json(proposal);
});

function programLine(program) {
  if (typeof program === "string") return program;
  const facts = [program.departments?.join(", "), program.duration, program.deliveryMode].filter(Boolean).join(" | ");
  return `${program.name}${program.description ? `: ${program.description}` : ""}${facts ? ` (${facts})` : ""}`;
}

function drawSection(document, heading, value) {
  document.font("Helvetica-Bold").fontSize(12).text(heading);
  document.moveDown(0.25);
  document.font("Helvetica").fontSize(10);
  const values = Array.isArray(value) ? value : [value];
  for (const item of values) {
    const text = typeof item === "string" ? item : Object.entries(item || {}).map(([key, entry]) => `${key}: ${Array.isArray(entry) ? entry.join(", ") : entry}`).join(" | ");
    document.text(`- ${text}`, { paragraphGap: 3 });
  }
  document.moveDown(0.7);
}

export const downloadProposalPdf = asyncRoute(async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "Invalid proposal id" });
  const proposal = await Proposal.findById(req.params.id).lean();
  if (!proposal) return res.status(404).json({ error: "Proposal not found" });

  const safeName = proposal.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${safeName || "partnership-proposal"}.pdf"`);

  const document = new PDFDocument({ size: "A4", margin: 54 });
  document.pipe(res);
  document.font("Helvetica-Bold").fontSize(20).text(proposal.title, { align: "center" });
  document.moveDown(0.4);
  document.font("Helvetica").fontSize(9).fillColor("#555555").text(`Draft version ${proposal.version} | Status: ${proposal.status}`, { align: "center" });
  document.fillColor("#000000").moveDown(1.2);

  const sections = proposal.sections || {};
  const headings = [["collegeIntroduction", "College introduction"], ["scope", "Scope"], ["identifiedNeeds", "Identified needs"], ["recommendedPrograms", "Recommended programs"], ["audience", "Audience"], ["duration", "Duration"], ["deliveryMode", "Delivery mode"], ["collaborationActivities", "Collaboration activities"], ["expectedOutcomes", "Expected outcomes"], ["studentBenefits", "Student benefits"], ["partnerBenefits", "Partner benefits"], ["implementationPlan", "Implementation plan"], ["scheduleAssumptions", "Schedule assumptions"], ["commercials", "Commercials (placeholders)"], ["nextSteps", "Next steps"], ["dataNote", "Data note"]];
  for (const [key, heading] of headings) {
    const value = sections[key];
    if (value == null || value === "" || (Array.isArray(value) && !value.length)) continue;
    drawSection(document, heading, key === "recommendedPrograms" && Array.isArray(value) ? value.map(programLine) : value);
  }
  document.end();
});
