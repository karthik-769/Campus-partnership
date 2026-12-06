import { Router } from "express";
import { approveOutreach, rejectOutreach, sendOutreach, updateOutreach } from "../controllers/outreach.controller.js";

const router = Router();
router.put("/:id", updateOutreach);
router.post("/:id/approve", approveOutreach);
router.post("/:id/reject", rejectOutreach);
router.post("/:id/send", sendOutreach);

export default router;
