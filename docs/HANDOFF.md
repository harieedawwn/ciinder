# HANDOFF — ciinder (cho manager Claude tiếp theo)

Bạn là manager Claude tiếp quản dự án **ciinder** từ chat cũ. Đọc hết file này trước khi làm gì.

## 0. Việc đầu tiên
1. **Đọc skill trước khi lên kế hoạch hay sửa gì**, để làm việc theo cách mới, thông minh và tối ưu hơn chat cũ:
   - `the-manager`: cách làm manager, chia phase, viết prompt XML, chọn model/effort.
   - Đọc thêm theo việc cần làm:
     - `art-direction` + `web-ui-multidevice` khi sửa giao diện;
     - `sound-design` khi đụng âm thanh;
     - `asset-sourcing` khi cần hình, icon, font.
   - Skill nào mâu thuẫn với file này thì **ưu tiên skill** cho cách làm. Còn sự thật về dự án thì theo file này và repo.
2. Nếu user đính kèm `CACH_LAM_VIEC_VOI_TOI.md` (hoặc file sở thích tương tự), đọc và tuân theo.
3. Gắn repo `harieedawwn/ciinder` (quyền push), `git pull`, đọc `CLAUDE.md`, rồi chạy `grep -H -E "^(Status|Needs)" docs/phases/*.md` và đọc `docs/INBOX.md`. Các file khác chỉ đọc khi việc cần.

## 1. Sản phẩm
- **ciinder**: web tĩnh biến tài liệu học thành bộ câu hỏi luyện tập. Không backend riêng, không tài khoản.
- Link: https://harieedawwn.github.io/ciinder/ · Repo: https://github.com/harieedawwn/ciinder
- **Luồng dùng:**
  1. Người dùng lấy file `public/ciinder-guide.md` (nút "Hướng dẫn cho AI"), gửi file đó + tài liệu cho AI bất kỳ (ChatGPT, Gemini, Claude…), kèm một trong 3 lời nhắn mẫu: Lên kế hoạch trước · Làm ngay · Chuyển đề có sẵn.
  2. AI trả về chữ theo định dạng ciinder.
  3. Người dùng dán vào app hoặc mở file `.txt`. App đọc định dạng (dễ dãi với lỗi của AI), báo lỗi theo dòng và có nút sao chép báo cáo lỗi để gửi lại AI sửa.
  4. Lưu vào thư viện (IndexedDB trên máy) → làm bài hoặc học.
  5. Chia sẻ: link ngắn, file HTML chạy offline, file `.txt`, sao lưu `.json`.
- **10 dạng câu hỏi:**
  - mcq (một hoặc nhiều đáp án) · tf (Đúng/Sai, chấm theo thang THPT) · short (trả lời ngắn, có sai số cho số) · cloze (điền chỗ trống, có ngân hàng từ) · match (nối) · order (sắp xếp) · group (phân loại);
  - essay (tự luận, 3 cách học: Đọc dần bằng thanh trượt · Che từ khóa `[[ ]]` · Tự nhớ) · flash (thẻ ghi nhớ) · note (ngữ cảnh dùng chung, không chấm điểm).
- **Chế độ làm bài:** Luyện tập (biết đúng sai ngay) / Làm bài (nộp mới chấm, có giờ). Tùy chọn trước khi bắt đầu: xáo câu, xáo đáp án, lọc dạng câu, lọc phần, số câu. Có trang "Đáp án & in" (`#/key/<id>`).
- **Kết quả:** điểm % và thang 10, xem lại, làm lại câu sai, tiếp tục bài dở, "Học tự luận".
- **Hiển thị nội dung:** LaTeX/KaTeX + mhchem `\ce{}` (tải lười), markdown được lọc an toàn bằng DOMPurify.
- **PWA:** chạy offline. File HTML độc lập (`player.html`, khoảng 380 KB).

