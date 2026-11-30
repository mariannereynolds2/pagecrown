// Pagecrown ballot API (Cloudflare Pages Function).
// Needs a KV binding named VOTES. See README_BALLOT.md for setup.
const GENRES = ["Romance", "Science Fiction", "Literary Fiction", "Fantasy", "Travel"];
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

export async function onRequestGet({ env }) {
  return json({ ok: true, configured: Boolean(env.VOTES) });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.VOTES) return json({ error: "not_configured" }, 503);

  let body;
  try { body = await request.json(); } catch { return json({ error: "bad_request" }, 400); }

  const ballot = String(body.ballot || "");
  if (!/^\d{4}-\d{2}$/.test(ballot)) return json({ error: "bad_request" }, 400);

  const now = Date.now();
  if (env.VOTING_OPENS && now < Date.parse(env.VOTING_OPENS)) return json({ error: "not_open" }, 403);
  if (env.VOTING_CLOSES && now > Date.parse(env.VOTING_CLOSES)) return json({ error: "closed" }, 403);

  // Bots: a hidden field humans never fill, and a minimum time on the page.
  if (body.company) return json({ ok: true });
  if (Number(body.elapsed) < 4000) return json({ error: "too_fast" }, 400);

  const email = String(body.email || "").trim();
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: "bad_email" }, 400);
  if (BLOCKED.includes(email.split("@")[1].toLowerCase())) return json({ error: "bad_email" }, 400);

  const choices = {};
  for (const genre of GENRES) {
    const pick = body.choices && body.choices[genre];
    if (typeof pick === "string" && /^[a-z0-9-]{1,60}$/.test(pick)) choices[genre] = pick;
  }
  if (Object.keys(choices).length === 0) return json({ error: "no_choices" }, 400);

  // One browser, one ballot (server-side cookie).
  const cookie = request.headers.get("cookie") || "";
  if (cookie.includes(`pc_voted_${ballot}=1`)) return json({ error: "already_voted" }, 409);

  // One email, one ballot.
  const emailHash = await sha(normaliseEmail(email));
  const key = `vote:${ballot}:${emailHash}`;
  if (await env.VOTES.get(key)) return json({ error: "already_voted" }, 409);

  // Gentle per-network limit (shared networks are common, so the limit is generous).
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipKey = `ip:${ballot}:${(await sha(ip + ":" + ballot + ":" + (env.IP_SALT || "pagecrown"))).slice(0, 32)}`;
  const seen = parseInt((await env.VOTES.get(ipKey)) || "0", 10);
  if (seen >= 10) return json({ error: "too_many" }, 429);

  const at = new Date().toISOString();
  await env.VOTES.put(key, "1", { metadata: { e: email, c: choices, t: at, n: body.newsletter ? 1 : 0 } });
  await env.VOTES.put(ipKey, String(seen + 1), { expirationTtl: 60 * 60 * 24 * 45 });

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

  return json({ ok: true }, 200, { "set-cookie": `pc_voted_${ballot}=1; Max-Age=5184000; Path=/; SameSite=Lax; Secure; HttpOnly` });
}
