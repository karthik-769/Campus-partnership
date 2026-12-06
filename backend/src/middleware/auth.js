import { verifyToken } from "../services/auth.service.js";

export function requireAdmin(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  const session = verifyToken(token);
  if (!session) return res.status(401).json({ error: "Sign in as administrator to continue" });
  req.admin = { email: session.sub };
  next();
}
