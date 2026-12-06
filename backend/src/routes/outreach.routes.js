import { Router } from "express";
import { generateEmailDraft, listOutreach } from "../controllers/outreach.controller.js";

const router = Router({ mergeParams: true });
router.post("/email-draft", generateEmailDraft);
router.get("/", listOutreach);

export default router;
