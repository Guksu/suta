# Publishing benchmark: plain Claude Code vs suta

We gave the same requests, word for word, to two Claude Code setups and measured the resulting pages in a real browser.

- Plain: Claude Code with nothing installed.
- suta: Claude Code with only the suta plugin installed (entry skill and post-edit check hook).

Model, settings and tool permissions are identical. The only difference is the plugin.

The latest results (round 2) were measured with suta 0.6.0. The current version is 0.8.0, and the benchmark has not been re-run on it.

한국어: [benchmark.md](benchmark.md)

## Round 2: after the type, color and surface update (2026-10-07 · 16 pages per condition)

In round 1 the judges called suta's pages "clean but plain". We then re-analyzed the references for type, color and surfaces, and updated the skill from that analysis ([`research/2026-10-07-tone.md`](research/2026-10-07-tone.md), Korean). The references were 1,104 screens from 31 Korean apps, 19 websites and a set of design-feedback cases. The 1,104 screens are what remained of 1,116 collected after 12 that were not app screens were excluded. Only the suta side was re-run, with the updated skill (version 0.6.0).

- The plain side reuses the round 1 output. Prompts, model and settings are the same.
- The four requests with no brand or industry cue (login, dashboard, landing, cart) were run once more after adding the rule "with no cue, use the near-black default". The other four are from before that rule, which does not apply to them.

### At a glance

- The judgments moved toward suta. Scores are written suta : plain. The default judge model went from 7 : 25 to 11 : 21. The other judge model went from 14 : 18 to 19 : 13, so it now picks suta more often than plain.
- The tone metrics moved toward the references.
  - Size of the most-used text: 14 → 16px (references: 16).
  - Neutral surfaces besides the page background: 0 → 1 (references: 1–2).
  - Pages whose primary button is blue, indigo or violet: 8 → 0 of 16 (plain: 10 of 16).
- The defect metrics stayed at round 1 levels. Overflow, tiny text, small touch targets and strong effects are zero. One nested box appeared.
- Accessibility violations rose from 4 in round 1 to 13 (plain: 87). Almost all are `label-content-name-mismatch`, an `aria-label` that differs from the visible text. They are concentrated on one search-results page.
- The cost is about the same as round 1. The median time per page was 103 seconds (round 1: 96), and input tokens were 4.4× the plain side's.

![Pages built from the same request. In each pair, plain is on the left and suta round 2 on the right. These are the first three requests in order (run 1)](assets/benchmark-compare.jpg)

### Tone metrics

The reference websites (mobile 390px, 14 sites) were measured with the same script. Each reference value is the median, with the lower and upper quartiles in parentheses.

| Tone metric | Reference websites | Plain | suta round 1 | suta round 2 |
|---|---|---|---|---|
| Size of the most-used text (px, median) | 16 (13–16) | 13 | 14 | 16 |
| Share of text under 15px (%, median) | 59 (14–82) | 61.5 | 62.5 | 35.5 |
| Neutral surfaces besides the page background (median) | 2 (1–2) | 1 | 0 | 1 |
| Share of text in an accent color (%, median) | 0.5 (0–6.4) | 6.5 | 0 | 2.6 |
| Pages whose primary button is blue, indigo or violet | — | 10/16 | 8/16 | 0/16 |

- The amount of small text is not the target. The reference mobile sites also have more than half their text under 15px (median 59%). The target is the size of the body text, measured as the most-used text size.
- On the four no-cue requests, suta used near-black primary buttons, except on the landing page. There it chose a forest green, citing the character of the service ("organize your day calmly").

### Defect metrics

| Metric (16 pages, lower is better) | Plain | suta round 1 | suta round 2 |
|---|---|---|---|
| Pages that scroll sideways at 320px | 2/16 | 0/16 | 0/16 |
| Pages with text under 12px | 4/16 | 0/16 | 0/16 |
| Touch targets under 24px (total) | 27 | 0 | 0 |
| Boxes nested in boxes (total) | 41 | 0 | 1 |
| Gradients, blurs, large shadows (total) | 47 | 0 | 0 |
| Distinct font sizes (per page) | 8.1 | 4.1 | 4.1 |
| Accessibility violations (axe, total) | 87 | 4 | 13 |
| Card-like boxes (total) † | 126 | 27 | 29 |

