# Tiếng Anh Mỗi Ngày

Web app học tiếng Anh giao tiếp bằng HTML, CSS và JavaScript thuần. Lộ trình gồm 36 bài qua bốn chặng. Hiện mở 18 bài ở chặng 1 và 2, bắt đầu từ **Chào hỏi và đánh vần tên** (A1). Khung bài 1–18 tham khảo khoá Let's Learn English - Level 1 của VOA Learning English (learningenglish.voanews.com). Trang không liên kết với VOA. Hội thoại và bài tập do dự án tự soạn. Trong bài đầu, Mai ghé quán cà phê và làm quen với Nam, nhân viên của quán.

## Chạy thử

```
python -m http.server 8000
```

Mở `http://localhost:8000/` (thư mục gốc dự án). Không cần cài đặt gì thêm.

## Cấu trúc

- `index.html`: trang chủ (nút bắt đầu, lộ trình, giới thiệu). `404.html`: trang báo lỗi cho máy chủ hỗ trợ trang 404 tùy chỉnh. Lưu ý: `404.html` dùng đường dẫn gốc (`/assets/...`, `/`), giả định trang được phục vụ ở gốc tên miền; nếu đặt ở thư mục con thì phải đổi các đường dẫn đó.
- `review.html`: ôn tập. `sw.js`, `manifest.webmanifest`, `assets/icons/`, `_headers`: PWA và cấu hình Cloudflare Pages.
- `unit.html?u=c01` mở Bài 1. Cả 18 bài đã mở đều có các tab Bài học, Hoạt hình, Từ vựng, Luyện nghe, Luyện nói, Luyện viết, Nhập vai, Đọc hiểu và Bài tập.
- Tab **Luyện nói** cho bạn ghi âm khi đọc theo câu mẫu, nghe lại giọng mình và xem kết quả chấm từng từ khi Chrome (kể cả trên Android) hỗ trợ nhận dạng giọng nói. Trang chỉ giữ bản ghi âm tạm thời để nghe lại, còn Chrome có thể gửi âm thanh đến Google để nhận dạng.
- Tab **Luyện viết** cho bạn đọc nghĩa tiếng Việt rồi gõ câu tiếng Anh, so với câu mẫu từng từ (không phân biệt hoa thường, dấu câu). Có gợi ý chữ cái đầu và xem đáp án. Câu bạn gõ không được lưu, chỉ lưu điểm tốt nhất.
- Tab **Nhập vai** (bài nào có hoạt hình): chọn một nhân vật trong hội thoại, người kia tự đọc, đến lượt bạn thì gõ câu tiếng Anh theo nghĩa tiếng Việt. Câu gõ không được lưu, chỉ lưu điểm tốt nhất mỗi câu.
- Tab **Đọc hiểu** (Bài 1 đến 18): một bài đọc ngắn kèm 3 câu hỏi chọn A, B hoặc C, có nghĩa tiếng Việt (ẩn mặc định) và lời giải thích. Lưu lựa chọn gần nhất của mỗi câu.
- Trang chủ có thẻ **Kỹ năng của bạn**: thanh tiến độ Nghe, Nói, Đọc, Viết cộng dồn qua các bài đã mở và bảng phần trăm từng bài. Chỉ đọc tiến độ đã lưu, không gửi đi đâu.
- `data/catalog.js` khai báo các chặng và bài học. Bài có `available: true` xuất hiện dưới dạng liên kết. Các bài còn lại có nhãn **Sắp có**.
- `data/c01.js` đến `data/c18.js` chứa nội dung 18 bài. Các tệp `data/c01-anim.js` đến `data/c18-anim.js` chứa hội thoại hoạt hình tương ứng. Trình nạp `assets/js/loader.js` lấy dữ liệu theo bài đang mở.
- Hai ảnh nền `assets/img/talk/bg-park.webp` và `assets/img/talk/bg-shop.webp` được tạo bằng công cụ AI.
- `assets/css/`: `site.css` (token màu, giao diện chung, có chế độ tối), `nav.css`, `home-extra.css` (trang chủ và 404), `hud.css`, `learn.css`, `game.css`, `review.css`, `backup.css`, `pwa.css`, `mascot.css`. `assets/img/<id>/`: hình minh họa.

## Tiến độ học lưu ở đâu

Tiến độ bài tập, thẻ đã thuộc, XP, chuỗi ngày học và tùy chọn giao diện lưu trong trình duyệt của người học (localStorage, khóa `tungbuoc.v1`). Đăng nhập Google là tùy chọn. Khi đăng nhập, trang dùng cookie để giữ phiên và đồng bộ tiến độ giữa các thiết bị. Trang không dùng công cụ theo dõi. XP từ hoạt động lặp lại (trò chơi, ôn lại thẻ) được tính tối đa 60 XP mỗi ngày. Nếu xóa dữ liệu trình duyệt hoặc đổi thiết bị, bạn có thể lấy lại tiến độ từ bản sao lưu hoặc từ tài khoản đã đồng bộ. Xem [Quyền riêng tư](privacy.html) để biết cách trang dùng dữ liệu.

