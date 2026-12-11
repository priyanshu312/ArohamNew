// A small in-memory stand-in for the Supabase client, enough for the order,
// payment and webhook code. Conditional updates (`update().eq(status, X)`)
// behave like Postgres: only rows still matching are changed and returned.
function createFakeSupabase() {
  const state = { db: {}, rpcCalls: [] };

  class Query {
    constructor(table) { this.table = table; this.op = "select"; this.filters = []; this.payload = null; this.one = false; this.returning = false; }
    select() { if (this.op !== "select") this.returning = true; return this; }
    insert(p) { this.op = "insert"; this.payload = p; return this; }
    update(p) { this.op = "update"; this.payload = p; return this; }
    delete() { this.op = "delete"; return this; }
    eq(c, v) { this.filters.push((r) => r[c] === v); return this; }
    in(c, vs) { this.filters.push((r) => vs.includes(r[c])); return this; }
    ilike(c, v) { this.filters.push((r) => String(r[c] ?? "").toLowerCase() === String(v).toLowerCase()); return this; }
    lt() { return this; }
    order() { return this; }
    limit() { return this; }
    single() { this.one = true; return this; }
    maybeSingle() { this.one = true; return this; }
    then(res, rej) { return Promise.resolve(this.run()).then(res, rej); }
    run() {
      const rows = state.db[this.table] || (state.db[this.table] = []);
      const match = rows.filter((r) => this.filters.every((f) => f(r)));
      if (this.op === "insert") {
        const items = (Array.isArray(this.payload) ? this.payload : [this.payload])
          .map((p, i) => ({ id: p.id ?? `${this.table}-${rows.length + i + 1}`, ...p }));
        rows.push(...items);
        return { data: this.one ? items[0] : items, error: null };
      }
      if (this.op === "update") {
        match.forEach((r) => Object.assign(r, this.payload));
        return { data: this.returning ? match.map((r) => ({ ...r })) : null, error: null };
      }
      if (this.op === "delete") { state.db[this.table] = rows.filter((r) => !match.includes(r)); return { data: null, error: null }; }
      return { data: this.one ? (match[0] ? { ...match[0] } : null) : match.map((r) => ({ ...r })), error: null };
    }
  }

  const client = {
    from: (t) => new Query(t),
    rpc: async (name, args) => { state.rpcCalls.push({ name, ...args }); return { error: null }; },
  };
  const reset = (tables = {}) => { state.db = { ...tables }; state.rpcCalls = []; };
  return { client, state, reset };
}

module.exports = { createFakeSupabase };
