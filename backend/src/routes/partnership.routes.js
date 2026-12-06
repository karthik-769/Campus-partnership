import { Router } from "express";
import { addPartnershipActivity, getPartnership, upsertPartnership } from "../controllers/partnership.controller.js";

const router = Router({ mergeParams: true });
router.get("/", getPartnership);
router.put("/", upsertPartnership);
router.post("/activities", addPartnershipActivity);

export default router;