## Ôn tập và sao lưu

- **Ôn tập thông minh** (`review.html`, `assets/js/srs.js`): thẻ từ vựng được lặp lại ngắt quãng theo 6 hộp; mỗi phiên tối đa 20 thẻ đến hạn của mọi bài đã mở.
- **Sao lưu và khôi phục** (trang chủ, mục sao lưu): xuất tiến độ ra tệp JSON hoặc văn bản để dán, rồi nhập lại trên máy khác hoặc sau khi xóa dữ liệu. Khôi phục chỉ nhận các trường đã biết và hợp lệ; tệp sai định dạng bị từ chối nguyên tệp. Nếu học không đăng nhập, nên sao lưu định kỳ vì tiến độ chỉ nằm trên máy.

## Học khi không có mạng (PWA)

Trang là ứng dụng web cài được. Service worker (`sw.js`) **chỉ lưu các file của chính trang này** vào bộ nhớ đệm của trình duyệt để mở lại khi không có mạng; nó không gửi dữ liệu đi đâu, không gọi tên miền khác, không đọc hay ghi tiến độ học và bỏ qua các yêu cầu đến `/api/`.

- Khi cài, service worker lưu sẵn khung trang (HTML, CSS, JS dùng chung, `data/catalog.js`, icon) và toàn bộ bài đã mở (`available: true` trong `data/catalog.js`: dữ liệu, trò chơi, `data/<id>-anim.js` nếu có hoạt hình, hình minh họa), nên học và ôn tập được ngay khi không có mạng. Danh sách này nằm trong `PRECACHE` của `sw.js` và do `tools/check-sw.mjs` kiểm theo catalog. Khi đổi bản, mục đã lưu lúc chạy được chép sang bản mới trước khi xóa bản cũ.
- Chỉ đăng ký trên https. Trên localhost mặc định **không** đăng ký (tránh dính cache khi biên soạn); thêm `?pwa=1` để thử. `?pwa=0` chỉ gỡ **tạm thời** service worker và xóa cache `tb-*` của lần đó; lần vào https bình thường sau đó sẽ đăng ký lại.
- Cài đặt: Chrome/Edge/Android dùng nút "Cài ứng dụng" ở mục "Về trang này" trên trang chủ (hoặc menu trình duyệt). iPhone/iPad: Safari, nút Chia sẻ, "Thêm vào Màn hình chính".
- HTML, CSS, JS và dữ liệu lấy từ mạng trước (chờ tối đa 3 giây) rồi mới dùng bản đã lưu, nên trang mới không chạy với JS cũ; ảnh và icon dùng bản đã lưu rồi cập nhật ngầm. Khi service worker mới sẵn sàng, thanh "Đã có bản mới" hiện ra: bấm "Tải lại" để chuyển sang bản mới (chỉ tab bấm mới tự tải lại), hoặc "Để sau". Phiên đang học không tự bị tải lại.

### Quy trình mỗi lần deploy (bắt buộc)

Giá trị `VERSION` hiện hành xem hằng số `VERSION` ở đầu `sw.js` (do `check-sw --bump` tự tăng; tài liệu này không ghi số để khỏi lỗi thời).

1. Có sửa file nào thuộc khung hoặc bài (HTML, CSS, JS, `data/*`, hình, manifest, icon)? Chạy `node tools/check-sw.mjs --bump`: lệnh tự tăng `VERSION` (số nguyên) ở đầu `sw.js` và ghi dòng `// content-hash: <VERSION>@<hash>`. Hoặc tự đổi `VERSION` rồi chạy `node tools/check-sw.mjs --write`. Nếu nội dung đổi mà `VERSION` không đổi, check-sw báo lỗi (người đã cài sẽ tiếp tục dùng cache của `VERSION` cũ cho đến khi `VERSION` đổi).
2. `--write` chỉ ghi hash khi `VERSION` đã đổi; nó không tự đổi `VERSION`.
3. Chạy `node tools/check-sw.mjs` (phải ra "đạt", exit 0), `node tools/test-sw.mjs`, `node tools/check-units.mjs`.
4. Thêm/bớt file CSS hoặc JS dùng chung, hoặc thêm bài `available: true`: cập nhật danh sách `PRECACHE` trong `sw.js` (check-sw báo thiếu/thừa theo thư mục và catalog). Hoạt hình, dữ liệu và hình của bài chưa `available` không vào PRECACHE.
5. Trước khi phát hành lần đầu: đặt `LEGACY_ANCHOR` trong `assets/js/srs.js` bằng ngày deploy thật (không để giá trị tạm). Đã đặt `"2026-11-21"` cho lần deploy đầu; chỉ là mốc cho thẻ đã thuộc từ trước khi có ôn tập, không cần đổi ở các lần sau.
6. Trước khi deploy lên https: chạy `node tools/check-units.mjs --release`. Lệnh này cố ý báo lỗi khi còn bài có `placeholder: true` (dữ liệu hoặc ảnh tạm), để không deploy nhầm ảnh tạm. Hiện không bài nào còn placeholder nên lệnh phải ra exit 0; nếu sau này có bài mới dùng `placeholder: true`, không được deploy cho đến khi thay ảnh thật và bỏ `placeholder: true`, hoặc chủ site chủ động bỏ qua cổng này (ghi lại quyết định đó). `node tools/build-dist.mjs` tự chạy cổng này (cùng `check-sw`) trước khi dựng `dist/`, nên build trên Cloudflare Pages sẽ dừng nếu cổng không qua.
7. Đổi icon: sửa `tools/make-icons.py` rồi chạy `python tools/make-icons.py`.

