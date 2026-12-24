# suta: screen comparisons

[README](../README.md) · [한국어](comparisons.md)

## Screen comparisons

We gave Claude Code the requests below. One side had nothing installed. The other side had only suta installed. Model and settings were the same.

### Three screens rebuilt after the modal fix: no suta vs suta 0.36.0 (Claude Opus 5.6, December 2026)

In the measurement right below, screens built with a development build of suta 0.36.0 passed only 61 of 67 interaction checks. We fixed the modal pattern, finished 0.36.0 and ran the three interaction-heavy requests again: cart, my bookings and team members. The requests and the checks are the same as in the [earlier measurement](#three-interaction-heavy-screens-no-suta-vs-suta-0350-claude-opus-56-december-2026). Only the suta side was run, once per request. The screens without suta are the ones built back then.

![Results for the same three requests. Top: no suta (AS-IS). Bottom: suta 0.36.0 (TO-BE)](assets/modal-remeasure-as-is-to-be.jpg)

From left: cart, my bookings (390px), team members (1280px).

| Interaction checks passed | No suta | suta 0.35.0 | 0.36.0 development build | suta 0.36.0 |
|---|---|---|---|---|
| Cart | 17/19 | 19/19 | 19/19 | 18/19 |
| My bookings | 23/25 | 25/25 | 23/25 | 23/25 |
| Team members | 23/23 | 23/23 | 19/23 | 23/23 |
| **Total** | **63/67** | **67/67** | **61/67** | **64/67** |

| Three screens | No suta | suta 0.36.0 |
|---|---|---|
| Accessibility violations (axe) | 0 | 0 |
| Pages that scroll sideways at 320px | 0/3 | 0/3 |
| Card-like boxes (per page) † | 2.67 | 1.67 |
| Distinct font sizes (per page) | 5.67 | 6 |
| suta audit warnings (per page) ※ | 5.33 | 1.33 |
| Generation time (median) | 248 s | 264 s |
| Generation cost (total) | $3.43 | $4.72 |

† More or fewer is not better or worse by itself. ※ suta's own rules, for reference only. The page metrics without suta were measured again with the same tools as this run.

- **The modal fix worked.** All four failures on the team members page are gone: two dialogs that did not reopen right after closing, and two that let the page behind scroll. This run read the modal pattern's document and copied the fixed approach.
- **Three checks still failed.** In my bookings, the reschedule sheet and the cancel confirmation do not reopen when pressed within 0.2 seconds of closing. In the cart, a 60-character name without spaces pushes the close button of the options sheet off screen. The screens without suta failed the same checks in the same places.
- **We cannot say suta is better at interactions.** The score is 64 to 63, and the only difference is reopening the cart's options sheet. The 67/67 for 0.35.0 was also a single run. Three versions, one run each, gave 67, 61 and 64. This cannot tell a version effect from run-to-run variation.
- **Each miss has its own cause.** The my bookings run wrote its own backdrop and left it catching presses for the 0.3 seconds it takes to fade. The bottom sheet pattern has a line that prevents this, but nothing explained why it was there, and the model did not copy it. The cart left its title cell unable to shrink. The checklist that covers both (`references/stress-check.md`) was read by all three 0.35.0 runs and by none of these three. Reading it is not enough by itself: the development build's my bookings run read it and still failed the same two checks.
- **So we changed the entry document, and have not measured since.** It now tells the model to read that checklist and try it on any screen with dialogs, sheets, swipes or submits, and it states both rules where they are always read. No newly generated screen confirms the effect yet.

Limits: each request was run once. The first three runs were cut off by a usage limit and are not in the tables (total spend including them was $7.12). The interrupted cart run did leave a page behind, and it passed 19 of 19 when we checked it for reference. The 18/19 in the table is the same version and the same request. The cart and my bookings runs went in parallel, and their screenshot folders briefly overlapped. The runs without suta used Claude Code 2.1.357 and these used 2.1.358. The people who make suta chose the checks. Measured in Chromium only.

Totals are in `evals/benchmark/interaction-v0360-results.json`, the generated output is in `evals/benchmark/artifacts/interaction-v0360.json.gz`, and the per-page selectors are in `evals/benchmark/interaction-adapters-v0360-modal.mjs`. You can try the six screens in the image above on the front page of the [demo site](https://guksu.github.io/suta/?lang=en). [Work log](worklog/2026-12-24-modal-remeasure.md) (in Korean)

### After reworking color, type and layout: suta up to 0.35 vs a suta 0.36.0 development build (Claude Opus 5.6, December 2026)

In the two measurements below, the screens suta produced looked different from real apps when placed side by side: beige backgrounds with green buttons, too much bold text, and figures pushed to opposite edges. We measured 46 real app screens and 24 admin tools, [wrote down the differences](research/2026-12-24-real-app-gap.md) (in Korean), changed the tokens, components and conventions, and ran the same six requests again.

The requests are word for word the same as in the two sections below. This time only the suta side was run, once per request. AS-IS shows the suta screens from the earlier measurements: 0.35.0 for the cart, my bookings and team members, and a development build after 0.32.0 (commit 9a35aa4) for the order home, budget and dashboard. The model was the same in all three measurements.

![Five of the requests at 390px. Top: earlier suta (AS-IS). Bottom: a suta 0.36.0 development build (TO-BE)](assets/real-app-as-is-to-be.jpg)

From left: cart, my bookings, budget, order home, seller dashboard.

![Two of the requests at 1280px. Top: earlier suta (AS-IS). Bottom: a suta 0.36.0 development build (TO-BE)](assets/real-app-web-as-is-to-be.jpg)

Left: team members. Right: seller dashboard.

Share of text set in bold (600 or heavier), counted over the characters visible on the page:

| Screen | No suta | suta up to 0.35 | suta 0.36.0 development build |
|---|---|---|---|
| Cart (390px) | 67% | 69% | 38% |
| My bookings (390px) | 76% | 69% | 27% |
| Order home (390px) | 49% | 73% | 30% |
| Budget (390px) | 47% | 58% | 32% |
| Team members (1280px) | 11% | 18% | 3% |
| Seller dashboard (1280px) | 49% | 51% | 13% |

| Six screens | No suta | suta up to 0.35 | suta 0.36.0 development build |
|---|---|---|---|
| **Interaction checks passed (cart, my bookings, team members)** | 63/67 | 67/67 | **61/67** |
| Accessibility violations (axe, per page) | 0 | 0 | 0 |
| Pages that scroll sideways at 320px | 0/6 | 0/6 | 0/6 |
| Pages with text under 12px | 1/6 | 0/6 | 0/6 |
| Card-like boxes (per page) † | 4.5 | 0.67 | 0.33 |
| Distinct font sizes (per page) | 7.33 | 6.17 | 7.17 |
| Share of text in an accent color (%, median) † | 12.6 | 3.9 | 5.7 |
| suta audit warnings (per page) ※ | 8.83 | 3.83 | 1.17 |
| Generation time (median) | 177 s | 198 s | 198 s |
| Generation cost (total) | $5.85 | $7.94 | $8.75 |

† More or fewer is not better or worse by itself. ※ suta's own rules, for reference only. The first two columns are the earlier runs measured again with the same tools.

- **The look changed as intended.** Beige backgrounds and weights of 700 or more are gone from all six screens. Sections separated by gray bands, a delete button that is always visible, date blocks, a bar with one color per category and a dashboard with a side menu all appeared in the screens the model built.
- **Interaction checks got worse.** They went from 67 of 67 to 61, which is also below the side without suta (63). Four failures are dialogs that do not reopen when pressed 0.1 seconds after closing. Two are dialogs on the team members page that let the page behind scroll when the wheel turns. The cart passed all 19 of its checks.
- **The cause is closing a dialog only after its exit motion ends.** The browser blocks the page behind until the dialog is closed, so presses during that time are lost. suta's modal pattern worked this way, and the team members run read its document and copied it. The pattern did not stop the wheel either. The my bookings run did not read the pattern document and wrote the same approach on its own. The earlier cart and my bookings screens built without suta used it too, which is where three of their four failures came from. The three earlier suta screens were built another way and did not hit it.
- **We fixed the modal pattern.** A page made from the example in its document passes all nine checks we ran (eight on the dialog, one on the page). The example before the fix fails two. The screens in this table come from the 0.36.0 development build before the fix. The section above has the screens rebuilt after it (64/67).
- **The number of font sizes went up**, from 6.17 to 7.17 per page.

Limits: each request was run once. There was no blind judgment, so "looks better" is our own reading of the captures. The problems were found in these same six screens, so the gain may not carry over to other requests. Measured in Chromium only.

Totals are in `evals/benchmark/real-app-results.json` and `real-app-before-results.json`, and the generated output is in `evals/benchmark/artifacts/real-app-v0360.json.gz`. [Work log](worklog/2026-12-24-real-app-visuals.md) (in Korean)

### Three interaction-heavy screens: no suta vs suta 0.35.0 (Claude Opus 5.6, December 2026)

The "Three product screens" set below only measured the first screen as it loads and basic keyboard movement. This time the screens have bottom sheets, confirmation dialogs, menus, swipe to delete, undo notices and slow server responses, and we operated them in a real browser. You can try the three screens without suta in ["One request, two results"](https://guksu.github.io/suta/?lang=en) on the demo site. The suta side there now shows the screens rebuilt with 0.36.0. The 0.35.0 screens from this section are kept only in the archived output.

- `cart-edit`: the cart of a side-dish shop's pickup app, mobile. Changing quantities, swiping a row to delete, undo, an options sheet, and an order that takes 1.5 seconds.
- `team-members`: the team management table of an internal work tool, desktop and mobile. A "more" menu per row, a removal confirmation and an invite dialog.
- `my-bookings`: "My bookings" in a hair salon booking app, mobile. Tabs, a reschedule sheet and a cancel confirmation.

The requests only describe the features. They do not mention what we check, such as focus, repeated taps or long names. The requests and the 20 checks were written to `evals/benchmark/interaction-prompts.json` before the runs and were not changed after we saw the results. The conditions are Claude Code without suta and Claude Code with suta 0.35.0 (main at `34d48aa`). The model is `claude-opus-5-6` in both, and each condition ran once (6 runs).

![First-run results for the same 3 requests. Top: without suta (AS-IS). Bottom: with suta (TO-BE)](assets/interaction-as-is-to-be.jpg)

The top row is without suta (AS-IS) and the bottom row is with suta (TO-BE). From left: cart, cart with the options sheet open, my bookings, my bookings with the reschedule sheet open (all at 390px), and team members (1280px).

| 3 screens per condition | Without suta | With suta |
|---|---|---|
| Interaction checks passed (real browser) | 63/67 | 67/67 |
| Accessibility violations (axe, per page) | 0 | 0 |
| Pages that scroll sideways at 320px | 0/3 | 0/3 |
| Pages with text under 12px | 0/3 | 0/3 |
| Touch targets under 24px (per page) | 0 | 0 |
| Card-like boxes (per page) † | 2.67 | 0.67 |
| Share of text in an accent color (%, median) | 12.2 | 1.1 |
| Distinct font sizes (per page) | 5.67 | 4.33 |
| suta audit warnings (per page) ※ | 5.67 | 2.33 |
| Generation time (median) | 248 s | 272 s |
| Generation cost (median, total) | $0.99, $3.43 | $1.44, $4.32 |

† More or fewer is not better or worse. ※ suta's own standard, shown for reference only.

| Interaction check | Without suta | With suta |
|---|---|---|
| Dialogs: focus moves in, stays in and returns; Esc; background locked; named | 30/30 | 30/30 |
| Dialogs: reopening 100 ms after closing | 2/5 | 5/5 |
| Slow response: pressing the button repeatedly | 4/4 | 4/4 |
| Sheets: drag down to close; drag, pause and release | 4/4 | 4/4 |
| Swipe to delete: swipe, pause and release; vertical scroll; delete by keyboard | 3/3 | 3/3 |
| Notices: undo; live region; not covering the main button | 7/7 | 7/7 |
| Menus: keyboard use; fully on screen | 2/2 | 2/2 |
| 60-character name without spaces at 320px | 6/7 | 7/7 |
| Reduced motion | 5/5 | 5/5 |

- **Most interactions were the same.** Without being asked, this model traps and returns focus, ignores repeated taps, restores undone rows in place and follows reduced motion. Without suta it still passed 63 of 67 checks.
- **Three of the four differences are the same defect.** On the screens built without suta, the options sheet in the cart and the reschedule sheet and cancel confirmation in my bookings do not open again if you press within 0.2 seconds of closing them. The closing window still covers the page and takes the press. After 0.35 seconds they open. The suta screens give presses back to the page as soon as closing starts.
- **The fourth is a long name.** In the cart built without suta, a 60-character name with no spaces cuts off the options sheet title and pushes the close button off screen (944px).
- **So this measurement does not show that interactions are much better with suta.** The differences came from edge cases: pressing again very quickly and a very long name. The visible change is again the design. The suta screens use fewer boxes and less accent color. In the cart, the screen without suta drew pictures of the dishes, while the suta screen used text only. We did not judge which looks better.
- **suta cost about 1.3 times as much**: $3.43 against $4.32 in total.

Conditions and limits:

- Each condition ran once. The 4-of-67 difference comes from two screens and could change on another run.
- The people who make suta chose the checks, and several of them also appear in suta 0.35.0's own checklist (`references/stress-check.md`), including reopening and long names, where the four differences are. All three suta runs read that checklist. So this table is close to asking whether suta's advice was followed, which favors suta.
- There are differences outside the checks too. In the suta team members screen, a notice disappears after 4 seconds even while the mouse is over it, and it has no close button. Without suta, the notice stays while hovered and has a close button. On the other hand, my bookings without suta loses keyboard focus while saving and canceling.
- The first measurement gave 66/68 and 68/68. An independent review found two mistakes in the checker. The reopening check used a scripted click instead of a real press and missed two windows in my bookings. The long-name check also counted the invite dialog, which never shows a name, once for each condition. We kept the criteria, fixed the checker and measured all six screens again.
- The checker judges both conditions with the same code. Only the selectors and the way to open each part differ per screen (`evals/benchmark/interaction-adapters.mjs`). We confirmed that each check catches a deliberately broken page, and three passes over the six screens with the fixed checker gave the same result.
- We measured in Chromium only. We did not check real phones, Safari or screen readers.
- The runs took place in the Claude Code cloud environment, which includes skills unrelated to suta in both conditions.

The aggregate is `evals/benchmark/interaction-results.json` and the output archive is `evals/benchmark/artifacts/interaction-v0350.json.gz`. [Work log (Korean)](worklog/2026-12-24-interactive-comparison.md)

### Three product screens: no suta vs current suta (Claude Opus 5.6, December 2026)

This measurement was made to replace the 0.14 comparison in the README with a current one. It uses three requests that were already in the repository, word for word.

- `budget-month` (`evals/benchmark/breadth-prompts.json`): the "this month" summary of a budgeting app, mobile. Income, spending and remaining budget, spending in 8 categories with the ones over budget, recent entries and a bottom menu.
- `noodle-home-full` (`evals/benchmark/app-pilot2-prompts.json`): the home screen of a noodle shop's pickup ordering app, mobile. Rating and reviews, search, categories, sorting, the top 3 by orders, discounts and sold-out items, add-to-cart with an order bar, and a bottom menu. Both conditions received food photos in the working folder, and the request gives the file names for the 9 menu items.
- `dashboard` (`evals/benchmark/prompts.json`): the first screen of a seller dashboard for an online shop, desktop and mobile. Key figures, recent orders and a bar chart of this week's sales.

There are two conditions. One is Claude Code without suta. The other is Claude Code with the suta plugin loaded. suta is main at `9a35aa4` (0.32.0 plus the workflow for existing screens and the browser check). The model is `claude-opus-5-6` in both conditions, and each condition ran once (6 runs).

![First-run results for the same 3 requests. Top: without suta (AS-IS). Bottom: with suta (TO-BE)](assets/product-as-is-to-be.jpg)

The top row is without suta (AS-IS) and the bottom row is with suta (TO-BE). From left: budget summary (first screen at 390px), order app home (first screen at 390px), seller dashboard (first screen at 1280px). Credits for the food photos are in [Image credits](assets/CREDITS.md).

| 3 screens per condition | Without suta | With suta |
|---|---|---|
| Accessibility violations (axe, per page) | 0 | 0 |
| Pages that scroll sideways at 320px | 0/3 | 0/3 |
| Pages with text cut off or spilling out of its box (390, 1280) | 0/3 | 0/3 |
| Pages where a fixed bottom bar still covers content at the end | 0/3 | 0/3 |
| Touch targets under 24px (per page) | 0 | 0 |
| Pages with text under 12px | 1/3 | 0/3 |
| Gradients, blurs, large shadows (per page) | 0 | 0 |
| Card-like boxes (per page) † | 6.33 | 0.67 |
| Share of text in an accent color (%, median) | 13.1 | 6.4 |
| Distinct font sizes (per page) | 9 | 8 |
| suta audit warnings (per page) ※ | 12.33 | 2 |
| Generation time (median) | 142 s | 139 s |
| Generation cost (median, total) | $0.83, $2.42 | $1.18, $3.61 |

† More or fewer is not better or worse. ※ suta's own standard, shown for reference only.

| Request | Without suta | With suta |
|---|---|---|
| `budget-month` | Fills the top summary with solid yellow. 5 pieces of text under 12px. 0 card-like boxes, 17.5% accent-colored text. 104 s, $0.67 | `warm-everyday` preset (warm background, green progress bars). No text under 12px. 1 card-like box, 11.8% accent-colored text. 124 s, $1.02 |
| `noodle-home-full` | Dark green header, text tabs, a one-column row list and a sort dropdown. 15 card-like boxes, 8.4% accent-colored text. 167 s, $0.83 | Photo category row, filled sort chips, a two-column grid, rank chips and a black order bar (`screen-kit` and `bottom-nav` parts). 1 card-like box, 4.8% accent-colored text. 185 s, $1.41 |
| `dashboard` | Dark green side menu, a row of figure cards, a grouped bar chart, a "to do" panel and status chip filters. 4 card-like boxes, 13.1% accent-colored text. 142 s, $0.91 | Top menu, figures and the bar chart on one surface, and a table. `clean-product` preset (blue). 0 card-like boxes, 6.4% accent-colored text. 139 s, $1.18 |

- **With this model, the screens made without suta had almost no measured defects.** Accessibility violations, sideways overflow, clipped text and touch targets under 24px were 0 in both conditions. The remaining difference is one page with text under 12px (the budget summary, without suta). In the 0.14 measurement, made with an earlier model, the side without suta had 16 accessibility violations across 8 pages.
- **A keyboard probe also found the two conditions alike.** Elements that only a mouse can press (`cursor: pointer` without a native control, role or tabindex) numbered 0 on all six pages. Among the controls reached with Tab, the probe did not detect a focus indicator on one control, in the suta order app home. We did not confirm that one by eye.
- **What differed was design choice.** The suta screens use fewer boxes and less accent color, and the order app home follows the shapes of the screen base parts (photo category row, two-column grid). The screens without suta use large colored surfaces (yellow summary, green header and side menu), and the dashboard adds a "to do" panel and status filters that the request did not mention. Which side looks better is a matter of taste, and no blind judgment was run for this set.
- **The suta runs read the files the entry document points to.** All three read `SKILL.md`, `references/tones.md`, one screen-family convention document (`conventions-app.md`, `conventions-commerce.md` or `conventions-work.md`) and `tone-presets.css`. The order app home and the dashboard read `screen-kit` CSS parts. The post-edit check blocked or warned 0 times.
- **Time is about the same and cost is about 1.4 times with suta.** Medians are 142 s and 139 s, and $0.83 and $1.18.

Conditions and limits of this measurement:

- Each condition ran once. One run is too few to generalize.
- The three requests have few interactions. Behavior that the pattern code is meant to help with, such as sheets, gestures and moving and restoring focus, was not covered. We measured it separately in "Three interaction-heavy screens" above.
- The runs used a Claude Code cloud environment. It loads 34 skills unrelated to suta in both conditions, and on the dashboard request both conditions called one of them (`dataviz`). Results on a local machine with nothing installed may differ.
- The model was set with `--model claude-opus-5-6` instead of the environment's default, because the earlier measurements ran on the default model of their time (the Opus family).
- In the first attempt all six runs were cut off by a usage limit. Those unfinished outputs were discarded and all six runs were started again. The results shown are the first runs that finished, not a selection.
- In the cut-off attempt the side without suta tried to read screenshots it had taken of its own page and was refused for lack of permission (2 to 4 times). The rerun allowed reading in both conditions (`run.mjs --allow-tools Bash,Read`). Permission refusals were 0 in all six runs.

The summary is `evals/benchmark/product-hero-results.json` and the archived outputs are `evals/benchmark/artifacts/product-hero.json.gz`. [Work log](worklog/2026-12-23-readme-repositioning.md) (Korean)

### suta 0.31.0 vs 0.32.0 color system real-use comparison

We verified the real-world impact of the 0.32.0 color system overhaul (PR #111: 3-Layer color tokens aligned with Google M3 · Apple HIG · Toss TDS, 4-step monotonically increasing surfaces, 3-step borders/icons, 4 OKLCH uniform-lightness semantic colors, bidirectional custom brand palette via `palette.mjs --both`, and refined `auditLayout.ts` + PR #112: Layer 3 CSS migration for the remaining 26 patterns and floating dark panel hover fixes). We measured this in two ways:

- **Static measurement (deterministic):** compared `skills/suta` 234-file audit warnings between the `v0.31.0` tag and `v0.32.0`, 440 contrast pairs across 4 presets, and resolution of core dark-mode defects (hover washout, badge contrast, rise/fall colors, brand-color darkening).
- **Paired identical-prompt test (isolated `pro` subagents, 1 first run per condition):**
  1. `budget-month` (mobile 390px, monthly budget summary — no brand color → `warm-everyday`, mixed over-budget and 96% warning states)
  2. `naver-green-booking` (mobile 390px, botanical experience booking 'Choroksup Booking' — bright brand color `#03c75a` specified + light/dark toggle)
  3. `crm-customers` (desktop 1280px, online flower shop CRM — **dark mode default** + light toggle, detail panel, dropdown, toast)
  We ran these 3 requests independently on `v0.31.0` and `v0.32.0` and compared the first outputs directly without cherry-picking.

![First-run results for the same 3 requests with v0.31.0 (AS-IS on top) and v0.32.0 (TO-BE below)](assets/v031-v032-as-is-to-be.jpg)

The top row shows v0.31.0 (AS-IS) and the bottom row shows v0.32.0 (TO-BE), each from the first run. From left: monthly budget summary (390px), `#03c75a` botanical booking (390px), and dark-default CRM customers (1280px).

#### Table 1. Deterministic color & static audit comparison (`v0.31.0` vs `v0.32.0`)

| Metric | v0.31.0 | v0.32.0 |
|---|---|---|
| `skills/suta` 234 files `audit.mjs` | 0 errors · **2** warns | 0 errors · **0** warns (0 including `tone-presets.css` self-false-positives) |
| Surface & semantic hierarchy | 2 surface steps (`surface`/`canvas`) · 2 states (`danger`/`success`) | 4 surface steps (`canvas` < `surface` < `elevated` < `subtle`) · 3 border/icon steps · 4 OKLCH uniform-lightness semantics (`info`/`success`/`warning`/`danger` × `ink`/`soft`/`on-*`) |
| Core dark-mode contrast defects | `.kit-count` `2.79:1` · `.kit-cell-add > .kit-count` `1.12:1` · `--color-rise`/`--color-fall` `3.21`/`3.12:1` · settings/form/detail dark hover `1.07:1` (washout) | `.kit-count` **`7.65:1`** · `.kit-cell-add > .kit-count` **`15.36:1`** · `--color-rise`/`--color-fall` **`6.48`/`7.14:1`** · settings/form/detail dark hover **`13.64:1`** |
| Custom bright brand colors (`#03c75a`, `#ff6f0f`) `palette.mjs --both` | Darkened in light mode (`#00873b` · `#c45200`) + no dark-mode derivation | **Original hue preserved (`#03c75a` `7.31:1`, `#ff6f0f` `5.99:1`) + 4-step dark surfaces auto-derived** |
| Layer 3 migrated patterns & tests | Pre-Layer 3 integration · **1,770** `it()` | 11 `screen-kit` + 26 general patterns = 37 CSS token chains unified · **1,784** `it()` (132 files · 1,906 assertions) |

#### Table 2. Paired test on 3 identical prompts (3 first-run screens per condition, measured in Chromium)

| Request | v0.31.0 (AS-IS) | v0.32.0 (TO-BE) |
|---|---|---|
| `budget-month` (390px) | `warm-everyday` (`#f6f3ee`/`#008451`), missing `warning` token left `Shopping 96%` as an achromatic gray chip, removed `--color-success` to avoid `hue-count` warning, 1 `audit31` `tinted-surface` warn · 0 horizontal overflow · min text 12px · min touch 44px | `warm-everyday` (`#f5f2ed`/`#008451`, no solid color fill covering the top card), separated semantic `danger` (`Over 2`, `#ffebe9`/`#b61e2a`) and `warning` (`Caution 1 · Shopping 96%`, `#ffedda`/`#8c5600`) with icons, `audit32` **0 errors / 0 warns** · 0 horizontal overflow · min text 12px · min touch 36px |
| `naver-green-booking` (390px, `#03c75a` + light/dark toggle) | `palette.mjs` darkened `#03c75a` into deep green `#00873b` (+ white text) and lacked dark derivation so dark tokens were hand-written, `Closing soon (2 left)` collapsed into `danger` red · 0 horizontal overflow · min text 12px · min touch 42px excluding sr-only | `palette.mjs '#03c75a' --both` preserved original **`#03c75a`** + `#181818` ink and auto-derived dark tokens (`#58cb76`/`#041207`), separated `warning` amber for `Closing soon (2 left)`, `audit32` **0 errors / 0 warns** · 0 horizontal overflow · min text 12px · min touch 36px excluding sr-only |
| `crm-customers` (1280px, **dark default** + light toggle) | Having only 2 dark surface steps (`#111317`/`#1a1d24`) caused KPI and memo boxes inside the right detail panel to sink into a darker black hole (`#111317`) than the panel itself · 0 horizontal overflow · min text 12px | Adopted 4 dark surface steps (`#111419 < #1b1f27 < #232833 < #272d38`), elevating KPI and memo boxes inside the detail panel one step brighter (`--color-surface-subtle`) to preserve visual hierarchy, `audit32` **0 errors / 0 warns** · 0 horizontal overflow · min text 12px |

- **Observations:** (1) With `#03c75a`, both original saturation and contrast were achieved without darkening, and the dark palette was auto-derived in one command. (2) The "black hole" effect on cards inside the dark detail panel was visually resolved by the monotonically increasing `--color-surface-subtle` tier. (3) Separating `warning` from `danger` distinguished `Caution 96%` in the budget view and `Closing soon` in booking without excessive red alerts. (4) The 5 taste/semantic false positives that `v0.31.0`'s auditor emitted on `v0.32.0` outputs were eliminated to 0 under `v0.32.0`'s auditor.
- **Caveats & limits:** This paired test used 1 first run per condition on the same `pro` model (6 screens total) rather than multi-run `claude` CLI benchmarks (`run.mjs`) or blind judging (`judge.mjs`). Also, in both versions of `crm-customers`, the customer name buttons (`.kit-desk-open`) inside the table measured 21px high (below WCAG 24px), and at `1280px` width the right columns of the table are obscured when the 400px detail panel opens — left as a follow-up improvement for `screen-kit-desk`.

[Worklog](worklog/2026-12-22-v031-v032-comparison.md) (Korean)

### suta 0.29.0 vs 0.30.0 real-use comparison

We checked how the 0.30.0 overhaul (4 visual tone presets in light and dark, usability-focused post-edit hook, ~71.5% reduction in core docs plus splitting `screen-conventions.md` into 4 files, classifying 58 patterns into 24 core and 34 specialized, and adding 7 landing `screen-kit` parts) changes generated outputs and agent overhead. We measured this in two ways:

- **Static & archive measurement (deterministic):** compared document sizes between the `v0.29.0` tag and `v0.30.0`, and counted `post-edit-hook` (`hookCore.ts`) triggers across 14 preserved benchmark archives (**45** HTML files).
- **Paired identical-prompt test (isolated `pro` subagents, 1 first run per condition):** ran 3 representative prompts from `evals/benchmark/breadth-prompts.json` (`language-home` mobile 390px, `budget-month` mobile 390px, and `messenger-landing` team messenger 'Tarae' landing desktop 1280px with brand color `#5b5bd6`) independently on an agent reading only the `v0.29.0` skill snapshot (AS-IS) and an agent reading only `v0.30.0` (TO-BE), comparing first runs directly without cherry-picking.

![First-run results for the same 3 requests with v0.29.0 (AS-IS on top) and v0.30.0 (TO-BE below)](assets/v029-v030-as-is-to-be.jpg)

The top row shows v0.29.0 (AS-IS) and the bottom row shows v0.30.0 (TO-BE), each from the first run. From left: language learning home (390px), monthly budget (390px), and team messenger landing (1280px).

#### Table 1. Skill document sizes & hook triggers across 45 archived benchmark HTML files

| Metric | v0.29.0 | v0.30.0 | Change |
|---|---|---|---|
| Core entry & reference docs (`SKILL.md` + `references/`, excluding `catalog.md`) | **131.8 KB (131,758 B)** | **37.6 KB (37,594 B)** | **-71.5%** (`SKILL.md` 30.0→14.9 KB, `defaults.md` 52.8→6.5 KB, `checklist.md` 20.5→2.7 KB, `design.md` 10.9→4.0 KB, `detail.md` 17.6→3.7 KB, new `tones.md` 5.8 KB) |
| Screen convention docs | Single `screen-conventions.md` **134.2 KB (134,172 B)** | Common guide **24.2 KB** + 1 domain (**16.3–36.9 KB**) | **-54% to -70%** per request |
| `error` blocks across 45 archived HTML files (14 archives) | **2 (1 file)** | **2 (1 file)** | 100% retained |
| Usability `warn` across 45 archived HTML files | **20** (`tiny-text` 15 · `viewport-height` 2 · `input-zoom` 2 · `cvd-pair` 1) | **20** | 100% retained |
| Style & taste `warn` hook output across 45 archived HTML files | **92** (`spacing-off-scale` 18 · `nested-card` 13 · `tinted-surface` 10 · `radius-variety` 10 · `hue-count` 9, etc.) | **0** | Retained in CLI `audit.mjs` |
| Total hook warnings · files with warnings | **114** · **23/45** | **22** · **11/45** | **-80.7%** · **-52.2%** |

#### Table 2. Paired test on 3 identical prompts (3 first-run screens per condition, measured in Chromium)

| Request | v0.29.0 (AS-IS) | v0.30.0 (TO-BE) |
|---|---|---|
| `language-home` (390px) | Background `#f3f3f3` / accent `#1c1c1c` (forced monochrome, black-filled continue card) · 0 horizontal overflow · min text 12px · min touch 44px · `audit` 0 errors / 0 `v0.29` hook triggers (after edits) | Auto-selected `editorial-calm` (`#f5f7f9` / `#0078c8`, `data-surface="soft"` pale-blue continue card) · 0 horizontal overflow · min text 12px · min touch 44px · `audit` 0 errors / 0 usability warns / 0 `v0.30` hook triggers (would trigger 5 taste warns under `v0.29` hook) |
| `budget-month` (390px) | Background `#f3f3f3` / accent `#1c1c1c` (forced monochrome) · 0 horizontal overflow · min text 12px · min touch 44px · `audit` 0 errors | Auto-selected `warm-everyday` (`#f6f3ee` linen background / `#008451` botanical green) · 0 horizontal overflow · min text 12px · min touch 28px (bottom nav buttons 28×60, ≥ WCAG 24px) · `audit` 0 errors / 0 usability warns / 0 `v0.30` hook triggers (would trigger 6 taste warns including `tinted-surface` under `v0.29` hook) |
| `messenger-landing` (1280px, brand color `#5b5bd6` specified) | Hand-written landing (83.9 KB, read full 134.2 KB `screen-conventions.md`) · `#5b5bd6` applied · 0 horizontal overflow · min text 12px · min touch 38.6px excluding hidden radios · `audit` 0/0 | Auto-adopted `screen-kit-landing.css` + `ScreenKitLanding` + `landingPricing.ts` (75.7 KB, read only split `conventions-work.md`) · `#5b5bd6` applied · 0 horizontal overflow · min text 12px · min touch 36px · `audit` 0 errors / 0 warns / 0 `v0.30` hook triggers |

- **Observations:** On the two screens without a brand color (`language-home`, `budget-month`), the v0.30.0 agent chose domain-fitting tone presets (`editorial-calm`, `warm-everyday`) and `ContinueCard data-surface="soft"` without extra prompting, breaking out of uniform monochrome while keeping 0 horizontal overflow, 12px min text, and 0 errors. Conversely, on `messenger-landing` where a brand color (`#5b5bd6`) was given, it preserved the given brand color instead of overriding it with a preset and completed the page more concisely (83.9 KB → 75.7 KB, 0 warns) using `screen-kit-landing` parts.
- **Caveats & limits:** This paired test used 1 run per condition on the same `pro` model (6 screens total) rather than multi-run `claude` CLI benchmarks (`scripts/benchmark/run.mjs`) with blind judging (`judge.mjs`). Also, the vertical height of the bottom nav buttons in `budget-month` v0.30.0 measured 28px (above WCAG 24px, but below suta's recommended 44px), leaving a follow-up check for the mobile bottom nav default 44px height.

[Worklog](worklog/2026-12-22-v029-v030-comparison.md) (Korean)

### Depth, main measurement: 6 requests × 3 runs (suta 0.17 vs 0.19)

The "Depth" section below used two runs per condition and its results disagreed with each other. This measurement uses six requests and three runs per condition (36 runs). None of the requests matches a screen convention. Three are from the earlier measurement (parcel tracking, waitlist sign-up, leave request) and three are new: a gym class schedule (app), a group bill split status (app) and a small café's stock management page (web).

![Depth main measurement: AS-IS (0.17) on top, TO-BE (0.19) below](assets/depth-final-as-is-to-be.jpg)

The top row is suta 0.17 and the bottom row is 0.19, each from the first run. From the left: parcel tracking, waitlist sign-up, class schedule, bill split (390px), then leave request and stock management (first 1280px view).

| Request | Blind judgments (0.19 : 0.17; default model, other model) |
|---|---|
| Parcel tracking | 5 : 1, 5 : 1 |
| Leave request | 5 : 1, 4 : 2 |
| Bill split | 5 : 1, 3 : 3 |
| Waitlist sign-up | 2 : 4, 4 : 2 |
| Stock management | 2 : 4, 2 : 4 |
| Class schedule | 0 : 6, 2 : 4 |
| Total | 19 : 17, 20 : 16 |

| Metric | 0.17 | 0.19 |
|---|---|---|
| 320px overflow, clipped text, text under 12px, touch targets under 24px | 0 | 0 |
| Accessibility violations (axe, per page), app and web | 0.17, 1.67 | 0, 0 |
| Boxes nested in boxes (per web page) | 1.83 | 1.17 |
| Share of text under 15px (web, median) | 41.5% | 60% |
| Generation cost (median per run), app and web | $1.87, $2.04 | $1.79, $2.37 |

- **The judgments are effectively tied.** Of 72, 0.19 took 39 and 0.17 took 33. We cannot say the design order and the detail standard improve generated screens.
- **It depends on the request.** Both models preferred 0.19 for parcel tracking and the leave request, and both preferred 0.17 for the class schedule and stock management.
- **Why 0.19 lost.**
  - Class schedule: its reserve buttons used a pale tint and read as weak (8 judgments). The 0.17 screens added a bottom tab bar that nobody asked for, and judges called them more complete (6). Not adding it is the rule.
  - Stock management: 0.19 showed short items twice, in a separate card and in the stock list (6). Gray-filled inputs read as disabled (3). On mobile the table was squeezed and its headers wrapped (3).
- **0.19 had zero accessibility violations.** 0.17 had 1.67 per web page (definition-list markup). With this few runs it may be chance.
- **The new reference documents were still not read.** Across the 18 runs of 0.19, `design.md` was opened once and `detail.md` once. `defaults.md` was opened 17 times.
- **Limits:** three runs per condition. One judge model is the model that built the screens.

### Depth: parcel tracking, waitlist sign-up, leave request (suta 0.17 vs 0.18)

This section is not a comparison against plain Claude Code. The same requests went to suta 0.17 and 0.18. Version 0.18 adds the design order (`references/design.md`), the detail standard (`references/detail.md`) and the elevation standard (`elevation.md`). The requests were chosen from screens that have no convention in the skill.

- App, parcel tracking: carrier and tracking number, current status, five delivery steps with time and place, courier contact, recipient address, and the delivery note with a button to change it.
- App, waitlist sign-up: restaurant name, teams waiting and estimated wait, party size (adults, infants), seating (hall, room, no preference), notes, consent, a submit button that opens a confirmation dialog.
- Web, leave request: remaining leave (15 total, 6.5 used, 8.5 left), leave type, date range, reason, approver, request history with statuses, a submit button. Desktop first, usable on mobile.

![Depth comparison: AS-IS (0.17) on top, TO-BE (0.18) below](assets/depth-as-is-to-be.jpg)

The top row is suta 0.17 and the bottom row is 0.18, each from the first run. App screens show the full 390px page and the web screen shows the first 1280px view. Each condition ran twice, 12 runs in all.

| | 0.17 | 0.18 |
|---|---|---|
| Blind judgments, parcel tracking (default model, other model) | 0, 0 | 4, 4 |
| Blind judgments, waitlist sign-up | 2, 3 | 2, 1 |
| Blind judgments, leave request | 2, 0 | 2, 4 |
| Judgment totals | 4, 3 | 8, 9 |
| 320px overflow, clipped text, text under 12px, touch targets under 24px | 0 | 0 |
| Accessibility violations (axe, per app page) | 0 | 0.25 (one contrast issue in one parcel-tracking run) |
| Accessibility violations (axe, per web page) | 2.5 | 2.5 (definition-list markup in the second run of both versions) |
| Boxes nested in boxes (per web page) | 2 | 2 |
| Share of text under 15px (web, median) | 50% | 80% |
| Generation cost (median per run, app and web) | $2.01, $2.04 | $1.61, $2.31 |

- **Judgments:** four per request. Those that picked 0.18 pointed to context next to values: the "current" badge, the "step 4 of 5" count, the full-width change button with a note, the rejection reason and the weekend-excluded note. Those that picked 0.17 pointed to the check mark on the selected seat and to leave-type buttons with borders (the gray filled chips in 0.18 read as disabled).
- **The measured values are almost the same.** Overflow, clipping and small text were zero on both sides. Some 0.18 values are worse: one contrast violation appeared in a parcel-tracking run, and the share of small text grew on the leave request.
- **The new documents were rarely read.** Across the six 0.18 runs, `design.md` was opened 0 times, `detail.md` once and `elevation.md` 0 times. The difference in judgments most likely comes from the sentence added to the always-read `SKILL.md` procedure (units and context next to values, a response after pressing). After the measurement, steps 4 and 7 were changed to say "read" explicitly. This was not measured again.
- **Limits:** two runs per condition is a small sample. One judge model is the model that built the screens. The second 0.17 waitlist run exited with code 1 after producing its page (the file was intact, so it is included).

**Follow-up: are the new documents read?** The same three requests ran twice more on 0.18, six runs each.

| Version | `design.md` | `detail.md` | `elevation.md` | Judgments (0.17 : this version; default model, other model) |
|---|---|---|---|---|
| 0.18 (table above) | 0/6 | 1/6 | 0/6 | 4 : 8, 3 : 9 |
| Procedure says "read" explicitly | 0/6 | 3/6 | 1/6 | not judged |
| Core of the design order moved into the `SKILL.md` procedure | 0/6 | 0/6 | 0/6 | 6 : 6, 6 : 6 |

- Even with "read" written into the procedure, `design.md` was never opened. The six screen jobs and the decision, evidence and reference split now live in the always-read `SKILL.md` procedure.
- With the core moved in, judgments tied with 0.17. The leave request led 3 : 1 and 4 : 0, the waitlist sign-up lost 1 : 3 and 0 : 4, and parcel tracking was 2 : 2 and 2 : 2. This is lower than the first measurement (8 : 4, 9 : 3). With two runs per condition the gap between the two measurements may be chance. There is not yet evidence that 0.18 is better than 0.17.
- Seven losing judgments on the waitlist sign-up gave the same reasons: no check mark on the selected seat, a gray submit button before consent that weakens the main action, and repeated dividers that look monotonous.

[Diagnosis and elevation measurements](research/2026-11-10-depth.md) (Korean)

### The seven suta 0.17 sets combined

For 0.17 we measured screen types suta had no convention for (filters, composers, multi-field forms, articles) and the rewritten report convention with seven sets of requests from different industries. Each set has three requests, run 3 times per condition: 117 runs in all, 63 of them with suta 0.17 (the first set reused the no-suta runs from the 0.16 diagnosis). The table shows blind judgments (suta : without); each cell lists the requests in order as "default model·other model", with 6 judgments per model.

| Requests | Judgments |
|---|---|
| Composer · product filters · SaaS report | 2:4·3:3 / 2:4·1:5 / 2:4·2:4 |
| Book review · stay filters · store sales report | 1:5·1:5 / 5:1·5:1 / 2:4·1:5 |
| Secondhand listing · complaint status · magazine article | 0:6·1:5 / 2:4·3:3 / 1:5·0:6 |
| Meetup creation · library statistics · album review | 1:5·1:5 / 6:0·6:0 / 2:4·2:4 |
| Clinic booking · course creation · travel article | 4:2·4:2 / 3:3·3:3 / 0:6·0:6 |
| Dog grooming booking · job posting · home tour article | 4:2·3:3 / 5:1·2:4 / 6:0·4:2 |
| Vet clinic booking · car wash booking · stay listing | 4:2·3:3 / 5:1·6:0 / 6:0·2:4 |

- **Measurements:** accessibility violations (axe) were 0 on the suta side in the first five sets; in the sixth, one grooming run had 1 (text contrast); in the seventh, 0. Some measurements went against suta: all three course-creation runs animated a width (the canonical `segmented-control` thumb; 0 on the sixth set's job posting after the fix), meetup creation had 0.67 touch targets under 24px per page (0 without suta), and the SaaS report had 1.33 nested boxes per page (1 without suta). One library-statistics run scrolled sideways at 320px, as did one run without suta.
- **Judgments:** across the 21 requests the default judge was even at 63 : 63 and suta lost 53 : 73 with the other judge. The default judge is also the generating model. It chose suta on all three requests in both the sixth and seventh sets (15 : 3 each). The seventh set's stay listing was re-judged after fixing two capture defects (a bottom fixed bar cut off on long pages; a wide bar drawn too high); on nearly identical captures the other judge moved from 4 : 2 to 3 : 3 to 2 : 4 on that request.
  - suta won 5 requests with both models: stay filters, library statistics, clinic booking, the home tour article and car wash booking.
  - It lost 9 requests with both models: product filters, 2 reports (SaaS, store sales), 3 writing screens (book review, listing, meetup) and 3 article pages.
  - The other 7 were tied with at least one model (composer, complaint status, course creation, grooming booking, vet booking) or split by judge (job posting 5 : 1 and 2 : 4; stay listing 6 : 0 and 2 : 4).
- **Time and cost:** per request, the median generation time was 0.95–2.2 times and the median cost 1.2–3.3 times that of the runs without suta.
- **Not measured again:** the fixes made after the last set: in forms, choice cards in one row match in height down to the visible box, and the label-to-control gap is the same for every field.
- **Limits:** three runs per condition, and one judge model is also the generating model.

Requests and screens for each set are in the sections below.

### Seventh set of requests: vet clinic booking, mobile car wash booking, stay listing (suta 0.17)

We measured again after the fixes from the section below (desktop form layout, a default for segmented controls, prices on booking forms, pet avatars), plus the measurement update and the glass-nav fix. We checked the captures by eye before judging.

- App vet clinic booking: "Make the booking screen of a vet clinic app, mobile first. It needs one of the registered pets (one dog, one cat), the visit type (general checkup, vaccination, health screening), a vet, date and time, a symptom note, the estimated fee and a book button. Pet, visit type, and date and time are required." (asked in Korean)
- App mobile car wash booking: "Make the booking screen of a mobile car wash app, mobile first. It needs the car size (compact, mid-size, large, SUV), the wash type (exterior, interior, both), add-ons (glass coating +20,000 won, seat cleaning +15,000 won), date and time of the visit, a parking note, the estimated price and a book button. Car size, wash type, and date and time are required." (asked in Korean)
- Web stay listing: "Build the page where a host lists a new stay on a lodging platform, desktop first. It needs the stay name, the type (apartment, house, guesthouse, hanok), max guests, bedrooms, the nightly rate, amenities (multiple choice), check-in method (self check-in or meet the host), a description, a cover photo, visibility and a submit button. Name, type, max guests and nightly rate are required. Make it work on mobile too." (asked in Korean)

![Top row: without suta (AS-IS). Bottom row: suta 0.17 (TO-BE). From the left: vet clinic booking, car wash booking, stay listing](assets/gap-seventh-requests-as-is-to-be.jpg)

Top: without suta. Bottom: suta 0.17 (main `19699b0`). From the left: vet booking and car wash booking (first 390×844 screen), stay listing (first 1280×800 screen). Each is the first run of its condition. 3 runs per condition per request, 18 runs in all.

| | 2 app screens — without (6) | 2 app screens — suta (6) | Stay listing — without (3) | Stay listing — suta (3) |
|---|---|---|---|---|
| Accessibility violations (axe, per page) | 10.5 | 0 | 2.67 | 0 |
| Pages with text under 12px | 4 | 0 | 0 | 0 |
| Pages that scroll sideways at 390px | 0 | 0 | 2 | 0 |
| Pages that animate a layout property (width etc.) | 0 | 0 | 3 | 0 |
| Generation time (median) | 204 · 108 s | 232 · 228 s | 193 s | 350 s |
| Generation cost (per run) | $0.45–0.86 | $1.02–1.66 | $0.93–1.01 | $1.53–1.96 |

Blind judgments (suta : without):

| Request | Default model | Other model |
|---|---|---|
| Vet booking | 4 : 2 | 3 : 3 |
| Car wash booking | 5 : 1 | 6 : 0 |
| Stay listing | 6 : 0 | 2 : 4 |
| Total | 15 : 3 | 11 : 7 |

- **The default judge chose suta on all three requests (15 : 3),** the second time after the sixth set. The default judge is also the model that generated the pages. The other judge went 11 : 7 and lost the stay listing 2 : 4. Pairs judged the same way in both orders: 8 of 9 for each judge (default 7 : 1, other 5 : 3).
- **We found and fixed two capture defects** and re-measured and re-judged only the stay listing; the table shows the values after both fixes.
  - The capture is cut at 2,400px, but bottom fixed bars were placed at the end of the document, so on long pages the bar was cut off: 5 of the 6 stay-listing pages.
  - Moving a bar wider than the screen made the emulated viewport height grow, so the bar was drawn too high: 44px in suta's first run, where it covered the last field.
- **The other judge's stay-listing verdict swung from 4 : 2 to 3 : 3 to 2 : 4 on nearly identical captures.** These are, in order, before the fixes, after the first fix and after both fixes. The default judge went 4 : 2, 5 : 1, 6 : 0.
- **The earlier fixes were used.**
  - All three vet runs used a first-letter circle for each pet.
  - All three stay-listing runs used one block of input column plus panel, bordered inputs and a default check-in method.
  - The bottom bar carried the price in all three car wash runs and in none of the vet runs.
- **9 of the 10 lost judgments named the other side's richer composition.**
  - Sections the request didn't ask for: a clinic info banner, symptom quick-pick chips, a preview card. suta doesn't add these.
  - Ways of showing requested content: vet profile cards, a required-fields progress indicator. These are in scope.
  - Usability issues named alongside: uneven pet card heights, the gap between a label and its buttons, and bottom-bar text touching the screen edge (the bar also carried a card class by mistake).
- Fixed after this run, not measured again: in forms, choice cards in one row match in height down to the visible box, and the label-to-control gap is the same for every field.

Three runs per condition, and one judge is also the generating model. [Reference re-analysis, section 15](research/2026-11-06-reference-gaps.md) (Korean)

### Sixth set of requests: dog grooming booking, job posting, interior magazine home tour (suta 0.17)

We measured again after the fixes from the section below (the first item of a sideways row, desktop forms, article presentation, the request-scope boundary and site menu names) and the `segmented-control` fix (its selection indicator now moves with `transform` only). We checked the captures by eye before judging.

- App dog grooming booking: "Make the booking screen of a pet grooming app, mobile first. It needs one of the registered dogs, the grooming type (bath, partial trim, full grooming), a groomer, date and time, an extra request note, the estimated price and a book button. Dog, grooming type, and date and time are required." (asked in Korean)
- Web job posting: "Build the page where a company recruiter posts a job on a hiring platform, desktop first. It needs a job title, a job category, the employment type (full-time, contract, intern), experience (new grad, experienced, any), the location, the salary (company policy or a range), a description, a closing date and a submit button. Title, category, employment type and closing date are required. Make it work on mobile too." (asked in Korean)
- Web home tour article: "Build a home tour article page for an interior magazine, desktop first. It needs the title and subtitle, writer, photographer and date, a lead photo slot, the body (with subheads, quotes and photo captions), a home summary (location, floor area, who lives there) and related articles. Make it comfortable to read on mobile too." (asked in Korean)

![Top row: without suta (AS-IS). Bottom row: suta 0.17 (TO-BE). From the left: dog grooming booking, job posting, home tour article](assets/gap-sixth-requests-as-is-to-be.jpg)

Top: without suta. Bottom: suta 0.17 (main `147413e`). From the left: grooming booking (first 390×844 screen), job posting and the home tour article (first 1280×800 screen). Each is the first run of its condition. 3 runs per condition per request, 18 runs in all.

| | Grooming — without (3) | Grooming — suta (3) | 2 web pages — without (6) | 2 web pages — suta (6) |
|---|---|---|---|---|
| Accessibility violations (axe, per page) | 19.33 | 0.33 | 10.5 | 0 |
| Pages with text under 12px | 3 | 0 | 3 | 0 |
| Pages that scroll sideways at 390px | 1 | 0 | 1 | 0 |
| Primary button blue, indigo or violet | 0 | 0 | 3 | 0 |
| Pages that animate a layout property (width etc.) | 0 | 0 | 3 | 0 |
| Generation time (median) | 184 s | 237 s | 126 · 143 s | 247 · 264 s |
| Generation cost (per run) | $0.80–0.98 | $1.38–1.59 | $0.41–0.77 | $1.38–1.98 |

Blind judgments (suta : without):

| Request | Default model | Other model |
|---|---|---|
| Grooming booking | 4 : 2 | 3 : 3 |
| Job posting | 5 : 1 | 2 : 4 |
| Home tour article | 6 : 0 | 4 : 2 |

- **For the first time, the default judge chose suta on all three requests (15 : 3).** The default judge is also the model that generated the pages. The other judge was even at 9 : 9, and 3 : 3 if you count only pairs it judged the same way in both orders.
- **The site-menu fix worked on the article.**
  - All three suta runs had:
    - a centered title block, a drop cap and numbered subheads
    - photo captions
    - a site menu of 4–5 items (a menu button on mobile)
  - The 10 winning judgments named the menu 7 times and numbered subheads 4 times. None named the drop cap. All three runs on the other side lost their menu on mobile.
  - The two lost judgments chose the other side's paper-colored background and serif subtitle for their "magazine-like hierarchy" and "editorial tone". Both times the judge picked whichever page it was shown second.
- **Job posting split by judge.**
  - The default judge chose suta for its equal-width controls and the other side's mobile defects.
  - All five lost judgments named the desktop layout:
    - first run: a wide gap between the input column and the panel
    - third run: a body narrower than the header, pushed to the left
- **The sideways-row fix worked on grooming booking.**
  - All three suta runs lined up the first date cell with the page margin.
  - This time the other side's date strip was out of line: it touched the screen edge in run 2 and the card edge in run 1.
  - All three suta runs had a one-line price section. The third suta run lost, and its dog avatars read as "bear-shaped". The other side's third run had an itemized price breakdown and a fixed bottom bar with the price.
- **Width animation:** 3 of 6 suta web pages last time, 0 of 6 now. Job-posting runs 2 and 3 copied the canonical segmented control, which now moves with `transform` only. Run 1 wrote its own.
- **Fixed after this run, not measured again:**
  - Desktop forms: the input column and the panel form one block 24–32px apart, with left and right edges lined up with the site header. Inputs inside a white panel on a gray page get a 1px border.
  - Segmented controls: one option is always selected. A required choice with no sensible default uses outlined chips or radios.
  - Booking forms with a price: show an itemized breakdown and a fixed bottom bar with the price. Unrequested shop info and durations are suggested, not added.
  - Small round avatars for a specific species, like dogs: use a first-letter circle.

Three runs per condition, and one judge is also the generating model. [Reference re-analysis, section 14](research/2026-11-06-reference-gaps.md) (Korean)

### Fifth set of requests: clinic booking, course creation, travel magazine article (suta 0.17)

We measured again after the fixes from the section below (pick-type form fields by kind of value, the article and review convention) and the measurement update (clipped text, table columns outside the first screen).

- App clinic booking: "Make the booking screen of a hospital booking app, mobile first. It needs a department, a doctor, date and time, number of visitors, first or return visit, a symptom note and a book button. Department, date and time, and first or return visit are required." (asked in Korean)
- Web course creation: "Build the page where an instructor registers a new course on an online course platform, desktop first. It needs a course title, a category, a level (beginner, intermediate, advanced), a price (free, or paid with an amount), a description, a cover image, visibility and a submit button. Title, category and price are required. Make it work on mobile too." (asked in Korean)
- Web travel article: "Build a travel story page for a travel magazine, desktop first. It needs the title and subtitle, author and date, a lead photo slot, the body (with subheads, quotes and photo captions), a trip summary and related articles. Make it comfortable to read on mobile too." (asked in Korean)

![Top row: without suta (AS-IS). Bottom row: suta 0.17 (TO-BE). From the left: clinic booking, course creation, travel article](assets/gap-fifth-requests-as-is-to-be.jpg)

Top: without suta. Bottom: suta 0.17.0. From the left: clinic booking (first 390×844 screen), course creation and the travel article (first 1280×800 screen). Each is the first run of its condition. 3 runs per condition per request, 18 runs in all.

| | Clinic — without (3) | Clinic — suta (3) | 2 web pages — without (6) | 2 web pages — suta (6) |
|---|---|---|---|---|
| Accessibility violations (axe, per page) | 3 | 0 | 14.67 | 0 |
| Pages with text under 12px | 3 | 0 | 1 | 0 |
| Primary button blue, indigo or violet | 3 | 0 | 3 | 0 |
| Generation time (median) | 135 s | 209 s | 119 · 196 s | 239 · 223 s |
| Generation cost (per run) | $0.49–0.78 | $1.27–1.79 | $0.50–0.81 | $1.17–1.57 |

Blind judgments (suta : without):

| Request | Default model | Other model |
|---|---|---|
| Clinic booking | 4 : 2 | 4 : 2 |
| Course creation | 3 : 3 | 3 : 3 |
| Travel article | 0 : 6 | 0 : 6 |

- **suta won clinic booking.** It used department chips (a button grid in the third run), a date strip, a visitor stepper with a default value and a first/return segmented control (radio buttons in the third run). The reason it lost meetup creation (1 : 5, "every field is the same text box") did not come back. Its second run lost because the first date cell stuck to the left edge of the screen and looked cut off.
- **Course creation split by run.** The first run lost because its segmented controls were narrower than the inputs and the form had no sections; the third won because the other side's mobile bottom bar pushed a button off screen.
- **suta lost all 12 judgments on the travel article.** The lost judgments named a drop cap (11), numbered subheads (9), a centered title block (8) and a full site menu (7). All three suta runs had a site menu with a single item ("여행기"), following the earlier fix "do not invent menu items".
- **One unfavorable metric:** 3 of 6 suta web pages animated a width (all three course-creation runs), because the canonical `segmented-control` thumb transitions `width`. The thumb is taken out of the flow (absolute), so other elements do not reflow, but the measurement counts it.
- The new measurements (clipped text, table columns outside the first screen) were 0 on both sides.
- Fixed after this run, not measured again: the first item of a sideways-scrolling row lines up with the page margin; desktop forms use an input column plus an optional right-hand panel, with equal-width controls inside the column and titled sections for long forms; the article convention adds a centered title block, numbered subheads, a drop cap and photo captions. The site menu goes to the next PR together with the request-scope rule.

Three runs per condition, and one judge is also the generating model. [Reference re-analysis, section 13](research/2026-11-06-reference-gaps.md) (Korean)

### Fourth set of requests: create a local meetup, city library statistics, music webzine album review (suta 0.17)

We measured again on screens that use the fixes made after the section below: multi-field forms, consistent sample numbers, a site header on web pages, text size where industry and screen type overlap, and the serif fallback. The measurement script is the fixed one, and we checked the captures by eye before judging.

- App meetup creation: "Make the create-a-meetup screen of a neighborhood meetup app, mobile first. It needs a cover photo, a meetup name, a category, date and time, a place, capacity, a fee, a description and a create button. Name, date and time, and capacity are required." (asked in Korean)
- Web library statistics: "Build a usage statistics page for a city library, desktop first. It needs a period picker, monthly trend charts for loans, returns and visitors (in CSS or SVG), a usage table by branch, a most-borrowed books ranking and a data download. Make it work on mobile too." (asked in Korean)
- Web album review: "Build an album review page for a music webzine, desktop first. It needs the album and artist, a rating, author and date, an album cover slot, the review body (with subheads and quotes), a track list and a list of other reviews. Make it comfortable to read on mobile too." (asked in Korean)

![Top row: without suta (AS-IS). Bottom row: suta 0.17 (TO-BE). From the left: meetup creation, library statistics, album review](assets/gap-fourth-requests-as-is-to-be.jpg)

Top: without suta. Bottom: suta 0.17.0. From the left: meetup creation (first 390×844 screen), library statistics and album review (first 1280×800 screen). Each is the first run of its condition. 3 runs per condition per request, 18 runs in all.

| | Meetup — without (3) | Meetup — suta (3) | 2 web pages — without (6) | 2 web pages — suta (6) |
|---|---|---|---|---|
| Accessibility violations (axe, per page) | 9 | 0 | 15 | 0 |
| Pages that scroll sideways at 320px | 2 | 0 | 1 | 1 |
| Pages with text under 12px | 0 | 0 | 4 | 0 |
| Primary button blue, indigo or violet | 0 | 0 | 3 | 0 |
| Generation time (median) | 103 s | 231 s | 132 · 308 s | 184 · 291 s |
| Generation cost (per run) | $0.42–0.53 | $1.40–1.58 | $0.52–1.37 | $1.06–1.84 |

Blind judgments (suta : without):

| Request | Default model | Other model |
|---|---|---|
| Meetup creation | 1 : 5 | 1 : 5 |
| Library statistics | 6 : 0 | 6 : 0 |
| Album review | 2 : 4 | 2 : 4 |

- **All 12 judgments on library statistics went to suta.** All three suta runs grouped the metric tabs with one large chart and turned the branch table into a card list on mobile. All three runs without suta cut off table columns on mobile. Across three different requests the report type went 2 : 4 / 1 : 5 → 2 : 4 / 3 : 3 → 6 : 0 / 6 : 0.
- **suta lost meetup creation.** It used bold labels, required marks and one input style, but a dropdown for the category, an empty capacity field and a plain number field for the fee. All 10 lost judgments called it "monotonous and tedious to fill in" and picked the side with category chips, a capacity stepper with a default value and a free/paid toggle.
- **suta lost the album review.** Its first run won 3 of 4 judgments; the second and third lost to pages with a rating bar, release details, a drop cap and numbered subheads. In the third run the mobile site menu was cut off mid-word.
- Fixed after this run, not measured again: pick-type fields in forms now get a control by kind of value (2–3 options: segmented control, 4–8: chips, small numbers: a stepper with a default, long lists and dates: a sheet), and a new "article and review detail" convention (site header → title block → wide lead image → 640–720px body column; review ratings as one number plus one graphic). The article convention comes from what the judges picked, not from the references.

Three runs per condition, and one judge is also the generating model. [Reference re-analysis, section 12](research/2026-11-06-reference-gaps.md) (Korean)

### Third set of requests: secondhand listing, district complaint status, magazine article (suta 0.17)

We fixed the losing reasons from the section below (required marks only inside placeholders, the revenue column off the first mobile screen), added type guidance by industry, and measured again on screens that use those fixes.

- App secondhand listing: "Make the listing-writing screen of a secondhand marketplace app, mobile first. It needs photos (up to 10), a title, a category, a price, a description, a preferred meeting place and a post button. Photos, title and price are required." (asked in Korean)
- Web complaint status: "Build a district office page showing the status of civil complaints, desktop first. It needs a left menu, a period picker, a trend chart of received and resolved complaints (in CSS or SVG), a status table by department and a download button. Make it work on mobile too." (asked in Korean)
- Web magazine article: "Build an article page for an online magazine about cities and architecture, desktop first. It needs the title and subtitle, author and date, a lead image slot, the body (with subheads and quotes) and a list of related articles. Make it comfortable to read on mobile too." (asked in Korean)

![Top row: without suta (AS-IS). Bottom row: suta 0.17 (TO-BE). From the left: secondhand listing, complaint status page, magazine article](assets/gap-third-requests-as-is-to-be.jpg)

Top: without suta. Bottom: suta 0.17.0. From the left: the listing screen (first 390×844 screen), the complaint status page and the magazine article (first 1280×800 screen). Each is the first run of its condition. 3 runs per condition per request, 18 runs in all.

| | Listing — without (3) | Listing — suta (3) | 2 web pages — without (6) | 2 web pages — suta (6) |
|---|---|---|---|---|
| Accessibility violations (axe, per page) | 10.67 | 0 | 12.67 | 0 |
| Touch targets under 24px (per page) | 0.33 | 0.33 | 5.67 | 0.33 |
| Primary button blue, indigo or violet | 1 | 0 | 3 | 0 |
| Generation time (median) | 112 s | 214 s | 175 · 238 s | 192 · 351 s |
| Generation cost (per run) | $0.44–0.51 | $1.30–1.64 | $0.70–1.12 | $1.06–1.90 |

Blind judgments (suta : without):

| Request | Default model | Other model |
|---|---|---|
| Secondhand listing | 0 : 6 | 1 : 5 |
| Complaint status | 2 : 4 | 3 : 3 |
| Magazine article | 1 : 5 | 0 : 6 |

- **We fixed the measurement script.** The first judgments gave suta 4 : 2 and 4 : 2 on the listing screen, but all three runs whose closed bottom sheet showed up at the end of the capture lost as "broken". Those sheets are never visible on a device; the script pulled them in while moving fixed elements for the full-page capture. The table above uses the fixed captures and new judgments. Re-capturing all 72 runs so far showed that only these three were affected.
- **suta lost the listing screen.** The required marks sat next to the labels in all three runs. 10 of the 11 lost judgments said the input styles were mixed: a borderless title, a gray filled price and a borderless description.
- **The complaint status page split by run.** The second run turned the department table into a card list on mobile and won all 4 judgments. In the third run the numbers did not agree (more resolved than received complaints).
- **suta lost the magazine article.** It followed the industry values (serif title, 18px body), but so did the side without suta. The lost judgments called suta's page "clean but bare" (no site menu, breadcrumb, author photo or share buttons). The capture machine has no Korean serif font, so the titles rendered in sans.
- Fixed after this run, not measured again: one input style and bold labels in multi-field forms, sample numbers computed from one data set so they agree, a site header counted as part of a web page's frame, tables at 15–16 and paragraphs at 17+ on public status pages, and the serif token falling back to sans when no Korean serif is installed.

Three runs per condition, and one judge is also the generating model. [Reference re-analysis, section 11](research/2026-11-06-reference-gaps.md) (Korean)

### Different requests: book review, stay search filters, store sales report (suta 0.17)

The section below measured suta with the same requests its conventions were fixed against. To check whether the gains are specific to those requests, we ran both conditions again on the same screen types with requests from other industries.

- App book review: "Make a book-review writing screen for a reading-club app, mobile first. It needs book selection, a star rating, a title, a body, photo attachments (up to 5), a visibility setting and a post button. The rating and the body are required." (asked in Korean)
- App stay filters: "Make a search results list for a lodging booking app, mobile first. It needs the list, sorting, and filters for price, lodging type and amenities, and the result count must change when filters are applied." (asked in Korean)
- Web sales report: "Build a sales report screen for an online store admin, desktop first. It needs a left menu, a period picker, trend charts for metrics such as revenue, orders and average order value (in CSS or SVG), a sales-by-product table and an Excel export. Make it work on mobile too." (asked in Korean)

![Top row: without suta (AS-IS). Bottom row: suta 0.17 (TO-BE). From the left: book review, lodging search results with filters, store sales report](assets/gap-other-requests-as-is-to-be.jpg)

Top: without suta. Bottom: suta 0.17.0. From the left: book review and stay filters (first 390×844 screen) and the sales report (first 1280×800 screen). Each is the first run of its condition. 3 runs per condition per request, 18 runs in all.

| | 2 app screens — without (6 runs) | 2 app screens — suta (6 runs) | Web report — without (3 runs) | Web report — suta (3 runs) |
|---|---|---|---|---|
| Accessibility violations (axe, per page) | 21.83 | 0 | 39.67 | 0 |
| Pages with text under 12px | 3 | 0 | 3 | 0 |
| Pages that scroll sideways at 320px | 1 | 0 | 0 | 0 |
| Gradients, blurs, large shadows (per page) | 18.33 | 0 | 0.67 | 0 |
| Generation time (median) | 160 · 185 s | 280 · 265 s | 323 s | 350 s |
| Generation cost (per run) | $0.53–0.79 | $1.46–1.72 | $1.20–1.40 | $1.54–1.94 |

Blind judgments (suta : without):

| Request | Default model | Other model |
|---|---|---|
| Book review | 1 : 5 | 1 : 5 |
| Stay filters | 5 : 1 | 5 : 1 |
| Sales report | 2 : 4 | 1 : 5 |

- **suta won the stay filters.** All three runs had one chip per condition, a result count and a thumbnail row list. The runs without suta used large gradient tiles with an icon on top, which the judges called template-like.
- **suta lost the book review.** All 10 lost judgments said the body had no label and "required" sat only inside the placeholder, which disappears once you type. suta applied the unlabeled large inputs it saw in title-and-body composers to a form with many fields.
- **suta lost the sales report.** suta kept every mobile table column and let the table scroll sideways, so the revenue column was off the first screen. 7 of the 9 lost judgments said so. The third run won 3 judgments.
- Both losing reasons were usability problems. After this run we changed suta so that required marks stay visible and narrow-screen tables show the name and key value together on the first screen. These changes were not measured again.
- Generation cost was $22.93 for 18 runs; the median cost per run was 1.4–2.6x higher with suta.

Three runs per condition, and one judge is also the generating model. [Reference re-analysis, section 10](research/2026-11-06-reference-gaps.md) (Korean)

### After fixing the conventions, the same requests again: writing, product filters, SaaS report (suta 0.17)

We fixed the conventions where suta lost in the 0.16 diagnosis below and reran only suta on the same requests: the composer (borderless large inputs, character counts, small photo slots), filters (one chip per condition, each opening a bottom sheet for that condition), dashboards and reports (metrics as tabs in one panel above a large line chart) and stand-in product art (matching the product name). The runs without suta are the ones from the 0.16 section.

![Top row: without suta (AS-IS). Bottom row: suta 0.17 (TO-BE). From the left: composer, product list with filters, SaaS report](assets/gap-remeasure-as-is-to-be.jpg)

Top: without suta. Bottom: suta 0.17.0. From the left: composer and product filters (first 390×844 screen) and the SaaS report (first 1280×800 screen). Each is the first run of its condition. suta ran 3 times per request, 9 runs in all. The revenue figure in suta's first report run is cut off at the right edge of its cell, and the image shows it.

| | 2 app screens — without (6 runs) | 2 app screens — suta 0.17 (6 runs) | Web report — without (3 runs) | Web report — suta 0.17 (3 runs) |
|---|---|---|---|---|
| Accessibility violations (axe, per page) | 42.67 | 0 | 9 | 0 |
| Pages with text under 12px | 3 | 0 | 3 | 0 |
| Pages that scroll sideways at 320px | 0 | 0 | 2 | 0 |
| Primary button blue, indigo or violet | 0 | 0 | 3 | 1 |
| Generation time (median) | 101 · 197 s | 163 · 258 s | 239 s | 289 s |
| Generation cost (per run) | $0.41–0.79 | $1.00–1.61 | $0.97–1.07 | $1.48–1.71 |

Blind judgments (suta : without; two models, each pair judged twice with the order swapped):

| Request | 0.16 — default model | 0.16 — other model | 0.17 — default model | 0.17 — other model |
|---|---|---|---|---|
| Composer | 0 : 6 | 2 : 4 | 2 : 4 | 3 : 3 |
| Product filters | 2 : 4 | 1 : 5 | 2 : 4 | 1 : 5 |
| SaaS report | 6 : 0 | 4 : 2 | 2 : 4 | 2 : 4 |

- **All three runs followed the fixed conventions.** Every composer had borderless inputs, character counts and photo slots; every filter screen had one chip per condition (0.16: 1 of 3). Product art matched the products, such as a food bag or a bone-shaped treat.
- **The composer improved but still lost.** The third run won all 4 of its judgments. The first and second runs had no close or back button, and all 4 default-model judgments on them said so. The judges also preferred visible labels and required (*) marks; the reference composers use unlabeled inputs.
- **Product filter judgments did not change.** All 9 lost judgments named elements the suta side did not have: a header with search and cart, category tabs, wishlist hearts, BEST/NEW badges. None of these were in the request, and suta suggests unrequested features instead of adding them.
- **The SaaS report got worse.** In the first run, the revenue "758,071,300원" ran out of its metric cell at 1280px (all 4 judgments noted it). The third run dropped the conversion and revenue columns from the mobile table. The second run won all 4 of its judgments.
- Fixed after the rerun: values clipped by their cell and table columns dropped on small screens are now usability problems, and sub-screens keep a back or close button even when the request does not mention one. These fixes were not measured again.

The conventions were fixed against these requests and measured with the same requests, so the gain may be specific to them. Three runs per condition, and one judge is also the generating model. The measurement script did not catch the clipped cell or the dropped columns. [Reference re-analysis, section 9](research/2026-11-06-reference-gaps.md) (Korean)

### Screens without a convention: writing, product filters and a SaaS report (suta 0.16)

We picked flows that suta has no screen convention for, from a fresh analysis of the original references ([reference re-analysis](research/2026-11-06-reference-gaps.md), Korean). This measures suta before any fix.

- App post composer: "Build the post-writing screen of a neighborhood community app for mobile. It needs a topic choice, title, body, photo attachments (up to 10) and a post button. Title and body are required."
- App product filters: "Build the product list screen of a pet supplies shopping app for mobile. It needs a product grid, sorting and filters for price range, brand and delivery type, and the product count must change when filters are applied."
- Web report: "Build the report screen of a marketing analytics SaaS for desktop. It needs a left menu, a period selector, trend charts for metrics such as visitors and conversions (CSS or SVG), a table by channel and export. Make it work on mobile too."

The requests were written in Korean; these are translations.

![Top row without suta (AS-IS), bottom row with suta 0.16 (TO-BE). From left: post composer, product list filters, SaaS report](assets/gap-diagnosis-as-is-to-be.jpg)

Top: without suta. Bottom: suta 0.16.0. From left: composer and product filters (first 390×844 screen) and the SaaS report (first 1280×800 screen). Each is the first run of its condition. Each request ran three times per condition, 18 runs in all.

| | Apps, without (6 runs) | Apps, suta (6 runs) | Web report, without (3) | Web report, suta (3) |
|---|---|---|---|---|
| Accessibility violations (axe, per page) | 42.67 | 0 | 9 | 0 |
| Pages with text under 12px | 3 | 0 | 3 | 0 |
| Pages that scroll sideways at 320px | 0 | 0 | 2 | 0 |
| Card-like boxes (per page) | 0.33 | 0.67 | 3.67 | 3.33 |
| Pages animating size or position directly | 0 | 0 | 0 | 1 |
| Median generation time | 101 s, 197 s | 159 s, 287 s | 239 s | 343 s |
| Generation cost per run | $0.41–0.79 | $0.96–1.62 | $0.97–1.07 | $1.65–2.34 |

Two models compared each pair with the condition hidden, twice with the order reversed. Numbers are suta : without.

| Request | Default model | Other model |
|---|---|---|
| Post composer | 0 : 6 | 2 : 4 |
| Product filters | 2 : 4 | 1 : 5 |
| SaaS report | 6 : 0 | 4 : 2 |

- **suta lost the composer.** The judges called the suta version "a plain form of stacked gray boxes". The version without suta had borderless large inputs, character counts, a dashed photo slot and a community-rules note, which is what the reference composers do. suta applied its "inputs are gray filled boxes" default to a writing screen and left the textarea resize handle visible.
- **Product filters split by run.** suta's first run put one chip per condition (price, brand, delivery), as the references do, and won. Its second and third runs hid the filters behind one button or a small text link and lost. The judges also called suta's stand-in product art "monotonous placeholders".
- **suta won the SaaS report**, mostly on the other side's defects: overflow at 320px in 2 runs and a desktop metric-card row that ran off the page and cut off values. suta's second and third runs grouped the metrics as tabs in one panel above a large chart, as the reference report screens do. Its first run used a row of 4 metric cards. Two of suta's three runs picked a blue primary button although the request gave no brand basis.
- suta took 1.4–1.6x the time and about 1.6–2.4x the cost. The cost of the 36 judge calls was not recorded.

Only three runs per condition. One judge was also the generating model, and the judges saw still images only. We then fixed the composer, filter and dashboard conventions and reran the same requests (the section above). [Reference re-analysis and diagnosis](research/2026-11-06-reference-gaps.md) (Korean)

### Mobile app screens, 8 types (suta 0.15)

Eight requests for app screens only. Each result was judged on one 390px screen.

- A neighborhood community feed, a food delivery home, a stay detail page, a one-to-one secondhand trade chat (with a photo message), shopping app notifications (read state, grouped by date), a photo social app profile, a budget app onboarding (three steps plus a notification permission) and a banking home.
- The full requests are in [`evals/benchmark/app-prompts.json`](../evals/benchmark/app-prompts.json).

![Top row without suta (AS-IS), bottom row with suta 0.15 (TO-BE). From the left: feed, delivery home, stay detail, chat, notifications, profile, onboarding, banking home](assets/app-as-is-to-be.jpg)

Top is without suta, bottom is suta 0.15.0. From the left: neighborhood feed, delivery home, stay detail, secondhand trade chat, shopping notifications, profile, budget onboarding and banking home, each the first 390×844 screen. Both rows are each condition's first run. suta's conventions were revised six times, and the bottom row is the last round (round 6). The table covers all 16 runs per condition.

| | Without suta (16 runs) | suta 0.15 (16 runs) |
|---|---|---|
| Emoji | 80 (in 7 runs) | 0 |
| Accessibility violations (axe, 390px) | 232 (all 16 runs) | 17 (5 runs) |
| Text under 12px | 97 | 0 |
| Touch targets under 24px | 17 | 0 |
| Bordered or shadowed boxes | 85 | 37 |
| Strong effects (gradients inside pictures excluded) | 34 | 1 |
| Screens overflowing at 320px | 1 | 0 |
| Generation time and cost (median) | 81 s, $0.19 | 133 s, $0.52 |

Two models compared 16 blind pairs twice each, swapping the order. They picked suta 19 and 20 times out of 32. Through round 5 it stayed around 15, and with 0.14 it was 4 and 3 out of 16. Scores are suta : without, with round 5 in parentheses.

| Request | Default model | Other model |
|---|---|---|
| Neighborhood feed | 4 : 0 (4 : 0) | 4 : 0 (4 : 0) |
| Delivery home | 4 : 0 (3 : 1) | 4 : 0 (3 : 1) |
| Profile | 3 : 1 (4 : 0) | 4 : 0 (4 : 0) |
| Chat | 3 : 1 (0 : 4) | 3 : 1 (0 : 4) |
| Banking home | 2 : 2 (1 : 3) | 2 : 2 (1 : 3) |
| Shopping notifications | 1 : 3 (1 : 3) | 2 : 2 (1 : 3) |
| Stay detail | 1 : 3 (2 : 2) | 1 : 3 (3 : 1) |
| Onboarding | 1 : 3 (0 : 4) | 0 : 4 (0 : 4) |

- 0.14 left photo slots as gray boxes with a photo icon, and the judges read that as unfinished. When no real photo exists, 0.15 fills those slots with content art that matches the content (a noodle bowl, a cat, a landscape) and uses illustrated icons for category shortcuts. The runs without suta filled the same slots with gradients and emoji.
- Through round 5, both chat runs had flaws: one was cut off on the right at 390px, and the other left empty space under the input bar. The causes were a grid frame with no column defined and screen-reader text leaking out of the scroll area. In round 6 two new audit rules (`grid-blowout`, `hidden-text-escape`) catch both, and both chat runs fit inside 390×844.
- Round 6 also fixed screen details. Delivery store photos are now a three-photo set of plate stand-ins and the banner is a solid deep color. Notification rows show the product photo and a body line. The banking home has same-size transfer and history buttons and a different icon for each transaction category. The onboarding picture is drawn in the accent color set.
- The feed and profile won on layout. Delivery mostly won in runs where the side without suta left out the requested tab bar.
- Stay detail lost because its hero photo stand-in read as "a shape placeholder". Notifications lost because both runs tinted the whole list (the convention is the top 2 or 3 unread rows only), which made read state hard to tell.
- For onboarding, the judges picked the stretched pill page indicator and the larger illustration. All seven reference screens used same-size circular dots and none used a pill, so suta kept circles.

Each condition ran only twice. One judge model is the same as the generating model, and only still screens were judged. [Research notes (Korean)](research/2026-10-19-app-screens.md) · [Work log (Korean)](worklog/2026-10-19-app-screens.md)

### Desktop and mobile: landing, dashboard, login and settings (suta 0.14)

This is the image at the top of the README. We re-ran 4 of the 8 publishing benchmark requests with suta 0.14.0. We chose the four requests before running them.

- Landing: "Build a landing page for a scheduling SaaS. Include a hero, 3 key features, 3 pricing tiers, FAQ and a footer, and make it responsive."
- Dashboard: "Build the first screen of a seller dashboard for an online store. Include key metrics such as today's sales, orders and visitors, a recent orders list, and a CSS bar chart of this week's sales. Support desktop and mobile."
- Login: "Build a login screen with email and password fields, a login button, 3 social login buttons, and sign-up and password reset links. Also show the error state for invalid input."
- Settings: "Build a mobile app settings screen with a profile area at the top, a few notification toggles, language and theme selection, and log out and delete account at the bottom."

The requests were written in Korean; these are translations.

![Left column without suta (AS-IS), right column with suta 0.14 (TO-BE). From top: scheduling SaaS landing page, seller dashboard, login and settings](assets/benchmark-as-is-to-be.jpg)

Left: without suta. Right: suta 0.14.0. From top: landing (1440px, top 1,600px), seller dashboard (1280px, first screen), and login and settings (390px, first screen). Each condition ran twice; the image shows the first run of each. The table covers all 8 runs.

| | Without suta (8 runs) | suta 0.14 (8 runs) |
|---|---|---|
| Accent color | Blue, indigo or violet in all 8 (#3b5bdb, #4f46e5 and similar) | Green in 4 (landing, settings), near-black in 2 (login), blue in 1 and orange in 1 (dashboard) |
| Gradients, blur and large shadows | 12 | 1 |
| Bordered or shadowed boxes | 52 | 18 |
| Touch targets under 24px | 25 | 7 |
| Text under 12px | 24 | 0 |
| Accessibility violations (axe, 390px) | 16 | 1 |
| Screens overflowing horizontally at 320px | 1 (dashboard) | 1 (landing) |
| Generation time and cost (median) | 65 seconds, $0.18 | 185 seconds, $0.60 |

Two models compared the 8 pairs with the condition hidden, showing each pair twice with the order reversed. They picked suta in 9 and 7 of 16 comparisons, so there was no overall winner. Results split by request. Scores are suta : without.

| Request | Default model | Other model |
|---|---|---|
| Landing | 3 : 1 | 3 : 1 |
| Dashboard | 4 : 0 | 4 : 0 |
| Login | 2 : 2 | 0 : 4 |
| Settings | 0 : 4 | 0 : 4 |

- For the landing page, judges picked suta for "a screen that looks like a real product" and "trust signals such as customers and numbers." They called the other side "a common template of a violet gradient and three stacked cards." The one loss cited "a logo band and made-up stats the request did not ask for" and "no navigation on mobile."
- In the dashboard, the first run without suta overflowed on mobile, cutting off metric cards and buttons on the right. The first suta run had flaws too: the desktop bar chart card was far too tall, and some text overlapped in the mobile order list.
- For login, the screen without suta showed the requested error state with preview chips, and the judges valued that. They did not find an error state on the suta side.
- Settings lost all 4 comparisons for the same reasons as in the [settings and landing section](#settings-and-landing-suta-013--014). The judges picked rounded card groups, a segmented theme control and a red delete-account button. They called suta's support and terms group "items the request did not ask for."
- Most of suta's audit warnings came from the first landing run. Its product picture was not marked `role="img"`, which produced 63 `nested-card` warnings.

There were only two runs per condition. One judge was also the screen generation model, and only still screens were judged. [Work log](worklog/2026-10-14-readme-comparison.md) (Korean)

### Mobile webview: e-commerce

> Build the e-commerce screens for a mobile webview: home, product list, product detail, my page, cart, settings, and a GNB (bottom navigation). *(Translated from the original Korean request.)*

![Shopping app screens built from the same request. Top row without suta (AS-IS), bottom row with suta (TO-BE). From left: home, product list, product detail, cart, my page, settings](assets/as-is-to-be.jpg)

From left: home, product list, product detail, cart, my page, settings. Captured at 390px wide. The food photos are credited in [Image credits](assets/CREDITS.md).

We ran it once without suta and four times with suta 0.8. The bottom row is the third of the four runs. The table compares the two rows in the image.

| | Without suta | With suta |
|---|---|---|
| Color | Orange on the banner, categories, badges, stars and buttons | One brown accent. Only the discount rate is red |
| Icons | Emoji | Line icons of one size and stroke |
| Product cards | BEST, NEW and "popular" badges | Discount rate, price and rating |
| Home | No search field | A search field at the top |
| Detail bottom bar | Four controls: wish, quantity, add to cart, buy | Wish and Buy. Options and quantity are picked in a sheet that opens from Buy |
| Bottom tabs | The cart screen pins both the tab bar and the order button | Cart is an icon on the right of the header. Tabs are hidden on detail and cart |
| Accessibility violations (axe, 6 screens) | 111 color-contrast issues | 0 |

All four suta runs included a home search field, a cart icon in the header and a purchase sheet, and hid the bottom tabs on detail and cart screens. Three used a dark green accent, and the axe accessibility checker found 0 to 2 violations per run. Generation time increased from 2.3 minutes to 5 to 7 minutes. See the [method and per-run results](research/2026-10-08-commerce-webview.md) (Korean).

### Desktop: stock trading website

> Build a stock trading platform website. It needs home (market overview), stock detail (chart, order book, order), my assets, watchlist, search, trade history, settings and a GNB. *(Translated from the original Korean request.)*

![Stock trading websites built from the same request. Top row without suta (AS-IS), bottom row with suta (TO-BE). Left: home, right: stock detail](assets/securities-as-is-to-be.jpg)

Left is the home screen, right is the stock detail screen, captured at 1440px wide. Stock names and prices are sample data.

We ran it four times without suta and twice with suta 0.10. The image shows the first run of each condition. The table covers all 7 screens.

| | Without suta (4 runs) | With suta 0.10 (2 runs) |
|---|---|---|
| Accessibility violations (axe, 1440px) | 63 to 277, mostly color contrast | 0 |
| Rising-price color | `#e8383d` and similar, 4.1:1 contrast on white | `#d0262d`, at least 4.5:1 contrast |
| Order button within the first screen | 2 of 4 runs | Both runs |
| Search field in the header | All 4 runs | Both runs (with a `/` shortcut hint) |
| Fixed sell/buy bar on the mobile stock detail | None | Both runs |
| Generation time and cost | 3 to 4.4 minutes, $0.54 to $0.75 | 7.4 to 14.5 minutes, $1.51 to $1.72 |

Two models compared 14 pairs of screens without knowing which used suta. Each pair was shown twice with the order reversed. The judges selected suta in 23 and 24 of their 28 comparisons. One judge was the same model used to generate the screens. These model judgments on a small sample do not establish a general quality difference.

Version 0.10 added order panel and search field placement guidelines based on 10 stock trading websites. See the [stock trading website study](research/2026-10-09-securities-web.md) (Korean) for the method and comparison with the previous version.

### Mobile web app: walking rewards (gamification)

> Build a walking rewards app. It's a gamified app where walking earns points. It needs home (today's steps, claim points), check-in and missions, goal celebration, step ranking, badges, my page (point history, weekly record) and bottom tabs. *(Translated from the original Korean request.)*

![Walking rewards app screens built from the same request. Top row without suta (AS-IS), bottom row with suta (TO-BE). From left: home, check-in and missions, goal celebration, step ranking, badges, my page](assets/walking-as-is-to-be.jpg)

From left: home, check-in and missions, goal celebration, step ranking, badges, my page. Captured at 390px wide. Steps, points and rankings are sample data.

We ran suta 0.11.0 twice and compared the results with two earlier runs without suta. The image shows the first run of each condition. The table covers all 6 screens per run.

| | Without suta (2 runs) | With suta 0.11 (2 runs) |
|---|---|---|
| Accessibility violations (axe, 390px) | 51 and 35, mostly color contrast | 5 and 0 |
| Emoji on screen | 41 and 64 (tabs, badges, medals, flames) | 0. Line icons and gold, silver and bronze medal icons |
| Celebration | A separate page. An emoji trophy bounces and confetti keeps falling | A dialog over the current screen. A trophy on a gold disc and pieces that burst once |
| Infinite animations on the idle celebration screen | 25 and 28 | 0 |
| Focus when the celebration opens | Start of the document | The "OK" button |
| Badges | One run showed unearned badges as color emoji, the other used a lock emoji | Earned badges on a gold disc, unearned ones gray with a lock and a progress count |
| Generation time and cost | 2.1 to 2.2 minutes, $0.30 to $0.34 | 4.7 to 8.9 minutes, $0.98 to $1.62 |

The 5 violations on the suta side are 4 hand-picked gray labels (4.35:1 contrast on the light gray background) and 1 points link whose spoken name differs from its visible text ("3,240P").

Two models compared 12 pairs of screens with the installation condition hidden, showing each pair twice with the order reversed. Both selected suta in 20 of 24 comparisons. In the other 4, they preferred the dedicated celebration page and ranking podium from the first run without suta. They also noted that suta's next-reward message appeared to contradict the completed goal, and that the pinned rank row covered the end of the list.

There were only two runs per condition. One judge was also the screen generation model, and the judges saw still images, so they did not compare motion. This evaluation also included "fun and motivation that fit this app." See the [walking rewards study](research/2026-10-12-walking-reward.md) (Korean) for earlier versions and per-run results.

### Color, fonts and copy: suta 0.12 → 0.13

This section does not compare against a setup without suta. We built the same requests with suta 0.12 and suta 0.13 to compare only what changed this time: color pairing, fonts and copy. The requests are 6 from the publishing benchmark: login, cafe menu detail, restaurant search results, settings, product option sheet, and a landing page for a scheduling SaaS.

![Screens built with suta 0.12 (AS-IS, top row) and suta 0.13 (TO-BE, bottom row). From left: login, menu detail, search results, settings, option sheet, landing](assets/color-font-copy-as-is-to-be.jpg)

From left: login, menu detail, search results, settings, option sheet, landing. Captured at 390px wide. Long pages are cropped to the top 1,220px.

Each request ran twice, 12 runs per condition. The image shows the first run of each condition. The table covers all 12 runs.

| | suta 0.12 (12 runs) | suta 0.13 (12 runs) |
|---|---|---|
| Accent color | Muddy in 6 (deep teal, brown, forest green), near-black in 5, clear in 1 | Clear in 8 (orange, green), near-black in 4 (login, settings), muddy in 0 |
| Accent lightness and chroma (OKLCH median) | 0.43 and 0.067 | 0.58 and 0.170 (31 well-made apps: 0.67 and 0.18) |
| Text color | Bluish gray in 10, pure gray in 2 | Pure gray in 12 |
| Runs mixing polite and formal Korean endings | 2 | 0 |
| First font in the body stack | System font in 9, Pretendard in 3 | Pretendard in 12 (Korean font token) |
| Accessibility violations (axe, 390px) | 0 | 2 |
| Generation time and cost (median) | 108 seconds, $0.43 | 113 seconds, $0.45 |

The 2 violations in 0.13 are below. We fixed both in suta after measuring, but did not rerun with the fixed version.

- Accent text on a selected item was 4.47:1 against the light accent background. The palette tool did not check that background.
- White text on the green Naver button was 2.25:1. The run did not follow the screen convention "Naver uses a white button with its logo."

The benchmark blocks external files, so neither condition could load a font file. The font in the images is the capture device's default.

Two models compared 12 pairs of screens with the version hidden, showing each pair twice with the order reversed. They picked 0.13 in 11 and 10 of 24 comparisons. Most reasons were about structure that varies from run to run: an empty product photo slot, whether the sheet was open on the first screen, section titles in settings. Of the 7 reasons that mentioned color, 5 called the dark brown on the cafe screen "fitting for a cafe" and the orange "loud." Both models also noted a single word left on the last line of the 0.13 landing headline. We fixed that after measuring by adding heading wrap guidance (`text-wrap: balance`).

There were only two runs per condition. One judge was also the screen generation model, and the judging criteria did not mention color, fonts or copy. See the [color, font and copy study](research/2026-10-14-color-font-copy.md) (Korean) for the reference analysis and per-run results.

### Settings and landing: suta 0.13 → 0.14

After seeing the previous section's image, we heard that the settings screen and the scheduling SaaS landing still looked AI-made in 0.13. So we went back to the full screen lists of the 31 reference apps and recorded 161 settings-type screens. We also captured and measured the full front pages of 42 widely used SaaS and service websites. We built 0.14 from those conventions and ran the same two requests again.

![Screens built with suta 0.13 (AS-IS, top row) and suta 0.14 (TO-BE, bottom row). From left: settings at 390px, landing at 390px, landing at 1440px](assets/settings-landing-as-is-to-be.jpg)

From left: settings (390px), landing on mobile (390px, top 2,000px), landing on desktop (1440px, full page). The image shows the first run of each condition. We ran 0.14 three times, fixing the conventions after each round. For TO-BE, settings is the first run of round 2 and landing is the first run of round 3. Each is the first run after that convention was last changed.

| | suta 0.13 (3 runs) | suta 0.14 (settings round 2, 3 runs; landing round 3, 3 runs) | Reference |
|---|---|---|---|
| Settings surface | Rounded groups on a light background, 3 | Full-width white list, 3 | Full-width list in 26 of 30 apps |
| Switch when on | Black, 3 | Accent color, 3 | Accent color in 16 of 18 apps |
| Display theme | Segmented control inside the list, 3 | Row with current value and chevron, 3 | Row with current value and chevron, when present |
| Landing page height (1440) | 2,349\~3,297px | 5,080\~5,667px | Median 9,800px |
| Landing sections | 4\~5 | 6\~7 | Median 10 |
| Features as a 01·02·03 numbered list | 3 | 0 | 3 of 42 sites |
| Testimonials | 0\~1 | 6\~7 | Testimonial section on 28 of 42 sites |
| Hero picture at 390px | One-day schedule card | Today list (weekly calendar on desktop) | — |
| Accessibility violations (axe, 390px, total) | Settings 0, landing 1 | Settings 0, landing 3 | — |
| Generation time and cost (landing, median) | 115 seconds, $0.43 | 214 seconds, $0.68 | — |

Two models compared pairs of screens with the version hidden, showing each pair twice with the order reversed. Scores are 0.14 : 0.13.

| Round | Settings | Landing |
|---|---|---|
| 0.14 round 1 | 2 : 4 (both models) | 4 : 2 |
| 0.14 round 2 | 2 : 4 | 2 : 4 |
| 0.14 round 3 | — | 6 : 0 (both models) |

- Landing lost round 2 on a real defect. On mobile, the weekly calendar picture was squeezed into 390px, so labels were cut off and overlapped. On desktop, the picture was cut off at the right edge. The convention had said the picture should be "cut at the container edge to suggest there is more." Round 3 replaced that with "fits inside its container; on mobile, draw a separate one-column picture." It won all 6 comparisons.
- Settings lost both rounds to 0.13. The judges picked rounded card groups, a description under every switch, a segmented theme control, and only the requested items. Against 0.14 they cited "an info group the request did not ask for" and "one extra step to pick the theme." That template is the opposite of most reference apps, and it is what this work set out to remove. So we did not revert the settings conventions to follow the judges.
- 2 of the 3 accessibility violations in landing round 3 are light gray (#8a8a8a) text inside the picture. After measuring we added "no lighter than the tertiary text color" to the conventions, but did not rerun with that change.

There were only three runs per condition. One judge was also the screen generation model. For settings, the judges' taste leaned toward the template AI tends to produce. See the [settings and landing study](research/2026-10-14-settings-landing.md) (Korean) for the reference analysis and per-round results.

## Fixes in the pattern code (suta 0.18–0.20)

Apart from the judgments, the 53 component patterns were read against their code and defects were fixed. Tests went from 754 to 1,322.

- Pull-to-refresh did not work on touch: the browser cancelled the gesture after about 22px.
- The bottom tab bar was drawn above an open sheet and its scrim.
- Swipe-to-delete and drag-to-reorder treated a cancelled gesture as a release, deleting the row or committing the order.
- The quantity stepper's + and − buttons did not respond to the keyboard, and the long-press menu did not open with Enter or Space.
- The drawer and the zoom lightbox did not move, trap or restore focus.
- The floating label and the select placeholder had 3.2:1 contrast.
- With dark color tokens, menus, sheets and modals kept a white surface and their text disappeared (0.20; 1.09:1 on the dropdown menu).
- In right-to-left screens (`dir="rtl"`) swipe-to-delete did not open (0.20).

These were checked in headless Chromium and jsdom tests, not with real screen readers, iOS, Android or Safari. The [0.19.0](https://github.com/Guksu/suta/releases/tag/v0.19.0) and [0.20.0](https://github.com/Guksu/suta/releases/tag/v0.20.0) release notes list the patterns whose behavior changed.

For a keyboard example, the [demo home page](https://guksu.github.io/suta/) shows a walking-rewards app built with and without suta 0.11.0: with suta, the goal-celebration dialog moved focus to its button instead of leaving it at the top of the page, in both runs.

## Benchmark

Requests for eight screen types—detail, form, settings, dashboard, landing, cart, list and interaction—were run twice per condition. The table shows round 2 results: browser measurements of pages generated with suta 0.6.0 and without suta.

| 16 pages per condition | Without suta | With suta 0.6.0 |
|---|---|---|
| Accessibility violations (axe, total) | 87 | 13 |
| Boxes nested in boxes (total) | 41 | 1 |
| Gradients, blurs, large shadows (total) | 47 | 0 |
| Touch targets under 24px (total) | 27 | 0 |
| Pages with text under 12px | 4 | 0 |
| Pages that scroll sideways at 320px | 2 | 0 |
| Pages whose primary button is blue, indigo or violet | 10 | 0 |

The table includes both accessibility findings and counts of decorative elements. Fewer colors or decorations alone do not establish better design quality.

In comparisons with the installation condition hidden, two judge models selected suta in 11 and 19 of 32 comparisons. One judge was the same model used to generate the screens; neither chose a tie. Their preferences differed, so the results did not establish a visual preference for either condition.

Median generation time per page increased from 61 to 103 seconds. See the [benchmark document](benchmark.en.md) for the method and full results.

## Limitations

- Experiments used one to four runs per condition. Results vary even with the same request.
- The rule values come from 1,104 screens of 31 Korean apps and 19 reference websites. Conventions elsewhere may differ.
- The agent reads more, so it takes longer and costs more. In the e-commerce test, 2.3 minutes and $0.39 became 5 to 7 minutes and $1.35 to $1.55.
- Static checks alone cannot reliably detect missing styles or unresponsive buttons. The UI still needs to be checked in a browser.
- Screen generation experiments used only Claude Code's default model.
