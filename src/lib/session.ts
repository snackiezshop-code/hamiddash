// Edge/Node-safe session token helpers (Web Crypto only) — shared by proxy.ts and server code.
export const SESSION_COOKIE = "hk_session";
export const SESSION_DAYS = 30;

const enc = new TextEncoder();

async function hmac(value: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set");
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(value));
  return Buffer.from(sig).toString("base64url");
}

// The signature covers the admin password too, so changing ADMIN_PASSWORD signs every device out
// (a lost phone's 30-day cookie stops working). Rotating SESSION_SECRET does the same.
const signed = (expires: string) => hmac(`${expires}|${process.env.ADMIN_PASSWORD ?? ""}`);

export async function createToken() {
  const expires = String(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  return `${expires}.${await signed(expires)}`;
}

export async function verifyToken(token: string | undefined) {
  if (!token) return false;
  const [expires, sig] = token.split(".");
  if (!expires || !sig || !/^\d+$/.test(expires) || Number(expires) < Date.now()) return false;
  return timingSafeEqual(sig, await signed(expires));
}

// Constant-time compare for two strings of the same length (e.g. two signatures).
export function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Constant-time compare for a typed secret (password, cron token): both sides are hashed first, so
// neither the time taken nor an early exit gives away the secret's length.
export async function secretEquals(given: string, expected: string) {
  const [a, b] = await Promise.all([given, expected].map((s) => crypto.subtle.digest("SHA-256", enc.encode(s))));
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
