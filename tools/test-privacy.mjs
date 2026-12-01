import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const facts = [
  "Tiến độ học lưu trong trình duyệt của bạn.",
  "Trang không dùng cookie hay công cụ theo dõi.",
  "Khi bạn hỏi Cam, câu hỏi và vài lượt trò chuyện gần nhất được gửi đến AI của Cloudflare.",
  "Nếu hỏi về bài tập, nội dung câu đã chấm, câu trả lời của bạn và lời giải cũng được gửi.",
  "Cam không gửi tiến độ hay gợi ý học.",
  "Trang không lưu nội dung hỏi đáp.",
  "Để giới hạn lượt, trang lưu số lượt hỏi mỗi ngày kèm mã băm địa chỉ IP và xóa số liệu cũ khi có lượt hỏi vào ngày sau.",
];
const disclaimer = "TOEIC là nhãn hiệu của ETS. Trang này độc lập, không liên kết với hay được ETS chứng nhận.";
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
  assert.ok(plainText(footer).includes(disclaimer), `${page}: missing ETS disclaimer`);
  assert.equal(text.split(disclaimer).length - 1, 1, `${page}: expected one ETS disclaimer`);
  assert.ok(html.includes('<meta name="robots" content="noindex,nofollow">'), `${page}: missing noindex`);
  if (home) {
    assert.ok(html.includes('<p id="contact" hidden></p>'), "index.html: keep contact empty and hidden");
    assert.ok(html.includes('<div id="pwa-root"></div>'), "index.html: missing PWA mount");
  }
}
console.log("Privacy: all seven statements appear once on each of the four pages.");
