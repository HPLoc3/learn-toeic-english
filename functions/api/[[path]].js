/* Cloudflare Pages Function cho /api/*: đăng nhập Google và đồng bộ tiến độ.
 * Cần: binding D1 tên DB (lược đồ db/schema.sql), biến GOOGLE_CLIENT_ID, secret GOOGLE_CLIENT_SECRET.
 * Thiếu một trong ba: /api/me trả configured:false và trang chạy như khi không có đăng nhập.
 * Chỉ xin scope "openid": không nhận email hay tên. Chỉ lưu mã tài khoản Google (sub) và tiến độ học.
 * Mã đăng nhập đi theo luồng authorization code + PKCE, trao đổi hoàn toàn ở máy chủ. */

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SESSION_COOKIE = "__Host-tbs";
const FLOW_COOKIE = "__Host-tbo";
const SESSION_DAYS = 90;
const FLOW_SECONDS = 600;
const MAX_SESSIONS = 10;
export const MAX_DATA_BYTES = 1048576; // cùng giới hạn với tệp sao lưu (assets/js/backup.js)

const BASE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
};

function json(status, body, cookies) {
  const h = new Headers(BASE_HEADERS);
  h.set("Content-Type", "application/json; charset=utf-8");
  for (const c of cookies || []) h.append("Set-Cookie", c);
  return new Response(JSON.stringify(body), { status, headers: h });
}

function redirect(location, cookies) {
  const h = new Headers(BASE_HEADERS);
  h.set("Location", location);
  for (const c of cookies || []) h.append("Set-Cookie", c);
  return new Response(null, { status: 302, headers: h });
}

