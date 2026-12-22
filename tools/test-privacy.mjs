import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const facts = [
  "Tiến độ học lưu trong trình duyệt của bạn.",
  "Đăng nhập Google là tùy chọn.",
  "Khi bạn đăng nhập, tiến độ được đồng bộ giữa các thiết bị.",
  "Trang không dùng công cụ theo dõi.",
  "Khi bạn hỏi Cam, câu hỏi và vài lượt trò chuyện gần nhất được gửi đến AI của Cloudflare.",
  "Nếu hỏi về bài tập, nội dung câu đã chấm, câu trả lời của bạn và lời giải cũng được gửi.",
  "Cam không gửi tiến độ hay gợi ý học.",
  "Trang không lưu nội dung hỏi đáp.",
  "Để giới hạn lượt, trang lưu số lượt hỏi mỗi ngày kèm mã băm địa chỉ IP và xóa số liệu cũ khi có lượt hỏi vào ngày sau.",
];
const pages = ["index.html", "unit.html", "review.html", "404.html"];

function plainText(html) {
  return html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

for (const page of pages) {
  const html = readFileSync(new URL(`../${page}`, import.meta.url), "utf8");
  const home = page === "index.html";
  const footer = html.match(/<footer class="site-footer">([\s\S]*?)<\/footer>/)?.[1] ?? "";
  const privacy = home
    ? html.match(/<section class="card about-privacy"[^>]*>([\s\S]*?)<\/section>/)?.[1]
    : footer.match(/<details class="fold footer-privacy">\s*<summary>Dữ liệu của bạn<\/summary>([\s\S]*?)<\/details>/)?.[1];

  assert.ok(privacy, `${page}: missing static privacy content`);
  const text = plainText(html);
  const privacyText = plainText(privacy);
  for (const fact of facts) {
    assert.ok(privacyText.includes(fact), `${page}: missing privacy fact "${fact}"`);
    assert.equal(text.split(fact).length - 1, 1, `${page}: expected one copy of "${fact}"`);
  }
  assert.doesNotMatch(text, /\bETS\b/i, page + ": remove the old trademark disclaimer");
  assert.doesNotMatch(text, /\bTOEIC\b/i, page + ": remove the old brand");
  const cookie = "Cookie chỉ dùng khi bạn chọn đăng nhập Google để đồng bộ tiến độ.";
  assert.ok(plainText(footer).includes(cookie), page + ": missing cookie notice");
  assert.equal(text.split(cookie).length - 1, 1, page + ": expected one cookie notice");
  assert.ok(footer.includes('<a href="' + (page === "404.html" ? "/" : "") + 'privacy.html">Quyền riêng tư</a>'), page + ": missing privacy link");
  assert.ok(html.includes('<meta name="robots" content="noindex,nofollow">'), `${page}: missing noindex`);
  if (home) {
    assert.ok(html.includes('<p id="contact" hidden></p>'), "index.html: keep contact empty and hidden");
    assert.ok(html.includes('<div id="pwa-root"></div>'), "index.html: missing PWA mount");
  }
}
const policy = readFileSync(new URL("../privacy.html", import.meta.url), "utf8");
assert.match(policy, /Quyền riêng tư \| Tiếng Anh Mỗi Ngày/);
assert.doesNotMatch(plainText(policy), /\b(?:TOEIC|ETS)\b/i);
for (const fact of ["openid", "sub", "__Host-tbo", "__Host-tbs", ...facts.slice(4)]) {
  assert.ok(plainText(policy).includes(fact), "privacy.html: " + fact);
}
const speak = policy.match(/<h2>Luyện nói<\/h2>([\s\S]*?)(?=<h2>)/)?.[1];
assert.ok(speak, "privacy.html: missing Luyện nói section");
for (const fact of [
  "Trang chỉ giữ bản ghi âm trong bộ nhớ của trang đang mở để bạn nghe lại.",
  "Bản ghi mất khi bạn đóng hoặc tải lại trang.",
  "Khi chấm từng từ, Chrome (kể cả trên Android) có thể gửi âm thanh đến Google để nhận dạng giọng nói.",
]) {
  assert.ok(plainText(speak).includes(fact), "privacy.html: " + fact);
}
console.log("Privacy: checked the four public pages and the full policy.");
