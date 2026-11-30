// The vote store is the KV binding named VOTES. If it was added under another
// variable name, use the first binding that behaves like a KV namespace.
export function voteStore(env) {
  const isKv = v => v && typeof v.get === "function" && typeof v.put === "function" && typeof v.list === "function";
  return isKv(env.VOTES) ? env.VOTES : Object.values(env).find(isKv);
}
