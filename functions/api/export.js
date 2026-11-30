// Private results for the Pagecrown team. Needs ADMIN_KEY and the VOTES KV binding.
import { saveTally } from "../../shared/tally.js";
import { voteStore } from "../../shared/store.js";

const GENRES = ["Romance", "Science Fiction", "Literary Fiction", "Fantasy", "Travel"];

async function sameKey(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))]);
  const ax = new Uint8Array(x), ay = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < ax.length; i++) diff |= ax[i] ^ ay[i];
  return diff === 0;
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const key = url.searchParams.get("key") || request.headers.get("x-admin-key") || "";
  if (!env.ADMIN_KEY || !voteStore(env) || !(await sameKey(key, env.ADMIN_KEY))) return new Response("Not found", { status: 404 });

  const ballot = url.searchParams.get("ballot") || "";
  const format = url.searchParams.get("format") || "csv";
  const votes = [];
  let cursor;
  do {
    const page = await voteStore(env).list({ prefix: `vote:${ballot}:`, cursor });
    for (const k of page.keys) if (k.metadata) votes.push(k.metadata);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  votes.sort((a, b) => a.t.localeCompare(b.t));

  const headers = { "cache-control": "no-store", "x-robots-tag": "noindex" };
  // Opening the results also resets the public counts to match the stored votes exactly
  // (for example after you delete a suspicious vote in the Cloudflare dashboard).
  if (format === "tally") {
    const tally = {};
    for (const g of GENRES) tally[g] = {};
    for (const v of votes) for (const [g, slug] of Object.entries(v.c || {})) { tally[g] = tally[g] || {}; tally[g][slug] = (tally[g][slug] || 0) + 1; }
    const counts = {};
    for (const g of Object.values(tally)) Object.assign(counts, g);
    if (/^\d{4}-\d{2}$/.test(ballot)) await saveTally(voteStore(env), ballot, { voters: votes.length, counts });
    return new Response(JSON.stringify({ ballot, voters: votes.length, newsletter: votes.filter(v => v.n).length, tally }), { headers: { ...headers, "content-type": "application/json" } });
  }
  // A leading =, +, - or @ would be run as a formula by spreadsheet apps.
  const q = s => `"${String(s ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [["voted_at", "email", "newsletter", ...GENRES].map(q).join(",")];
  for (const v of votes) rows.push([v.t, v.e, v.n ? "yes" : "no", ...GENRES.map(g => (v.c || {})[g] || "")].map(q).join(","));
  return new Response(rows.join("\n"), { headers: { ...headers, "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="pagecrown-votes-${ballot}.csv"` } });
}