† Descriptive only. More or fewer card-like boxes is not better or worse by itself.

### Judgment results

| Request | Default judge model (suta : plain) | Other judge model (suta : plain) |
|---|---|---|
| Detail `menu-detail` | 0 : 4 | 1 : 3 |
| Login `login` | 1 : 3 | 3 : 1 |
| Settings `settings` | 2 : 2 | 2 : 2 |
| Dashboard `dashboard` | 2 : 2 | 2 : 2 |
| Landing `landing` | 2 : 2 | 4 : 0 |
| Cart `cart` | 0 : 4 | 0 : 4 |
| Search results `search-results` | 1 : 3 | 3 : 1 |
| Bottom sheet `option-sheet` | 3 : 1 | 4 : 0 |
| **Total** | **11 : 21** (round 1: 7 : 25) | **19 : 13** (round 1: 14 : 18) |

Each pair was judged twice with the order swapped. Both orders picked the same side for 13 of the 16 pairs with each judge model. For the default judge model those 13 were plain 9 and suta 4. For the other judge model they were suta 8 and plain 5.

### Why the judges chose, and what is left

Reasons the judges gave for picking suta:

- Settings: clear sections and alignment, with account deletion set apart as a low-key link.
- Login: only the primary button is strong, and the social login buttons are clean, with the brand color of Kakao (a Korean messaging service).
- Landing: restrained hierarchy and consistent left alignment.
- Search results: a clear hierarchy of name, then rating, then distance and opening status.

Reasons the judges gave for picking plain. These are the next candidates for improvement.

- Photo placeholders (cart, search results, detail). suta used gray tiles with line icons and was called "wireframe-like". The plain side used emoji and illustrations. When a request does not allow image files, placeholders need to look more like photos (simple drawings with some color).
- A cart defect. One page from run 2 showed the empty-state message while the cart had items.
- Long values. In settings, an email address wrapped mid-word. It needs truncation.
- Link size. The judges still called the login page's "forgot password" and "sign up" links small and weak.

## Round 1 (history, 2026-10-07 · 16 pages per condition)

### At a glance

- suta's pages had far fewer defects.
  - Accessibility violations (axe) across the 16 pages fell from 87 to 4. 81 of the plain side's 87 were insufficient text contrast.
  - Boxes nested in boxes (41 → 0), gradients, blurs and large shadows (47 → 0) and touch targets under 24px (27 → 0) all went to zero.
  - Pages with text under 12px (4 → 0) and pages that scroll sideways at 320px (2 → 0) also went to zero.
  - Distinct font sizes per page halved, from 8.1 to 4.1.
