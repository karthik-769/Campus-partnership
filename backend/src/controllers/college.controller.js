import mongoose from "mongoose";
import College from "../models/College.js";
import PlacementMetric from "../models/PlacementMetric.js";
import { withFreshness } from "../utils/placementMetric.js";
import { validateCollegePayload } from "../validators/college.validator.js";
import { sameCollegeIdentity } from "../utils/collegeIdentity.js";
import { buildCollegeFilters } from "../utils/collegeFilters.js";
import { withDataQuality } from "../utils/dataQuality.js";
import { deleteCollegeRecords } from "../services/collegeCleanup.js";

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function makeSlug(name) {
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const listColleges = asyncRoute(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page || "1", 10), 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit || "20", 10), 1), 100);
  const filters = buildCollegeFilters(req.query);
  const [items, total] = await Promise.all([
    College.find(filters).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    College.countDocuments(filters)
  ]);

  res.json({ items: items.map(withDataQuality), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const getCollege = asyncRoute(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "Invalid college id" });

  const college = await College.findById(req.params.id).lean();
  if (!college) return res.status(404).json({ error: "College not found" });

  const placementMetrics = await PlacementMetric.find({ collegeId: college._id })
    .sort({ academicYear: -1, branch: 1 })
    .lean();

  res.json({ ...withDataQuality(college), placementMetrics: placementMetrics.map(withFreshness) });
});

export const createCollege = asyncRoute(async (req, res) => {
  const errors = validateCollegePayload(req.body);
  if (errors.length) return res.status(400).json({ error: "Validation failed", details: errors });

  const slug = req.body.slug?.trim() || makeSlug(`${req.body.name}-${req.body.city}-${req.body.state}`);
  const existing = await College.findOne({ slug });
  if (existing) return res.status(409).json({ error: "A college with this name already exists" });
  const duplicate = (await College.find().select("name city state").lean()).find((item) => sameCollegeIdentity(item, req.body));
  if (duplicate) return res.status(409).json({ error: `A matching college already exists: ${duplicate.name}, ${duplicate.city}, ${duplicate.state}` });

  const college = await College.create({
    ...req.body,
    slug,
    source: {
      ...(req.body.source || {}),
      dataOrigin: "user_provided",
      verificationStatus: req.body.source?.verificationStatus || "unknown"
    }
  });
  res.status(201).json(college);
});

export const updateCollege = asyncRoute(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "Invalid college id" });

  const errors = validateCollegePayload(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ error: "Validation failed", details: errors });

  const current = await College.findById(req.params.id).lean();
  if (!current) return res.status(404).json({ error: "College not found" });
  if (["name", "city", "state"].some((key) => req.body[key] !== undefined)) {
    const candidate = { ...current, ...req.body };
    const duplicate = (await College.find({ _id: { $ne: current._id } }).select("name city state").lean()).find((item) => sameCollegeIdentity(item, candidate));
    if (duplicate) return res.status(409).json({ error: `A matching college already exists: ${duplicate.name}, ${duplicate.city}, ${duplicate.state}` });
  }
  const college = await College.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });
  if (!college) return res.status(404).json({ error: "College not found" });

  res.json(withDataQuality(college.toObject({ flattenMaps: true })));
});

export const replaceCollegeContacts = asyncRoute(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "Invalid college id" });
  if (!Array.isArray(req.body.contacts)) return res.status(400).json({ error: "contacts must be an array" });
  const allowedStatuses = ["verified", "unverified", "unknown"];
  for (const [index, contact] of req.body.contacts.entries()) {
    if (Object.hasOwn(contact, "phone")) return res.status(400).json({ error: "Contact phone numbers are not supported" });
    if (!contact.name?.trim()) return res.status(400).json({ error: `Contact ${index + 1}: name is required` });
    if (contact.officialChannel && !/^\S+@\S+\.\S+$/.test(contact.officialChannel)) return res.status(400).json({ error: `Contact ${index + 1}: officialChannel must be an email address` });
    if (!allowedStatuses.includes(contact.verificationStatus || "unknown")) return res.status(400).json({ error: `Contact ${index + 1}: invalid verification status` });
  }
  const college = await College.findByIdAndUpdate(req.params.id, { $set: { contacts: req.body.contacts } }, { new: true, runValidators: true });
  if (!college) return res.status(404).json({ error: "College not found" });
  res.json({ contacts: college.toObject().contacts.map(({ phone: _removedPhone, ...contact }) => contact) });
});

export const deleteCollege = asyncRoute(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "Invalid college id" });

  const college = await College.findByIdAndDelete(req.params.id);
  if (!college) return res.status(404).json({ error: "College not found" });

  await deleteCollegeRecords(college._id);
  res.status(204).send();
});
