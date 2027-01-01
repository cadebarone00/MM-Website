// TEST INFRASTRUCTURE ONLY — never used by the app itself.
//
// A stand-in for the Supabase HTTP API so a real production build of the app
// can be driven end to end in a browser without touching the real database.
// It runs every supabase/*.sql migration in an in-memory Postgres (PGlite) and
// answers the few kinds of request the app makes:
//   GET  /auth/v1/user                    who owns this access token
//   POST /rest/v1/rpc/<function>          call a database function
//   GET  /rest/v1/<table>?select&filters  simple reads (eq, neq, in, is, gt/gte/lt/lte, cs, order, limit/offset)
// Anything else answers with a PostgREST-style error, so unsupported calls
// fail loudly in the test log instead of silently succeeding.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";

export const MIGRATIONS = [
  "schema.sql", "career_live_archive.sql", "course_library_location.sql", "course_library_tee_setups.sql", "archived_handicap_tees.sql",
  "live_match_publication.sql", "live_hole_submissions.sql", "hole_shot_directions.sql", "hole_shot_directions_penalty.sql",
  "round_format_setups.sql", "scoring_reliability.sql", "live_round_submission.sql", "broadcast_countdown.sql", "broadcast_player_video.sql",
  "hole_in_one_future.sql", "low_individual_future.sql", "player_birdies_future.sql", "player_doubles_future.sql", "player_slots_email.sql",
  "player_slots_full_name.sql", "player_slots_password_created.sql", "refund_unsettleable_mm_coin_bets.sql", "season_calendar.sql",
  "session_count_lock.sql", "session_tee_times.sql", "team_winner_future.sql", "total_birdies_future.sql", "tournament_timezone.sql",
  "website_section_settings.sql", "team_winner_auto_pricing.sql", "platform_foundation.sql", "platform_editions.sql",
  "platform_create_tournament.sql", "platform_dashboard.sql", "platform_public_site.sql", "platform_access_requests.sql", "platform_past_editions.sql", "platform_active_editions.sql", "platform_activity.sql",
  "golf_trips.sql", "golf_trip_setup.sql", "golf_trip_flights.sql", "profile_identity.sql", "player_rounds.sql", "golf_trip_invitations.sql", "tournament_player_identity.sql", "platform_next_edition.sql", "profile_read_model.sql", "profile_v1.sql", "legacy_round_import.sql", "historical_import.sql",
];

const IDENT = /^[a-z_][a-z0-9_]*$/;
const PG_STATUS = { "42501": 403, "23505": 409, "23503": 409, "PGRST116": 406 };

