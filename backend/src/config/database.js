import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDatabase() {
  if (!env.mongodbUri) {
    return { status: "not_configured" };
  }

  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 3000 });
  return { status: "connected" };
}

export function getDatabaseStatus() {
  if (!env.mongodbUri) return "not_configured";
  if (mongoose.connection.readyState === 1) return "connected";
  if (mongoose.connection.readyState === 2) return "connecting";
  return "disconnected";
}
