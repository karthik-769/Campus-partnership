import { Router } from "express";
import { generateProposal, listProposals } from "../controllers/proposal.controller.js";

const router = Router({ mergeParams: true });

router.post("/generate", generateProposal);
router.get("/", listProposals);

export default router;
