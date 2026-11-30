// Pagecrown ballot API (Cloudflare Pages Function).
// Needs a KV binding named VOTES. See README_BALLOT.md for setup.
import "../../ballot-config.js";
import { readTally, addToTally } from "../../shared/tally.js";
import { voteStore } from "../../shared/store.js";

const CONFIG = globalThis.BALLOT_CONFIG;
// Most ballots accepted from one internet connection (homes, offices and mobile networks are shared).
const NETWORK_LIMIT = 5;
const BLOCKED = ["mailinator.com", "guerrillamail.com", "10minutemail.com", "tempmail.com", "temp-mail.org", "yopmail.com", "trashmail.com", "sharklasers.com", "getnada.com", "dispostable.com"];

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });

async function sha(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

// Treat name+tag@gmail.com and n.a.m.e@gmail.com as the same inbox.
function normaliseEmail(email) {
  let [local, domain] = email.trim().toLowerCase().split("@");
  local = local.split("+")[0];
  if (domain === "gmail.com" || domain === "googlemail.com") { local = local.replace(/\./g, ""); domain = "gmail.com"; }
  return local + "@" + domain;
}

// Public live counts. Only totals are returned, never emails.
export async function onRequestGet({ env }) {
  const store = voteStore(env);
  if (!store) return json({ ok: true, configured: false });
  try {
    return json({ ok: true, configured: true, ballot: CONFIG.id, ...(await readTally(store, CONFIG.id)) });
  } catch {
    return json({ ok: false, configured: true, error: "counts_unavailable" }, 503);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const store = voteStore(env);
  if (!store) return json({ error: "not_configured" }, 503);

  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "bad_request" }, 403);

  let body;
  try { body = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  if (!body || typeof body !== "object") return json({ error: "bad_request" }, 400);

  const ballot = String(body.ballot || "");
  if (ballot !== CONFIG.id) return json({ error: "closed" }, 403);

  // The voting window comes from ballot-config.js; Cloudflare variables can override it.
  const now = Date.now();
  if (now < Date.parse(env.VOTING_OPENS || CONFIG.opens)) return json({ error: "not_open" }, 403);
  if (now > Date.parse(env.VOTING_CLOSES || CONFIG.closes)) return json({ error: "closed" }, 403);

  // Bots: a hidden field humans never fill, and a minimum time on the page.
  if (body.company) return json({ error: "bad_request" }, 400);
  if (!(Number(body.elapsed) >= 4000)) return json({ error: "too_fast" }, 400);

  const email = String(body.email || "").trim();
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: "bad_email" }, 400);
  if (BLOCKED.includes(email.split("@")[1].toLowerCase())) return json({ error: "bad_email" }, 400);

  // Only accept books that are really on this ballot, in their own category.
  const choices = {};
  for (const { genre, nominees } of CONFIG.categories) {
    const pick = body.choices && body.choices[genre];
    if (nominees.includes(pick)) choices[genre] = pick;
  }
  if (Object.keys(choices).length === 0) return json({ error: "no_choices" }, 400);

  // One browser, one ballot (server-side cookie).
  const cookie = request.headers.get("cookie") || "";
  if (cookie.includes(`pc_voted_${ballot}=1`)) return json({ error: "already_voted" }, 409);

  // One email, one ballot.
  const key = `vote:${ballot}:${await sha(normaliseEmail(email))}`;
  if (await store.get(key)) return json({ error: "already_voted" }, 409);

  // One device, one ballot: the same browser on the same connection, even in a private window.
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const agent = request.headers.get("user-agent") || "";
  const salt = env.IP_SALT || "pagecrown";
  const deviceKey = `device:${ballot}:${(await sha([ip, agent, ballot, salt].join("|"))).slice(0, 32)}`;
  if (await store.get(deviceKey)) return json({ error: "already_voted" }, 409);

  const ipKey = `ip:${ballot}:${(await sha(ip + ":" + ballot + ":" + salt)).slice(0, 32)}`;
  const seen = parseInt((await store.get(ipKey)) || "0", 10);
  if (seen >= NETWORK_LIMIT) return json({ error: "too_many" }, 429);

  const at = new Date().toISOString();
  const ttl = { expirationTtl: 60 * 60 * 24 * 45 };
  try {
    await store.put(key, "1", { metadata: { e: email, c: choices, t: at, n: body.newsletter ? 1 : 0 } });
  } catch {
    return json({ error: "save_failed" }, 503);
  }
  // The vote is saved; a failure below must not tell the voter otherwise.
  let tally = null;
  try {
    await store.put(deviceKey, "1", ttl);
    await store.put(ipKey, String(seen + 1), ttl);
    tally = await addToTally(store, ballot, choices);
  } catch {}

  // Optional: email you each vote (needs RESEND_API_KEY and NOTIFY_EMAIL).
  if (env.RESEND_API_KEY && env.NOTIFY_EMAIL) {
    const lines = Object.entries(choices).map(([g, s]) => `${g}: ${s}`).join("\n");
    context.waitUntil(fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.RESEND_API_KEY}` },
      body: JSON.stringify({
        from: "Pagecrown <onboarding@resend.dev>",
        to: [env.NOTIFY_EMAIL],
        subject: `New Pagecrown vote (${ballot})`,
        text: `Email: ${email}\nNewsletter: ${body.newsletter ? "yes" : "no"}\nTime: ${at}\n\n${lines}`
      })
    }).catch(() => {}));
  }

  return json({ ok: true, tally }, 200, { "set-cookie": `pc_voted_${ballot}=1; Max-Age=5184000; Path=/; SameSite=Lax; Secure; HttpOnly` });
}
