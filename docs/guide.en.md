# suta: full guide

The short introduction and install steps are in the [README](../README.md). This guide covers every install option, how it works, the post-edit check, all 58 patterns, the repository layout, development and contributing.

한국어: [guide.md](guide.md)

Contents: [Overview](#overview) · [What it removes](#what-it-removes) · [Installation](#installation) · [Updating](#updating) · [How it works](#how-it-works) · [Post-edit check](#post-edit-check) · [58 patterns](#58-patterns) · [Layout](#layout) · [Repository structure](#repository-structure) · [Development](#development) · [Contributing](#contributing)

## Overview

suta provides guidelines and pattern code to reduce repetitive cards, excessive colors and unnecessary decoration in AI-generated UI. The agent uses the guidelines and adapts code from 57 patterns to the project.

The patterns include keyboard, screen reader and reduced-motion support. The plugin checks layout and motion in files changed through supported editing tools. Shell-written files need a manual audit. The rendered UI and interactions still need browser checks.

The name comes from the Korean *suta* (手打), as in noodles made by hand.

### Projects that already have a design

When guidance conflicts, suta follows this order.

1. What the user explicitly asked for. Requested features and states are never dropped, and features, sections or data fields nobody asked for are suggested instead of added. Presenting what was asked for (a rating bar, required marks, chips and steppers) and screen chrome (back and close, a site header on web pages) are within scope.
2. The project's existing design system. Tokens, components, brand colors, fonts and screen structure are used as they are.
3. Real usability problems. Keyboard access, focus, text contrast, overflow on narrow screens and reduced motion are fixed even in existing styles, and the agent reports what it changed and how far.
4. suta's defaults. The color, card and screen-structure rules in the table below apply only to projects with no design standard.

On landing pages, customer logos, user counts, testimonials and performance numbers come only from material the user provides when the service is real. Without it, the section is left out and the agent asks for the material. Invented values are used only in work the user calls a mockup or demo, and the screen itself labels them as examples.

## What it removes

In the table below, the color, card, font and copy rows are defaults for projects without a design standard. The rows on text under 12px, motion (`transition: all`, layout animation, reduced motion), keyboard and focus, drag-to-dismiss and double submits apply either way.

| What AI usually makes | With suta |
|---|---|
| Every screen built from the same hero → three cards → button template, every button filled | A skeleton per screen type, drawn from screens of 31 Korean reference apps (see the note below). A detail screen keeps one filled button in a bar fixed to the bottom |
| Every section wrapped in a card, with another box inside the card | Grouping by spacing and thin lines. Cards only for standalone units, one layer deep |
| Numbers the same size as their labels, spacing and radius values all over the place | Hierarchy from size and weight. Spacing, type and radius come from tokens (a scale) only |
| Gradient text, glows and colored badges everywhere, 9px text | Emphasis in one or two places per screen. Text at 12px or more, covered by the layout check |
| A dark, muddy accent (deep teal, soy-sauce brown), or slate grays next to a warm accent | One clear accent and pure neutral grays. The palette tool (`palette.mjs`) builds a matching set that keeps contrast |
| No font chosen, so every device falls back to its own default | One Korean UI font (Pretendard or similar) loaded as a file |
| "(demo)" and "test account" left on screen, polite and formal Korean endings mixed | One polite-casual voice (해요체) and set shapes for buttons, errors and empty states, covered by the copy check |
| `transition: all 0.3s ease` on everything | Only the properties that move, with durations and easing sized to the motion (motion tokens) |
| Animating `height` or `top`, so the page stutters | Only `transform` and `opacity` move. Height uses the grid technique and position changes use FLIP |
| Ignoring the reduced-motion setting | Reduced-motion support in every stylesheet |
| `div` buttons that a keyboard can't reach | Native HTML elements with keyboard and screen reader support |
| Modals that leave focus, Esc and background scroll alone | Focus moves in and returns, Esc closes, the background is locked |
| Drag-to-dismiss that doesn't follow the finger | Follows the finger and decides from the release velocity |
| A lone spinner for loading, double submits on rapid taps | Skeletons that hold the layout, buttons locked while pending |
| Code written from scratch every time | 58 patterns copied into the project and adapted to it |

The screen-type skeletons come from 1,116 screens collected from 31 Korean reference apps. 12 of them were not app screens (for example, another app's screen or a capture taken mid-transition), so the counts use the remaining 1,104. Other docs in this repository quote one number or the other for this reason.

## Installation

Install once. After that, ask for UI as you normally would.

### Claude Code

```text
/plugin marketplace add Guksu/suta
/plugin install suta@suta
```

The plugin bundles the skill and the [post-edit check](#post-edit-check). Both are on as soon as it's installed.

### Codex

```bash
codex plugin marketplace add Guksu/suta
codex plugin add suta@suta
```

Codex runs a plugin's hooks only after you approve them. Open `/hooks` in Codex and approve suta's post-edit check. To use only the skill without the hook, the method below works too.

### Cursor, Gemini CLI, GitHub Copilot and others (skill only)

Install with one line from the project root. Pick one of the two methods. This installs only the skill, so the post-edit check does not run. The agent runs the checks itself as part of the workflow.

```bash
# Method 1: skills CLI (detects installed agents and copies into each one's skill folder)
npx skills add Guksu/suta --skill suta

# Method 2: this repo's install script (copies into .agents/skills/suta, needs only git)
curl -fsSL https://raw.githubusercontent.com/Guksu/suta/main/scripts/install-skills.sh | sh
```

| What you want | Command |
|---|---|
| Install into another folder | `… \| sh -s -- --dest .cursor/skills` |
| Use across your whole machine | `… \| sh -s -- --dest ~/.agents/skills` |
| Update | Run the same command again (only the `suta` folder is replaced) |

You can also copy the files by hand without the script.

```bash
git clone --depth 1 https://github.com/Guksu/suta.git
mkdir -p .agents/skills
cp -R suta/skills/suta .agents/skills/
```

| Tool | Project skill folder | Personal global folder |
|---|---|---|
| Codex | `.agents/skills/` | `~/.agents/skills/` |
| Cursor | `.agents/skills/` or `.cursor/skills/` | `~/.agents/skills/` or `~/.cursor/skills/` |
| Gemini CLI | `.agents/skills/` or `.gemini/skills/` | `~/.agents/skills/` or `~/.gemini/skills/` |
| GitHub Copilot | `.agents/skills/`, `.github/skills/` or `.claude/skills/` | `~/.agents/skills/` or `~/.copilot/skills/` |
| Claude Code | `.claude/skills/` (or the marketplace above) | `~/.claude/skills/` |

Paths follow each tool's documentation as of September 2026. If a tool changes, check that tool's documentation.

If you used the old version (fe-skills), remove it first. In Claude Code, run `/plugin marketplace remove fe-skills` and then install with the commands above. If you also installed the design Q&A plugin `fe-system`, run `/plugin uninstall fe-system@fe-skills`. The old install script and skills CLI installed a separate skill folder per pattern (`bottom-sheet/` and so on). Those folders overlap with suta on the same requests, so delete them, along with the design Q&A `design` folder. The install script lists any that remain.

## Updating

Read the [release notes](https://github.com/Guksu/suta/releases) before updating.

For **Claude Code**, run these commands in a terminal, then start a new session:

```bash
claude plugin marketplace update suta
claude plugin update suta@suta
```

For **Codex**, refresh the marketplace with `codex plugin marketplace upgrade suta`, then open suta in the app's plugin settings to check and update the installed version. Refreshing the marketplace alone is not confirmation that the installed plugin changed. Check `/hooks` if the app asks you to approve updated hooks.

For a **skills CLI** install, run `npx skills update suta` from the project where you installed it. This updates suta in the scope you select. If you used our install script instead, rerun the same install command with the same destination.

Command references: [Claude Code](https://code.claude.com/docs/en/discover-plugins#update-plugins-now) · [Codex marketplaces](https://developers.openai.com/plugins/build/plugins) · [skills CLI](https://skills.sh/docs/cli).

## How it works

The skill and pattern documentation is written in Korean. One recorded check used an English request and produced English UI copy and a reply in English; this is a single example, not a broad language evaluation.

1. You install suta once. It is a single skill, and at startup the agent reads only its description.
2. You ask as usual, for example "build a login screen" or "polish this button animation". The agent recognizes UI work and opens suta. You don't need to name the skill.
3. The agent reads the entry document (`SKILL.md`): priorities, the usability rules and the rules for factual content. It then reads only the documents the request needs: the design order (`references/design.md`) and the detail standard (`references/detail.md`) for a new screen, the defaults (`references/defaults.md`) when the project has no design standard, the conventions for the screen type, and for components the pattern catalog (`references/catalog.md`) and each chosen pattern's manual (`PATTERN.md`).
4. It copies the pattern code into the project and adapts it to the project's framework and styling.
5. It runs the combined audit script (`scripts/audit.mjs`) and fixes what it finds. The script looks for layout defects (nested cards, text under 12px, effect overuse, off-scale spacing) and motion defects (layout animations, `transition: all`, missing reduced-motion support) in one pass.

| Request | Patterns suta picks |
|---|---|
| "Build the order screen for our noodle shop" | `quantity-stepper` · `bottom-sheet` · `loading-button` · `toast-stack` |
| "Let users pick menu options in a bottom sheet" | `bottom-sheet` |
| "Make feed photos pinch-zoomable" | `pinch-zoom` |
| "Every screen animates differently" | `motion-principles` · `motion-audit` |
| "Too many cards, it feels cramped. Tidy up the layout" | `layout-principles` · `layout-audit` |
| "Build the menu detail screen for the noodle shop" | `layout-principles` (detail screen skeleton) · `stretchy-header` · `quantity-stepper` · `loading-button` |

To call it explicitly, use `/suta:suta` in Claude Code or `$suta` in Codex. To make every UI task use it, add a line such as "Follow the suta skill for UI work" to the project's `AGENTS.md` or `CLAUDE.md`.

> A **skill** is a manual an AI agent reads. suta holds 58 patterns inside one skill and reads only the ones it needs, so it doesn't crowd the agent's skill list even next to other skills.

### Post-edit check

Installed as a Claude Code or Codex plugin, suta runs layout and motion checks on a file every time the agent edits it. It runs as a hook, which is a command a tool runs automatically at a given moment.

| Result | What goes back to the agent |
|---|---|
| error: usability problems such as text under 11px, buttons inside pictures, grid shells wider than the screen, layout-property animation, `transition: all`, missing reduced-motion | The list and how to fix each, sent back so the agent fixes it on the spot |
| warn, usability: input zoom, low contrast, mobile `100vh`, zoom disabled, stretched photos and more | Marked `[사용 문제]` (usability) and listed first. Fixed even in an existing design system |
| warn, taste: nested cards, effect overuse, off-scale spacing, muddy accents, mixed Korean endings and more | Silent in the post-edit hook so style notices do not make designs rigid. Run `scripts/audit.mjs` directly when you want the full audit |
| Clean, or not a checked file | Nothing |

- Only the lines this edit changed count. Problems that were already in the file never stop the agent. When something else is being reported, one extra line notes "N existing errors unrelated to this edit". A newly created file is checked in full.
- Checked files are CSS, SCSS, Less, TSX, JSX, Vue, Svelte and HTML (layout and motion) and TS/JS (motion). `node_modules`, build folders and test files are skipped.
- In React Native and Expo apps, the audit also reads `StyleSheet.create` values (font size, spacing, radius, color) and Reanimated animations (layout properties, infinite loops, durations). [Porting to React Native](../skills/suta/patterns/layout-principles/references/react-native.md) (Korean) explains how to carry the web patterns over.
- The copy check reads Korean strings in code: their sentence endings (해요체 vs 합쇼체) and developer leftovers such as "(데모)" or "테스트 계정". Paragraphs over 40 characters and terms-of-service sentences are not counted.
- Mark an intended exception with a comment above the line that gives the reason (`/* layout-audit-ignore: tiny-text — chart axis ticks */`).
- To turn it off, set the environment variable `SUTA_HOOK=off`. It needs Node 22.18 or later. On older versions it passes without checking. It never blocks an edit.

## 58 patterns

Each name links to the pattern's manual, which is written in Korean. The demo link on the right opens the working screen. In `SKILL.md`, `references/catalog.md` and the demo home page, patterns are grouped into **24 core patterns** (everyday components, screen parts and principles) and **34 specialty patterns** (on-demand gestures and expressive motion picked only when requested).

### Appearing and disappearing

| Pattern | What it does | Demo |
|---|---|---|
| [Enter/exit animation](../skills/suta/patterns/enter-exit/PATTERN.md) | CSS animations when an element appears or disappears | [Demo](https://guksu.github.io/suta/#/enter-exit) |
| [Scroll reveal](../skills/suta/patterns/scroll-reveal/PATTERN.md) | Reveals content in turn as you scroll. Elements taller than the viewport or already scrolled past are not left hidden, and everything shows in print | [Demo](https://guksu.github.io/suta/#/scroll-reveal) |
| [Sticky header transition](../skills/suta/patterns/sticky-header/PATTERN.md) | Shows a small title in the fixed header once the large title scrolls away. Accepts a scroll container (`root`) and lands without motion when the page starts mid-scroll | [Demo](https://guksu.github.io/suta/#/sticky-header) |
| [List reorder (FLIP)](../skills/suta/patterns/flip-list/PATTERN.md) | Items move smoothly when the list order changes | [Demo](https://guksu.github.io/suta/#/flip-list) |
| [Zoom lightbox](../skills/suta/patterns/zoom-lightbox/PATTERN.md) | Opens by zooming from the thumbnail to the center of the screen. Moves, traps and restores focus; can close on the back button (`closeOnBack`) | [Demo](https://guksu.github.io/suta/#/zoom-lightbox) |
| [Modal dialog](../skills/suta/patterns/modal-dialog/PATTERN.md) | Open and close on the native `<dialog>`, with Esc and focus handling; can close on the back button (`closeOnBack`) | [Demo](https://guksu.github.io/suta/#/modal-dialog) |
| [Spring physics motion](../skills/suta/patterns/spring-physics/PATTERN.md) | Spring motion that carries the drag velocity. With reduced motion on it jumps to the target; reports when it comes to rest (`onRest`). It still ends on non-numeric input or a setting that never settles | [Demo](https://guksu.github.io/suta/#/spring-physics) |
| [Dark mode toggle](../skills/suta/patterns/theme-toggle/PATTERN.md) | Switches theme in a circle from where you pressed, stores the choice and follows the device setting. Other tabs and other toggles on the page stay in sync | [Demo](https://guksu.github.io/suta/#/theme-toggle) |
| [Stretchy image header](../skills/suta/patterns/stretchy-header/PATTERN.md) | Large image header scrolls at a slower rate and darkens, and stretches then snaps back when pulled at the top | [Demo](https://guksu.github.io/suta/#/stretchy-header) |
| [Card expand](../skills/suta/patterns/card-expand/PATTERN.md) | A shared-element transition: the pressed card grows in place into the detail screen and shrinks back on close. Traps focus and can close on the back button (`closeOnBack`) | [Demo](https://guksu.github.io/suta/#/card-expand) |
| [Card stack](../skills/suta/patterns/card-stack/PATTERN.md) | Stacked cards fan out vertically on press; the chosen card moves to the top and the rest fold beneath it | [Demo](https://guksu.github.io/suta/#/card-stack) |

### While waiting

| Pattern | What it does | Demo |
|---|---|---|
| [Skeleton shimmer](../skills/suta/patterns/skeleton/PATTERN.md) | Placeholder shapes with a shimmer while content loads. Not shown when the response arrives within 200ms, and kept for at least 400ms once shown (`createSkeletonGate`) | [Demo](https://guksu.github.io/suta/#/skeleton) |
| [Count-up numbers](../skills/suta/patterns/count-up/PATTERN.md) | Counts a number such as a balance or points up to its target. If the value changes mid-count it continues from the number on screen; only the final value is announced | [Demo](https://guksu.github.io/suta/#/count-up) |
| [Story progress](../skills/suta/patterns/story-progress/PATTERN.md) | Story progress bars, hold to pause, tap to move. Time does not advance while the tab is hidden | [Demo](https://guksu.github.io/suta/#/story-progress) |
| [Loading button](../skills/suta/patterns/loading-button/PATTERN.md) | Shows sending and done states and prevents double submits. Pressing again during the failure state retries at once | [Demo](https://guksu.github.io/suta/#/loading-button) |
| [Infinite scroll](../skills/suta/patterns/infinite-scroll/PATTERN.md) | Loads the next page before the end of the list and prevents duplicates. Retries on failure; `reset()` refills the list from the start | [Demo](https://guksu.github.io/suta/#/infinite-scroll) |
| [Virtual list](../skills/suta/patterns/virtual-list/PATTERN.md) | Renders mainly the visible items to handle long lists | [Demo](https://guksu.github.io/suta/#/virtual-list) |
| [Progress ring](../skills/suta/patterns/progress-ring/PATTERN.md) | SVG circle fills by value; three nested rings, over-target display, indeterminate loading | [Demo](https://guksu.github.io/suta/#/progress-ring) |

### Responding to presses

| Pattern | What it does | Demo |
|---|---|---|
| [Press feedback](../skills/suta/patterns/press-feedback/PATTERN.md) | Shrinks on press and springs back on release. Disabled elements do not react, and an outer card stays still while an inner button is pressed | [Demo](https://guksu.github.io/suta/#/press-feedback) |
| [Toast stack](../skills/suta/patterns/toast-stack/PATTERN.md) | Stacks notifications at the bottom or top and closes each after its time. Long text wraps, and each toast can set its own duration (`durationMs`) | [Demo](https://guksu.github.io/suta/#/toast-stack) |
| [Like pop](../skills/suta/patterns/like-pop/PATTERN.md) | A pop effect for heart clicks and double taps on a photo. Does not pop on first render, and the like count is part of the button name | [Demo](https://guksu.github.io/suta/#/like-pop) |
| [Celebration overlay](../skills/suta/patterns/celebration/PATTERN.md) | A one-time celebration over the current screen when a goal or badge is reached | [Demo](https://guksu.github.io/suta/#/celebration) |
| [Cart fly](../skills/suta/patterns/cart-fly/PATTERN.md) | Flies the product toward the cart icon. When the target is missing or hidden it skips the flight and counts the item at once | [Demo](https://guksu.github.io/suta/#/cart-fly) |
| [Tooltip](../skills/suta/patterns/tooltip/PATTERN.md) | Shows for mouse and keyboard, flipping or shifting to fit the space. The bubble can be hovered and closes with Esc. Does not open on touch | [Demo](https://guksu.github.io/suta/#/tooltip) |
| [Form shake error](../skills/suta/patterns/form-shake-error/PATTERN.md) | Shakes fields with input errors and shows the error message | [Demo](https://guksu.github.io/suta/#/form-shake-error) |

### Navigation

| Pattern | What it does | Demo |
|---|---|---|
| [Tab indicator slide](../skills/suta/patterns/tab-indicator/PATTERN.md) | The underline slides to the selected tab. Overflowing tabs scroll the selected one into view (`revealTab`); arrow keys move between tabs | [Demo](https://guksu.github.io/suta/#/tab-indicator) |
| [Snap carousel](../skills/suta/patterns/carousel/PATTERN.md) | A slider that snaps card by card. Autoplay stops when the tab is hidden or the user interacts | [Demo](https://guksu.github.io/suta/#/carousel) |
| [Hamburger menu](../skills/suta/patterns/hamburger-menu/PATTERN.md) | Turns the menu icon into a close icon and shows a panel. Moves, traps and restores focus; closes on wide screens (`closeAboveWidth`) and on the back button (`closeOnBack`). The side it opens from follows the text direction (`side="start"`) | [Demo](https://guksu.github.io/suta/#/hamburger-menu) |
| [Page transition](../skills/suta/patterns/page-transition/PATTERN.md) | Transitions screens by direction while the header and tab bar stay. Can follow the browser back and forward buttons (`syncHistory`) and moves focus to the new screen | [Demo](https://guksu.github.io/suta/#/page-transition) |
| [Dropdown menu](../skills/suta/patterns/dropdown-menu/PATTERN.md) | An action menu that repositions to fit and moves by arrow keys or first letter (Korean initial consonants included). It opens in the browser's top layer, so an ancestor's `overflow` cannot clip it | [Demo](https://guksu.github.io/suta/#/dropdown-menu) |
| [Scroll-aware glass nav](../skills/suta/patterns/glass-nav/PATTERN.md) | Transparent at the top, glass once scrolled; hides on scroll down and returns on scroll up, or collapses into a single pill. Links scroll to their section and the active pill follows | [Demo](https://guksu.github.io/suta/#/glass-nav) |
| [Bottom tab bar](../skills/suta/patterns/bottom-nav/PATTERN.md) | Fixed bottom navigation for 4–5 top-level screens (60 high, labels 12/600, the current tab 700 with a filled icon): count badges and dots, hidden on detail screens and while typing, clear of the home indicator | [Demo](https://guksu.github.io/suta/#/bottom-nav) |

### Touch gestures (mobile)

| Pattern | What it does | Demo |
|---|---|---|
| [Bottom sheet](../skills/suta/patterns/bottom-sheet/PATTERN.md) | Opens a sheet from the bottom; drag to resize or close. Moves, traps and restores focus, has an inner scroll area (`.sheet-scroll`) and can close on the back button (`closeOnBack`) | [Demo](https://guksu.github.io/suta/#/bottom-sheet) |
| [Pull to refresh](../skills/suta/patterns/pull-to-refresh/PATTERN.md) | Pull the top of the list to refresh, with resistance | [Demo](https://guksu.github.io/suta/#/pull-to-refresh) |
| [Swipe to delete](../skills/suta/patterns/swipe-to-delete/PATTERN.md) | Swipe sideways to show action buttons (a single delete, or archive, later and delete); a full swipe runs the last action. Pressing the content of an open row closes it. In `dir="rtl"` screens the swipe goes the other way | [Demo](https://guksu.github.io/suta/#/swipe-to-delete) |
| [Feed pinch zoom](../skills/suta/patterns/pinch-zoom/PATTERN.md) | Two-finger zoom on a photo, restores on release | [Demo](https://guksu.github.io/suta/#/pinch-zoom) |
| [Swipe-dismiss viewer](../skills/suta/patterns/swipe-dismiss-viewer/PATTERN.md) | Drag a photo down to shrink and close it back to where it came from. Focus moves to the close button on open and returns on close | [Demo](https://guksu.github.io/suta/#/swipe-dismiss-viewer) |
| [Drag to reorder](../skills/suta/patterns/drag-to-reorder/PATTERN.md) | Reorder a list by dragging or with arrow keys. Esc or a cancelled gesture restores the original order | [Demo](https://guksu.github.io/suta/#/drag-to-reorder) |
| [Long-press menu](../skills/suta/patterns/long-press-menu/PATTERN.md) | Long press or right-click lifts the item, blurs the rest and shows an action menu beside it. Also opens with Enter or Space, and items can be disabled | [Demo](https://guksu.github.io/suta/#/long-press-menu) |
| [Edge swipe back](../skills/suta/patterns/edge-swipe-back/PATTERN.md) | Drag from the left edge (the right edge in `dir="rtl"`) to pull in the previous screen; on release, distance and velocity decide whether to go back | [Demo](https://guksu.github.io/suta/#/edge-swipe-back) |

### Input controls

| Pattern | What it does | Demo |
|---|---|---|
| [Custom select](../skills/suta/patterns/select/PATTERN.md) | A dropdown with keyboard and screen-reader support. Type-ahead, disabled options and a core that works without React (`createSelect`) | [Demo](https://guksu.github.io/suta/#/select) |
| [Accordion](../skills/suta/patterns/accordion/PATTERN.md) | Expands and collapses content with a CSS height transition. Open state can be controlled from outside (`openIds`) and the heading level set (`headingLevel`) | [Demo](https://guksu.github.io/suta/#/accordion) |
| [Toggle switch](../skills/suta/patterns/switch/PATTERN.md) | An on/off switch built on the native checkbox. 44px touch target, and the on state stays visible in forced-colors mode | [Demo](https://guksu.github.io/suta/#/switch) |
| [Floating label input](../skills/suta/patterns/floating-label/PATTERN.md) | Moves the placeholder up into a label as the field is filled. Slots for helper and error text (`helperText`, `errorText`) and a disabled look | [Demo](https://guksu.github.io/suta/#/floating-label) |
| [Checkbox · Radio](../skills/suta/patterns/checkbox-radio/PATTERN.md) | Animates the check mark and the radio dot with the selection. Indeterminate state (`indeterminate`) and an error border | [Demo](https://guksu.github.io/suta/#/checkbox-radio) |
| [OTP input](../skills/suta/patterns/otp-input/PATTERN.md) | Moves between cells on input and delete and accepts a pasted code. A whole code arriving in one cell, as with SMS autofill, is split across the cells | [Demo](https://guksu.github.io/suta/#/otp-input) |
| [Segmented control](../skills/suta/patterns/segmented-control/PATTERN.md) | A pill slides behind the selected segment, built on a native radio group. Individual segments can be disabled | [Demo](https://guksu.github.io/suta/#/segmented-control) |
| [Wheel picker](../skills/suta/patterns/wheel-picker/PATTERN.md) | A drum picker that scrolls and snaps to the center row, with 3D tilt, click and keyboard. Created while hidden, it realigns when it becomes visible | [Demo](https://guksu.github.io/suta/#/wheel-picker) |
| [Search suggestions](../skills/suta/patterns/search-suggest/PATTERN.md) | Searches after typing pauses and keeps older responses from overwriting newer ones. Skips keys during IME composition and reports an empty result (`isEmpty`) | [Demo](https://guksu.github.io/suta/#/search-suggest) |
| [Range slider](../skills/suta/patterns/range-slider/PATTERN.md) | A range input with two thumbs for minimum and maximum. Disabled state (`disabled`) and a callback when dragging ends (`onChangeEnd`) | [Demo](https://guksu.github.io/suta/#/range-slider) |
| [Quantity stepper](../skills/suta/patterns/quantity-stepper/PATTERN.md) | Buttons change the quantity, hold to accelerate, and the minimum turns into delete. Buttons work with the keyboard and the new value is announced | [Demo](https://guksu.github.io/suta/#/quantity-stepper) |
| [File upload](../skills/suta/patterns/file-upload/PATTERN.md) | File drop, previews and progress, and reasons for rejected files. Rejects empty files and re-selected duplicates; failed files can be retried (`onRetry`) | [Demo](https://guksu.github.io/suta/#/file-upload) |

### Surfaces and style

| Pattern | What it does | Demo |
|---|---|---|
| [Glassmorphism surface](../skills/suta/patterns/glass-surface/PATTERN.md) | Translucent cards, nav and modals that blur what is behind, falling back to an opaque surface where blur is unsupported. Pressable glass renders as a link or button (`as`) | [Demo](https://guksu.github.io/suta/#/glass-surface) |
| [Screen base kit](../skills/suta/patterns/screen-kit/PATTERN.md) | Parts to lay down first when building a home, list, orders, booking, detail, settings, dashboard, admin table, task list, learning home or community screen without a design system. App screens use the shape the user approved (2026-11-30): bold type steps (title 24/800, price 17/800), an app bar, gray search field, photo category row (a round photo of a dish from that category, a gray circle with a line icon only where there is no photo, a ring around the chosen one), filled chip row, rounded-photo product cells (rank and sold-out chips, tags; a missing photo is a gray cell with a line icon when at most one in four lacks one, otherwise the list becomes rows with 96px thumbnails, decided once for the whole menu and never a drawing in its place), white cards on a gray canvas, status chips and progress steps (no dots) and a big order bar. Web screens get a big page title (40), date strip, time slots (with a range-picking core), stacked fields and a summary panel; detail screens a photo header, option sections, check rows and a bottom action bar; settings a profile card and rows in white rounded groups (with a slot for switches); dashboards an answer head (40), goal bar, gray metric tiles, a CSS bar row (values only on the highest and current bars) and a table that turns into a list on narrow screens. Desktop work tools get their own density (controls 36, in-row controls 28, rows 48/56, header 40, 16px checkboxes with 32px targets): side nav, status tabs, toolbar, data table (sortable headers, status shown only for exceptions, row menu), a bulk bar that takes the header's place, a side panel without a scrim (400), task groups with outlined status selects, a filter rail with counts, list rows anchored by a deadline tile, and pagination (cores for multi-select, sorting, page ranges and D-day). A table screen keeps its content within 840px so columns don't drift apart on wide windows, and the sample rows you were given come first on page one. The learning home and course detail get a streak flame in the app bar (bronze reward color), a goal ring, a continue card filled with the accent (segment bar, one per screen), a weekday row, course progress rows (covers only where supplied), review chips, weekly bars with a goal line, and unit groups with lesson rows (done, current, not started, locked); the community parts are a boxless popular list, post rows (72 thumbnail with "+2" only on posts with photos), a floating write button, an author line (a gray circle with a person icon when there is no photo), a photo strip ("1/3"), a reaction bar (only your own like is red), comments and replies, and a comment bar that never covers the reaction bar (cores for the ring, streak, weekdays, lesson states, photo counts, like toggle and docking). The screen frame sets box sizing for everything inside it, so the parts keep their sizes on a single-file page without a global reset. One CSS file per screen type; wide-screen values follow the screen frame's width (container queries) | [Demo](https://guksu.github.io/suta/#/screen-kit) |

### Principles and review

| Pattern | What it does | Demo |
|---|---|---|
| [Motion principles & tokens](../skills/suta/patterns/motion-principles/PATTERN.md) | One token set of 7 durations, 5 easings, stagger, a press pair and reduced-motion, plus rules for which value each kind of movement uses. Pattern CSS reads its durations and easings through these tokens, so adding the token file is enough | [Demo](https://guksu.github.io/suta/#/motion-principles) |
| [Motion audit](../skills/suta/patterns/motion-audit/PATTERN.md) | Scans CSS and JS for layout-property animations, missing reduced-motion, out-of-range durations and more, reports them as `file:line` and points to the pattern that fixes each | [Demo](https://guksu.github.io/suta/#/motion-audit) |
| [Layout principles & tokens](../skills/suta/patterns/layout-principles/PATTERN.md) | Layout principles, conventions per screen type and one token set for spacing, type, weight, radius, color, shadow, stacking order and interaction states (contents listed below the table) | [Demo](https://guksu.github.io/suta/#/layout-principles) |
| [Layout audit](../skills/suta/patterns/layout-audit/PATTERN.md) | Scans CSS, JSX and HTML for nested cards, sub-11px text, effect overuse, colored glow shadows, four or more shadow values, off-scale spacing, centered paragraphs, pastel tinted surfaces, too many hue families, muddy accents, accent pairs short of 4.5:1, slate grays beside a warm accent, meaning pairs (error and success, gold, silver and bronze) that look alike under color vision deficiency, emoji used as icons, leftover demo copy, mixed Korean endings, 01·02·03 numbered feature lists, real buttons inside product mockup images, icon buttons that stack vertically, grid frames that grow wider than the screen, screen-reader text leaking out of scroll areas, status shown as a colored dot before text, status or tier values filled with the near-black accent, mobile-webview pitfalls (100vh, input zoom, disabled zoom) and more, reports them as `file:line` with the principle that fixes each | [Demo](https://guksu.github.io/suta/#/layout-audit) |

The layout principles pattern contains these parts.

- 12 principles for order, hierarchy, grouping, alignment and emphasis.
- Conventions for 26 screen types, including filters and sorting, composers and multi-field forms, dashboards and reports, admin tables and task lists, articles and reviews, chat rooms, notifications, AI chat, shopping apps, banking, stock trading, learning home and gamification, community feeds and posts, plus conventions for bottom tab bars, mobile webviews, content art and sideways-scrolling rows.
- One set of line icons for the frame (tab bars, headers, buttons).
- One set of 57 illustrated icons (`illustrations.ts`) for large content slots such as category shortcuts, benefits, banners and stand-in store photos (Microsoft Fluent Emoji Flat, MIT). List rows use line icons.
- Content art (`content-art.css`): 14 simple scenes (including a plate on a table for menu photos), a logo mark and a shortcut tile in 7 palettes that fill photo, banner, shortcut and logo slots before real images exist.
- Guidance on type, color and surfaces: neutrals, one accent and an error red, plus a separate rise/fall pair for market data and gold, silver and bronze for reward graphics, drawn as a light fill disc with the icon or rank number in a dark ink of the same hue.
- Color pairing guidance and a tool: a clear accent (the lightness and chroma range of 31 well-made apps), neutrals that match it, and `scripts/palette.mjs '<accent>'`, which prints a full set that keeps 4.5:1 contrast. `--check` simulates color vision deficiency (Viénot 1999, Brettel 1997) and prints the OKLab distance of meaning pairs (error and success, rise and fall, gold, silver and bronze).
- Font guidance: one Korean UI font (`--font-sans`), with a display face only for short titles, plus body size, display weight and tracking, serif (`--font-serif`) and monospace (`--font-mono`) chosen by industry and reading conditions (measured on 48 websites in 9 industries).
- Copy guidance (Korean): one voice (해요체) and the shapes of buttons, dialogs, errors, empty states and toasts, drawn from 7,539 UI strings in well-made apps.
- One token set for spacing, type, weight, radius, color, font, shadow and stacking order.
- One set of interaction states: focus ring (2px, 2px outside, or −2px inside for clipped cells, in the accent color), hover (fine pointers only, the surface mixed 5% darker) and disabled (not faded with opacity, but a pale surface with tertiary text). The patterns' focus rings use these tokens.
- Elevation standard (`elevation.md`): four layers (resting, stuck, floating, covering), three shadow steps plus a scrim, and five stacking steps, with values measured on 47 public websites.
- Before and after versions of eleven typical AI-made screens.

## Layout

```text
skills/suta/                         The skill that gets installed
├─ SKILL.md                         Entry document read every time: priorities · usability rules · factual content · which doc to read · final checks · pattern index
├─ references/
│  ├─ tones.md                      4 comfort-first visual tone presets and how to apply them
│  ├─ design.md                     Screen design order: derive the skeleton from the screen's job · what to borrow when no screen type fits
│  ├─ detail.md                     Detail standard: sample data · controls by value type · component states · finish
│  ├─ defaults.md                   Defaults for projects without a design standard · layout and motion values
│  ├─ checklist.md                  Final checks for no-standard projects and per screen type
│  └─ catalog.md                    Pattern catalog (24 core · 34 specialty, one-line summaries, generated)
├─ scripts/
│  ├─ audit.mjs                     Combined audit: layout and motion rules in one pass
│  └─ post-edit-hook.mjs            Post-edit check hook (Claude Code and Codex plugins)
└─ patterns/bottom-sheet/
   ├─ PATTERN.md                    When to use · why it's built this way · usage · options · caveats
   └─ assets/
      ├─ createSheetDrag.ts         Framework-independent drag logic
      ├─ bottom-sheet.css           Motion and state definitions
      └─ BottomSheet.tsx            React component
```

Pattern code can be copied one pattern at a time. Logic shared by several patterns is included in each as the same file, and the repository's check script verifies that the copies match their source.

## Repository structure

```text
suta/
├─ skills/suta/                     The installed skill: SKILL.md + combined audit (scripts/) + 58 patterns (patterns/)
├─ .claude-plugin/                  Claude Code marketplace and plugin info (the repo root is the plugin, with the post-edit check hook)
├─ .codex-plugin/                   Codex plugin info (skill + post-edit check hook)
├─ .agents/plugins/                 Codex marketplace info
├─ AGENTS.md                        Working instructions for every coding agent (single source)
├─ CLAUDE.md                        Claude Code supplement (imports AGENTS.md)
├─ .agents/skills/add-skill/        Pattern-adding procedure (for maintainers, hidden from normal installs)
├─ demo/                            Vite + React demo site
├─ evals/                           Selection evals: trigger (trigger.json) and patterns (selection/), publishing benchmark (benchmark/)
├─ scripts/                         Checks · selection eval · catalog generation · benchmark (benchmark/) · install script
└─ docs/                            Design · plans · work logs · rules
```

## Development

### Running the demo

```bash
npm install
npm run dev
```

Open the [local demo](http://localhost:5173/suta/) in a browser. To check on a phone on the same network, run `npm run dev -- -- --host`.

### Verification

| Command | What it checks |
|---|---|
| `npm test` | Vitest + jsdom tests |
| `npm run lint` | Code lint |
| `npm run build` | Production build |
| `npm run catalog` | Rebuilds the entry skill's pattern index (`SKILL.md`) and catalog (`references/catalog.md`) from each `PATTERN.md` and the demo list |
| `node scripts/validateSkills.mjs` | Entry skill and pattern structure, reference-doc paths and links from the entry doc, index and catalog sync, shared-code matches, README badge numbers |
| `node scripts/evalSelection.mjs` | Selection eval: whether UI requests trigger suta (`evals/trigger.json`) and requests pick the right pattern (`evals/selection/`) |
| `npm run validate` | Both checks above plus the combined layout and motion audit (errors only) in one go |

When changes land on `main`, the demo deploys to GitHub Pages automatically.

## Contributing

The pattern documents and code are the source of truth. The demo imports `assets/` directly and never copies code.

If you work with a coding agent, [`AGENTS.md`](../AGENTS.md) (Korean) holds the shared instructions. Claude Code, Codex, Cursor, Gemini CLI and Copilot all read the same rules and the same pattern-adding procedure (`.agents/skills/add-skill/`).

### Adding a pattern

1. Write the selection eval first. In `evals/selection/{name}.json`, list 3 requests that should pick this pattern and 3 neighboring requests that shouldn't.
2. Write the manual at `skills/suta/patterns/{name}/PATTERN.md`. `name` matches the folder name. `description` states in the third person only what the pattern does and when to use it (80–300 characters). Its first sentence becomes the one-line summary in the catalog. The body follows the order: when to use → why it's built this way → usage (React / plain JS) → options → caveats.
3. Add the implementation in `assets/`: CSS and framework-independent logic. Write tests for the logic first, and respect the reduced-motion setting.
4. Register the demo. In `demo/src/demos/{name}/`, import from `@skills/{name}/assets/...`, then register it in `demo/src/demos/index.ts`.
5. Run `npm run catalog` to rebuild the entry skill's pattern index and catalog.
6. Run build, lint, tests, structure checks and the selection eval (`npm run validate`). Then check the behavior in a browser and review the motion's speed, easing and accessibility settings.

Add a row to the pattern table in this guide and in the Korean one (`guide.md`). When the number of patterns or tests changes, update the README badges too, or the structure check fails.

### Related documents

- [Publishing benchmark](benchmark.en.md): plain Claude Code vs Claude Code with suta
- [Agent working instructions](../AGENTS.md) (Korean)
- [Working rules](harness-rules.md) (Korean)
- [Repository design](design/2026-08-19-fe-skills.md) (Korean)
- [Planned patterns and work plan](plans/) (Korean)
