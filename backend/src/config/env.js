import "dotenv/config";

export const env = {
  port: Number(process.env.PORT || 5000),
  mongodbUri: process.env.MONGODB_URI || "",
  aiServiceUrl: process.env.AI_SERVICE_URL || "http://127.0.0.1:8000",
  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://127.0.0.1:5173"
};
