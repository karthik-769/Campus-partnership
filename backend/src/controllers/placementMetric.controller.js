import mongoose from "mongoose";
import College from "../models/College.js";
import PlacementMetric from "../models/PlacementMetric.js";
import { calculatePlacementRate, withFreshness } from "../utils/placementMetric.js";

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function validId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function validateMetric(payload) {
  const errors = [];
  if (!payload.academicYear?.trim()) errors.push("academicYear is required");
  if (!payload.branch?.trim()) errors.push("branch is required");

  for (const field of ["eligibleCount", "placedCount"]) {
    if (payload[field] !== null && payload[field] !== undefined && (!Number.isInteger(payload[field]) || payload[field] < 0)) {
      errors.push(`${field} must be a non-negative integer or null`);
    }
  }

  if (payload.eligibleCount != null && payload.placedCount != null && payload.placedCount > payload.eligibleCount) {
    errors.push("placedCount cannot be greater than eligibleCount");
  }

  if (payload.packageMetrics != null && (typeof payload.packageMetrics !== "object" || Object.values(payload.packageMetrics).some((value) => typeof value !== "number" || value < 0))) {
    errors.push("packageMetrics values must be non-negative numbers");
  }
  if (payload.retrievedAt && Number.isNaN(new Date(payload.retrievedAt).getTime())) {
    errors.push("retrievedAt must be a valid date");
  }
  return errors;
}

function formatMetric(metric) {
  return withFreshness(metric.toObject ? metric.toObject() : metric);
}

export const listPlacementMetrics = asyncRoute(async (req, res) => {
  if (!validId(req.params.collegeId)) return res.status(400).json({ error: "Invalid college id" });
  const exists = await College.exists({ _id: req.params.collegeId });
  if (!exists) return res.status(404).json({ error: "College not found" });

  const metrics = await PlacementMetric.find({ collegeId: req.params.collegeId })
    .sort({ academicYear: -1, branch: 1 })
    .lean();
  res.json({ items: metrics.map(withFreshness) });
});

export const createPlacementMetric = asyncRoute(async (req, res) => {
  if (!validId(req.params.collegeId)) return res.status(400).json({ error: "Invalid college id" });
  const exists = await College.exists({ _id: req.params.collegeId });
  if (!exists) return res.status(404).json({ error: "College not found" });

  const errors = validateMetric(req.body);
  if (errors.length) return res.status(400).json({ error: "Validation failed", details: errors });

  const metric = await PlacementMetric.create({
    ...req.body,
    collegeId: req.params.collegeId,
    placementRate: calculatePlacementRate(req.body.eligibleCount, req.body.placedCount),
    dataOrigin: req.body.dataOrigin || "user_provided",
    verificationStatus: req.body.verificationStatus || "unknown"
  });
  res.status(201).json(formatMetric(metric));
});

export const updatePlacementMetric = asyncRoute(async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "Invalid placement metric id" });
  const errors = validateMetric(req.body);
  if (errors.length) return res.status(400).json({ error: "Validation failed", details: errors });

  const metric = await PlacementMetric.findByIdAndUpdate(
    req.params.id,
    { ...req.body, placementRate: calculatePlacementRate(req.body.eligibleCount, req.body.placedCount) },
    { new: true, runValidators: true }
  );
  if (!metric) return res.status(404).json({ error: "Placement metric not found" });
  res.json(formatMetric(metric));
});

export const deletePlacementMetric = asyncRoute(async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "Invalid placement metric id" });
  const metric = await PlacementMetric.findByIdAndDelete(req.params.id);
  if (!metric) return res.status(404).json({ error: "Placement metric not found" });
  res.status(204).send();
});
