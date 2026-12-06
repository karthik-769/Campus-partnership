import { Router } from "express";
import {
  createPlacementMetric,
  deletePlacementMetric,
  listPlacementMetrics
} from "../controllers/placementMetric.controller.js";

const router = Router({ mergeParams: true });

router.get("/", listPlacementMetrics);
router.post("/", createPlacementMetric);

export default router;