// `extensions` (PGlite extensions, e.g. pgcrypto) and `setupSql` (run before the migrations) are only passed by the
// full-trip rehearsal (scripts/test-players/practice.ts), which loads every supabase/*.sql file; the defaults are unchanged.
// `userClaims: true` runs each call as the signed-in user it came from (request.jwt.claim.sub), the way Supabase does, so
// database functions that ask "who is calling?" (auth.uid()) work; the caller's setupSql must define auth.uid() to read it.
export async function startFakeSupabase({ port, root = "supabase", migrations = MIGRATIONS, loadDataDir, onCall, extensions, setupSql, userClaims = false, tableWrites = false, recycleAfterErrors = 0 } = {}) {
  // A restored data directory already holds the roles, schemas and every migration.
  let db = new PGlite({ ...(loadDataDir ? { loadDataDir } : {}), ...(extensions ? { extensions } : {}) });
  if (!loadDataDir) {
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create schema auth; create table auth.users(id uuid primary key, email text, encrypted_password text);
      create function auth.uid() returns uuid language sql as $$select null::uuid$$;
      create schema storage; create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
      create publication supabase_realtime;`);
    if (setupSql) await db.exec(setupSql);
    // Some files were saved with an invisible first character (a "BOM"), which Postgres refuses.
    for (const file of migrations) await db.exec(readFileSync(`${root}/${file}`, "utf8").replace(/^﻿/, ""));
  }

  const tokens = new Map(); // access token -> user
  const unsupported = [];

  /** Adds a login: auth user + profile. Returns { id, token, email }. */
  async function addUser({ name, platformRole = null, approved = false, isHost = false }) {
    const id = randomUUID();
    const email = `${name}@example.test`;
    await db.query("insert into auth.users(id, email) values ($1, $2)", [id, email]);
    await db.query("insert into profiles(id, email, display_name, username, platform_role, is_host) values ($1,$2,$3,$4,$5,$6)", [id, email, name, name, platformRole, isHost]);
    if (approved) await db.query("insert into tournament_creator_access(profile_id, status) values ($1, 'approved')", [id]);
    const token = `test-token-${id}`;
    tokens.set(token, { id, email, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() });
    return { id, token, email };
  }

  /** Rebuilds the token map from auth.users (tokens are always test-token-<id>), e.g. after loading a dump. */
  async function restoreTokens() {
    tokens.clear();
    for (const { id, email } of (await db.query("select id, email from auth.users")).rows) {
      tokens.set(`test-token-${id}`, { id, email, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() });
    }
  }

  /** Runs `work` with the caller's user id set for the database (only when userClaims is on). */
  // One at a time (the practice database is a single connection): say who is calling, then run the call. Not wrapped in
  // a transaction on purpose: a call that fails must not leave the connection stuck for everyone after it.
  let callerQueue = Promise.resolve();
  const asCaller = (req, work) => {
    if (!userClaims) return work(db);
    const sub = tokens.get((req.headers.authorization ?? "").replace(/^Bearer /, ""))?.id ?? "";
    const run = async () => { await db.query("select set_config('request.jwt.claim.sub', $1, false)", [sub]); return work(db); };
    const result = callerQueue.then(run, run);
    callerQueue = result.catch(() => undefined);
    return result;
  };

  const send = (res, status, body, headers = {}) => {
    res.fakeStatus = status;
    res.fakeError = status >= 400 && body && typeof body === "object" ? (body.message ?? body.msg ?? String(status)) : undefined;
    res.writeHead(status, { "Content-Type": "application/json", ...headers });
    res.end(body === undefined ? "" : JSON.stringify(body));
  };
  // The in-memory Postgres loses a little working room every time a call is refused, and after roughly 3,000 refusals
  // every call fails with "stack depth limit exceeded". A long rehearsal gets there, so (only when `recycleAfterErrors`
  // is set) the database is saved and reopened after that many refusals, between requests: same data, fresh engine.
  let refusals = 0, served = 0, inFlight = 0, recycling = false, recycles = 0;
  let gate = Promise.resolve();
  async function recycle() {
    recycling = true;
    let open;
    gate = new Promise((resolve) => { open = resolve; });
    try {
      await new Promise((resolve) => setTimeout(resolve, 0));
      // Calls already being worked on finish first; one that hangs is not waited on for ever.
      for (let waited = 0; inFlight > 0 && waited < 15_000; waited += 20) await new Promise((resolve) => setTimeout(resolve, 20));
      await Promise.race([callerQueue, new Promise((resolve) => setTimeout(resolve, 15_000))]);
      const saved = await db.dumpDataDir();
      await db.close();
      db = new PGlite({ loadDataDir: saved, ...(extensions ? { extensions } : {}) });
      await db.query("select 1");
      refusals = 0; served = 0; recycles++;
    } catch (error) {
      console.error("fake-supabase: recycling the database failed:", error instanceof Error ? error.message : error);
    } finally { recycling = false; open(); }
  }
  const pgError = (res, error) => { refusals++; return pgErrorSend(res, error); };
  const pgErrorSend = (res, error) => send(res, PG_STATUS[error.code] ?? 400, { code: error.code ?? "XX000", message: error.message, details: null, hint: error.hint ?? null });

  function parseValue(raw) {
    const value = decodeURIComponent(raw);
    return value.startsWith('"') && value.endsWith('"') ? value.slice(1, -1) : value;
  }

  function buildFilter(column, expression, params) {
    if (!IDENT.test(column)) throw Object.assign(new Error(`bad column ${column}`), { code: "PGRST100" });
    let negate = false;
    let expr = expression;
    if (expr.startsWith("not.")) { negate = true; expr = expr.slice(4); }
    const dot = expr.indexOf(".");
    const op = expr.slice(0, dot);
    const operand = expr.slice(dot + 1);
    let sql;
    if (op === "is") sql = `"${column}" is ${operand === "null" ? "null" : operand === "true" ? "true" : "false"}`;
    else if (op === "in") {
      const items = operand.replace(/^\(|\)$/g, "").split(",").filter(Boolean).map(parseValue);
      params.push(items);
      sql = `"${column}"::text = any($${params.length}::text[])`;
    } else if (op === "cs") {
      params.push(parseValue(operand));
      sql = `"${column}" @> $${params.length}`;
    } else {
      const ops = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=", like: "like", ilike: "ilike" };
      if (!ops[op]) throw Object.assign(new Error(`unsupported filter ${op}`), { code: "PGRST100" });
      // like/ilike patterns hold a literal %, which parseValue's second decode would reject.
      params.push(op === "like" || op === "ilike" ? operand : parseValue(operand));
      sql = `"${column}" ${ops[op]} $${params.length}`;
    }
    return negate ? `not (${sql})` : sql;
  }

  /** `or=(col.op.value,col.op.value)`: plain filters joined by OR (no nested and/or, no commas inside a value). */
  function orFilter(expression, params) {
    const unsupportedOr = () => Object.assign(new Error(`unsupported or filter ${expression}`), { code: "PGRST100", unsupportedOr: true });
    const inner = expression.match(/^\((.*)\)$/)?.[1];
    // Nested and/or, quoted values (which may hold commas) and anything else fancier answer red.
    if (!inner || /[()"]/.test(inner)) throw unsupportedOr();
    const parts = inner.split(",").map((part) => {
      const dot = part.indexOf(".");
      if (dot < 1) throw unsupportedOr();
      return buildFilter(part.slice(0, dot), part.slice(dot + 1), params);
    });
    return `(${parts.join(" or ")})`;
  }

  const notSupported = () => Object.assign(new Error("unsupported select"), { unsupported: true });

  /**
   * The select list as SQL. Plain columns, "*", and one level of child tables as "child(col, col)" (each child table has a
   * single-column foreign key to this table; it comes back as a JSON array, [] when there are none). Everything else
   * (aliases, !hints, nesting, parent-side embeds) is unsupported and answers red.
   */
  async function selectList(table, select) {
    if (select === "*") return "*";
    const items = [];
    let depth = 0, current = "";
    for (const ch of select) {
      if (ch === "(") depth++;
      if (ch === ")") depth--;
      if (ch === "," && depth === 0) { items.push(current); current = ""; } else current += ch;
    }
    items.push(current);
    const out = [];
    for (const raw of items.map((i) => i.trim()).filter(Boolean)) {
      const embed = raw.match(/^([a-z_][a-z0-9_]*)\(([^()]*)\)$/);
      if (embed) {
        const [, child, inner] = embed;
        const cols = inner.split(",").map((c) => c.trim()).filter(Boolean);
        if (!cols.length || cols.some((c) => !IDENT.test(c))) throw notSupported();
        const fks = (await db.query(
          `select a.attname as col from pg_constraint k join pg_attribute a on a.attrelid = k.conrelid and a.attnum = k.conkey[1]
           where k.contype = 'f' and k.conrelid = $1::regclass and k.confrelid = $2::regclass and array_length(k.conkey, 1) = 1`,
          [`public."${child}"`, `public."${table}"`]).catch(() => ({ rows: [] }))).rows;
        if (fks.length !== 1) throw notSupported();
        const pk = (await db.query(
          `select a.attname as col from pg_constraint k join pg_attribute a on a.attrelid = k.conrelid and a.attnum = k.conkey[1]
           where k.contype = 'p' and k.conrelid = $1::regclass and array_length(k.conkey, 1) = 1`, [`public."${table}"`])).rows;
        if (pk.length !== 1) throw notSupported();
        const pairs = cols.map((c) => `'${c}', c."${c}"`).join(", ");
        out.push(`coalesce((select json_agg(json_build_object(${pairs})) from public."${child}" c where c."${fks[0].col}" = public."${table}"."${pk[0].col}"), '[]'::json) as "${child}"`);
      } else {
        if (!IDENT.test(raw)) throw notSupported();
        out.push(`"${raw}"`);
      }
    }
    return out.join(", ");
  }

  /**
   * Table writes the way the app's server does them (rehearsal only, `tableWrites: true`): insert / upsert (POST, with
   * Prefer: resolution=merge-duplicates or ignore-duplicates and ?on_conflict=), update (PATCH) and delete, with plain
   * filters. Rows come back when the caller asks for them (Prefer: return=representation).
   */
  async function handleTableWrite(req, res, table, url, body) {
    if (!IDENT.test(table)) return send(res, 404, { code: "PGRST205", message: "not found" });
    const prefer = req.headers.prefer ?? "";
    const want = /return=representation/.test(prefer);
    const one = (req.headers.accept ?? "").includes("vnd.pgrst.object");
    const params = [];
    const where = [];
    for (const [key, value] of url.searchParams) {
      if (["select", "on_conflict", "columns", "order", "limit"].includes(key)) continue;
      where.push(key === "or" ? orFilter(value, params) : buildFilter(key, value, params));
    }
    const whereSql = where.length ? ` where ${where.join(" and ")}` : "";
    let sql;
    if (req.method === "DELETE") sql = `delete from public."${table}"${whereSql} returning *`;
    else {
      const parsed = JSON.parse(body || "{}");
      const rows = Array.isArray(parsed) ? parsed : [parsed];
      const cols = [...new Set(rows.flatMap((row) => Object.keys(row)))];
      if (!cols.length || cols.some((c) => !IDENT.test(c))) return send(res, 400, { code: "PGRST102", message: "fake-supabase: nothing to write" });
      params.push(JSON.stringify(req.method === "PATCH" ? rows[0] : rows));
      const json = `$${params.length}::jsonb`;
      if (req.method === "PATCH") {
        sql = `update public."${table}" set ${cols.map((c) => `"${c}" = (select x."${c}" from jsonb_populate_record(null::public."${table}", ${json}) x)`).join(", ")}${whereSql} returning *`;
      } else {
        let conflict = "";
        const mode = /resolution=(merge|ignore)-duplicates/.exec(prefer)?.[1];
        if (mode) {
          let target = (url.searchParams.get("on_conflict") ?? "").split(",").map((c) => c.trim()).filter(Boolean);
          if (!target.length) target = (await db.query(
            `select a.attname as col from pg_constraint k join unnest(k.conkey) with ordinality u(n, i) on true join pg_attribute a on a.attrelid = k.conrelid and a.attnum = u.n
             where k.contype = 'p' and k.conrelid = $1::regclass order by u.i`, [`public."${table}"`])).rows.map((r) => r.col);
          if (!target.length || target.some((c) => !IDENT.test(c))) return send(res, 400, { code: "PGRST100", message: "fake-supabase: no conflict target" });
          const rest = cols.filter((c) => !target.includes(c));
          conflict = ` on conflict (${target.map((c) => `"${c}"`).join(", ")}) ${mode === "merge" && rest.length ? `do update set ${rest.map((c) => `"${c}" = excluded."${c}"`).join(", ")}` : "do nothing"}`;
        }
        const list = cols.map((c) => `"${c}"`).join(", ");
        sql = `insert into public."${table}" (${list}) select ${list} from jsonb_populate_recordset(null::public."${table}", ${json})${conflict} returning *`;
      }
    }
    const result = await asCaller(req, (q) => q.query(sql, params));
    if (!want) return send(res, req.method === "POST" ? 201 : 204, undefined);
    if (one) {
      if (result.rows.length !== 1) return send(res, 406, { code: "PGRST116", message: `JSON object requested, ${result.rows.length} rows returned` });
      return send(res, req.method === "POST" ? 201 : 200, result.rows[0]);
    }
    return send(res, req.method === "POST" ? 201 : 200, result.rows);
  }

  async function handleTable(req, res, table, url, body) {
    if (tableWrites && ["POST", "PATCH", "DELETE"].includes(req.method)) return handleTableWrite(req, res, table, url, body);
    if (req.method !== "GET" && req.method !== "HEAD") {
      unsupported.push(`${req.method} ${table}`); res.fakeUnsupported = `${req.method} ${table}`;
      return send(res, 501, { code: "PGRST501", message: `fake-supabase: ${req.method} on tables isn't supported` });
    }
    const select = url.searchParams.get("select") ?? "*";
    let columns;
    try { columns = await selectList(table, select); }
    catch (error) {
      if (!error.unsupported) throw error;
      unsupported.push(`embedded select on ${table}: ${select}`); res.fakeUnsupported = `embedded select on ${table}: ${select}`;
      return send(res, 400, { code: "PGRST100", message: "fake-supabase: this embedded select isn't supported" });
    }
    const params = [];
    const where = [];
    let order = "";
    let limit = null;
    let offset = null;
    for (const [key, value] of url.searchParams) {
      if (key === "select") continue;
      if (key === "order") {
        order = " order by " + value.split(",").map((part) => {
          const [col, ...mods] = part.split(".");
          if (!IDENT.test(col)) throw new Error(`bad order ${col}`);
          return `"${col}" ${mods.includes("desc") ? "desc" : "asc"}${mods.includes("nullsfirst") ? " nulls first" : mods.includes("nullslast") ? " nulls last" : ""}`;
        }).join(", ");
      } else if (key === "limit") limit = Number(value);
      else if (key === "offset") offset = Number(value);
      else if (key === "or") {
        try { where.push(orFilter(value, params)); }
        catch (error) {
          if (!error.unsupportedOr) throw error;
          unsupported.push(`or filter on ${table}: ${value}`); res.fakeUnsupported = `or filter on ${table}: ${value}`;
          return send(res, 400, { code: "PGRST100", message: "fake-supabase: this or filter isn't supported" });
        }
      }
      else where.push(buildFilter(key, value, params));
    }
    const range = req.headers.range?.match(/^(\d+)-(\d+)$/);
    if (range) { offset = Number(range[1]); limit = Number(range[2]) - Number(range[1]) + 1; }
    const whereSql = where.length ? ` where ${where.join(" and ")}` : "";
    const result = await asCaller(req, (q) => q.query(`select ${columns} from public."${table}"${whereSql}${order}${limit !== null ? ` limit ${limit}` : ""}${offset !== null ? ` offset ${offset}` : ""}`, params));
    const headers = {};
    if (/count=exact/.test(req.headers.prefer ?? "")) {
      const total = (await db.query(`select count(*)::int n from public."${table}"${whereSql}`, params)).rows[0].n;
      headers["Content-Range"] = `${offset ?? 0}-${(offset ?? 0) + result.rows.length - 1}/${total}`;
    }
    if ((req.headers.accept ?? "").includes("vnd.pgrst.object")) {
      if (result.rows.length !== 1) return send(res, 406, { code: "PGRST116", message: `JSON object requested, ${result.rows.length} rows returned` });
      return send(res, 200, result.rows[0], headers);
    }
    return send(res, 200, req.method === "HEAD" ? undefined : result.rows, headers);
  }

  async function handleRpc(req, res, fn, body) {
    if (!IDENT.test(fn)) return send(res, 404, { code: "PGRST202", message: "not found" });
    const args = body ? JSON.parse(body) : {};
    const names = Object.keys(args);
    for (const name of names) if (!IDENT.test(name)) return send(res, 400, { code: "PGRST100", message: `bad arg ${name}` });
    // PostgREST query params (filters/select/order/limit) on an RPC need set-returning handling this fake doesn't do.
    const rpcParams = [...new URL(req.url, "http://x").searchParams.keys()];
    if (rpcParams.length) {
      const what = `rpc ${fn} with query params (${rpcParams.join(", ")})`;
      unsupported.push(what); res.fakeUnsupported = what;
      return send(res, 400, { code: "PGRST100", message: `fake-supabase: ${what} isn't supported` });
    }
    const sigs = (await db.query(
      "select proretset, proargnames, array(select format_type(t, null) from unnest(proargtypes::oid[]) with ordinality u(t, i) order by i) as types from pg_proc where proname = $1 and pronamespace = 'public'::regnamespace", [fn])).rows;
    if (!sigs.length) return send(res, 404, { code: "PGRST202", message: `Could not find the function public.${fn}` });
    // Pick the overload that has every named argument, to learn each parameter's type.
    const sig = sigs.find((row) => names.every((name) => (row.proargnames ?? []).includes(name))) ?? sigs[0];
    if (sig.proretset) {
      const what = `set-returning rpc ${fn}`;
      unsupported.push(what); res.fakeUnsupported = what;
      return send(res, 400, { code: "PGRST100", message: `fake-supabase: ${what} isn't supported` });
    }
    const typeOf = (name) => sig.types[(sig.proargnames ?? []).indexOf(name)] ?? "";
    // Array parameters (uuid[], text[]...) need a Postgres array literal {a,b}; jsonb/json and plain objects take JSON text.
    const arrayLiteral = (items) => "{" + items.map((item) => (item === null ? "NULL" : '"' + String(item).replace(/[\\"]/g, "\\$&") + '"')).join(",") + "}";
    const values = names.map((name) => {
      const value = args[name];
      if (value === null || typeof value !== "object") return value;
      if (Array.isArray(value) && typeOf(name).endsWith("[]")) return arrayLiteral(value);
      return JSON.stringify(value);
    });
    const call = `select public."${fn}"(${names.map((name, i) => `"${name}" => $${i + 1}`).join(", ")}) as result`;
    try {
      const result = await asCaller(req, (q) => q.query(call, values));
      return send(res, 200, result.rows[0]?.result ?? null);
    } catch (error) {
      return pgError(res, error);
    }
  }

  const server = createServer(async (req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", async () => {
      // Counted only while it is really being worked on: a caller that gave up while waiting for a recycle is not.
      let closed = false, counted = false;
      // Refusals inside database functions are not seen here, so a plain count of calls is the second trigger.
      res.on("close", () => {
        closed = true;
        if (!counted) return;
        inFlight--;
        // (The plain count is a wide safety net only: late in a long run the website makes thousands of calls a minute,
        // and recycling on those alone kept the database shut most of the time.)
        if (recycleAfterErrors && (refusals >= recycleAfterErrors || served >= recycleAfterErrors * 100) && !recycling) void recycle();
      });
      await gate; // a recycle in progress finishes first
      if (closed) return;
      counted = true; inFlight++; served++;
      let kind = "unsupported";
      let name = `${req.method} ${req.url}`;
      res.on("finish", () => {
        if (!onCall) return;
        if (res.fakeUnsupported) { kind = "unsupported"; name = res.fakeUnsupported; }
        const ok = kind !== "unsupported" && (res.fakeStatus ?? 200) < 400;
        const token = (req.headers.authorization ?? "").replace(/^Bearer /, "");
        const user = tokens.get(token)?.id;
        try { onCall({ at: new Date().toISOString(), kind, name, ok, ...(user ? { user } : {}), ...(ok ? {} : { error: res.fakeError ?? `HTTP ${res.fakeStatus}` }) }); } catch { /* a bad listener must not break the fake */ }
      });
      try {
        const url = new URL(req.url, `http://localhost:${server.address().port}`);
        if (url.pathname === "/auth/v1/user") {
          kind = "auth"; name = "GET /auth/v1/user";
          const token = (req.headers.authorization ?? "").replace(/^Bearer /, "");
          const user = tokens.get(token);
          return user ? send(res, 200, user) : send(res, 401, { code: 401, msg: "invalid token" });
        }
        // The server's "is this email confirmed?" lookup (rehearsal only: needs the extra auth.users columns from setupSql).
        const adminUser = userClaims && req.method === "GET" && url.pathname.match(/^\/auth\/v1\/admin\/users\/([0-9a-f-]{36})$/);
        if (adminUser) {
          kind = "auth"; name = "GET /auth/v1/admin/users/:id";
          const row = (await db.query("select id, email, email_confirmed_at, confirmed_at, created_at, raw_user_meta_data as user_metadata from auth.users where id = $1", [adminUser[1]])).rows[0];
          return row ? send(res, 200, { ...row, aud: "authenticated", role: "authenticated", app_metadata: {} }) : send(res, 404, { code: 404, msg: "User not found" });
        }
        const rpc = url.pathname.match(/^\/rest\/v1\/rpc\/([^/]+)$/);
        if (rpc) { kind = "rpc"; name = rpc[1]; return await handleRpc(req, res, rpc[1], body); }
        const table = url.pathname.match(/^\/rest\/v1\/([a-z_][a-z0-9_]*)$/);
        if (table) { kind = "table"; name = table[1]; return await handleTable(req, res, table[1], url, body); }
        // The "tell every phone to look again" signal: nobody is listening in a rehearsal, so it is simply accepted.
        if (tableWrites && url.pathname.startsWith("/realtime/v1/api/broadcast")) { kind = "auth"; name = "realtime broadcast"; return send(res, 202, {}); }
        unsupported.push(`${req.method} ${url.pathname}`);
        return send(res, 404, { code: "PGRST404", message: `fake-supabase: ${url.pathname} isn't supported` });
      } catch (error) {
        return pgError(res, error);
      }
    });
  });
  // Keep idle connections open longer than the app's client does, so it never reuses one this side just closed ("fetch failed").
  server.keepAliveTimeout = 120_000;
  // No host: listen on IPv4 and IPv6, since "localhost" may resolve to either.
  await new Promise((resolve) => server.listen(port, resolve));
  const actualPort = server.address().port; // differs from `port` when 0 was passed

  return {
    get db() { return db; },
    /** Runs SQL as the database owner, waiting out a recycle. */
    async run(text, params = []) { await gate; inFlight++; try { return (await db.query(text, params)).rows; } finally { inFlight--; } },
    get recycles() { return recycles; },
    /** How busy it has been since the last recycle (for working out a slow run). */
    get stats() { return { recycles, refusals, served, inFlight }; },
    url: `http://localhost:${actualPort}`,
    dump: () => db.dumpDataDir(),
    restoreTokens,
    addUser,
    /** A login for a user already in auth.users, under a token the caller chose (the rehearsal's app-style tokens). */
    addToken(token, { id, email }) {
      tokens.set(token, { id, email, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() });
    },
    unsupported,
    /** Cookie that makes the app treat the browser as this user. */
    sessionCookie(user) {
      const session = { access_token: user.token, token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "unused", user: tokens.get(user.token) };
      return { name: "sb-localhost-auth-token", value: "base64-" + Buffer.from(JSON.stringify(session)).toString("base64url") };
    },
    close: () => new Promise((resolve) => server.close(() => db.close().then(resolve))),
  };
}
