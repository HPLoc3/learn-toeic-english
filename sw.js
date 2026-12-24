/* sw.js - service worker của Tiếng Anh Mỗi Ngày.
 * Chỉ lưu file của chính trang này vào bộ nhớ đệm của trình duyệt để học được khi không có mạng.
 * Không gửi dữ liệu đi đâu, không đụng request khác nguồn hay /api/, không đụng localStorage.
 * Mỗi lần deploy có file precache đổi: sửa VERSION rồi chạy `node tools/check-sw.mjs --write`.
 */
// content-hash: 82@68b0d8bb341d6496
"use strict";

var VERSION = "82";
var PREFIX = "tb-";
var CACHE = PREFIX + VERSION;
var NAV_TIMEOUT = 3000;

/* Danh sách precache (đường dẫn tương đối so với thư mục gốc của site). tools/check-sw.mjs so khớp với đĩa. */
/* Gồm khung trang và mọi unit available:true trong data/catalog.js (data, game, data/<id>-anim.js khi anim:true, hình). check-sw.mjs sinh/kiểm theo catalog. */
var PRECACHE = [
  "404.html",
  "assets/css/backup.css",
  "assets/css/chat.css",
  "assets/css/coach.css",
  "assets/css/game.css",
  "assets/css/home-extra.css",
  "assets/css/hud.css",
  "assets/css/lab-build.css",
  "assets/css/lab-teach.css",
  "assets/css/lab-trap.css",
  "assets/css/lab.css",
  "assets/css/learn.css",
  "assets/css/mascot.css",
  "assets/css/nav.css",
  "assets/css/pwa.css",
  "assets/css/review.css",
  "assets/css/site.css",
  "assets/css/theme-cam.css",
  "assets/fonts/BeVietnamPro-400.woff2",
  "assets/fonts/BeVietnamPro-500.woff2",
  "assets/fonts/BeVietnamPro-700.woff2",
  "assets/fonts/Lora-var.woff2",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-512.png",
  "assets/icons/icon.svg",
  "assets/img/talk/bg-market.webp",
  "assets/img/talk/bg-bedroom.webp",
  "assets/img/talk/bg-hallway.webp",
  "assets/img/talk/bg-backdoor.webp",
  "assets/img/talk/bg-gym.webp",
  "assets/img/talk/bg-meetingroom.webp",
  "assets/img/talk/bg-beach.webp",
  "assets/img/talk/bg-breakroom.webp",
  "assets/img/talk/bg-cafe.webp",
  "assets/img/talk/bg-corner.webp",
  "assets/img/talk/bg-kitchen.webp",
  "assets/img/talk/bg-livingroom.webp",
  "assets/img/talk/bg-lobby.webp",
  "assets/img/talk/bg-office.webp",
  "assets/img/talk/bg-park.webp",
  "assets/img/talk/bg-shop.webp",
  "assets/img/talk/bg-street.webp",
  "assets/img/talk/bg-terrace.webp",
  "assets/img/talk/fx-air.svg",
  "assets/img/talk/hanh-v2-ask.webp",
  "assets/img/talk/hanh-v2-blink.webp",
  "assets/img/talk/hanh-v2-dressy.webp",
  "assets/img/talk/hanh-v2-happy.webp",
  "assets/img/talk/hanh-v2-m0.webp",
  "assets/img/talk/hanh-v2-m1.webp",
  "assets/img/talk/hanh-v2-m2.webp",
  "assets/img/talk/hanh-v2-thanks.webp",
  "assets/img/talk/hanh-v2-wow.webp",
  "assets/img/talk/hanh-v2.webp",
  "assets/img/talk/mai-v2-ask.webp",
  "assets/img/talk/mai-v2-blink.webp",
  "assets/img/talk/mai-v2-casual.webp",
  "assets/img/talk/mai-v2-casual-walk.webp",
  "assets/img/talk/mai-v2-happy.webp",
  "assets/img/talk/mai-v2-home.webp",
  "assets/img/talk/mai-v2-home-walk.webp",
  "assets/img/talk/mai-v2-walk.webp",
  "assets/img/talk/mai-v2-m0.webp",
  "assets/img/talk/mai-v2-m1.webp",
  "assets/img/talk/mai-v2-m2.webp",
  "assets/img/talk/mai-v2-thanks.webp",
  "assets/img/talk/mai-v2-wow.webp",
  "assets/img/talk/mai-v2.webp",
  "assets/img/talk/nam-v2-ask.webp",
  "assets/img/talk/nam-v2-blink.webp",
  "assets/img/talk/nam-v2-casual.webp",
  "assets/img/talk/nam-v2-casual-walk.webp",
  "assets/img/talk/nam-v2-happy.webp",
  "assets/img/talk/nam-v2-walk.webp",
  "assets/img/talk/nam-v2-m0.webp",
  "assets/img/talk/nam-v2-m1.webp",
  "assets/img/talk/nam-v2-m2.webp",
  "assets/img/talk/nam-v2-smart.webp",
  "assets/img/talk/nam-v2-smart-walk.webp",
  "assets/img/talk/nam-v2-thanks.webp",
  "assets/img/talk/nam-v2-wow.webp",
  "assets/img/talk/nam-v2.webp",
  "assets/js/anim-cast.js",
  "assets/js/anim-engine.js",
  "assets/js/anim-rig.js",
  "assets/js/anim-scenes.js",
  "assets/js/anim-talk.js",
  "assets/js/backup.js",
  "assets/js/chat.js",
  "assets/js/coach.js",
  "assets/js/conv.js",
  "assets/js/core.js",
  "assets/js/flashcards.js",
  "assets/js/fx.js",
  "assets/js/game.js",
  "assets/js/home.js",
  "assets/js/skills.js",
  "assets/js/lab-build.js",
  "assets/js/lab-teach.js",
  "assets/js/lab-trap.js",
  "assets/js/lab.js",
  "assets/js/lesson.js",
  "assets/js/loader.js",
  "assets/js/mascot.js",
  "assets/js/pwa.js",
  "assets/js/qr.js",
  "assets/js/quiz.js",
  "assets/js/read.js",
  "assets/js/review.js",
  "assets/js/scene-fx.js",
  "assets/js/speak.js",
  "assets/js/write.js",
  "assets/js/roleplay.js",
  "assets/js/reading.js",
  "data/c01-read.js",
  "data/c02-read.js",
  "data/c03-read.js",
  "data/c04-read.js",
  "data/c05-read.js",
  "data/c06-read.js",
  "data/c07-read.js",
  "data/c08-read.js",
  "data/c09-read.js",
  "data/c10-read.js",
  "data/c11-read.js",
  "data/c12-read.js",
  "data/c13-read.js",
  "data/c14-read.js",
  "data/c15-read.js",
  "data/c16-read.js",
  "data/c17-read.js",
  "data/c18-read.js",
  "assets/js/srs.js",
  "assets/js/sync.js",
  "data/c01-anim.js",
  "data/c01.js",
  "data/c02-anim.js",
  "data/c02.js",
  "data/c03-anim.js",
  "data/c03.js",
  "data/c04-anim.js",
  "data/c04.js",
  "data/c05-anim.js",
  "data/c05.js",
  "data/c06-anim.js",
  "data/c06.js",
  "data/c07-anim.js",
  "data/c07.js",
  "data/c08-anim.js",
  "data/c08.js",
  "data/c09-anim.js",
  "data/c09.js",
  "data/c10-anim.js",
  "data/c10.js",
  "data/c11-anim.js",
  "data/c11.js",
  "data/c12-anim.js",
  "data/c12.js",
  "data/c13-anim.js",
  "data/c13.js",
  "data/c14-anim.js",
  "data/c14.js",
  "data/c15-anim.js",
  "data/c15.js",
  "data/c16-anim.js",
  "data/c16.js",
  "data/c17-anim.js",
  "data/c17.js",
  "data/c18-anim.js",
  "data/c18.js",
  "data/catalog.js",
  "favicon.ico",
  "index.html",
  "manifest.webmanifest",
  "privacy.html",
  "review.html",
  "unit.html"
];

