import { Router } from "express";
import { issueToken, verifyAdmin } from "../services/auth.service.js";

const router = Router();
router.post("/login", (req, res) => {
  const { email, password } = req.body || {};
  if (!verifyAdmin(email, password)) return res.status(401).json({ error: "Email or password is incorrect" });
  res.json({ token: issueToken(email.toLowerCase()), user: { email: email.toLowerCase(), role: "admin" } });
});
export default router;
