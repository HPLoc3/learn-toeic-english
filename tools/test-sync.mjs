// test-sync.mjs - kiểm máy chủ /api (functions/api/[[path]].js) và assets/js/sync.js chạy nối với nhau.
// Chạy: node tools/test-sync.mjs  (exit 0 khi đạt). Không gọi mạng: Google và D1 đều là bản giả.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fakeD1, fakeIdToken } from "./fake-d1.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const api = await import(pathToFileURL(join(ROOT, "functions", "api", "[[path]].js")).href);
const ORIGIN = "https://t.test";
let pass = 0, fail = 0;
async function t(name, fn) {
  try { await fn(); pass++; } catch (e) { fail++; console.error("FAIL: " + name + "\n  " + (e.stack || e.message).split("\n").slice(0, 4).join("\n  ")); }
}

/* ---------- máy chủ ---------- */
function makeServer({ configured = true } = {}) {
  const google = { sub: "sub-A", override: {}, status: 200, calls: [] };
  const db = fakeD1();
  const accountByCookie = new Map();
  let nonce = "";
  const env = configured ? {
    DB: db, GOOGLE_CLIENT_ID: "cid.test", GOOGLE_CLIENT_SECRET: "secret-test",
    fetchImpl: async (url, init) => {
      google.calls.push({ url, redirect: init.redirect, body: new URLSearchParams(init.body) });
      return new Response(JSON.stringify({ id_token: fakeIdToken({ iss: "https://accounts.google.com", aud: "cid.test", nonce, exp: Math.floor(Date.now() / 1000) + 600, sub: google.sub, ...google.override }) }), { status: google.status });
    },
  } : {};
  const send = (path, { method = "GET", headers = {}, body } = {}) => api.onRequest({ request: new Request(ORIGIN + path, { method, headers, body }), env });
  async function signIn(sub = google.sub) {
    google.sub = sub;
    const a = await send("/api/auth/login");
    const to = new URL(a.headers.get("Location"));
    nonce = to.searchParams.get("nonce");
    const flow = a.headers.getSetCookie()[0].split(";")[0];
    const b = await send("/api/auth/callback?code=c1&state=" + to.searchParams.get("state"), { headers: { Cookie: flow } });
    const session = b.headers.getSetCookie().find((c) => c.startsWith("__Host-tbs=") && !c.startsWith("__Host-tbs=;"));
    const cookie = session ? session.split(";")[0] : "";
    if (cookie) accountByCookie.set(cookie, db.raw.prepare("SELECT id FROM users WHERE google_sub = ?").get(sub).id);
    return { login: a, to, flow, callback: b, cookie, sessionHeader: session || "" };
  }
  const authed = (cookie) => (path, o = {}) => send(path, { ...o, headers: { Cookie: cookie, Origin: ORIGIN,
    "Content-Type": "application/json", "X-TB-Account": accountByCookie.get(cookie), ...(o.headers || {}) } });
  return { send, signIn, authed, google, db, env, setNonce: (n) => { nonce = n; } };
}
const file = (units) => JSON.stringify({ app: "tungbuoc", format: 1, data: { units } });
const put = (call, baseRev, data) => call("/api/progress", { method: "PUT", body: JSON.stringify({ baseRev, data }) });
const count = (db, table) => db.raw.prepare("SELECT COUNT(*) AS n FROM " + table).get().n;