/* Tên trang chuẩn: mọi cách gọi (/, /unit, /unit.html?u=l01 ...) quy về một khóa. */
var PAGES = {
  "": "index.html",
  "index": "index.html",
  "index.html": "index.html",
  "unit": "unit.html",
  "unit.html": "unit.html",
  "review": "review.html",
  "review.html": "review.html",
  "privacy": "privacy.html",
  "privacy.html": "privacy.html",
  "404.html": "404.html"
};

function scopeUrl() {
  try { return new URL(self.registration.scope); } catch (e) { return new URL(self.location.href); }
}
function scopePath() {
  var p = scopeUrl().pathname;
  return p.charAt(p.length - 1) === "/" ? p : p.replace(/[^\/]*$/, "");
}
function abs(rel) { return new URL(rel, scopeUrl().origin + scopePath()).href; }

/* Trả về tên trang chuẩn (index.html ...) hoặc null nếu không phải trang đã biết. Bỏ query/hash. */
function pageName(url) {
  var base = scopePath();
  var p = url.pathname;
  if (p.indexOf(base) !== 0) return null;
  var rest = p.slice(base.length);
  return Object.prototype.hasOwnProperty.call(PAGES, rest) ? PAGES[rest] : null;
}

function inScope(url) {
  return url.origin === scopeUrl().origin && url.pathname.indexOf(scopePath()) === 0;
}