## 2. Kỹ thuật (chi tiết: docs/ARCH.md, docs/FORMAT.md, docs/DESIGN.md)
- **Nền tảng:** Vite + Svelte 5 (runes) + TypeScript strict; Vitest (115 test). `npm run verify` = check + test + build, phải qua trước mọi commit.
- **Định tuyến:** chỉ dùng hash, không đọc dữ liệu từ `location.search`.
  - Link dài `#s=A<base64url(zlib)>`.
  - Link ngắn `#k=<id>`.
  - Đọc mã link bằng regex trên toàn bộ href, nên Zalo/Facebook chèn `?zarsrc=…`, `fbclid` vào đâu cũng không hỏng.
- **Link ngắn:** Firebase Firestore qua REST, không dùng SDK. Project `ciinder`, config công khai trong `src/lib/cloud.config.ts`, luật bảo vệ trong `docs/firestore.rules` (chỉ get + create). Lỗi thì tự quay về link dài.
- **Xem trước link theo từng bộ:** Cloudflare Worker `worker/preview.js`, chạy ở `https://ciinder.nguyenlehaidang2k10.workers.dev`.
  - `/s/<id>` → đọc Firestore, giải nén, trả về og:title (tên bộ) + og:description (số câu · môn · mô tả) + ảnh `public/og.png`, rồi chuyển sang `…/ciinder/#k=<id>`.
  - App dùng Worker khi `previewBase` trong config có giá trị.
  - User tự dán code vào dashboard Cloudflare. **Sửa `worker/preview.js` thì user phải dán lại và bấm Deploy.**
  - Chưa xác nhận Worker chạy thật (lần kiểm tra cuối không được user cho phép). Hỏi user nếu thẻ xem trước trong Zalo chưa hiện tên bài.
- **Deploy:** GitHub Actions lên Pages, **chỉ khi commit có `[deploy]`** (hoặc chạy tay).
- **Âm thanh:** tự tổng hợp bằng Web Audio trong `src/lib/sound.ts` (tiếng "tách" ngắn + thân "cộc" trầm, khô, chắc). Không có file âm thanh. Cài đặt chỉ có công tắc Âm thanh và Rung. Bộ âm thanh cũ uisfx bị user chê nên đã xóa. Âm thanh hiện tại chưa được user nghe duyệt. Muốn đổi thì làm trang nghe thử trước.
- **Giao diện v2 "bàn học":**
  - mỗi bộ là một thẻ học có đường kẻ lề, nằm hơi nghiêng; các tab nhô lên như tab chia mục trong sổ;
  - bút dạ quang `Mark` (tô từng dòng bằng nền inline + `box-decoration-break: clone`);
  - dải vạch `Fingerprint` cho mỗi bộ; xấp thẻ chồng; `View Transitions` (thẻ phóng to thành màn hình, đổi màu loang tròn).
  
  Thành phần nền: `src/ui/IndexCard|Mark|Fingerprint.svelte`, `src/ui/desk.ts`, `src/styles/desk.css`, `src/lib/vt.ts`.
- **5 bảng màu:** Sáng, Lá, Đào, Oải hương, Đêm. **Font:** Be Vietnam Pro cho giao diện, Lora cho đoạn tự luận dài.

## 3. Quy trình phase đã dùng
- Mỗi phiên Claude Code làm 1 phase theo `docs/SESSION_PROMPT.xml`. Prompt này dùng lại y nguyên: user `/clear` rồi dán lại.
  - Đầu phiên: `git fetch` + checkout `main` mới nhất.
  - Cuối phiên: `git push origin HEAD:main`.
  - Báo cáo tiếng Việt, có phase tiếp + model + effort.