await t("chưa cấu hình: me báo configured:false, route khác 503", async () => {
  const s = makeServer({ configured: false });
  assert.deepEqual(await (await s.send("/api/me", { method: "POST", headers: { Origin: ORIGIN } })).json(), { configured: false, user: null });
  assert.equal((await s.send("/api/auth/login")).status, 503);
});
await t("login: chỉ xin openid, có state/nonce/PKCE, cookie tạm an toàn", async () => {
  const s = makeServer(), r = await s.signIn();
  assert.equal(r.to.origin + r.to.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  assert.equal(r.to.searchParams.get("scope"), "openid");
  assert.equal(r.to.searchParams.get("redirect_uri"), ORIGIN + "/api/auth/callback");
  assert.equal(r.to.searchParams.get("code_challenge_method"), "S256");
  assert.ok(r.to.searchParams.get("state") && r.to.searchParams.get("nonce"));
  assert.ok(!r.to.search.includes("secret-test"));
  assert.match(r.login.headers.getSetCookie()[0], /^__Host-tbo=.*HttpOnly; Secure; SameSite=Lax$/);
  const sent = s.google.calls[0].body;
  assert.equal(s.google.calls[0].redirect, "error");
  const verifier = r.flow.split(".")[1];
  const { createHash } = await import("node:crypto");
  assert.equal(sent.get("code_verifier"), verifier);
  assert.equal(createHash("sha256").update(verifier).digest("base64url"), r.to.searchParams.get("code_challenge"));
});
await t("callback đúng: tạo phiên; CSDL chỉ giữ hash của token và sub", async () => {
  const s = makeServer(), r = await s.signIn();
  assert.equal(r.callback.status, 302); assert.equal(r.callback.headers.get("Location"), "/?signin=ok");
  assert.match(r.sessionHeader, /HttpOnly; Secure; SameSite=Lax$/);
  const token = r.cookie.split("=")[1];
  const row = s.db.raw.prepare("SELECT token_hash FROM sessions").get();
  assert.notEqual(row.token_hash, token);
  assert.deepEqual(Object.keys(s.db.raw.prepare("SELECT * FROM users").get()).sort(), ["created_at", "google_sub", "id"]);
  const me = await (await s.send("/api/me", { method: "POST", headers: { Cookie: r.cookie, Origin: ORIGIN } })).json();
  assert.ok(me.user.id); assert.ok(!JSON.stringify(me).includes("sub-A"));
});
await t("callback sai state hoặc thiếu cookie tạm: không gọi Google, không tạo phiên", async () => {
  const s = makeServer();
  const a = await s.send("/api/auth/login");
  const flow = a.headers.getSetCookie()[0].split(";")[0];
  for (const o of [{ headers: { Cookie: flow } }, {}]) {
    const r = await s.send("/api/auth/callback?code=c1&state=wrong", o);
    assert.equal(r.headers.get("Location"), "/?signin=error");
  }
  assert.equal(s.google.calls.length, 0); assert.equal(count(s.db, "sessions"), 0);
});
await t("ID token sai aud/iss/nonce/hết hạn hoặc Google lỗi: từ chối", async () => {
  for (const override of [{ aud: "other" }, { iss: "https://evil.test" }, { nonce: "x" }, { exp: 1 }, { sub: "" }]) {
    const s = makeServer(); s.google.override = override;
    const r = await s.signIn();
    assert.equal(r.callback.headers.get("Location"), "/?signin=error", JSON.stringify(override));
    assert.equal(count(s.db, "users"), 0);
  }
  const s = makeServer(); s.google.status = 400;
  assert.equal((await s.signIn()).callback.headers.get("Location"), "/?signin=error");
});
await t("callback lỗi CSDL: quay về trang chủ và chỉ xóa cookie tạm", async () => {
  const s = makeServer();
  s.db.raw.exec("DROP TABLE sessions; DROP TABLE progress; DROP TABLE users");
  const { callback } = await s.signIn();
  assert.equal(callback.status, 302);
  assert.equal(callback.headers.get("Location"), "/?signin=error");
  assert.deepEqual(callback.headers.getSetCookie(), ["__Host-tbo=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax"]);
  assert.equal(await callback.text(), "");
});
await t("progress: cần phiên; token bịa và phiên hết hạn bị từ chối", async () => {
  const s = makeServer();
  const read = (Cookie) => s.send("/api/progress/read", { method: "POST", headers: { Cookie, Origin: ORIGIN } });
  assert.equal((await read("")).status, 401);
  assert.equal((await read("__Host-tbs=" + "a".repeat(43))).status, 401);
  const r = await s.signIn();
  s.db.raw.exec("UPDATE sessions SET expires_at = 1");
  assert.equal((await read(r.cookie)).status, 401);
  assert.equal((await s.send("/api/progress", { headers: { Cookie: r.cookie } })).status, 404, "không còn đường đọc bằng GET");
});
await t("ghi: bắt buộc đúng Origin", async () => {
  const s = makeServer(), r = await s.signIn();
  for (const Origin of ["https://evil.test", "null", ""]) {
    const res = await s.send("/api/progress", { method: "PUT", headers: { Cookie: r.cookie, Origin, "Content-Type": "application/json" }, body: JSON.stringify({ baseRev: 0, data: file({}) }) });
    assert.equal(res.status, 403, Origin);
  }
  assert.equal((await s.send("/api/account", { method: "DELETE", headers: { Cookie: r.cookie } })).status, 403);
  assert.equal(count(s.db, "progress"), 0); assert.equal(count(s.db, "users"), 1);
});
await t("ghi: kiểm phiên bản, trả 409 kèm bản mới nhất, không ghi đè", async () => {
  const s = makeServer(), call = s.authed((await s.signIn()).cookie);
  assert.deepEqual(await (await call("/api/progress/read", { method: "POST", body: "{}" })).json(), { rev: 0, data: null });
  assert.deepEqual(await (await put(call, 0, file({ a: {} }))).json(), { rev: 1 });
  assert.deepEqual(await (await put(call, 1, file({ b: {} }))).json(), { rev: 2 });
  for (const stale of [0, 1, 7]) {
    const res = await put(call, stale, file({ c: {} }));
    assert.equal(res.status, 409);
    const j = await res.json(); assert.equal(j.rev, 2); assert.equal(j.data, file({ b: {} }));
  }
});
await t("ghi: từ chối dữ liệu sai dạng hoặc quá lớn", async () => {
  const s = makeServer(), call = s.authed((await s.signIn()).cookie);
  for (const data of ["x", JSON.stringify({ app: "khac", format: 1, data: { units: {} } }), file(null), file([]), file({ a: "x".repeat(api.MAX_DATA_BYTES) }), 5]) {
    assert.equal((await put(call, 0, data)).status, 400);
  }
  assert.equal((await put(call, -1, file({}))).status, 400);
  assert.equal((await call("/api/progress", { method: "PUT", body: "{", })).status, 400);
  assert.equal((await call("/api/progress", { method: "PUT", body: "{}", headers: { "Content-Type": "text/plain" } })).status, 400);
  assert.equal((await call("/api/progress", { method: "PUT", body: "{\"extra\":\"" + "ờ".repeat(api.MAX_DATA_BYTES) + "\"}" })).status, 400);
});
await t("yêu cầu dở dang không tạo lại tiến độ của tài khoản đã xóa", async () => {
  const s = makeServer(), call = s.authed((await s.signIn()).cookie);
  const prepare = s.db.prepare;
  s.db.prepare = (sql) => {
    if (sql.startsWith("INSERT INTO progress")) s.db.raw.exec("DELETE FROM users");
    return prepare(sql);
  };
  assert.equal((await put(call, 0, file({ c01: {} }))).status, 409);
  assert.equal(count(s.db, "progress"), 0);
});
await t("hai tài khoản tách biệt; xóa tài khoản chỉ xóa dữ liệu của mình", async () => {
  const s = makeServer();
  const a = s.authed((await s.signIn("sub-A")).cookie), b = s.authed((await s.signIn("sub-B")).cookie);
  await put(a, 0, file({ a: {} }));
  assert.deepEqual(await (await b("/api/progress/read", { method: "POST", body: "{}" })).json(), { rev: 0, data: null });
  await put(b, 0, file({ b: {} }));
  assert.equal((await a("/api/account", { method: "DELETE", body: "{}" })).status, 200);
  assert.equal(count(s.db, "users"), 1); assert.equal(count(s.db, "progress"), 1); assert.equal(count(s.db, "sessions"), 1);
  assert.equal((await a("/api/progress/read", { method: "POST", body: "{}" })).status, 401);
  assert.equal((await (await b("/api/progress/read", { method: "POST", body: "{}" })).json()).data, file({ b: {} }));
});
await t("đăng xuất hủy phiên ở máy chủ; phản hồi không được lưu đệm", async () => {
  const s = makeServer(), r = await s.signIn(), call = s.authed(r.cookie);
  const out = await call("/api/auth/logout", { method: "POST", body: "{}" });
  assert.equal(out.status, 200); assert.equal(out.headers.get("Cache-Control"), "no-store");
  assert.match(out.headers.getSetCookie()[0], /^__Host-tbs=; .*Max-Age=0/);
  assert.equal((await call("/api/progress/read", { method: "POST", body: "{}" })).status, 401);
});
await t("lỗi nội bộ trả 500 không kèm chi tiết; đường dẫn lạ 404", async () => {
  const s = makeServer();
  assert.equal((await s.send("/api/nope")).status, 404);
  s.env.DB = { prepare() { throw new Error("bí mật nội bộ"); } };
  const res = await s.send("/api/me", { method: "POST", headers: { Cookie: "__Host-tbs=" + "a".repeat(43), Origin: ORIGIN } });
  assert.equal(res.status, 500); assert.deepEqual(await res.json(), { error: "server_error" });
});

/* ---------- trình duyệt giả: core.js thật + backup.js thật + sync.js thật ---------- */
const SRC = ["core.js", "backup.js", "sync.js"].map((f) => readFileSync(join(ROOT, "assets/js", f), "utf8"));
function device() {
  const store = new Map();
  const localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: (k) => { store.delete(k); } };
  const window = { localStorage, location: { hostname: "t.test", protocol: "https:", search: "" }, addEventListener() {} };
  const ctx = vm.createContext({ window, console, URL, URLSearchParams, setTimeout, clearTimeout });
  vm.runInContext(SRC[0], ctx);
  vm.runInContext(SRC[1], ctx);
  vm.runInContext(SRC[2], ctx);
  return { BS: window.BS, BK: window.BSBackup, S: window.BSSync, localStorage, store, ctx };
}
/* nối engine của một "máy" với máy chủ giả, giữ cookie như trình duyệt */
async function connect(server, dev, sub = "sub-A") {
  const r = await server.signIn(sub);
  const hooks = { before: null, offline: false, log: [], cookie: r.cookie };
  const fetch = async (path, init) => {
    if (hooks.offline) throw new Error("offline");
    if (hooks.before) await hooks.before(path, init);
    hooks.log.push(init.method + " " + path);
    return server.send(path, { method: init.method, headers: { ...init.headers, Cookie: hooks.cookie, Origin: ORIGIN }, body: init.body });
  };
  const engine = dev.S.createEngine({ fetch, BS: dev.BS, BK: dev.BK, storage: dev.localStorage, TextEncoder });
  const uid = (await engine.me()).user.id;
  return { engine, uid, hooks, sync: (choice) => engine.sync(uid, choice) };
}
const answer = (dev, unit, item, ok = 1) => { const u = dev.BS.unit(unit); u.res[item] = ok; u.ans[item] = "A"; dev.BS.save(); };
const has = (dev, unit, item) => !!(dev.BS.state.units[unit] && item in dev.BS.state.units[unit].res);
async function cloud(server) { const row = server.db.raw.prepare("SELECT rev, data FROM progress").get(); return row ? { rev: row.rev, units: JSON.parse(row.data).data.units } : null; }

