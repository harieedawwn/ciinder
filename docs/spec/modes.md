# Modes, new kind `spot`, spaced review, challenges

Product focus (user's words): mainly **practising for tests**; self-study is secondary but must be complete for the few
serious learners. Every mode below reuses the existing player, grading and progress code where it can.

## 1. Mode registry

`src/modes/registry.ts`: ordered list of `{ id, label, hint, icon, available(set, prog) → boolean, href(setId, opts) }`.
The set screen (docs/spec/ui-refresh.md §C) renders this list; adding a mode = 1 file + 1 line.

| id | label | hint (≤ 5 words, shown under label) | available when |
|---|---|---|---|
| `practice` | Luyện tập | Biết đúng sai ngay | any scored item |
| `test` | Làm bài | Tính giờ, nộp mới chấm | any scored item |
| `review` | Ôn câu cần ôn | {n} câu đến hạn | n > 0 (P19) |
| `cards` | Ôn thẻ | Thẻ, tự luận, sơ đồ | flash, essay or mind-map cards exist |
| `challenge` | Thử thách | Sinh tồn · Tốc độ · Ghép cặp | ≥ 4 quick items or ≥ 4 pairs (P20) |
| `read` | Đọc bài | Lý thuyết và đáp án | always |

`cards` replaces the current "Học tự luận" entry (same study attempt, now also with mind-map cards).

## 2. New question kind `spot` — Tìm lỗi sai

Exam staple (English "find the mistake", Vietnamese spelling/grammar, the wrong step in a maths/physics solution, a wrong
chemical equation, a wrong historical detail).

```
--- spot
Tìm phần **sai** trong câu sau.
My brother {has been} {!work => working} {for} this company {since} 2015.
?? Sau *has been* dùng V-ing: *has been working*.
```

```
--- spot
Lời giải sau sai ở bước nào?
{Bước 1: $x^2 - 5x + 6 = 0$}
{Bước 2: $\Delta = 25 - 24 = 1$}
{!Bước 3: $x = \dfrac{5 \pm 1}{4}$ => $x = \dfrac{5 \pm 1}{2}$}
{Bước 4: Vậy $x = 2$ hoặc $x = 3$}
```

- `{text}` = tappable segment, `{!text}` = a wrong segment, `=> fix` inside = correction shown after answering.
- Default exactly one wrong segment; attr `multi` allows several (score like mcq multi). Errors: `E_SPOT_SEGMENTS` (< 2
  segments or 0 wrong). Aliases: `tim-loi`, `tim-loi-sai`, `error`, `find-error`.
- UI: segments underlined (2px `--line`, `--ink` on hover/focus) with a small letter tag A, B, C… under each (exam look).
  Whole-line segments (line mode) render as ruled rows like Mcq. After reveal: wrong segment struck (existing `strike`),
  correction in `<Mark>`, chosen-but-correct segment marked bad. Keyboard 1–9 choose.
- `{` `}` are literal elsewhere; inside `$…$` braces are math (segment detection must skip math spans).

## 3. Spaced review (Leitner) — "Ôn câu cần ôn"

- Item key: `hash(kind + normalised block source)` so editing one item doesn't reset the others. Stored in
  `prog:<id>.srs[key] = { box 0–5, due (epoch day), lapses }`.
- After any graded answer (practice, test, cards, challenge): score = 1 → box + 1; 0 < score < 1 → box stays (min 1);
  score = 0 → box 1, lapses + 1. Flash/essay ratings: known = 1, partial = 0.5, again = 0. Intervals by box:
  0, 1, 3, 7, 14, 30 days. Only items seen at least once are scheduled.
- `review` mode = practice attempt over due items (oldest due first, max 30), same player.
- Home "Hôm nay" strip lists sets with due items ("Sinh 12 · 8 câu cần ôn"); counts come from a small index
  `srs:index { setId: { due, next } }` updated when progress is saved, so Home never parses every set.
- Settings gets nothing new. Backup includes `srs` (it lives inside progress already).

## 4. Ôn thẻ (cards)

Existing study attempt (essay + flash with again/partial/known) plus cards from mind maps (`cardsFromMindmap`): front =
breadcrumb `Root › Nhánh › Label`, back = detail (rich). Toggle in options: "Thẻ từ sơ đồ" (on by default when the set has no
flash). Ratings feed SRS.

## 5. Thử thách (challenge) — three small games

All use existing cues (`sound.ts` tick/thock, haptics). No confetti, no emoji, no arcade sounds, no mascots.
Records per set in progress `best: { survival, speed, pairs }`; a new record shows the number in `<Mark strong>`.

- **Sinh tồn**: endless random queue of quick items (mcq, tf statements one by one as Đúng/Sai cards, short, cloze, spot);
  3 lives drawn as three small ink stamps that get struck through; reshuffle when the queue ends; result = câu đúng liên tiếp.
- **Tốc độ**: 60 / 90 / 120 s (default 90); only one-tap items (mcq single, tf statement cards, spot); +1 per correct,
  streak ≥ 3 doubles points (show "×2" as a Mark chip); wrong answer shows the right one for 900 ms.
- **Ghép cặp**: grid of 6 pairs (12 tiles, 3×4 portrait / 4×3 landscape) from match pairs, short flash cards (both sides ≤ 80
  chars) and mind-map `Label: detail` nodes; tap two tiles; match → both get a highlighter stroke and fade; miss → 6px
  shake (transform) + light haptic; up to 3 rounds; result = time (lower is better).
- Challenge picker = three IndexCards on the set screen sub-step; each shows its best score.

## 6. Đọc bài (read)

`#/read/<id>`: one scroll of the whole set in order. Sections as tab dividers (existing desk style), notes and mind maps
interactive, figures full width, each question shows its correct answer + explanation in a ruled card. Toggle "Che đáp
án": answers hidden behind a tap-to-reveal mark bar per question. Starts at a section when opened from the content list
(`#/read/<id>/<sectionIndex>`). Reuse `views/Key/key.ts` logic; share code, don't fork it.

## 7. Multi-part paste

Free AIs often stop mid-way. Editor gets "Dán phần tiếp" next to the source box: appends pasted text after a blank line.
Parser: later `# title` lines and meta lines before the first block of a part are ignored with `W_DUP_TITLE` (not errors),
and a part that starts with `--- ` continues the current section.
