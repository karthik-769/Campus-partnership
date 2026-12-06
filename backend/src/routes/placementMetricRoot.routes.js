import { Router } from "express";
import { deletePlacementMetric, updatePlacementMetric } from "../controllers/placementMetric.controller.js";

const router = Router();

router.put("/:id", updatePlacementMetric);
router.delete("/:id", deletePlacementMetric);

export default router;