- Some things did not differ. Neither side used `transition: all`. On the plain side, 14 of the 15 pages with motion already supported reduced motion.
- In the blind judgment, both judge models picked the plain side more often. Out of 32 judgments, the default judge model chose plain 25 times and the other judge model 18 times.
  - The most common reason suta lost was "clean but plain" (see [Why the judges chose](#why-the-judges-chose) below).
  - suta won when the plain page had a visible defect, such as a broken bar chart or a headline split mid-word (dashboard, landing).
- It cost more.
  - Time per page went from a median of 61 to 96 seconds.
  - Input tokens were 4.3× and output tokens 1.5×, because the agent reads the skill and pattern docs and runs the checks.

### All metrics

| Metric (lower is better) | Plain Claude Code | With suta |
|---|---|---|
| Pages that scroll sideways at 320px | 2/16 | 0/16 |
| Pages where a fixed bottom bar still covers content at the end | 0/16 | 0/16 |
| Pages with text under 12px | 4/16 | 0/16 |
| Touch targets under 24px (16-page total) | 27 | 0 |
| Boxes nested in boxes (16-page total) | 41 | 0 |
| Gradients, blurs, large shadows (16-page total) | 47 | 0 |
| Distinct font sizes (per page) | 8.1 | 4.1 |
| Centered multi-line paragraphs (16-page total) | 3 | 0 |
| Pages using `transition: all` | 0/16 | 0/16 |
| Pages animating width, height, position or margins directly | 1/16 | 0/16 |
| Pages with motion but no reduced-motion support | 1/16 | 0/16 |
| Accessibility violations (axe, 16-page total) | 87 (87 serious) | 4 (4 serious) |
| suta audit errors · warnings (per page) ※ | 0.1 · 5.9 | 0 · 0.1 |
| Card-like boxes (16-page total) † | 126 | 27 |
| Pages opening height via grid tracks (`grid-template-rows`) † | 0/16 | 5/16 |

※ suta's own standard, shown for reference only.

† More or fewer is not better or worse by itself (descriptive).
- Card-like boxes show a difference in how content is grouped.
- The grid-track technique is what suta recommends instead of animating height. It still recalculates layout every frame, just like animating height. The one plain-side case animated `width` and `max-height` directly.

### Judgment results

| Request | Default judge model (suta : plain) | Other judge model (suta : plain) |
|---|---|---|
| Detail `menu-detail` | 2 : 2 | 2 : 2 |
| Login `login` | 0 : 4 | 0 : 4 |
| Settings `settings` | 0 : 4 | 0 : 4 |
| Dashboard `dashboard` | 2 : 2 | 4 : 0 |
| Landing `landing` | 1 : 3 | 4 : 0 |
| Cart `cart` | 0 : 4 | 0 : 4 |
| Search results `search-results` | 0 : 4 | 2 : 2 |
| Bottom sheet `option-sheet` | 2 : 2 | 2 : 2 |
| **Total** | **7 : 25** | **14 : 18** |

Each pair was judged twice with the order swapped, so there are 4 judgments per request (2 runs × 2 orders). Both orders picked the same side for 15 of the 16 pairs with the default judge model (plain 12, suta 3) and for 14 pairs with the other judge model (plain 8, suta 6).

### Why the judges chose

The judges gave a one-sentence reason with each pick. These were the common ones.

Reasons for choosing plain:

- The settings page grouped sections in cards on a gray background, so the areas were distinct. suta divided them with lines only, which a judge called "flat".
- Social login buttons had brand colors and icons. suta's were identical white buttons.
- Links such as "forgot password" were blue and looked like links. suta's were gray text.
- More features, such as select-all and delete-selected in the cart.
- On desktop, the mobile column sat in a centered frame on a gray background. suta left a narrow column alone on white.

Reasons for choosing suta:

- The plain page had finishing defects: a bar chart that did not draw, wrapped axis labels, a headline split mid-word, a section title running into a card border, bullets hanging outside the margin.
- suta's left alignment and spacing were consistent, and the key figure was the largest element.

### Skill usage

- All 16 suta runs read the skill. The requests never mentioned suta.
- The most-read patterns were `layout-principles` and `motion-principles` (13 runs each), `quantity-stepper` (6) and `toast-stack` (4).
- The post-edit hook returned warnings 6 times and never blocked on an error.
- No tool call was denied for permissions in either condition.

### Interpretation: what suta should fix (addressed in round 2)

Reducing defects (accessibility, narrow screens, small text, nested boxes, effect overuse) worked as intended. Most losses in the judgment came from taking things out too far. These were the candidates for the next improvement.

- Screens with many groups, such as settings, conventionally use inset grouped lists on a gray background. Make them an exception to "boxes are the last resort".
- Buttons with brand guidelines (social login) are an exception to "emphasis in one or two places".
- Links should look like links (color or underline).
- When a single mobile column sits on a wide screen, show its edges with a background and frame.
- Taking things out means decoration, not features.

## Method

### Eight requests

One per screen type, written the way people usually ask (in Korean). The full text is in [`evals/benchmark/prompts.json`](../evals/benchmark/prompts.json).

| id | Screen type | Request (summary) |
|---|---|---|
| `menu-detail` | Detail | Cafe app menu detail: photo, name and price, size and shot options, quantity, add-to-cart button |
| `login` | Form | Login: email and password, three social logins, sign-up and password reset links, error state |
| `settings` | Settings | App settings: profile, notification toggles, language and theme, log out and delete account |
| `dashboard` | Dashboard | Seller dashboard: key metrics, recent orders, weekly sales bar chart, responsive |
| `landing` | Landing | Scheduling SaaS landing page: hero, three features, three pricing tiers, FAQ, footer |
| `cart` | Cart | Shopping cart: items (quantity, remove), coupon, payment summary, order button |
| `search-results` | List | Restaurant search results: search bar, filter chips, result list, empty state |
| `option-sheet` | Interaction | Option bottom sheet (drag to dismiss) and an added-to-cart toast, with natural animation |

Every request ends with the same sentence: "Make it a single index.html in the current folder, with CSS and JS inside, and no external libraries, CDNs or image files." This lets us measure every output under the same conditions.

### Runs

- Each request ran twice per condition (8 × 2 × 2 = 32 runs). Every run starts as a new session in an empty folder.
- Runs used `claude -p` (non-interactive). File writes were auto-approved inside the work folder, and all shell commands were allowed. This matches a person sitting next to the agent and approving each call. Non-interactive mode has nobody to approve, so anything not allowed is simply denied. Both conditions used the same settings.
- The suta condition loaded the plugin with `--plugin-dir`, in the same layout a marketplace install uses (manifest + `skills/`), and the plugin folder was made readable (`--add-dir`). The requests never mention suta, because whether the skill triggers on its own is part of what we measure.
- Tool calls denied for lack of permission were recorded for every run. A first attempt allowed only read-only shell commands, and the suta runs ended without being able to read the pattern docs or run the checker. All 32 runs were redone with the settings above.

### Measurements

Each output (`index.html`) was opened in Chromium and measured from rendered values. The measuring code is separate from suta's checker.

| Metric | How it is measured |
|---|---|
| Sideways scroll at 320px | Whether the document scrolls horizontally at 320px wide |
| Text cut off or spilling out of its box (from 2026-11) | At 390 and 1280px, whether text runs past the left or right edge of the box that clips it (`overflow-x: hidden`) or of the nearest box with a border or background. Ellipsis truncation, screen-reader-only text (`clip: rect(0 0 0 0)`, `clip-path: inset(50%)`) and text entirely outside its box (the next carousel slide) are excluded. The walk up the ancestors stops at scroll containers (either direction) and at `position: fixed` elements, since that text is scrolled into view or not clipped by its ancestors. The logic is in `scripts/lib/clipCheck.ts` |
| Table columns outside the first 390px screen (from 2026-11) | At 390px, in the row with the most visible cells among a table's first five rows, whether any cell extends past the visible width (the overlap of its sideways-scrolling box and the screen). A table left to scroll sideways keeps key columns off the first screen. The screen width is `clientWidth` (390): when a page overflows sideways, `innerWidth` in mobile emulation grows to the content width (fixed 2026-11-09) |
| Text under 12px | Computed font size of elements that hold text directly, at 390px |
| Touch targets under 24px | Links, buttons and inputs whose shorter side is under 24px (links inside sentences excluded; checkboxes and radios include their label) |
| Card-like boxes | Elements with rounded corners plus a border, a background different from their surroundings, or a shadow. Exclusions are listed below the table |
| Boxes nested in boxes | Card-like boxes sitting inside another card-like box |
| Gradients, blurs, large shadows | Elements with a large gradient background, `backdrop-filter`, a shadow blurred 16px or more, or gradient text |
| Distinct font sizes | Number of distinct computed sizes among visible text |
| Centered paragraphs | Text blocks of two or more lines that are center-aligned |
| `transition: all` | Whether any element has a computed `transition-property` of `all` with a non-zero duration |
| Layout animation | Whether any transition or `@keyframes` animates width, height, position or margins |
| Reduced-motion support | Whether a page with motion has a `prefers-reduced-motion` rule (CSS or script) |
| Accessibility violations | [axe-core](https://github.com/dequelabs/axe-core) 4.14 with the WCAG 2.0, 2.1 and 2.2 A and AA rules. Serious and critical impacts are counted separately |
| suta audit | suta's own layout and motion check (`skills/suta/scripts/audit.mjs`) on the same file. This is suta's own standard, so it is shown for reference only |
| Tone (from round 2) | Five metrics, described below the table |

Card-like boxes leave out buttons, inputs, images, anything smaller than 48×32px, circles and pills, and elements named as controls (avatars, chips, toggles, segments and so on). More or fewer card-like boxes is not better or worse by itself, so this metric is descriptive only.

The tone metrics look at text within the first six screen heights (844 × 6) at 390px wide. The screen stays 390×844 even when a page overflows sideways (from 2026-11-09). Each piece of text is weighted by its character count, not counting spaces. The reference websites were measured the same way. The five metrics are:

- the size of the most-used text
- the share of text under 15px
- the share of text in an accent color (saturation 0.35 or more)
- the number of distinct wide neutral surfaces besides the page background
- the hue of the widest button filled with a saturated color

Only the initial state is measured. Parts that open on a tap, such as a bottom sheet, do not count toward the layout metrics. The motion metrics read computed styles and the whole stylesheet, so they do include closed elements.

### Blind judgment (reference)

For each request and run, the two pages' screenshots (full mobile page at 390px, first desktop screen at 1280px) were shown only as A and B, and a judge picked one. The judge could also answer "tie", which counts as half a point for each side. Neither round had any ties.

- The judge is a fresh Claude Code session without the plugin. Each pair was judged once by the same model that built the pages (the default judge model) and once by a different model (the other judge model).
- The criterion was "the one an experienced product designer would approve to ship as is". The judge was not told suta's rules.
- In the full mobile-page capture, fixed elements (top bars, bottom button bars) were moved to where they appear at the start or end of scrolling. Captured as is, a bottom bar lands in the middle of the page and looks like it covers content. The first judgment used captures with this problem, so it was redone after the fix. From round 2, bottom `position: sticky` bars have the same problem and are returned to their place in the document flow. The capture is cut at 2,400px, so from 2026-11-09 bottom fixed bars are placed at the end of the captured area rather than the end of the document. Before that, a bottom bar was cut off on pages longer than 2,400px (5 of 6 pages in the seventh set's stay listing; none in earlier sets). From the same date the screen size is read once before fixed elements are moved: moving a bar wider than the screen makes the page overflow sideways and the viewport height grow, and placing the bar with the grown value drew it too high (1 page in this set, 1 in the fifth set).
- Each pair was judged twice with the order swapped, to cancel out any bias toward whichever comes first.
- This is a model's judgment, not a human evaluation.

### Per-criterion judgment (since 2026-11)

A judge that picks one page answers from its overall impression. How well the requested things were built and how much was added beyond the request end up in one number, and the one-sentence reason rarely says what to fix. `judge.mjs --mode rubric` separates the two.

- The judge first lists, for each page, the sections, features and data items that the request does not mention. It is not asked whether they are good or bad.
- It then compares the two pages only within what the request names, and picks A, B or tie on four criteria.

| Criterion | Question |
|---|---|
| Request coverage | Is everything the request names present, and as requested? |
| Hierarchy | Among the requested content, is what should be read first placed first and largest? |
| Controls | Do the requested controls (buttons, choices, inputs) show what they do and their current state at a glance? |
| Finish | Are spacing, alignment, type sizes and contrast consistent, with nothing clipped, overlapping or overflowing? |

- The winner is not asked for. It is the side that won more criteria; equal counts are a tie.
- The prompt gives no example of what counts as outside the request, because a judge looks for any word it is given. It does not contain suta's rules either.
- For each criterion we also count whether the two order-swapped judgments picked the same side. A criterion with low agreement depends on position.
- "Compare only within the request" points the same way as suta's own principle (do not add sections that were not requested). So it is reported next to the pick-one judgment, not in place of it.
- The questions and the aggregation live in `scripts/lib/judgeRubric.ts`.

## Limitations

- The sample is small, at 8 requests × 2 runs per condition. Small differences may be chance. Every run's values are in [`evals/benchmark/results.json`](../evals/benchmark/results.json) (round 2) and [`results-r1.json`](../evals/benchmark/results-r1.json) (round 1).
- Round 2 re-ran only the suta side. The plain side is round 1 output. The pages for the four no-cue requests were made after one more rule was added, so the 16 suta pages were not all made by exactly the same skill.
- Round 2 used suta 0.6.0. The skill has changed since then (current version 0.8.0), and these numbers have not been measured on it.
- One model and one setting were used. Results may differ with other models or thinking levels.
- Some metrics overlap with what suta prevents (nested boxes, `transition: all` and so on). In other words, they measure suta's claimed effect with code independent of suta's checker. Accessibility (axe) is a third-party standard.
- This set only looks at the initial state. Screens after interaction and actual behavior are not measured. Since 2026-12, an interaction-heavy request set is measured separately with `interact.mjs` (see "Interaction checks" below).
- The judgment reflects a model's taste. The default judge model is the model that built the pages, so it may favor what it usually produces. That is why the other judge model judged as well. In round 2 the two disagree: out of 32 judgments, the default judge model picked suta 11 times and the other judge model 19 times. In round 1 they picked plain 25 and 18 times. No human designer evaluated the pages.
- The judge sees only the first desktop screen, so some "the bottom bar covers the last row" complaints disappear once you scroll. The metric measured at the end of scrolling is 0 in both conditions.
- Every output is a single HTML file, which differs from real projects (React and so on). The format was fixed so both conditions are compared on equal terms.

## Re-running

This calls the claude CLI 32 times, so it takes time and usage (about 30 minutes at 4 at a time).

```bash
npm i --no-save playwright axe-core && npx playwright install chromium
node scripts/benchmark/run.mjs --out ../suta-bench --repeats 2 --concurrency 4   # runs (re-run the same command to resume)
node scripts/benchmark/measure.mjs --out ../suta-bench                          # measure
node scripts/benchmark/judge.mjs --out ../suta-bench                            # blind judgment (optional)
node scripts/benchmark/judge.mjs --out ../suta-bench --mode rubric              # per-criterion judgment (optional) → judgments-rubric.json
node scripts/benchmark/report.mjs --out ../suta-bench                           # aggregate → evals/benchmark/results.json (--name changes the file name, --about the description)
node scripts/benchmark/archive.mjs --out ../suta-bench --name <name>             # keep the output → evals/benchmark/artifacts/<name>.json.gz
node scripts/benchmark/fidelity.mjs --out ../suta-bench                          # request fidelity (fidelity prompt set only, optional) → fidelity-summary.json
node scripts/benchmark/interact.mjs --out ../suta-bench                          # interaction checks (interaction prompt set only, optional) → interactions.json, before report.mjs
```

### Interaction checks (since 2026-12)

`interact.mjs` operates the generated pages in a real browser and judges 20 checks. The checks and requests are in `evals/benchmark/interaction-prompts.json`. They cover whether focus moves into a dialog and returns, whether it reopens right after closing, whether repeated taps are handled once, whether a drag that pauses before release stays put, whether a 60-character name without spaces overflows, and so on.

The judging code is the same for every page. Only the selectors and the way to open each part differ, and those are in `evals/benchmark/interaction-adapters.mjs`. Generated pages have a different structure on every run, so new runs need their adapters written first. Keep the new adapters in another file and point to it with `--adapters <file>` (for example `evals/benchmark/interaction-adapters-v0360.mjs` or `interaction-adapters-v0360-modal.mjs`). Use `--only cart-edit` (a request), `--only suta/cart-edit-1` (a run) or `--checks esc,undo` (checks) to run a part. It stops without measuring if any run's output is missing. Results are kept, broken, not applicable or tool error, and `report.mjs` refuses to aggregate while any tool error remains.

### Provided files and earlier versions (since 2026-11)

- A request set with `seed` (`[{ "from": "demo/public/photos", "to": "photos" }]`) copies those files into each run's work folder first, so the run starts with photos as a real project would. Both conditions get the same files.
- `run.mjs --plugin-root <folder>` loads the plugin from that folder for the suta condition. To compare with an earlier version, pass a folder unpacked with `git archive <commit> skills .claude-plugin`.
- `run.mjs --allow-tools Bash,Read` sets the tools that run without approval. The default is `Bash`, and every earlier measurement ran with the default. If the model takes a screenshot of its own page, saves it outside the working folder and is refused when it tries to read it, the run ends without the model having seen the page. Give both conditions the same value, and confirm that the number of permission refusals in the results (`permissionDenials` in `meta.json`) is 0.

### Keeping the generated output (since 2026-11)

The run folder lives outside the repository and is gone once measuring ends. Runs before 2026-11 left only the aggregate JSON and comparison images, so their pages cannot be reopened. `archive.mjs` packs three things per run into one file in the repository.

- The text files of the output (`index.html` and so on, up to 1 MB per file)
- `meta.json` (time, cost, tool-call counts)
- The order of tool calls (`trace`): which files were read and written, and which commands ran. File contents and the runner's folder path are left out.

The full transcript and the screenshots are not included. Screenshots come back when you unpack the bundle and measure again.

```bash
node scripts/benchmark/archive.mjs --list <name>                                  # skill files read and tool calls per run
node scripts/benchmark/archive.mjs --restore <name> --out ../suta-bench-restored  # unpack into runs/<condition>/<id>/ (empty folder only)
node scripts/benchmark/measure.mjs --out ../suta-bench-restored                   # measure and capture the unpacked output again
```

Use a short work path outside the repository. When a model mistypes a long path, the write lands outside the work folder, gets blocked, and the run ends without output.

### Request fidelity (since 2026-11-26)

`fidelity.mjs` measures whether a page kept the details written in the request. The design is in section 4 of `docs/research/2026-11-26-fidelity.md`.

- The list of requests split into single requirements is `evals/benchmark/fidelity/requirements.json`. It has 6 requests and 114 requirements.
- Each requirement opens `index.html` fresh in a real browser (Chromium). This keeps one requirement's interactions from leaking into the next. Several checks inside one requirement share a page when they use the same viewport, state and interactions.
- It reads computed styles. A computed style is the actual value after the browser applies all CSS. It also reads box coordinates, text and attributes.
- It does not find elements with CSS selectors. Every generated page uses different class names.
  - It finds elements by role and accessible name. The accessible name is the name a screen reader reads (for example, the '담기' button).
  - It finds cards and rows by the data text in the request (menu names and so on). From each text it climbs the ancestors and takes the lowest one that has a sibling holding another of those texts.
  - It also finds elements by relation: a header or bar pinned to the top or bottom of the screen, or an element near another one.

Each requirement gets one of five results.

| Result | Meaning |
|---|---|
| met | Matches the expected value. Tolerances are in the table below |
| violated | Differs from the expected value. The difference is recorded |
| not-found | The target or the element to interact with was not found. It may be the page's fault or a gap in the finding rules, so it is counted apart from violated |
| needs-judge | Cannot be checked by machine (`type: judge`) |
| unsupported | Uses grammar this checker cannot read yet. The keys that caused it are recorded |

There are two fidelity rates. Neither counts needs-judge or unsupported in the denominator.

- Strict: met ÷ (met + violated + not-found)
- Lenient: met ÷ (met + violated)

`fidelity-summary.json` gives both per condition. It also splits them by requirement kind (`kind`), by whether the requirement conflicts with a suta default, and by requirement position in thirds. It also holds the not-found rate and the count of each unsupported reason.

Each requirement has one check (`check`). The grammar stays small; a requirement that needs several checks groups them.

- There are twelve check types (`type`).
  - Values on the page: `style` (computed style), `attr` (accessibility state or attribute), `text`, `exists` (present or visible), `count` (number visible)
  - Layout: `columns` (number of columns), `spacing` (gap between rows and cells), `order` (reading order, same row, horizontal scrolling, aligned right edges of text, numbers sorted)
  - After an interaction: `focus` (where focus is), `motion` (length and direction of movement, smooth scrolling), `timing` (when something appeared and disappeared)
  - Not checkable by machine: `judge` (a question `ask` for the judge model)
- Groups: `checks` is met only when all are met; `anyOf` is met when one is met. Children inherit the parent's keys (viewport, state, interactions, target, property). Requirements with several valid implementations (a strikethrough or a checked state, `aria-pressed` or `aria-checked`) use `anyOf`.
- Targets: role and accessible name (including the regex `nameMatches`), text, repeated unit (`unit`), bars pinned to the screen (`pinned`), an open dialog (`dialog`) and skeletons (`blank`, painted boxes with no text). Add `near`, `within`, `inner`, `nth`, and the filters `containsText` (holds that text) and `live` (inside a live region).
- Interactions: click, hover, focus, long press, drag (start point `from: "top"`), type, key press, scroll and wait. With `reducedMotion: true` the browser opens with reduced motion on.

Some values are read the way the page shows them.

- Accessibility states (`aria-checked`, `aria-expanded`, `aria-disabled`, `aria-selected`) fall back to the native state when the attribute is missing. Examples are a checkbox's `checked`, a `details` element's `open`, and `disabled`.
- When an element's background is transparent, it reads the color of the nearest painted ancestor. Blur, filter and strikethrough show even when set on an ancestor, so ancestors are read too.
- A hidden radio or checkbox looks like its visible `label`. If the `label` is visible, the input counts as visible, and clicks go to the `label`.
- Text inside `script` (data arrays) does not count as text on the page.

Tolerances:

| Value | Tolerance |
|---|---|
| Width, height and gaps measured from boxes | 1px |
| Computed lengths (font size, radius, border) | 0.5px |
| Expected values under 4px | a quarter of the value (so 0px does not pass a 1px line) |
| Color | distance 2 (sum of RGB channel differences) |
| Length of a movement | 20ms |

`motion` starts recording right before the last interaction. On every frame it collects `document.getAnimations()` and `style` changes made by scripts, then reports length, properties and box movement. Transitions that only change color (a hover background) and movements shorter than 20ms do not count. The same recording will serve before-and-after comparisons when entrance and scroll motion is improved. `timing` checks every 50ms after the last interaction whether the target is visible.

Some rules separate not-found from violated.

- A target found by scanning the whole page (text, skeleton) that is missing is violated. The finding rule cannot fall short.
- When the role-based target exists but nothing passes the filter, it is violated. An example is a footer without '사업자' (business info).
- When other units of the same list are found but this item is not, it is violated. An example is a row that does not come back after undo.
- When the role-based target itself is missing, it is not-found. The page may have left out the role, or the rule may fall short.

Of the 114 requirements, 111 (97%) are checked by machine and 3 need a judge (P01 and F02 on tone, I06 on real company names). None are unsupported. Where a check could not carry the whole meaning, `check.note` says what is missing. See the support range like this.

```bash
node scripts/benchmark/fidelity.mjs --coverage    # no browser; supported, unsupported and judge counts per request, and unsupported reasons
```

Sample pages for testing the checker are in `evals/benchmark/fidelity/fixtures/`. Each of the six requests has one page that keeps it, and `bakery-pickup` also has a page that breaks it on purpose in 11 places. The checker writes results into the run folders, so run it on a copy.

```bash
cp -r evals/benchmark/fidelity/fixtures /tmp/fidelity-fixtures
node scripts/benchmark/fidelity.mjs --out /tmp/fidelity-fixtures   # kept pages 111/111 met (3 judge), broken page 11 violated
```

