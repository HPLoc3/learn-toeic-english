# Trang phục trong hội thoại BSTalk

Trong `data/cXX-anim.js` với `v: 1, kind: "talk"`, mỗi vai trong mảng `cast` có thể chọn một bộ cho cả bài. Nam mặc bộ `smart` khi tổ chức sinh nhật bà Hạnh ở c13.

```js
{ id: "nam", name: "Nam", gender: "m", accent: "us", sprite: "nam", outfit: "smart", side: "right" }
```

| `sprite` | Bỏ qua `outfit` | `casual` | Bộ riêng |
| --- | --- | --- | --- |
| `nam` | Tạp dề vàng | Polo xanh đậm và quần jean | `smart` · Sơ mi xanh nhạt và quần tây |
| `mai` | Sơ mi xanh có bảng tên | Áo hồng san hô và chân váy xòe xanh navy | `home` · Áo thun tím nhạt và quần dài mềm |
| `hanh` | Áo khoác nâu | Không hỗ trợ | `dressy` · Áo khoác màu mận và khăn lụa |

`BSTalk.validate` kiểm tra chuỗi theo danh sách `OUTFITS` của từng `sprite` trong `assets/js/anim-talk.js`. Chuỗi rỗng, `null`, mảng và tên ngoài danh sách đều không hợp lệ. Đổi nền bằng `line.bg` hay hiện ảnh minh họa bằng `line.pic` vẫn giữ bộ của vai.

## Quy ước ảnh trong `assets/img/talk/`

- Ảnh đứng là `{sprite}-v2-{outfit}.webp`. Giữ kích thước, tư thế, hướng nhìn và vị trí đầu theo `SPRITES`. Nam dùng 213 × 722 px, Mai dùng 209 × 650 px, bà Hạnh dùng 216 × 635 px. Bà Hạnh chỉ có ảnh đứng. Khi bỏ qua `outfit`, tên gốc là `{sprite}-v2.webp`.
- Giữ nguyên từng pixel RGBA vùng tóc, mặt và cổ của ảnh gốc sau giải mã. Dùng lại các mảnh `{sprite}-v2-{patch}.webp` với `patch` là `m0`, `m1`, `m2`, `blink`, `happy`, `ask`, `wow` hoặc `thanks`. Khi duyệt ảnh, ghép thử các mảnh theo tọa độ trong `SPRITES`.
- Nam và Mai cần thêm dải cùng bộ, thêm `-walk` trước `.webp`. Dải có bốn khung ngang rộng 382 px mỗi khung, cao bằng ảnh đứng. Giữ đầu gốc của từng khung, thứ tự bước và độ lệch trái trong `SPRITES`. Hiệu ứng vào sân khấu cũng dùng dải này dù bài không có `line.away`. Nếu chưa có dải khớp, bỏ qua `outfit` cho vai đó để dùng trọn bộ gốc.
- `BSTalk.assetPaths` và `BSTalk.mount` dùng chung cách chọn ảnh. `check-units.mjs` kiểm tra dữ liệu và sự tồn tại của ảnh. Khi thêm bộ, cập nhật `OUTFITS`, dữ liệu bài, `PRECACHE`, nguồn ảnh và các kiểm thử `test-anim-talk.mjs`, `test-sw.mjs`. Chạy `node tools/check-sw.mjs --bump` sau khi đổi ảnh hoặc dữ liệu.
