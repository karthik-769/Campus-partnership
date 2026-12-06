import { Router } from "express";
import { analyzeCollege, listCollegeAnalyses } from "../controllers/analysis.controller.js";

const router = Router({ mergeParams: true });

router.post("/", analyzeCollege);
router.get("/", listCollegeAnalyses);

export default router;
