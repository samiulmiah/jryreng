// Optional contact endpoint. Not part of the static build.
// Deploy as a serverless function (standard Web Request -> Response, e.g. Vercel / Netlify / Cloudflare),
// set the server-only env vars from .env.example, then set VITE_CONTACT_ENDPOINT to this function's URL and rebuild.
// Until then the site uses the mailto fallback and never claims a message was delivered.
import { validateContact, isBot, type ContactInput } from "../src/ui/contactValidation.ts";

const env = (k: string) => (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env[k] ?? "";

// shortcut: in-memory rate limit is per server instance; use a shared store (KV / Redis) if abuse appears
const hits = new Map<string, number[]>();
const LIMIT = 5, WINDOW_MS = 10 * 60 * 1000;
function limited(ip: string) {
  const now = Date.now(), recent = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > LIMIT;
}

const json = (status: number, body: object, origin: string) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": origin, Vary: "Origin" } });

export default async function handler(req: Request): Promise<Response> {
  const allowed = env("ALLOWED_ORIGIN") || "*";
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": allowed, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type" } });
  if (req.method !== "POST") return json(405, { error: "method" }, allowed);
  if (allowed !== "*" && origin !== allowed) return json(403, { error: "origin" }, allowed);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (limited(ip)) return json(429, { error: "Too many messages, try again later." }, allowed);

  let c: ContactInput;
  try {
    const raw = await req.text();
    if (raw.length > 12000) return json(413, { error: "too large" }, allowed);
    c = JSON.parse(raw);
  } catch { return json(400, { error: "bad json" }, allowed); }
  if (isBot(c)) return json(200, { ok: true }, allowed);            // silently drop honeypot hits
  const errors = validateContact(c);
  if (Object.keys(errors).length) return json(422, { errors }, allowed);

  const key = env("RESEND_API_KEY"), to = env("CONTACT_TO"), from = env("CONTACT_FROM");
  if (!key || !to || !from) return json(503, { error: "Email delivery is not configured." }, allowed);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from, to: [to], reply_to: c.email.trim(),
      subject: `[JRYRENG] ${(c.subject || "").trim() || "New message"}`.slice(0, 200),
      text: `${c.message.trim()}\n\nFrom: ${(c.name || "").trim() || "(no name)"} <${c.email.trim()}>`,
    }),
  });
  if (!res.ok) return json(502, { error: "Delivery failed." }, allowed);
  return json(200, { ok: true }, allowed);
}
