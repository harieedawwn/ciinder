# UI refresh (light) — clearer, prettier, not more complicated

Keep the v2 "study desk" language (docs/DESIGN.md: IndexCard, Mark, Fingerprint, tabs). This is a layout and clarity pass,
not a new style. Load art-direction + web-ui-multidevice. Check at 360×800, 390×844, 768×1024, 1280×800, Sáng and Đêm.

Problems seen in screenshots (Dec 2026):
1. First run: "Hướng dẫn cho AI" / "Mở tệp" tabs + "Chưa có bộ câu hỏi nào." + paste box. A new user does not learn the
   3-step flow (guide → AI → paste).
2. Library on desktop: one small card at top-left, huge empty desk; no "continue" or "what's next".
3. Set screen: "Luyện tập" / "Làm bài" look like two odd stacked buttons; options fill the phone screen and the start
   button sits below the fold; no way to see what the set contains (sections, mind maps, figures).

## A. First run (Home, no sets) — replaces EmptyDesk
One IndexCard titled "Tạo bộ đầu tiên" with three ruled rows, each with a 24px number stamp (same stamp as Mcq letters):
1. **Lấy hướng dẫn cho AI** — buttons: Tải tệp · Sao chép.
2. **Gửi cho AI kèm tài liệu** — plain text "ChatGPT, Gemini, Claude, Grok…" + button "Sao chép lời nhắn" (opens the
   prompt chooser from GuideSheet).
3. **Dán kết quả vào đây** — the paste area (existing), plus "Mở tệp .txt" as a text button.
Under the card: one text link "Xem bộ mẫu" (opens the sample set, P21). No paragraphs, no carousel.

## B. Library (Home with sets)
- Content column max-width 1120px, centred; grid `repeat(auto-fill, minmax(min(100%, 260px), 1fr))`, gap 20px.
- "Hôm nay" strip above the grid, only when it has content: a "Làm tiếp" card (latest unfinished attempt: title, mode,
  thin progress bar, Tiếp tục) and, after P19, "Cần ôn" rows. Horizontal scroll-snap on phones, row on desktop.
- ≥ 8 sets: search field (filters title/subject/desc, diacritics-insensitive via core/normalize). ≥ 2 subjects: subject
  chips (existing Chip). Keep subject divider tabs.
- Set card: unchanged look; add a small line of what's inside when present: counts like "24 câu · 2 sơ đồ · 5 hình".

## C. Set screen (SetSheet and the shared-link start screen share one component)
Phone (< 900px), top to bottom:
1. Title (2 lines max, full in a tooltip-free expand on tap), meta line, Fingerprint.
2. **Chọn cách học**: vertical list from the mode registry (docs/spec/modes.md §1). Row = 20px icon, label (600),
   hint (muted, 0.875em), radio feel; selected row: label wrapped in `<Mark>`, row on `--raised` with `stack-1` edge.
   Unavailable modes are not shown.
3. **Tùy chọn** (still expanded by default — user asked for this) — only the options that apply to the selected mode.
4. **Nội dung** (collapsed): sections with counts; icons when a section has a mind map / figures; tap → Đọc bài at that section.
5. **Sticky start bar** pinned to the bottom (safe-area aware): summary "12 câu · Luyện tập" left, primary button "Bắt đầu"
   right. Always visible; content gets bottom padding equal to the bar.
Desktop (≥ 900px): two columns `minmax(0, 5fr) minmax(0, 4fr)`: left = 1, 2, 4; right = 3 + the start button (not sticky).

## D. Player (small touches only)
- Question column max 70ch on desktop; option rows max 720px; long prompts with figures keep the figure ≤ 340px tall.
- Top bar: close · progress "3 / 20" + thin bar · grid · overflow (sound, fullscreen). Check nothing wraps at 360px.

## E. Words (Vietnamese, friendly, standard; add to DESIGN.md Words list)
Chọn cách học · Bắt đầu · Làm tiếp · Cần ôn · Nội dung · Đọc bài · Che đáp án · Ôn thẻ · Thử thách · Sinh tồn · Tốc độ ·
Ghép cặp · Kỷ lục · Dán phần tiếp · Xem bộ mẫu · Tạo bộ đầu tiên · Lấy hướng dẫn cho AI · Gửi cho AI kèm tài liệu ·
Dán kết quả vào đây · Mở hết · Thu gọn · Che chữ · Toàn màn hình.

## Done when (for the phase)
No horizontal overflow at 360px with a 120-character Vietnamese title; start button visible without scrolling on 360×640;
first-run card understandable without any other text; Playwright screenshots of A, B (1 set and 20 sets), C phone + desktop
attached in the phase log (paths), slop scan clean.
