import cors from "cors";
import express from "express";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import collegeRoutes from "./routes/college.routes.js";
import healthRoutes from "./routes/health.routes.js";
import analysisRoutes from "./routes/analysis.routes.js";
import scoreRoutes from "./routes/score.routes.js";
import proposalRoutes from "./routes/proposal.routes.js";
import proposalRootRoutes from "./routes/proposalRoot.routes.js";
import outreachRoutes from "./routes/outreach.routes.js";
import outreachRootRoutes from "./routes/outreachRoot.routes.js";
import partnershipRoutes from "./routes/partnership.routes.js";
import partnershipRootRoutes from "./routes/partnershipRoot.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import placementMetricRoutes from "./routes/placementMetric.routes.js";
import placementMetricRootRoutes from "./routes/placementMetricRoot.routes.js";
import authRoutes from "./routes/auth.routes.js";
import companyRoutes from "./routes/company.routes.js";
import settingsRoutes from "./routes/settings.routes.js";
import agentRoutes from "./routes/agent.routes.js";
import { requireAdmin } from "./middleware/auth.js";
import { failInterruptedRuns } from "./services/agent.service.js";
import { missingAuthSettings } from "./services/auth.service.js";

const app = express();

const allowedFrontendOrigins = new Set([
  env.frontendOrigin,
  "http://localhost:5173",
  "http://127.0.0.1:5173"
]);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedFrontendOrigins.has(origin)) return callback(null, true);
    return callback(new Error(`CORS origin not allowed: ${origin}`));
  }
}));
app.use(express.json({ limit: "1mb" }));
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api", requireAdmin);
app.use("/api/colleges", collegeRoutes);
app.use("/api/colleges/:collegeId/analyses", analysisRoutes);
app.use("/api/colleges/:collegeId/scores", scoreRoutes);
app.use("/api/colleges/:collegeId/proposals", proposalRoutes);
app.use("/api/proposals", proposalRootRoutes);
app.use("/api/colleges/:collegeId/outreach", outreachRoutes);
app.use("/api/outreach", outreachRootRoutes);
app.use("/api/colleges/:collegeId/partnership", partnershipRoutes);
app.use("/api/partnerships", partnershipRootRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/colleges/:collegeId/placement-metrics", placementMetricRoutes);
app.use("/api/placement-metrics", placementMetricRootRoutes);
app.use("/api/agent", agentRoutes);
app.use("/api/companies", companyRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err?.code === 11000) {
    return res.status(409).json({ error: "A record with the same unique value already exists" });
  }
  res.status(500).json({ error: "Internal server error" });
});

async function start() {
  const missing = missingAuthSettings();
  if (missing.length) {
    console.error(`Missing settings in backend/.env: ${missing.join(", ")}`);
    process.exit(1);
  }
  let database = { status: "disconnected" };
  try {
    database = await connectDatabase();
    if (database.status === "connected") await failInterruptedRuns();
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    console.error("The API will remain available, but database features are disabled.");
  }

  app.listen(env.port, () => {
    console.log(`Backend listening on http://127.0.0.1:${env.port}`);
    console.log(`Database status: ${database.status}`);
  });
}

start();