function isApi(url) {
  return /^api(?:\/|$)/.test(url.pathname.slice(scopePath().length));
}

function header(res, name) {
  try { return (res.headers.get(name) || "").toLowerCase(); } catch (e) { return ""; }
}
function isHtml(res) { return header(res, "content-type").indexOf("text/html") >= 0; }

/* Response đã qua redirect không được dùng để trả lời navigation: dựng lại bản "sạch". */
async function clean(res) {
  if (!res.redirected) return res;
  var body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: new Headers(res.headers) });
}

function delay(ms) {
  return new Promise(function (resolve) { setTimeout(function () { resolve(undefined); }, ms); });
}

async function precacheAll() {
  var jobs = PRECACHE.map(async function (rel) {
    var res = await fetch(abs(rel), { cache: "reload" });
    if (!(res.ok && res.type === "basic")) throw new Error("precache: " + rel + " -> " + res.status + " " + res.type);
    return [abs(rel), await clean(res)];
  });
  var all = await Promise.all(jobs); /* một file hỏng thì cả lượt cài hủy, chưa ghi gì */
  var cache = await caches.open(CACHE);
  for (var i = 0; i < all.length; i++) await cache.put(all[i][0], all[i][1]);
}

async function purgeOld() {
  var keys = await caches.keys();
  var old = keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; });
  if (old.length) {
    /* chép mục lưu lúc chạy (dữ liệu unit mới mở, ...) sang cache mới trước khi xóa; mục có sẵn ở cache mới được giữ */
    try {
      var cur = await caches.open(CACHE);
      for (var i = 0; i < old.length; i++) {
        var oc = await caches.open(old[i]);
        var reqs = await oc.keys();
        for (var j = 0; j < reqs.length; j++) {
          var rurl = typeof reqs[j] === "string" ? reqs[j] : reqs[j].url;
          if (isApi(new URL(rurl)) || await cur.match(rurl)) continue;
          /* ảnh HD (img-hd/) không chép sang bản mới: có thể là ảnh tạm của bản cũ; ngoại tuyến đã có ảnh 800w precache */
          if (/\/assets\/img-hd\//.test(rurl)) continue;
          var r = await oc.match(rurl);
          if (r) await cur.put(rurl, r);
        }
      }
    } catch (e) { /* không chép được thì vẫn dọn cache cũ */ }
  }
  await Promise.all(old.map(function (k) { return caches.delete(k); }));
  try {
    var own = await caches.open(CACHE);
    var kept = await own.keys();
    for (var n = 0; n < kept.length; n++) {
      var req = kept[n];
      if (isApi(new URL(typeof req === "string" ? req : req.url))) await own.delete(req);
    }
  } catch (e) { /* không đọc được cache thì vẫn kích hoạt bản mới */ }
  if (self.clients && self.clients.claim) await self.clients.claim();
}

async function notFoundPage(cache) {
  var nf = await cache.match(abs("404.html"));
  if (nf) {
    var body = await nf.blob();
    return new Response(body, { status: 404, statusText: "Not Found", headers: new Headers(nf.headers) });
  }
  return new Response("Không có mạng và trang này chưa được lưu.", {
    status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" }
  });
}

