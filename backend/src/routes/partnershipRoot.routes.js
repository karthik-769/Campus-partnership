import { Router } from "express";
import { listPartnerships } from "../controllers/partnership.controller.js";

const router = Router();
router.get("/", listPartnerships);

export default router;