await t("máy đầu đẩy lên; máy mới (trống) kéo về, giữ giao diện riêng", async () => {
  const s = makeServer(), a = device(), b = device();
  a.BS.setPref("theme", "dark"); answer(a, "l01", "q1"); a.BS.addXP(10);
  const A = await connect(s, a);
  assert.equal((await A.sync()).status, "ok");
  assert.equal((await cloud(s)).rev, 1);
  assert.equal(JSON.parse(s.db.raw.prepare("SELECT data FROM progress").get().data).data.prefs, undefined);
  b.BS.setPref("theme", "light");
  const B = await connect(s, b);
  const r = await B.sync();
  assert.equal(r.status, "ok"); assert.equal(r.applied, true);
  assert.ok(has(b, "l01", "q1")); assert.equal(b.BS.state.xp.total, 10);
  assert.equal(b.BS.pref("theme"), "light");
  assert.equal((await cloud(s)).rev, 1, "máy chỉ kéo về thì không ghi lại");
});
await t("đồng bộ lại khi không đổi gì: không ghi, không áp dụng", async () => {
  const s = makeServer(), a = device(), A = await connect(s, a);
  answer(a, "l01", "q1"); await A.sync();
  a.BS.unit("p2-01"); a.BS.save(); /* chỉ mở bài: mục rỗng */
  A.hooks.log.length = 0;
  const r = await A.sync();
  assert.equal(r.applied, false); assert.deepEqual(A.hooks.log, ["POST /api/progress/read"]);
});
await t("làm lại bài trên một máy: câu đã xóa không sống lại ở máy kia", async () => {
  const s = makeServer(), a = device(), b = device(), A = await connect(s, a), B = await connect(s, b);
  answer(a, "l01", "q1"); answer(a, "l01", "q2"); await A.sync(); await B.sync();
  delete a.BS.unit("l01").res.q1; delete a.BS.unit("l01").ans.q1; a.BS.save();
  await A.sync(); await B.sync();
  assert.ok(!has(b, "l01", "q1")); assert.ok(has(b, "l01", "q2"));
  await A.sync(); assert.ok(!has(a, "l01", "q1"));
});
await t("cả hai máy cùng học khi chưa đồng bộ: gộp, không mất bài của bên nào, XP không cộng dồn", async () => {
  const s = makeServer(), a = device(), b = device(), A = await connect(s, a), B = await connect(s, b);
  answer(a, "l01", "q0"); a.BS.addXP(10); await A.sync(); await B.sync();
  answer(a, "l01", "qa"); a.BS.addXP(5); answer(b, "p5-01", "qb"); b.BS.addXP(20);
  await A.sync(); await B.sync(); await A.sync();
  for (const d of [a, b]) { assert.ok(has(d, "l01", "qa")); assert.ok(has(d, "p5-01", "qb")); assert.equal(d.BS.state.xp.total, 30); }
});
await t("đăng nhập lần đầu khi cả máy và tài khoản đều có dữ liệu: gộp và cất bản cũ để hoàn tác", async () => {
  const s = makeServer(), a = device(), b = device(), A = await connect(s, a), B = await connect(s, b);
  answer(a, "l01", "qa"); await A.sync();
  answer(b, "l02", "qb"); await B.sync();
  assert.ok(has(b, "l01", "qa") && has(b, "l02", "qb"));
  assert.ok(Object.keys((await cloud(s)).units).includes("l02"));
  assert.ok(b.localStorage.getItem(b.BS.KEY + ".bak"));
});
await t("dữ liệu trên máy bị xóa nhưng còn mốc đồng bộ: kéo về, không ghi đè máy chủ bằng bản trống", async () => {
  const s = makeServer(), a = device(), A = await connect(s, a);
  answer(a, "l01", "q1"); await A.sync();
  a.BS.importState({ v: 1, units: {} });
  await A.sync();
  assert.ok(has(a, "l01", "q1")); assert.equal((await cloud(s)).rev, 1);
});
await t("chọn tiến độ tài khoản mới: giữ và đẩy tiến độ chưa liên kết trên máy", async () => {
  const s = makeServer(), a = device(), A = await connect(s, a);
  answer(a, "l01", "q1");
  assert.equal((await A.sync("cloud")).status, "ok");
  assert.ok(has(a, "l01", "q1"));
  assert.equal((await cloud(s)).units.l01.res.q1, 1);
});
await t("chọn tiến độ tài khoản đã liên kết có bản trống: giữ và đẩy tiến độ trên máy", async () => {
  const s = makeServer(), a = device(), A = await connect(s, a);
  answer(a, "l01", "q1"); await A.sync();
  s.db.raw.prepare("UPDATE progress SET rev = 2, data = ?").run(file({}));
  assert.equal((await A.sync("cloud")).status, "ok");
  assert.ok(has(a, "l01", "q1"));
  assert.equal((await cloud(s)).units.l01.res.q1, 1);
  assert.equal((await cloud(s)).rev, 3);
});
await t("tài khoản khác trên cùng máy: hỏi trước, chưa chọn thì không gửi gì", async () => {
  const s = makeServer(), a = device(), A = await connect(s, a, "sub-A");
  answer(a, "l01", "q1"); await A.sync(); await A.engine.logout(A.uid);
  const B = await connect(s, a, "sub-B");
  B.hooks.log.length = 0;
  assert.equal((await B.sync()).status, "ask-account");
  assert.deepEqual(B.hooks.log, ["POST /api/progress/read"]);
  assert.equal(count(s.db, "progress"), 1);
  assert.equal((await B.sync("cloud")).status, "ok");
  assert.ok(!has(a, "l01", "q1"), "chọn dùng tiến độ tài khoản (trống) thì máy được thay");
  assert.equal(count(s.db, "progress"), 1, "không ghi gì lên tài khoản B");
  assert.ok(a.localStorage.getItem(a.BS.KEY + ".bak").includes("q1"), "bản của máy được cất để hoàn tác");
});
await t("tài khoản khác chọn gộp: dữ liệu máy được đưa vào tài khoản mới", async () => {
  const s = makeServer(), a = device(), A = await connect(s, a, "sub-A");
  answer(a, "l01", "q1"); await A.sync(); await A.engine.logout(A.uid);
  const B = await connect(s, a, "sub-B");
  assert.equal((await B.sync("merge")).status, "ok");
  assert.equal(count(s.db, "progress"), 2); assert.equal(B.engine.readMeta().uid, B.uid);
});
await t("tab cũ không đọc, ghi, đăng xuất hoặc xóa tài khoản mới", async () => {
  const s = makeServer(), a = device(), A = await connect(s, a, "sub-A");
  const b = device(), B = await connect(s, b, "sub-B");
  answer(a, "c01", "q1");
  A.hooks.before = (path, init) => {
    if (init.method === "PUT") A.hooks.cookie = B.hooks.cookie;
  };
  assert.equal((await A.sync()).status, "signed-out");
  assert.equal(count(s.db, "progress"), 0);
  assert.equal((await A.sync()).status, "signed-out");
  assert.equal(await A.engine.logout(A.uid), false);
  assert.equal(await A.engine.deleteAccount(A.uid), false);
  assert.equal((await B.engine.me()).user.id, B.uid);
});
await t("máy khác ghi chen giữa lúc đọc và ghi: 409 rồi gộp lại, không mất bài", async () => {
  const s = makeServer(), a = device(), b = device(), A = await connect(s, a), B = await connect(s, b);
  answer(a, "l01", "q0"); await A.sync(); await B.sync();
  answer(a, "l01", "qa"); answer(b, "l01", "qb");
  let once = true;
  A.hooks.before = async (p, init) => { if (once && init.method === "PUT") { once = false; await B.sync(); } };
  assert.equal((await A.sync()).status, "ok");
  const u = (await cloud(s)).units.l01.res;
  assert.ok("qa" in u && "qb" in u && "q0" in u);
});
await t("gộp sang tài khoản khác gặp 409: giữ lựa chọn và bản sao trước khi gộp", async () => {
  const s = makeServer(), a = device(), b = device();
  const A = await connect(s, a, "sub-A");
  answer(a, "c01", "mine"); await A.sync();
  const B = await connect(s, b, "sub-B"), newAccount = await connect(s, a, "sub-B");
  answer(b, "c01", "theirs"); await B.sync();
  let once = true;
  newAccount.hooks.before = async (path, init) => {
    if (!once || init.method !== "PUT") return;
    once = false;
    answer(b, "c01", "latest"); await B.sync();
  };
  assert.equal((await newAccount.sync("merge")).status, "ok");
  for (const item of ["mine", "theirs", "latest"]) assert.ok(has(a, "c01", item));
  const previous = JSON.parse(a.localStorage.getItem(a.BS.KEY + ".bak"));
  assert.deepEqual(Object.keys(previous.data.units.c01.res), ["mine"]);
});
await t("người học trả lời trong lúc đang gửi: câu mới được đẩy ở lần sau", async () => {
  const s = makeServer(), a = device(), A = await connect(s, a);
  answer(a, "l01", "q1");
  A.hooks.before = async (p, init) => { if (init.method === "PUT") answer(a, "l01", "late"); };
  await A.sync(); A.hooks.before = null;
  await A.sync();
  assert.ok("late" in (await cloud(s)).units.l01.res);
});
await t("mất mạng: báo offline, giữ nguyên dữ liệu; có mạng lại thì đẩy", async () => {
  const s = makeServer(), a = device(), A = await connect(s, a);
  answer(a, "l01", "q1"); A.hooks.offline = true;
  assert.equal((await A.sync()).status, "offline"); assert.ok(has(a, "l01", "q1"));
  A.hooks.offline = false;
  assert.equal((await A.sync()).status, "ok"); assert.equal((await cloud(s)).rev, 1);
});
await t("bản trên máy chủ không đọc được: không áp dụng, không ghi đè", async () => {
  const s = makeServer(), a = device(), A = await connect(s, a);
  answer(a, "l01", "q1"); await A.sync();
  s.db.raw.prepare("UPDATE progress SET rev = 9, data = ?").run(file({ l01: { res: { q1: 7 } } }));
  answer(a, "l01", "q2");
  assert.equal((await A.sync()).status, "error-remote");
  assert.equal((await cloud(s)).rev, 9);
});
await t("xóa tài khoản giữ dữ liệu trên máy; xóa máy dùng chung giữ giao diện", async () => {
  const s = makeServer(), a = device(), A = await connect(s, a);
  a.BS.setPref("theme", "dark"); answer(a, "l01", "q1"); await A.sync();
  assert.equal(await A.engine.deleteAccount(A.uid), true);
  assert.equal(count(s.db, "progress"), 0); assert.ok(has(a, "l01", "q1"));
  const C = await connect(s, a, "sub-C");
  assert.equal((await C.sync()).status, "ask-account", "tài khoản đăng nhập sau không tự nhận dữ liệu của người trước");
  assert.equal(A.engine.wipeDevice(), true);
  assert.ok(!has(a, "l01", "q1")); assert.equal(a.BS.pref("theme"), "dark"); assert.equal(a.localStorage.getItem(a.BS.KEY + ".bak"), null);
});
await t("BS.save phát sự kiện bs:save (để đồng bộ theo lịch)", async () => {
  const a = device(), events = [];
  a.ctx.CustomEvent = Event;
  a.ctx.document = { dispatchEvent: (event) => events.push(event.type) };
  assert.equal(a.BS.save(), true);
  assert.deepEqual(events, ["bs:progress", "bs:save"]);
  a.localStorage.setItem = () => { throw new Error("storage unavailable"); };
  events.length = 0;
  assert.equal(a.BS.save(), false);
  assert.deepEqual(events, ["bs:progress"]);
});
await t("sw.js bỏ qua /api/ và precache sync.js, privacy.html", async () => {
  const sw = readFileSync(join(ROOT, "sw.js"), "utf8");
  assert.match(sw, /if \(!inScope\(url\) \|\| isApi\(url\)\) return;/);
  const list = sw.match(/var PRECACHE = \[([\s\S]*?)\];/)[1];
  assert.ok(list.includes('"assets/js/sync.js"') && list.includes('"privacy.html"'));
});