function storable(res) {
  return res.status === 200 && res.type === "basic" && !isHtml(res);
}

async function remember(cache, key, res, copy) {
  try {
    if (key && res.status === 200 && res.type === "basic" && isHtml(res)) {
      await cache.put(abs(key), await clean(copy || res));
    }
  } catch (e) { /* bỏ qua */ }
}

async function navigate(event) {
  var req = event.request;
  var url = new URL(req.url);
  var key = pageName(url);
  var cache = await caches.open(CACHE);
  var netP = fetch(req).then(function (r) { return r; }, function () { return null; });
  var res = await Promise.race([netP, delay(NAV_TIMEOUT)]);
  if (res === undefined) { /* quá 3 giây: dùng bản đã lưu nếu có, mạng vẫn chạy ngầm để cập nhật */
    var quick = key ? await cache.match(abs(key)) : null;
    if (quick) {
      event.waitUntil(netP.then(function (r) { return r ? remember(cache, key, r) : null; }));
      return quick;
    }
    res = await netP;
  }
  if (res) {
    if (res.type === "opaqueredirect") return res; /* trình duyệt tự theo redirect (vd Pages 308) */
    if (res.status === 404) return res; /* trả nguyên, không lưu */
    if (res.ok) {
      event.waitUntil(remember(cache, key, res, res.clone()));
      return res;
    }
    var fallback = key ? await cache.match(abs(key)) : null;
    return fallback || res;
  }
  /* ngoại tuyến */
  var cached = await cache.match(key ? abs(key) : req.url);
  return cached || notFoundPage(cache);
}

/* Ảnh/icon: stale-while-revalidate (ít đổi, không gây lệch phiên bản). */
async function assetSwr(event) {
  var req = event.request;
  var cache = await caches.open(CACHE);
  var cached = await cache.match(req.url);
  var update = fetch(req).then(async function (res) {
    if (storable(res)) {
      try { await cache.put(req.url, res.clone()); } catch (e) { /* bỏ qua */ }
    }
    return res;
  });
  if (cached) {
    event.waitUntil(update.catch(function () { return null; }));
    return cached;
  }
  return update;
}

/* CSS/JS/data: network-first (timeout 3 giây) rồi rơi về cache, để HTML mới không bao giờ chạy với JS/catalog cũ. */
async function assetNet(event) {
  var req = event.request;
  var cache = await caches.open(CACHE);
  function save(r) {
    if (!r || !storable(r)) return null;
    return cache.put(req.url, r.clone()).catch(function () { return null; });
  }
  var netP = fetch(req).then(function (r) { return r; }, function () { return null; });
  var res = await Promise.race([netP, delay(NAV_TIMEOUT)]);
  if (res === undefined) {
    var quick = await cache.match(req.url);
    if (quick) {
      event.waitUntil(netP.then(save));
      return quick;
    }
    res = await netP;
  }
  if (res) {
    if (res.ok || res.status === 404) {
      event.waitUntil(Promise.resolve(save(res)));
      return res;
    }
    return (await cache.match(req.url)) || res;
  }
  return (await cache.match(req.url)) || Response.error();
}

var STATIC_EXT = /\.(svg|png|ico|jpg|jpeg|webp|gif|woff2?)$/i;

self.addEventListener("install", function (event) {
  event.waitUntil(precacheAll()); /* không skipWaiting: chờ người học bấm "Tải lại" */
});

self.addEventListener("activate", function (event) {
  event.waitUntil(purgeOld());
});

self.addEventListener("message", function (event) {
  if (event.data === "SKIP_WAITING" || (event.data && event.data.type === "SKIP_WAITING")) self.skipWaiting();
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (!inScope(url) || isApi(url)) return; /* API, khác nguồn hoặc ngoài phạm vi: để trình duyệt tự xử lý */
  if (req.headers && req.headers.has && req.headers.has("range")) return;
  var job = req.mode === "navigate" ? navigate(event) : (STATIC_EXT.test(url.pathname) ? assetSwr(event) : assetNet(event));
  /* lỗi bộ nhớ đệm (caches.open/match ném lỗi): rơi về mạng thay vì làm hỏng trang */
  event.respondWith(job.catch(function () { return fetch(req); }));
});
