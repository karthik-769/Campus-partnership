import { Router } from "express";
import { env } from "../config/env.js";
import { getDatabaseStatus } from "../config/database.js";

const router = Router();

router.get("/", (_req, res) => {
  res.json({
    status: "ok",
    service: "backend",
    database: getDatabaseStatus(),
    aiServiceUrl: env.aiServiceUrl,
    timestamp: new Date().toISOString()
  });
});

export default router;