await t("kéo bản mới khi đang mở một bài: đối tượng trang đang giữ không bị tách, câu trả lời sau đó vẫn được lưu", async () => {
  const s = makeServer(), a = device(), b = device(), A = await connect(s, a), B = await connect(s, b);
  answer(a, "l01", "q1"); await A.sync(); await B.sync();
  const held = a.BS.unit("l03"), heldRes = held.res; a.BS.save(); /* mở bài, chưa trả lời */
  answer(b, "l02", "qb"); await B.sync();
  assert.equal((await A.sync()).applied, true);
  assert.equal(a.BS.unit("l03"), held); assert.equal(held.res, heldRes);
  held.res.later = 1; a.BS.save(); await A.sync();
  assert.ok(JSON.parse(a.localStorage.getItem(a.BS.KEY)).units.l03.res.later);
  assert.ok("later" in (await cloud(s)).units.l03.res);
});
await t("kéo định kỳ không chiếm ô khôi phục", async () => {
  const s = makeServer(), a = device(), b = device(), A = await connect(s, a), B = await connect(s, b);
  answer(a, "l01", "q1"); await A.sync(); await B.sync();
  b.localStorage.removeItem(b.BS.KEY + ".bak");
  answer(a, "l01", "q2"); await A.sync(); await B.sync();
  assert.ok(has(b, "l01", "q2")); assert.equal(b.localStorage.getItem(b.BS.KEY + ".bak"), null);
});
await t("tab khác ghi bản chưa có bài đang mở: đối tượng bài không bị tách khi đọc lại", async () => {
  const a = device(), held = a.BS.unit("l03");
  a.localStorage.setItem(a.BS.KEY, JSON.stringify({ v: 1, units: { l01: { res: { q1: 1 } } } }));
  assert.equal(a.BS.reload(true), true);
  assert.equal(a.BS.unit("l03"), held);
  held.res.later = 1; a.BS.save();
  assert.ok(JSON.parse(a.localStorage.getItem(a.BS.KEY)).units.l03.res.later);
});
await t("máy chủ lùi phiên bản (khôi phục CSDL): gộp, không kéo mất dữ liệu và không kẹt mãi", async () => {
  const s = makeServer(), a = device(), A = await connect(s, a);
  answer(a, "l01", "q1"); await A.sync();
  const meta = A.engine.readMeta();
  a.localStorage.setItem(a.BS.KEY + ".sync", JSON.stringify({ ...meta, rev: meta.rev + 5 }));
  answer(a, "l01", "q2");
  assert.equal((await A.sync()).status, "ok"); assert.ok(has(a, "l01", "q1") && has(a, "l01", "q2"));
  assert.ok("q2" in (await cloud(s)).units.l01.res);
  assert.equal(A.engine.readMeta().rev, (await cloud(s)).rev);
});
await t("quá 1 MB tính theo byte: báo quá lớn, không gửi", async () => {
  const s = makeServer(), a = device(), A = await connect(s, a);
  const u = a.BS.unit("l01"); for (let i = 0; i < 800; i++) u.ans["x" + i] = "ờ".repeat(500); a.BS.save();
  A.hooks.log.length = 0;
  assert.equal((await A.sync()).status, "too-large"); assert.ok(!A.hooks.log.includes("PUT /api/progress"));
});
await t("mỗi tài khoản giữ tối đa 10 phiên", async () => {
  const s = makeServer(); for (let i = 0; i < 13; i++) await s.signIn("sub-A");
  assert.equal(count(s.db, "sessions"), 10);
});
await t("sw.js không chép sang, và xóa, mục /api/ mà bản cũ lỡ lưu", async () => {
  const sw = readFileSync(join(ROOT, "sw.js"), "utf8");
  const helpers = sw.slice(sw.indexOf("function scopeUrl"), sw.indexOf("function header("));
  const src = helpers + sw.slice(sw.indexOf("async function purgeOld"), sw.indexOf("async function notFoundPage"));
  const stores = new Map([["tb-39", new Map([["https://t.test/api/progress", "p"], ["https://t.test/data/x.js", "d"]])], ["tb-40", new Map([["https://t.test/api/me", "m"]])]]);
  const caches = { keys: async () => [...stores.keys()], delete: async (k) => stores.delete(k),
    open: async (n) => { const m = stores.get(n); return { keys: async () => [...m.keys()], match: async (k) => m.get(k), put: async (k, v) => { m.set(k, v); }, delete: async (k) => m.delete(k) }; } };
  await vm.runInNewContext(src + "; purgeOld()", { caches, self: { registration: { scope: ORIGIN + "/" } }, PREFIX: "tb-", CACHE: "tb-40", URL });
  assert.deepEqual([...stores.keys()], ["tb-40"]); assert.deepEqual([...stores.get("tb-40").keys()], ["https://t.test/data/x.js"]);
});

console.log(`test-sync: ${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