`_headers` (Cloudflare Pages) đặt noindex, nosniff, Referrer-Policy no-referrer và không cho cache `sw.js`. Hiện đang giữ noindex (chưa muốn lên công cụ tìm kiếm); chưa có canonical, `og:url` hay CSP. Trang được phục vụ ở gốc tên miền, không giả định thư mục con.

### Deploy lên Cloudflare Pages

Chỉ file của website được phát hành, không phải cả kho. `node tools/build-dist.mjs` làm lần lượt: chạy cổng phát hành (`check-units --release` và `check-sw`), kiểm các tệp lưu sẵn đã được Git theo dõi, lọc dữ liệu và ảnh theo danh sách phát hành, rồi dựng `dist/` các file theo danh sách cho phép lấy từ `git ls-files` (nên chỉ tệp được Git theo dõi mới có thể phát hành), rồi kiểm lại `dist/` (mọi mục `PRECACHE` và mọi file mà HTML tham chiếu đều có; không có `.md`, `.txt`, `tools/`). Danh sách cho phép: các trang `.html` ở gốc, `_headers`, `_redirects` (nếu có), `sw.js`, `manifest.webmanifest`, `favicon.ico`, thư mục `assets/` (gồm `assets/img-hd/`) và `data/`. `tools/`, các file `.md`, `HUONG-DAN.txt`, `.gitignore`, `.nojekyll` không vào `dist/`. `dist/` nằm trong `.gitignore`. Chỉ dùng thư viện chuẩn của Node (chạy được trên Node 18); kiểm bằng `node tools/test-build-dist.mjs`.

Thiết lập dự án trên Cloudflare Pages (kết nối kho Git):

| Mục | Giá trị |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | `node tools/build-dist.mjs` |
| Build output directory | `dist` |
| Root directory | để trống |
| Biến môi trường `NODE_VERSION` | không bắt buộc: script chỉ dùng API có từ Node 18 và image build của Cloudflare có sẵn Node từ 18 trở lên. Muốn cố định thì đặt `NODE_VERSION` = `20` |

Chạy thử cục bộ: `node tools/build-dist.mjs`, rồi `cd dist` và `python -m http.server 8000`.

Sau khi deploy, kiểm bằng `curl -I`: `/sw.js` có `Cache-Control: no-cache`, `/manifest.webmanifest` trả `Content-Type: application/manifest+json` (hoặc JSON), các trang có `X-Robots-Tag`. Kiểm thêm `/README.md` và `/tools/check-units.mjs` phải trả 404.

### Bật đăng nhập Google và đồng bộ tiến độ

Tính năng tùy chọn này dùng Pages Function tại `functions/api/[[path]].js` và cơ sở dữ liệu D1. Nếu thiếu cấu hình đăng nhập, trang ẩn mục đồng bộ và vẫn lưu tiến độ trong trình duyệt.

1. Tạo cơ sở dữ liệu D1 và chạy lược đồ `db/schema.sql`. Nếu bật Hỏi Cam, chạy thêm `db/chat-schema.sql` trên cùng cơ sở dữ liệu.
2. Gắn cơ sở dữ liệu vào dự án Cloudflare Pages với tên `DB`. Dùng cơ sở dữ liệu riêng nếu cần thử đăng nhập trong môi trường Preview.
3. Tạo Google OAuth web client dùng phạm vi `openid`. Đăng ký đường dẫn `/api/auth/callback` cho mỗi tên miền dùng để đăng nhập. Google yêu cầu URI đầy đủ gồm cả giao thức và tên miền.
4. Đặt `GOOGLE_CLIENT_ID` và lưu `GOOGLE_CLIENT_SECRET` dưới dạng secret trong cấu hình Cloudflare Pages của môi trường cần bật tính năng.
5. Nếu dùng quy tắc giới hạn tần suất, áp dụng cho đường dẫn `/api/*` trên tên miền dùng để đăng nhập.
6. Chạy `node tools/test-sync.mjs` bằng Node từ 22.5 trở lên để kiểm tra cục bộ với Google và D1 giả.

