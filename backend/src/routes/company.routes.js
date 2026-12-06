import { Router } from "express";
import mongoose from "mongoose";
import Company from "../models/Company.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();
router.use(requireAdmin);
function withoutLegacyPhone(company) {
  if (!company) return company;
  const safe = company.toObject ? company.toObject() : { ...company };
  if (safe.contact) {
    const { phone: _removedPhone, ...contact } = safe.contact;
    safe.contact = contact;
  }
  return safe;
}
router.get("/", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.q) filter.$text = { $search: String(req.query.q) };
    if (req.query.industry) filter.industry = new RegExp(String(req.query.industry), "i");
    const items = await Company.find(filter).sort({ updatedAt: -1 }).limit(200).lean();
    res.json({ items: items.map(withoutLegacyPhone) });
  } catch (error) { next(error); }
});
router.post("/", async (req, res, next) => {
  try {
    if (Object.hasOwn(req.body.contact || {}, "phone")) return res.status(400).json({ error: "Contact phone numbers are not supported" });
    res.status(201).json(await Company.create(req.body));
  } catch (error) { next(error); }
});
router.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ error: "Invalid company id" });
    const company = await Company.findById(req.params.id).lean();
    if (!company) return res.status(404).json({ error: "Company not found" });
    res.json(withoutLegacyPhone(company));
  } catch (error) { next(error); }
});
router.put("/:id", async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ error: "Invalid company id" });
    if (Object.hasOwn(req.body.contact || {}, "phone")) return res.status(400).json({ error: "Contact phone numbers are not supported" });
    const company = await Company.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!company) return res.status(404).json({ error: "Company not found" });
    res.json(withoutLegacyPhone(company));
  } catch (error) { next(error); }
});
router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ error: "Invalid company id" });
    const company = await Company.findByIdAndDelete(req.params.id);
    if (!company) return res.status(404).json({ error: "Company not found" });
    res.status(204).end();
  } catch (error) { next(error); }
});
export default router;
