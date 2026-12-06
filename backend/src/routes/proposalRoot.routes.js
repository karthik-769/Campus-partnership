import { Router } from "express";
import { downloadProposalPdf, updateProposal } from "../controllers/proposal.controller.js";

const router = Router();
router.put("/:id", updateProposal);
router.get("/:id/pdf", downloadProposalPdf);

export default router;