## Soạn bài giao tiếp

Dùng `data/c01.js` làm mẫu. Mỗi bài có phần trọng tâm và ví dụ, từ vựng, cụm từ, câu luyện nghe và bài tập. Bài 1 dùng ba dạng sau.

- `qr` phát câu nói và ba lựa chọn. Sau khi chấm, người học xem lời thoại, bản dịch và lý do từng lựa chọn phù hợp hoặc chưa phù hợp.
- `conv` phát một đoạn hội thoại và chấm theo nhóm ba câu hỏi. Mỗi câu chỉ rõ dòng có căn cứ và có giải thích tiếng Việt cho các lựa chọn sai.
- `fill` phát câu đầy đủ để người học điền từ còn thiếu. Khi chấm sai, bài hiện đáp án và giải thích.

Hoạt hình hội thoại dùng `anim: true` và `animKind: "talk"` trong mục lục. Tệp hội thoại chọn bối cảnh trong `stage.backgrounds`, chọn nhân vật và vị trí trong `cast`, rồi khai báo lượt nói song ngữ trong `lines`. Hai bối cảnh tạo màn hình chia đôi cho cuộc gọi, theo thứ tự trái sang phải. Service worker lưu sẵn ảnh dùng chung trong `assets/img/talk/` để học ngoại tuyến. Dữ liệu cho engine `scenes` có cấu trúc riêng trong `tools/SCENES-CONTRACT.md`. Tab Trò chơi và Thử mới hiện theo cờ `game` và `lab` khi bài có dữ liệu tương ứng.

Để kiểm một bài, chạy `node tools/check-units.mjs --unit <id>`. Khi mở bài, thêm dữ liệu và ảnh dùng trong bài vào `PRECACHE`, cập nhật phiên bản và hash, rồi chạy `node tools/build-dist.mjs`.

## Linh vật Cam

Bấm nút **Cam** trên thanh tiến độ để mở bảng Cam ở trang chủ, trang bài học hoặc trang ôn tập. Mục **Gợi ý học** dựa trên quy tắc và tiến độ lưu trên thiết bị để gợi ý ôn thẻ đến hạn, luyện lại bài có nhiều câu sai hoặc học tiếp. Gợi ý đầu tiên cũng hiện cạnh hình Cam ở trang chủ, kèm lời nhắc nhẹ khi sắp gián đoạn chuỗi học. Trong bảng, dùng **Ẩn hình Cam** hoặc **Hiện hình Cam** để đổi tùy chọn (`prefs.mascot`, có trong bản sao lưu). Bạn vẫn mở được bảng khi đã ẩn hình.

Khi máy chủ bật tính năng hỏi Cam, bạn có thể nhờ Cam giải thích cách nói, sửa câu, đóng vai trong hội thoại ngắn hoặc hướng dẫn sử dụng trang. Nút **Hỏi Cam** cạnh câu đã chấm mở cùng bảng với ngữ cảnh câu đó. Dùng **Về hỏi chung** để bắt đầu cuộc trò chuyện mới. Câu trả lời do AI tạo và có thể sai. Gợi ý học vẫn dùng được khi ngoại tuyến.

Khi bạn hỏi Cam, câu hỏi và vài lượt trò chuyện gần nhất được gửi đến AI của Cloudflare. Nếu hỏi về bài tập, nội dung câu đã chấm, câu trả lời của bạn và lời giải cũng được gửi. Cam không gửi thống kê tiến độ hay gợi ý học. Trang không lưu hoặc ghi log nội dung hỏi đáp. Để giới hạn lượt, trang lưu số lượt hỏi mỗi ngày kèm mã băm địa chỉ IP trong D1 và xóa số liệu cũ khi có lượt hỏi vào ngày sau. Pages Function `functions/api/chat.js` cần cả hai binding `AI` và `DB` (lược đồ `db/chat-schema.sql`).

## Chế độ biên tập

Thêm `?edit=1` vào địa chỉ để hiện nhãn dành cho người biên soạn (mục "Chưa kiểm tra", bản dịch bổ sung, ghi chú thiếu bản dịch); `?edit=0` để tắt. Chỉ hoạt động trên máy cục bộ (localhost, 127.0.0.1, [::1] hoặc mở file trực tiếp); trên tên miền thật tham số này bị bỏ qua.
