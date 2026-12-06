import { Router } from "express";
import { calculateScore, listScores } from "../controllers/score.controller.js";

const router = Router({ mergeParams: true });

router.post("/", calculateScore);
router.get("/", listScores);

export default router;