const cookie = (name, value, maxAge) => `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;

function readCookie(request, name) {
  for (const part of (request.headers.get("Cookie") || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const randomToken = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const sha256 = async (text) => b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))));
const nowSeconds = () => Math.floor(Date.now() / 1000);

const configured = (env) => !!(env && env.DB && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

/* Request ghi dữ liệu phải đến từ chính trang này (chống CSRF, thêm vào SameSite=Lax). */
function sameOrigin(request, url) {
  return request.headers.get("Origin") === url.origin;
}

async function currentUser(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  return await env.DB.prepare("SELECT users.id AS id FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ?1 AND sessions.expires_at > ?2")
    .bind(await sha256(token), nowSeconds()).first();
}

/* ---------- đăng nhập ---------- */
async function login(env, url) {
  const state = randomToken(), verifier = randomToken(), nonce = randomToken();
  const q = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: url.origin + "/api/auth/callback",
    response_type: "code",
    scope: "openid",
    state,
    nonce,
    code_challenge: await sha256(verifier),
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return redirect(AUTH_URL + "?" + q.toString(), [cookie(FLOW_COOKIE, `${state}.${verifier}.${nonce}`, FLOW_SECONDS)]);
}

/* ID token nhận thẳng từ token endpoint của Google qua TLS (OIDC Core 3.1.3.7): kiểm iss, aud, exp, nonce. */
export function readIdToken(idToken, clientId, nonce, now) {
  try {
    const payload = String(idToken).split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const c = JSON.parse(atob(payload + "=".repeat((4 - (payload.length % 4)) % 4)));
    if (c.iss !== "https://accounts.google.com" && c.iss !== "accounts.google.com") return null;
    if (c.aud !== clientId || c.nonce !== nonce) return null;
    if (typeof c.exp !== "number" || c.exp <= now) return null;
    if (typeof c.sub !== "string" || !c.sub || c.sub.length > 255) return null;
    return c.sub;
  } catch {
    return null;
  }
}

async function callback(request, env, url) {
  const clearFlow = cookie(FLOW_COOKIE, "", 0);
  const failed = () => redirect("/?signin=error", [clearFlow]);
  const [state, verifier, nonce] = readCookie(request, FLOW_COOKIE).split(".");
  const code = url.searchParams.get("code");
  if (!state || !verifier || !nonce || !code || url.searchParams.get("state") !== state) return failed();

  const doFetch = typeof env.fetchImpl === "function" ? env.fetchImpl : fetch; // fetchImpl chỉ dùng trong test (dashboard chỉ đặt được chuỗi)
  try {
    const res = await doFetch(TOKEN_URL, {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: url.origin + "/api/auth/callback",
        code_verifier: verifier,
      }).toString(),
    });
    if (!res.ok) return failed();
    const sub = readIdToken((await res.json()).id_token, env.GOOGLE_CLIENT_ID, nonce, nowSeconds());
    if (!sub) return failed();

    const now = nowSeconds();
    await env.DB.prepare("INSERT INTO users (id, google_sub, created_at) VALUES (?1, ?2, ?3) ON CONFLICT (google_sub) DO NOTHING").bind(randomToken(16), sub, now).run();
    const user = await env.DB.prepare("SELECT id FROM users WHERE google_sub = ?1").bind(sub).first();
    const old = readCookie(request, SESSION_COOKIE);
    if (/^[A-Za-z0-9_-]{43}$/.test(old)) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?1").bind(await sha256(old)).run();
    const token = randomToken();
    await env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?1").bind(now).run();
    await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?1, ?2, ?3)").bind(await sha256(token), user.id, now + SESSION_DAYS * 86400).run();
    /* giữ tối đa MAX_SESSIONS phiên mới nhất cho mỗi tài khoản */
    await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?1 AND token_hash NOT IN (SELECT token_hash FROM sessions WHERE user_id = ?1 ORDER BY expires_at DESC, rowid DESC LIMIT ?2)").bind(user.id, MAX_SESSIONS).run();
    return redirect("/?signin=ok", [clearFlow, cookie(SESSION_COOKIE, token, SESSION_DAYS * 86400)]);
  } catch {
    return failed();
  }
}

/* ---------- tiến độ ---------- */
async function readProgress(env, userId) {
  const row = await env.DB.prepare("SELECT rev, data FROM progress WHERE user_id = ?1").bind(userId).first();
  return row ? { rev: row.rev, data: row.data } : { rev: 0, data: null };
}

/* Máy chủ chỉ kiểm vỏ tệp và kích thước; trình duyệt kiểm kỹ từng trường bằng BSBackup.parse khi đọc về. */
function validData(data) {
  if (typeof data !== "string" || new TextEncoder().encode(data).length > MAX_DATA_BYTES) return false;
  try {
    const o = JSON.parse(data);
    const object = (value) => !!value && typeof value === "object" && !Array.isArray(value);
    return object(o) && o.app === "tungbuoc" && o.format === 1 && object(o.data) && object(o.data.units);
  } catch {
    return false;
  }
}

async function readBody(request) {
  const type = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (type !== "application/json" || !request.body) return null;
  // thân request gồm chuỗi JSON lồng trong JSON nên dài hơn dữ liệu (ký tự thoát)
  const limit = MAX_DATA_BYTES * 2 + 128;
  if (Number(request.headers.get("Content-Length") || 0) > limit) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  try {
    let bytes = 0, text = "";
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      bytes += chunk.value.byteLength;
      if (bytes > limit) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    await reader.cancel().catch(() => {});
    return null;
  } finally {
    reader.releaseLock();
  }
}

/* Ghi có kiểm phiên bản: chỉ ghi khi baseRev đúng bằng phiên bản đang lưu, mỗi lần ghi là một câu SQL nguyên tử. */
async function writeProgress(request, env, userId) {
  const body = await readBody(request);
  if (!body || !Number.isSafeInteger(body.baseRev) || body.baseRev < 0 || !validData(body.data)) return json(400, { error: "bad_request" });
  const now = nowSeconds();
  const stmt = body.baseRev === 0
    ? env.DB.prepare("INSERT INTO progress (user_id, rev, data, updated_at) SELECT id, 1, ?2, ?3 FROM users WHERE id = ?1 ON CONFLICT (user_id) DO NOTHING").bind(userId, body.data, now)
    : env.DB.prepare("UPDATE progress SET rev = rev + 1, data = ?2, updated_at = ?3 WHERE user_id = ?1 AND rev = ?4").bind(userId, body.data, now, body.baseRev);
  const result = await stmt.run();
  if (!result.meta || result.meta.changes !== 1) return json(409, { error: "conflict", ...(await readProgress(env, userId)) });
  return json(200, { rev: body.baseRev + 1 });
}

/* ---------- định tuyến ---------- */
export async function handle(request, env) {
  const url = new URL(request.url);
  const route = request.method + " " + url.pathname.replace(/\/+$/, "");

  /* đọc bằng POST: service worker (kể cả bản cũ còn đang chạy) không bao giờ lưu đệm request khác GET */
  if (route === "POST /api/me") {
    if (!sameOrigin(request, url)) return json(403, { error: "bad_origin" });
    if (!configured(env)) return json(200, { configured: false, user: null });
    const user = await currentUser(request, env);
    return json(200, { configured: true, user: user ? { id: user.id } : null });
  }
  if (!configured(env)) return json(503, { error: "not_configured" });
  if (route === "GET /api/auth/login") return login(env, url);
  if (route === "GET /api/auth/callback") return callback(request, env, url);

  if (request.method !== "GET" && !sameOrigin(request, url)) return json(403, { error: "bad_origin" });

  const logout = route === "POST /api/auth/logout";
  const known = ["POST /api/progress/read", "PUT /api/progress", "DELETE /api/account"];
  if (!logout && !known.includes(route)) return json(404, { error: "not_found" });
  const user = await currentUser(request, env);
  /* Cookie dùng chung giữa các tab. Tab cũ phải gửi mã tài khoản nó đang hiển thị. */
  if (user && request.headers.get("X-TB-Account") !== user.id) return json(401, { error: "account_changed" });
  if (logout) {
    const token = readCookie(request, SESSION_COOKIE);
    if (user) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?1").bind(await sha256(token)).run();
    return json(200, { ok: true }, [cookie(SESSION_COOKIE, "", 0)]);
  }
  if (!user) return json(401, { error: "signed_out" });

  if (route === "POST /api/progress/read") return json(200, await readProgress(env, user.id));
  if (route === "PUT /api/progress") return writeProgress(request, env, user.id);

  // DELETE /api/account: xóa tiến độ, mọi phiên đăng nhập và bản ghi tài khoản trong một giao dịch
  await env.DB.batch([
    env.DB.prepare("DELETE FROM progress WHERE user_id = ?1").bind(user.id),
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?1").bind(user.id),
    env.DB.prepare("DELETE FROM users WHERE id = ?1").bind(user.id),
  ]);
  return json(200, { ok: true }, [cookie(SESSION_COOKIE, "", 0)]);
}

export async function onRequest(context) {
  try {
    return await handle(context.request, context.env);
  } catch {
    return json(500, { error: "server_error" }); // không trả chi tiết lỗi ra ngoài
  }
}
