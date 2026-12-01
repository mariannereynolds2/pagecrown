// Pagecrown forms: contact, newsletter and "Enter your book".
// Sends every message to your inbox through Resend. Needs RESEND_API_KEY and NOTIFY_EMAIL.
// Newsletter sign-ups are also saved to the VOTES KV store when it is connected.
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function sha(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
const clean = (v, max = 2000) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
const isEmail = v => v.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const isUrl = v => { try { const u = new URL(v); return u.protocol === "https:" || u.protocol === "http:"; } catch { return false; } };

async function sendMail(env, { subject, text, replyTo }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${env.RESEND_API_KEY}` },
    body: JSON.stringify({
      from: env.FROM_EMAIL || "Pagecrown <onboarding@resend.dev>",
      to: [env.NOTIFY_EMAIL],
      subject,
      text,
      ...(replyTo ? { reply_to: replyTo } : {})
    })
  });
  return res.ok ? { ok: true } : { ok: false, status: res.status, detail: (await res.text()).slice(0, 300) };
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  // Test link: /api/forms?test=1&key=YOUR_ADMIN_KEY sends a test email to NOTIFY_EMAIL and shows the result.
  if (url.searchParams.get("test") === "1") {
    if (!env.ADMIN_KEY || url.searchParams.get("key") !== env.ADMIN_KEY) return new Response("Not found", { status: 404 });
    if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) return json({ ok: false, problem: "RESEND_API_KEY or NOTIFY_EMAIL is missing. Add both, then retry the deployment." });
    const sent = await sendMail(env, { subject: "Pagecrown test email", text: "If you can read this, your Pagecrown forms are connected.\n\nContact messages, newsletter sign-ups and book entries will arrive here." });
    return json(sent.ok ? { ok: true, sentTo: env.NOTIFY_EMAIL, note: "Check your inbox and spam folder." } : { ok: false, resendStatus: sent.status, resendSays: sent.detail, hint: sent.status === 403 || sent.status === 422 ? "With Resend's free sender, NOTIFY_EMAIL must be the same email you used to sign up to Resend." : sent.status === 401 ? "The API key is wrong or was not saved. Create a new one and update RESEND_API_KEY." : "See the message above." });
  }
  return json({ ok: true, email: Boolean(env.RESEND_API_KEY && env.NOTIFY_EMAIL), newsletterStore: Boolean(env.VOTES) });
}

export async function onRequestPost({ request, env }) {
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) return json({ error: "not_configured" }, 503);

  let body;
  try { body = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const form = clean(body.form, 20);
  if (!["contact", "newsletter", "submission"].includes(form)) return json({ error: "bad_request" }, 400);

  // Bots: a hidden field and a minimum time on the page.
  if (body.company) return json({ ok: true });
  if (Number(body.elapsed) < 2500) return json({ error: "too_fast" }, 400);

  // Gentle per-network limit.
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (env.VOTES) {
    const day = new Date().toISOString().slice(0, 10);
    const key = `rl:${form}:${day}:${(await sha(ip + (env.IP_SALT || "pagecrown"))).slice(0, 24)}`;
    const n = parseInt((await env.VOTES.get(key)) || "0", 10);
    if (n >= 15) return json({ error: "too_many" }, 429);
    await env.VOTES.put(key, String(n + 1), { expirationTtl: 60 * 60 * 26 });
  }

  const email = clean(body.email, 200).toLowerCase();
  if (!isEmail(email)) return json({ error: "bad_email" }, 400);
  const when = new Date().toISOString();
  let subject, text, replyTo = email, newsletterKey = null;

  if (form === "newsletter") {
    if (env.VOTES) {
      newsletterKey = `sub:${(await sha(email)).slice(0, 40)}`;
      if (await env.VOTES.get(newsletterKey)) return json({ ok: true, already: true });
    }
    subject = "New Pagecrown newsletter subscriber";
    text = `Someone joined the Pagecrown club.\n\nEmail: ${email}\nTime: ${when}`;
  } else if (form === "contact") {
    const name = clean(body.name, 120), who = clean(body.who, 80), message = clean(body.message, 4000);
    if (!name || !message) return json({ error: "missing_fields" }, 400);
    subject = `Pagecrown contact: ${name}${who ? " (" + who + ")" : ""}`;
    text = `Name: ${name}\nEmail: ${email}\nI am a: ${who || "-"}\nTime: ${when}\n\nMessage:\n${message}`;
  } else {
    const f = {};
    for (const k of ["title", "author", "genre", "description", "cover", "link", "website"]) f[k] = clean(body[k], k === "description" ? 1500 : 500);
    if (!f.title || !f.author || !f.genre || !f.description) return json({ error: "missing_fields" }, 400);
    if (!isUrl(f.cover) || !isUrl(f.link)) return json({ error: "bad_url" }, 400);
    if (f.website && !isUrl(f.website)) f.website = "";
    subject = `New book entry: ${f.title} by ${f.author}`;
    text = `A book was submitted to Pagecrown.\n\nTitle: ${f.title}\nAuthor: ${f.author}\nGenre: ${f.genre}\nAuthor email: ${email}\nAuthor website: ${f.website || "-"}\nBook page or purchase link: ${f.link}\nCover image: ${f.cover}\nTime: ${when}\n\nDescription:\n${f.description}`;
  }

  const sent = await sendMail(env, { subject, text, replyTo });
  if (!sent.ok) return json({ error: "send_failed", detail: sent.status }, 502);
  // Save the subscriber only after the email to you went out, so a failed send never hides a sign-up.
  if (newsletterKey) await env.VOTES.put(newsletterKey, "1", { metadata: { e: email, t: when, s: "website" } });
  return json({ ok: true });
}
