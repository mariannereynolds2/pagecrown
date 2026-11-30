// Live vote totals, stored in the VOTES KV namespace under "tally:<ballot>".
// The individual vote records are the source of truth; this snapshot keeps page views cheap.
const REFRESH_MS = 120000;
const checked = new Map();

export async function countVotes(kv, ballot) {
  const counts = {};
  let voters = 0, cursor;
  do {
    const page = await kv.list({ prefix: `vote:${ballot}:`, cursor });
    for (const k of page.keys) {
      if (!k.metadata) continue;
      voters++;
      for (const slug of Object.values(k.metadata.c || {})) counts[slug] = (counts[slug] || 0) + 1;
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return { voters, counts };
}

export async function saveTally(kv, ballot, tally) {
  await kv.put(`tally:${ballot}`, JSON.stringify({ ...tally, at: Date.now() }));
}

export async function readTally(kv, ballot) {
  const saved = await kv.get(`tally:${ballot}`, "json");
  const last = Math.max(saved ? saved.at : 0, checked.get(ballot) || 0);
  if (saved && Date.now() - last < REFRESH_MS) return { voters: saved.voters, counts: saved.counts };
  try {
    const fresh = await countVotes(kv, ballot);
    checked.set(ballot, Date.now());
    // A new vote can take a minute to appear in a listing, so totals never step backwards here.
    let changed = !saved;
    const merged = { voters: saved ? saved.voters : 0, counts: { ...(saved ? saved.counts : {}) } };
    if (fresh.voters > merged.voters) { merged.voters = fresh.voters; changed = true; }
    for (const [slug, n] of Object.entries(fresh.counts)) if (n > (merged.counts[slug] || 0)) { merged.counts[slug] = n; changed = true; }
    if (changed) await saveTally(kv, ballot, merged);
    return merged;
  } catch (err) {
    if (saved) return { voters: saved.voters, counts: saved.counts };
    throw err;
  }
}

export async function addToTally(kv, ballot, choices) {
  const saved = await kv.get(`tally:${ballot}`, "json");
  let tally;
  if (saved) {
    tally = { voters: saved.voters + 1, counts: { ...saved.counts } };
    for (const slug of Object.values(choices)) tally.counts[slug] = (tally.counts[slug] || 0) + 1;
  } else {
    tally = await countVotes(kv, ballot);
    // The vote just saved may not be listed yet.
    if (tally.voters === 0) { tally.voters = 1; for (const slug of Object.values(choices)) tally.counts[slug] = 1; }
  }
  await saveTally(kv, ballot, tally);
  return tally;
}
