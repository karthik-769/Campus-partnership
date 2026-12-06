import mongoose from "mongoose";
import College from "../models/College.js";
import OutreachMessage from "../models/OutreachMessage.js";
import Proposal from "../models/Proposal.js";
import { createEmailDraftFor } from "../services/documents.service.js";
import { recordPartnershipActivity } from "../services/partnershipActivity.js";
import { emailOnlyRequestError, isArchivedOutreach } from "../utils/outreachPolicy.js";

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function validId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export const generateEmailDraft = asyncRoute(async (req, res) => {
  const policyError = emailOnlyRequestError(req.body);
  if (policyError) return res.status(400).json({ error: policyError });
  if (!validId(req.params.collegeId)) return res.status(400).json({ error: "Invalid college id" });
  const college = await College.findById(req.params.collegeId).lean();
  if (!college) return res.status(404).json({ error: "College not found" });
  const proposal = await Proposal.findOne({ collegeId: college._id }).sort({ createdAt: -1 }).lean();
  if (!proposal) return res.status(404).json({ error: "Generate a proposal before creating an email draft" });

  const message = await createEmailDraftFor(college, proposal, { createdBy: req.admin.email, recipient: req.body.recipient });
  res.status(201).json(message);
});

export const listOutreach = asyncRoute(async (req, res) => {
  if (!validId(req.params.collegeId)) return res.status(400).json({ error: "Invalid college id" });
  const items = await OutreachMessage.find({ collegeId: req.params.collegeId }).sort({ createdAt: -1 }).lean();
  res.json({ items: items.map((item) => isArchivedOutreach(item) ? { ...item, recipient: null } : item) });
});

export const approveOutreach = asyncRoute(async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "Invalid outreach id" });
  const message = await OutreachMessage.findById(req.params.id);
  if (!message) return res.status(404).json({ error: "Outreach message not found" });
  if (isArchivedOutreach(message)) return res.status(409).json({ error: "Only active email outreach can be approved" });
  if (message.approvalState === "sent") return res.status(409).json({ error: "Sent emails cannot be re-approved" });
  message.approvalState = "approved";
  message.approvedBy = req.admin.email;
  message.approvedAt = new Date();
  message.rejectedAt = null;
  message.rejectedBy = null;
  message.errorMessage = null;
  await message.save();
  await recordPartnershipActivity(message.collegeId, "email_approved", `Email approved by ${req.admin.email}: ${message.subject}`, { referenceId: message._id, createdBy: req.admin.email });
  res.json(message);
});

export const rejectOutreach = asyncRoute(async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "Invalid outreach id" });
  const message = await OutreachMessage.findById(req.params.id);
  if (!message) return res.status(404).json({ error: "Outreach message not found" });
  if (isArchivedOutreach(message)) return res.status(409).json({ error: "Archived non-email history is read-only" });
  if (message.approvalState === "sent") return res.status(409).json({ error: "Sent emails cannot be rejected" });
  const cancelled = message.approvalState === "approved";
  message.approvalState = "rejected";
  message.approvedBy = null;
  message.approvedAt = null;
  message.rejectedBy = req.admin.email;
  message.rejectedAt = new Date();
  await message.save();
  await recordPartnershipActivity(message.collegeId, cancelled ? "email_cancelled" : "email_rejected", `Email ${cancelled ? "approval cancelled" : "rejected"} by ${req.admin.email}: ${message.subject}`, { referenceId: message._id, createdBy: req.admin.email });
  res.json(message);
});

export const updateOutreach = asyncRoute(async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "Invalid outreach id" });
  const policyError = emailOnlyRequestError(req.body);
  if (policyError) return res.status(400).json({ error: policyError });
  const message = await OutreachMessage.findById(req.params.id);
  if (!message) return res.status(404).json({ error: "Outreach message not found" });
  if (isArchivedOutreach(message)) return res.status(409).json({ error: "Archived non-email history is read-only" });
  if (message.approvalState === "sent") return res.status(409).json({ error: "Sent messages cannot be edited" });

  message.recipient = req.body.recipient ?? message.recipient;
  message.subject = req.body.subject ?? message.subject;
  message.body = req.body.body ?? message.body;
  message.approvalState = "draft";
  message.approvedAt = null;
  message.approvedBy = null;
  message.rejectedAt = null;
  message.rejectedBy = null;
  await message.save();
  await recordPartnershipActivity(message.collegeId, "email_updated", `Email draft updated: ${message.subject}`, { referenceId: message._id, createdBy: req.admin.email });
  res.json(message);
});

export const sendOutreach = asyncRoute(async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "Invalid outreach id" });
  const message = await OutreachMessage.findById(req.params.id);
  if (!message) return res.status(404).json({ error: "Outreach message not found" });
  if (isArchivedOutreach(message)) return res.status(409).json({ error: "Only active email outreach can be sent" });
  if (message.approvalState !== "approved") return res.status(409).json({ error: "Explicit approval is required before sending" });
  if (!message.recipient || !/^\S+@\S+\.\S+$/.test(message.recipient)) return res.status(400).json({ error: "A verified email recipient is required before sending" });

  const college = await College.findById(message.collegeId).lean();
  const verifiedRecipient = college?.contacts?.some(
    (contact) => contact.verificationStatus === "verified" && contact.officialChannel?.toLowerCase() === message.recipient.toLowerCase()
  );
  if (!verifiedRecipient) {
    return res.status(403).json({ error: "Recipient must match a verified contact on the college profile" });
  }

  const smtpConfigured = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_FROM;
  if (!smtpConfigured) return res.status(503).json({ error: "SMTP is not configured. Draft and approval are available, but sending is disabled." });

  try {
    const nodemailer = (await import("nodemailer")).default;
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: String(process.env.SMTP_SECURE || "false") === "true",
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
    await transporter.sendMail({ from: process.env.SMTP_FROM, to: message.recipient, subject: message.subject, text: message.body });
    message.approvalState = "sent";
    message.sentAt = new Date();
    message.errorMessage = null;
    await message.save();
    try { await recordPartnershipActivity(message.collegeId, "email_sent", `Email sent by ${req.admin.email}: ${message.subject}`, { referenceId: message._id, createdBy: req.admin.email }); }
    catch (activityError) { console.error("Email sent, but CRM activity logging failed:", activityError.message); }
    res.json(message);
  } catch (error) {
    message.errorMessage = error.message;
    await message.save();
    res.status(502).json({ error: "Email send failed", details: error.message });
  }
});