- **Kế hoạch:** mỗi phase một file `docs/phases/Pxx-*.md` (Status/Needs/Touches/Model/Chain + Do + Done when + Log), chạy song song được. Lịch sử cũ: `docs/HISTORY.md`. **Ghi chú của user:** `docs/INBOX.md`.
- **Đã xong P0–P14.** P14 (chat thứ 2) lên kế hoạch v3: khối vẽ `:::` thay cho HTML (mindmap, geo, plot, bbt, chart, timeline, flow), dạng `spot`, ôn ngắt quãng, Ôn thẻ, Thử thách, Đọc bài, làm mới UI nhẹ, hướng dẫn AI v2 (`docs/spec/guide-v2.md`). P15–P22 là TODO.
- **Việc nhỏ thì manager sửa thẳng trong repo** (như chat cũ đã làm: lỗi tràn màn hình, lỗi highlight nhiều dòng, âm thanh, link xem trước), không tạo phase.

## 4. Bài học từ chat cũ (đừng lặp lại)
- **Chạy trùng phase:** phiên cloud push lên nhánh `claude/*` → `main` vẫn ghi tiến độ cũ → phiên sau làm lại y nguyên phase. Đã sửa trong prompt (luôn push lên main). Dặn user không chạy 2 phiên song song.
- **Giao diện v1 nhạt:** một cột nút ở giữa. Dặn chung "đừng giống AI" không đủ; phải cho ý tưởng hình ảnh cụ thể và liệt kê đích danh những gì cấm.
- **Chi phí:** Opus high bị user từ chối vì tốn. Cách đã dùng: manager tự viết thành phần thẩm mỹ nền, chia phase nhỏ có chỉ dẫn cụ thể, rồi cho Sonnet 5.5 medium lắp ráp, ra kết quả tốt. Đừng hạ hết xuống Sonnet khi bị kêu tốn; giải thích chỗ nào giữ, vì sao.
- **Lỗi tràn màn hình điện thoại:** grid một cột tự giãn theo tiêu đề dài. Luật trong CLAUDE.md: mọi grid dùng `minmax(0, 1fr)`; kiểm tra ở 360px với tiêu đề dài + công thức.
- **Highlight / gạch ngang hỏng khi đáp án xuống dòng:** đã sửa. Hiệu ứng chữ phải chạy đúng với text nhiều dòng.
- **Link quá dài khi chia sẻ:** bộ 99 câu cho link hơn 10 nghìn ký tự, nên mới làm link ngắn qua Firestore.
- **Thẻ xem trước link không hiện tên bài:** GitHub Pages không làm được vì trình đọc link bỏ qua `#` và không chạy JS, nên phải dùng Worker.
- **Người mở link chia sẻ phải thấy màn bắt đầu kèm tùy chọn** (đã làm). Tùy chọn mở sẵn ở mọi nơi.
- **Âm thanh:** user ghét tiếng arcade/leng keng/nhẹ hều. Luôn cho nghe thử trước khi áp dụng diện rộng.
- **Kiểm tra giao diện:** môi trường cloud có Chrome tại `/usr/bin/google-chrome` + Python Playwright. Chụp bằng `executable_path`, mô phỏng 360×800 `is_mobile`. Tạo link test bằng `"A"+base64url(zlib(source))`.

## 5. Ý tưởng còn lại (`docs/spec/backlog.md`, chỉ làm khi user muốn)
- AI ngay trong app bằng key Gemini free của người dùng.
- Lặp lại ngắt quãng cho thẻ/tự luận; chế độ lớp học thu kết quả.
- Dạng câu mới: chỉ điểm trên ảnh, tìm lỗi sai trong câu, kéo thả dòng thời gian.
- Ảnh xem trước theo từng bộ (hiện dùng chung `og.png`).

## 6. Cách nói chuyện với user
Tiếng Việt, ngắn, đủ ý, không sến. Việc nhẹ thì làm luôn. Có lỗi thì nói nguyên nhân 1–2 câu + đã sửa gì + user cần thử gì. Nói thật phần nào chưa test trên máy thật. Mỗi lần đưa kế hoạch có bảng phase · nội dung · model · effort · deploy.
