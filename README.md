# suta

A UI engineering kit for coding agents such as Claude Code and Codex. It is for product screens that people use every day: apps, dashboards, admin tables, commerce and forms. suta gives the agent tested component code, color tokens with checked contrast, a way to clean up an existing screen without losing what it does, and checks that run on source files and in a real browser.

The goal is a screen without AI slop (gradients everywhere, cards inside cards, neon badges) that also avoids the opposite failure, a colorless wireframe.

[한국어](README.ko.md) · [Live demo](https://guksu.github.io/suta/) · [Install](#installation) · [Full guide](docs/guide.en.md) · [Screen comparisons](docs/comparisons.en.md)

![An order admin screen before (AS-IS, top) and after (TO-BE, bottom) a remodel with suta](docs/worklog/assets/2026-12-23-brownfield-design-memory.jpg)

An order admin screen for a noodle shop, before and after a remodel that followed suta's workflow for existing screens. The screen kept its 4 links, 3 form fields, 10 actions and 5 referenced ids: `preserve.mjs --verify` reported 0 errors. The static check went from 4 errors and 48 warnings to 0 and 0. Sideways overflow at 390px went from 473px to 0. The "before" screen is a sample prepared for this test in the style of a vibe-coded admin page. It is one example, not a measurement across projects. [Work log, in Korean](docs/worklog/2026-12-23-brownfield-design-memory.md)

## What you get

- **Guidelines that follow your project first.** The order is fixed: what you asked for, then the project's existing design system, then real usability problems, then suta's defaults. Keyboard access, focus moving into and back out of dialogs, overflow at 320–390px, text contrast and reduced motion apply even when the project has its own design. Defaults apply only where the project has no standard.
- **Color that is checked, in light and dark.** For a new screen without a design standard, suta offers 3 tone presets (`clean-product`, `editorial-calm`, `crisp-commerce`). They are built on three layers of color tokens: raw colors, semantic tokens (four surface steps, three text steps, four status colors) and component tokens. Tests check the presets' text, accent and status colors against their surfaces in light and dark, 330 pairs in all. `palette.mjs '<your brand color>' --both` derives a light and a dark palette that keep 4.5:1 text contrast.
- **A different shape for each service.** With only the defaults, unrelated services end up looking like one company's product. `identity.mjs '<service name>'` picks one set of corners, font, tab style and bottom bar style from the name, and every screen of that service uses the same set. A shape you already have (a `DESIGN.md`, existing screens, a brand font) comes first. Colors, text sizes and spacing do not change.
- **58 patterns as code, not as advice.** Modal, bottom sheet, toast, dropdown, select, form inputs, gestures and more. Each pattern is a dependency-free TypeScript core, a React wrapper and CSS, with keyboard and screen-reader handling. 3,466 unit tests cover the patterns and the checkers. `screen-kit` adds base parts for whole screens: lists, detail, settings, dashboards, admin tables, learning, community, landing, and store and booking websites. [Try them in the demo](https://guksu.github.io/suta/).
- **A workflow for existing screens.** Before the agent restyles a screen that already works, `preserve.mjs` records its links, form field names, event handlers and referenced ids. After the change it reports anything that went missing. A `DESIGN.md` in the project root keeps the chosen tone, tokens and exceptions, so the next session continues with the same decisions. [Existing screens](docs/guide.en.md#existing-screens)
- **Three levels of checking.** As a Claude Code or Codex plugin, suta checks each edited file and sends errors and usability warnings back to the agent with file:line. Style warnings stay silent during editing and are available from the `audit.mjs` command. `audit.mjs --url` opens the page in Chromium at 320, 390 and 1280px and measures sideways overflow, text under 12px, touch targets under 24px, clipped text, content covered by a fixed bar or side panel, and low text contrast (under 4.5:1, or 3:1 for large text). [Browser check](docs/guide.en.md#browser-check)
- **Plain files under MIT.** Markdown, CSS, TypeScript and Node scripts that you can read. There is no compiled binary, no paid tier and no telemetry. Nothing in the installed skill sends data anywhere.

## When suta fits, and when another tool fits better

| What you need | Fit |
|---|---|
| Product screens (apps, dashboards, admin tables, commerce, forms) that hold up with a keyboard, on a 320px screen and in dark mode | suta |
| Interaction components as code for React or plain TypeScript: sheets, focus handling, gestures, pickers | suta |
| Cleaning up an existing or vibe-coded screen while its links, forms and handlers keep working | suta |
| Korean product conventions: mobile app screens, Korean line breaking, Korean UI copy | suta |
| Art direction for a marketing site, a portfolio or a one-off landing page, with many visual themes to explore | A design-direction skill fits better, such as Anthropic's `frontend-design`, `taste-skill` or `hallmark`. suta has 3 tone presets and 7 landing parts, and does not plan dozens of themes. |
| Switching design variants live in the browser, or polishing through a set of slash commands | `impeccable` offers these. suta is one skill without a command set. |
| Components for Vue, Svelte or native iOS and Android | suta's wrappers are React only. The TypeScript cores have no dependencies and can be wired up by hand. React Native has a mapping document, not components. |
| Skill text your team can read and review in English | suta's skill and pattern documents are written in Korean. The agent replies and writes UI copy in your language, but the source text is Korean. |

The comparison is based on a survey of nine design skills made in December 2026 ([research notes, in Korean](docs/research/2026-12-23-competitor-landscape.md)). Those projects change quickly, so check their current state.

## Measured

### Product screens with the current model (December 2026)

![The same three requests: without suta on top, with suta below](docs/assets/product-as-is-to-be.jpg)

Three requests taken from this repository's benchmark sets: a monthly budget summary, an order app home with supplied photos, and a seller dashboard. Top: Claude Code without suta. Bottom: with suta (main at `9a35aa4`, which is 0.32.0 plus the workflow for existing screens and the browser check). Same model (Claude Opus 5.6) and settings. Each condition ran once and the image shows those first results.

| 3 screens per condition | Without suta | With suta |
|---|---|---|
| Accessibility violations (axe, 390px) | 0 | 0 |
| Pages that scroll sideways at 320px | 0 | 0 |
| Touch targets under 24px | 0 | 0 |
| Pages with text under 12px | 1 | 0 |
| Card-like boxes per page | 6.3 | 0.7 |
| Share of text in an accent color (median) | 13.1% | 6.4% |
| Median generation time and cost | 142 s, $0.83 | 139 s, $1.18 |

- **With this model, the screens made without suta had almost no measured defects.** In the 0.14 measurement below, made with an earlier model, the side without suta had 16 accessibility violations. Here it had none.
- **What differed was design choice.** The suta screens used fewer boxes and less accent color. Whether that looks better is a matter of taste. No blind judgment was run for this set.
- **We measured interactions separately, and most were the same.** We had three other requests built, with sheets, confirmation dialogs, menus and swipe to delete, and operated them in a real browser. Without suta, 63 of 67 checks passed. With suta, all 67 passed on 0.35.0 and 64 on 0.36.0, one run each. That is too close to say suta is better at interactions. The people who make suta chose the checks. You can try the three screens without suta and the three built with 0.36.0 on the [demo site](https://guksu.github.io/suta/?lang=en).
- **Limits:** one run per condition. The runs used a cloud environment that bundles other skills, and on the dashboard request both conditions also called one of them (`dataviz`).

[Requests, per-screen numbers and method](docs/comparisons.en.md)

### Earlier measurements

Each row is a separate measurement on the same requests, model and settings, made with Claude Code's default model at the time. Blind judgments are by two judge models, one of which is also the generating model. Scores are suta first.

| Measurement | Runs | Blind judgments (default model, other model) | Accessibility violations (axe) |
|---|---|---|---|
| suta 0.14 vs. no suta: landing, seller dashboard, login, settings | 16 | 9 : 7, 7 : 9 | 1 with suta, 16 without |
| suta 0.17 vs. no suta: 21 requests for screen types that had no convention | 117 | 63 : 63, 53 : 73 | 0 on the 0.17 side in six of seven sets |
| suta 0.19 vs. suta 0.17: 6 requests that match no screen convention | 36 | 19 : 17, 20 : 16 | 0 for 0.19; for 0.17, 0.17 per app page and 1.67 per web page |

- **Measured defects went down. Preference did not follow.** In the 0.14 measurement the version without suta won settings in 8 of 8 comparisons and login in 6 of 8. In the 0.17 measurement the second judge model picked the version without suta more often.
- **The reason judges cited most was an element nobody asked for,** such as a bottom tab bar. suta does not add features or sections that were not requested. It lists them as suggestions in its report, so this kind of judgment will not move much.
- **Generation takes longer and costs more than without suta.** In the 0.17 measurement the median per request was 0.95–2.2 times the time and 1.2–3.3 times the cost.
- **Limits:** two or three runs per condition. No human designer judged the screens.

Apart from the judgments, the 53 component patterns were read against their code and defects were fixed in 0.18–0.20. Pull-to-refresh did not work on touch, a cancelled swipe deleted the row, and the drawer did not trap or restore focus. [The list of fixes and every measurement, including the requests suta lost](docs/comparisons.en.md)

## Installation

**Claude Code** — run in the chat:

```text
/plugin marketplace add Guksu/suta
/plugin install suta@suta
```

**Codex** — run in a terminal, then approve suta's post-edit check in `/hooks`:

```bash
codex plugin marketplace add Guksu/suta
codex plugin add suta@suta
```

**Other agents / skill only** — installs the guidelines and patterns without the plugin's post-edit check:

```bash
npx skills add Guksu/suta --skill suta
```

[Install options and migration](docs/guide.en.md#installation) · [Updating](docs/guide.en.md#updating) · [skills.sh listing](https://skills.sh/guksu/suta/suta)

## Try it

After installing, ask your agent as usual. Naming suta in the request makes sure the skill is used.

A new screen:

> Use suta to build a login screen with email, password, a sign-in button and a password reset link. Keep it simple and make it usable with a keyboard.

An existing screen:

> Use suta to clean up the orders page. Keep every link, form field and handler working, and record the design decisions in DESIGN.md.

A check in the browser, while your dev server is running:

> Run suta's browser check on http://localhost:5173 and fix what it reports.

The agent reads the guidelines and adapts the pattern code to your project. If the project already has design tokens or a component library, suta uses them and changes them only for usability problems such as low contrast or a missing focus state, and it says what it changed. [How it works](docs/guide.en.md#how-it-works)

## Limits

- The skill and pattern documents are written in Korean. The skill tells the agent to reply and to write UI copy in the language of your request. This has not been measured across languages.
- Patterns were checked in headless Chromium and in jsdom tests. They were not checked with real screen readers, on iOS or Android devices, or in Safari.
- The browser check measures six things. It does not check keyboard order, what a screen reader announces, or how motion feels.
- `preserve.mjs` reads source text. It cannot see routes or handlers that are created at run time or injected from configuration, so click through the main flows after a remodel.
- Static checks read source files only. A screen can pass them and still have a problem in the browser.

## Follow development

I use suta in my own work and will keep fixing issues and updating the guidelines and patterns. If something feels wrong, [open an issue](https://github.com/Guksu/suta/issues) with your request and what happened.

[Releases](https://github.com/Guksu/suta/releases) · [Screen comparisons](docs/comparisons.en.md) · [Benchmark](docs/benchmark.en.md) · [Contributing](docs/guide.en.md#contributing)

[![Deploy demo](https://github.com/Guksu/suta/actions/workflows/deploy-demo.yml/badge.svg)](https://github.com/Guksu/suta/actions/workflows/deploy-demo.yml)
![Patterns](https://img.shields.io/badge/suta-58%20patterns-1b1e24)
![Tests](https://img.shields.io/badge/tests-3582%20passing-555555)
[![License: MIT](https://img.shields.io/badge/license-MIT-555555)](LICENSE)

## License

The code is [MIT](LICENSE) (© 2026 Guksu). Licenses for the photos in the comparison images are in [Image credits](docs/assets/CREDITS.md).
