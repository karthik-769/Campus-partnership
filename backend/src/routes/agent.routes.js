import { Router } from "express";
import { getRun, listRuns, startRun } from "../controllers/agent.controller.js";

const router = Router();
router.post("/runs", startRun);
router.get("/runs", listRuns);
router.get("/runs/:id", getRun);

export default router;
