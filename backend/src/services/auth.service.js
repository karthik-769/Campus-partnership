import { createHmac, timingSafeEqual } from "node:crypto";

const REQUIRED = ["ADMIN_EMAIL", "ADMIN_PASSWORD", "JWT_SECRET"];

export function missingAuthSettings() {
  return REQUIRED.filter((name) => !process.env[name]);
}

function setting(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Add it to backend/.env.`);
  return value;
}

function safeEqual(left, right) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verifyAdmin(email, password) {
  const emailMatch = safeEqual(String(email || "").toLowerCase(), setting("ADMIN_EMAIL").toLowerCase());
  const passwordMatch = safeEqual(String(password || ""), setting("ADMIN_PASSWORD"));
  return emailMatch && passwordMatch;
}

export function issueToken(email) {
  const payload = Buffer.from(JSON.stringify({ sub: email, exp: Date.now() + 8 * 60 * 60 * 1000 })).toString("base64url");
  const signature = createHmac("sha256", setting("JWT_SECRET")).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyToken(token) {
  const [payload, signature] = String(token || "").split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", setting("JWT_SECRET")).update(payload).digest();
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.exp > Date.now() ? data : null;
  } catch { return null; }
}
