// Pagecrown ballot API (Cloudflare Pages Function).
// Needs a D1 binding named DB, or a KV binding named VOTES. See README_BALLOT.md for setup.
import "../../ballot-config.js";
import { openStore } from "../../shared/store.js";

const CONFIG = globalThis.BALLOT_CONFIG;
// Most ballots accepted from one internet connection (homes, offices and mobile networks are shared).
const NETWORK_LIMIT = 10;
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

// The storage error in words, so problems can be fixed. Email addresses are stripped out.
const why = err => String((err && err.message) || err).replace(/[^\s"']+@[^\s"']+/g, "[email]").slice(0, 200);

// Public live counts. Only totals are returned, never emails.
export async function onRequestGet({ env }) {
  const store = openStore(env);
  if (!store) return json({ ok: true, configured: false });
  try {
    return json({ ok: true, configured: true, ballot: CONFIG.id, store: store.kind, refresh: store.refresh, ...(await store.tally(CONFIG.id)) });
  } catch (err) {
    return json({ ok: false, configured: true, store: store.kind, error: "counts_unavailable", detail: why(err) }, 503);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const store = openStore(env);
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

  // One email and one device per ballot, with a cap for each internet connection.
  // "Device" means the same browser on the same connection, even in a private window.
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const agent = request.headers.get("user-agent") || "";
  const salt = env.IP_SALT || "pagecrown";
  const at = new Date().toISOString();
  const vote = {
    ballot, email, choices, at, newsletter: !!body.newsletter,
    emailHash: await sha(normaliseEmail(email)),
    deviceHash: (await sha([ip, agent, ballot, salt].join("|"))).slice(0, 32),
    ipHash: (await sha(ip + ":" + ballot + ":" + salt)).slice(0, 32)
  };
  try {
    const refused = (await store.check(vote, NETWORK_LIMIT)) || (await store.save(vote));
    if (refused) return json({ error: refused }, refused === "too_many" ? 429 : 409);
  } catch (err) {
    console.error("Vote not saved:", why(err));
    return json({ error: "save_failed", store: store.kind, detail: why(err) }, 503);
  }
  let tally = null;
  try { tally = await store.tally(ballot, vote); } catch {}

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
