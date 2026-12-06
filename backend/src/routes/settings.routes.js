import { Router } from "express";
import { getScoringSettings, updateScoringSettings } from "../controllers/settings.controller.js";

const router = Router();
router.get("/scoring", getScoringSettings);
router.put("/scoring", updateScoringSettings);
export default router;
