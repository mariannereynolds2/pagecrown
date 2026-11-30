// Where votes are kept.
// 1. A D1 database binding (variable name DB): exact totals, visible to everyone at once. Preferred.
// 2. Otherwise the KV binding VOTES: works, but new votes can take about a minute to show.
// Totals are always counted from the individual vote records, never from a separate running number.

const isKv = v => v && typeof v.get === "function" && typeof v.put === "function" && typeof v.list === "function";
const isDb = v => v && typeof v.prepare === "function" && typeof v.batch === "function";
// A binding saved under another variable name is still found.
const find = (env, preferred, test) => test(env[preferred]) ? env[preferred] : Object.values(env).find(test);

export function openStore(env) {
  const db = find(env, "DB", isDb), kv = find(env, "VOTES", isKv);
  if (db) return d1Store(db, kv);
  if (kv) return kvStore(kv);
  return null;
}

function count(records) {
  const counts = {};
  for (const r of records) for (const slug of Object.values(r.c || {})) counts[slug] = (counts[slug] || 0) + 1;
  return { voters: records.length, counts };
}

async function kvRecords(kv, ballot) {
  const records = [];
  let cursor;
  do {
    const page = await kv.list({ prefix: `vote:${ballot}:`, cursor });
    for (const k of page.keys) if (k.metadata) records.push({ ...k.metadata, key: k.name });
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return records;
}

// ---------- D1 database ----------
const ready = new WeakSet();

function d1Store(db, kv) {
  const insert = v => db.prepare("INSERT OR IGNORE INTO ballots (ballot, email_hash, device_hash, ip_hash, email, choices, newsletter, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(v.ballot, v.emailHash, v.deviceHash ?? null, v.ipHash ?? null, v.email ?? null, JSON.stringify(v.choices || {}), v.newsletter ? 1 : 0, v.at ?? null);

  async function setup(ballot) {
    if (!ready.has(db)) {
      await db.batch([
        db.prepare("CREATE TABLE IF NOT EXISTS ballots (ballot TEXT NOT NULL, email_hash TEXT NOT NULL, device_hash TEXT, ip_hash TEXT, email TEXT, choices TEXT NOT NULL, newsletter INTEGER, at TEXT, PRIMARY KEY (ballot, email_hash), UNIQUE (ballot, device_hash))"),
        db.prepare("CREATE TABLE IF NOT EXISTS imports (ballot TEXT PRIMARY KEY)")
      ]);
      ready.add(db);
    }
    // Carry over votes that were saved in KV before the database was connected (once per ballot).
    if (kv && !(await db.prepare("SELECT ballot FROM imports WHERE ballot = ?").bind(ballot).first())) {
      // A problem here must never stop new votes; it is tried again on the next request.
      try {
        const old = await kvRecords(kv, ballot);
        await db.batch([
          ...old.map(r => insert({ ballot, emailHash: r.key.split(":")[2], email: r.e, choices: r.c, newsletter: r.n, at: r.t })),
          db.prepare("INSERT OR IGNORE INTO imports (ballot) VALUES (?)").bind(ballot)
        ]);
      } catch (err) { console.error("Could not copy earlier votes:", err.message); }
    }
  }
  async function records(ballot) {
    await setup(ballot);
    const { results } = await db.prepare("SELECT email, choices, newsletter, at FROM ballots WHERE ballot = ? ORDER BY at").bind(ballot).all();
    return results.map(r => ({ e: r.email, c: JSON.parse(r.choices), n: r.newsletter, t: r.at }));
  }
  const one = async (ballot, sql, value) => { await setup(ballot); return db.prepare(sql).bind(ballot, value).first(); };

  return {
    kind: "database",
    refresh: 10,
    records,
    tally: async ballot => count(await records(ballot)),
    async check(v, limit) {
      if (await one(v.ballot, "SELECT 1 AS x FROM ballots WHERE ballot = ? AND email_hash = ?", v.emailHash)) return "already_voted";
      if (await one(v.ballot, "SELECT 1 AS x FROM ballots WHERE ballot = ? AND device_hash = ?", v.deviceHash)) return "already_voted";
      const row = await one(v.ballot, "SELECT COUNT(*) AS n FROM ballots WHERE ballot = ? AND ip_hash = ?", v.ipHash);
      return row.n >= limit ? "too_many" : null;
    },
    async save(v) {
      const result = await insert(v).run();
      // Nothing inserted means the same email or device voted a moment earlier.
      return result.meta.changes ? null : "already_voted";
    }
  };
}

// ---------- KV namespace ----------
const recent = new Map();
const CACHE_MS = 15000;

function kvStore(kv) {
  const ttl = { expirationTtl: 60 * 60 * 24 * 45 };
  const ipKey = v => `ip:${v.ballot}:${v.ipHash}`;
  const deviceKey = v => `device:${v.ballot}:${v.deviceHash}`;
  let seen = 0;
  return {
    kind: "kv",
    refresh: 60,
    records: async ballot => (await kvRecords(kv, ballot)).sort((a, b) => a.t.localeCompare(b.t)),
    // `own` is a vote saved a moment ago that may not be listed yet.
    async tally(ballot, own) {
      let entry = recent.get(ballot);
      if (own || !entry || entry.kv !== kv || Date.now() - entry.at > CACHE_MS) {
        try {
          entry = { kv, at: Date.now(), records: await kvRecords(kv, ballot) };
          recent.set(ballot, entry);
        } catch (err) {
          if (!entry) throw err;
        }
      }
      const records = [...entry.records];
      const key = own && `vote:${ballot}:${own.emailHash}`;
      if (own && !records.some(r => r.key === key)) records.push({ c: own.choices });
      return count(records);
    },
    async check(v, limit) {
      if (await kv.get(`vote:${v.ballot}:${v.emailHash}`)) return "already_voted";
      if (await kv.get(deviceKey(v))) return "already_voted";
      seen = parseInt((await kv.get(ipKey(v))) || "0", 10);
      return seen >= limit ? "too_many" : null;
    },
    async save(v) {
      await kv.put(`vote:${v.ballot}:${v.emailHash}`, "1", { metadata: { e: v.email, c: v.choices, t: v.at, n: v.newsletter ? 1 : 0 } });
      // The vote is saved; a failure below must not tell the voter otherwise.
      try { await kv.put(deviceKey(v), "1", ttl); await kv.put(ipKey(v), String(seen + 1), ttl); } catch {}
      return null;
    }
  };
}
