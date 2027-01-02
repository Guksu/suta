# suta 상세 안내

짧은 소개와 설치는 [README](../README.ko.md)에 있습니다. 이 문서는 설치 방법 전체, 동작 방식, 편집 후 검사, 기존 화면 고치기, 프로젝트 `DESIGN.md`, 브라우저 실측, 패턴 58종, 저장소 구조, 개발과 기여 방법을 담습니다.

English: [guide.en.md](guide.en.md)

목차: [소개](#소개) · [무엇을 없애나](#무엇을-없애나) · [설치](#설치) · [업데이트](#업데이트) · [동작 방식](#동작-방식) · [편집 후 검사](#편집-후-검사) · [기존 화면 고치기](#기존-화면-고치기) · [프로젝트 DESIGN.md](#프로젝트-designmd) · [브라우저 실측](#브라우저-실측) · [패턴 58종](#패턴-58종) · [구성](#구성) · [저장소 구조](#저장소-구조) · [개발](#개발) · [기여하기](#기여하기)

## 소개

AI로 UI를 만들 때 반복되는 카드, 과한 색상, 불필요한 장식을 줄이려고 만든 스킬입니다. 에이전트가 레이아웃·색·모션 기준을 참고하고, 패턴 58종의 코드를 프로젝트에 맞게 가져다 씁니다. 이미 동작하는 화면을 고칠 때는 링크·폼·핸들러가 남았는지 확인하는 [보존 검사](#기존-화면-고치기)를 함께 씁니다.

패턴에는 키보드 조작, 스크린 리더, 동작 줄이기 설정 대응이 포함됩니다. 플러그인은 편집 도구로 바꾼 파일의 레이아웃·모션 문제를 검사합니다. 셸로 파일을 썼다면 통합 검사를 직접 실행해야 합니다. 브라우저가 있으면 [브라우저 실측](#브라우저-실측)이 그려진 화면의 대비·넘침·터치 영역을 잽니다. 키보드 조작과 스크린 리더 낭독은 브라우저에서 직접 확인합니다.

이름은 손으로 면을 만드는 수타(手打)에서 따왔습니다.

### 기존 디자인이 있는 프로젝트

suta는 판단이 부딪힐 때 이 순서를 따릅니다.

1. 사용자가 명시한 요구. 요청한 기능·상태는 빼지 않고, 요청하지 않은 기능·구역·데이터 항목은 더하지 않고 제안합니다. 요청한 것을 보이는 방식(평점 막대, 필수 표시, 칩·스테퍼)과 화면의 틀(뒤로·닫기, 웹 페이지의 사이트 머리)은 요청 범위 안입니다.
2. 프로젝트의 기존 디자인 체계. 프로젝트 루트의 [`DESIGN.md`](#프로젝트-designmd)와 토큰·컴포넌트·브랜드색·글꼴·화면 구조를 그대로 씁니다.
3. 실제 사용 문제. 키보드 조작, 포커스, 글자 대비, 좁은 화면 넘침, 동작 줄이기 같은 문제는 기존 스타일이어도 고치고, 무엇을 어디까지 바꿨는지 알립니다.
4. suta 기본값. 톤 프리셋과 아래 표의 색·카드·화면 구성 기준은 디자인 기준이 없는 새 화면에서만 씁니다.

랜딩의 고객사 로고·사용자 수·후기·성과 수치는 실제 서비스라면 받은 자료로만 만듭니다. 자료가 없으면 그 구역을 만들지 않고 자료를 요청합니다. 시안·데모처럼 가상 목업이라고 밝힌 작업에서만 지어낸 값을 쓰고, 화면에 예시 표시를 둡니다.

## 무엇을 없애나

아래 표에서 색·카드·글꼴·문구 행은 디자인 기준이 없을 때의 기본값입니다. 12px 미만 글자, 모션(`transition: all`·레이아웃 애니메이션·동작 줄이기), 키보드·포커스, 끌어서 닫기, 연타 제출 행은 기준이 있어도 적용합니다.

| AI가 흔히 만드는 UI | suta를 쓰면 |
|---|---|
| 어떤 화면이든 히어로 → 카드 3장 → 버튼 틀, 버튼은 전부 채운 색 | 국내 레퍼런스 앱 31곳의 화면에서 뽑은 화면 유형별 뼈대(표 아래 설명 참고). 상세 화면은 하단 고정 바에 채운 버튼 하나만 둠 |
| 모든 섹션을 카드로 감싸고, 카드 안에 상자를 또 넣음 | 간격과 얇은 선으로 묶음. 카드는 독립 단위에 한 겹만 |
| 숫자와 라벨이 같은 크기, 간격·반경 값이 제각각 | 크기·굵기로 위계를 세움. 간격·글자·반경은 토큰(척도)에서만 고름 |
| 그라데이션 글자·글로우·색 배지를 곳곳에, 9px 글자 | 강조는 화면마다 한두 곳. 글자는 12px 이상으로 두고 레이아웃 검사로 확인 |
| 짙은 청록·간장색처럼 탁한 강조색, 따뜻한 강조색 옆의 푸른 회색 | 맑은 강조색 하나와 거기에 맞춘 무채색. 브랜드색이 없으면 톤 프리셋 3종 중 하나를 고르고, 있으면 색 조합 도구(`palette.mjs`)가 대비 4.5:1을 지킨 라이트·다크 한 벌을 만듦 |
| 글꼴을 고르지 않아 기기마다 다른 기본 글꼴 | 한국어 UI 글꼴 한 벌(Pretendard 등)을 파일로 불러옴 |
| "(데모)"·"테스트 계정"이 화면에 남고, "담겼습니다"와 "담았어요"가 섞임 | 해요체 하나, 버튼·오류·빈 상태 문구의 꼴. 문구 검사로 확인 |
| 아무 데나 `transition: all 0.3s ease` | 움직일 속성만, 크기에 맞는 시간과 감속 곡선(모션 토큰) |
| `height`·`top`을 움직여 화면이 버벅임 | `transform`·`opacity`만 움직임. 높이는 grid 기법, 자리 이동은 FLIP 기법으로 처리 |
| 동작 줄이기(reduced motion) 설정 무시 | 모든 CSS에 동작 줄이기 대응 |
| `div`로 만든 버튼, 키보드로 못 씀 | 기본 HTML 요소로 키보드·스크린 리더 지원 |
| 모달을 열어도 포커스·Esc·배경 스크롤이 그대로 | 포커스 이동과 복귀, Esc로 닫기, 배경 잠금 |
| 끌어서 닫기가 손가락을 따라오지 않음 | 손가락을 따라가고, 놓는 순간의 속도로 닫을지 판정 |
| 로딩은 스피너 하나, 연타하면 두 번 제출 | 스켈레톤으로 자리 잡기, 진행 중 버튼 잠금 |
| 매번 처음부터 새로 짠 코드 | 패턴 58종의 코드를 복사해 프로젝트에 맞춤 |

화면 유형별 뼈대는 국내 레퍼런스 앱 31곳에서 모은 화면 1,116장에서 뽑았습니다. 이 중 12장은 앱 화면이 아니었습니다(다른 앱의 화면, 전환 중에 찍힌 캡처 등). 그래서 집계는 나머지 1,104장으로 했습니다. 이 저장소의 문서에 두 숫자가 함께 나오는 것은 이 때문입니다.

## 설치

한 번만 설치하면 됩니다. 이후에는 평소처럼 UI를 요청하세요.

### Claude Code

```text
/plugin marketplace add Guksu/suta
/plugin install suta@suta
```

플러그인에는 스킬과 [편집 후 검사](#편집-후-검사)가 함께 들어 있습니다. 설치하면 바로 켜집니다.

### Codex

```bash
codex plugin marketplace add Guksu/suta
codex plugin add suta@suta
```

Codex는 플러그인의 훅을 사용자가 승인해야 실행합니다. Codex에서 `/hooks`를 열어 suta의 편집 후 검사를 승인하세요. 훅 없이 스킬만 쓰려면 아래 방법으로 설치해도 됩니다.

### Cursor·Gemini CLI·GitHub Copilot 등 (스킬만)

프로젝트 루트에서 한 줄로 설치합니다. 두 방법 중 하나를 고르세요. 이 방법은 스킬만 설치하므로 편집 후 검사는 돌지 않습니다. 검사는 에이전트가 작업 절차에 따라 직접 돌립니다.

```bash
# 방법 1: skills CLI (설치된 에이전트를 찾아 각 스킬 폴더에 넣음)
npx skills add Guksu/suta --skill suta

# 방법 2: 이 저장소의 설치 스크립트 (.agents/skills/suta에 복사, git만 필요)
curl -fsSL https://raw.githubusercontent.com/Guksu/suta/main/scripts/install-skills.sh | sh
```

| 원하는 것 | 명령 |
|---|---|
| 다른 폴더에 설치 | `… \| sh -s -- --dest .cursor/skills` |
| 내 컴퓨터 전체에서 쓰기 | `… \| sh -s -- --dest ~/.agents/skills` |
| 업데이트 | 같은 명령을 다시 실행 (`suta` 폴더만 교체) |

스크립트 없이 직접 복사해도 됩니다.

```bash
git clone --depth 1 https://github.com/Guksu/suta.git
mkdir -p .agents/skills
cp -R suta/skills/suta .agents/skills/
```

| 도구 | 프로젝트 스킬 폴더 | 개인 전역 폴더 |
|---|---|---|
| Codex | `.agents/skills/` | `~/.agents/skills/` |
| Cursor | `.agents/skills/` 또는 `.cursor/skills/` | `~/.agents/skills/` 또는 `~/.cursor/skills/` |
| Gemini CLI | `.agents/skills/` 또는 `.gemini/skills/` | `~/.agents/skills/` 또는 `~/.gemini/skills/` |
| GitHub Copilot | `.agents/skills/`, `.github/skills/` 또는 `.claude/skills/` | `~/.agents/skills/` 또는 `~/.copilot/skills/` |
| Claude Code | `.claude/skills/` (또는 위 마켓플레이스) | `~/.claude/skills/` |

경로는 2026년 9월 기준 각 도구의 문서를 따랐습니다. 도구가 바뀌면 그 도구의 문서를 확인하세요.

예전 버전(fe-skills)을 쓰고 있었다면 먼저 지웁니다. Claude Code에서는 `/plugin marketplace remove fe-skills`로 옛 마켓플레이스를 지운 뒤 위 명령으로 설치합니다. 설계 문답 플러그인 `fe-system`도 설치했다면 `/plugin uninstall fe-system@fe-skills`로 지웁니다. 예전 설치 스크립트와 skills CLI는 패턴마다 스킬 폴더(`bottom-sheet/` 등)를 따로 설치했습니다. 이 폴더들은 suta와 같은 요청에 겹쳐 걸리므로 지웁니다. 설계 문답의 `design` 폴더도 지웁니다. 설치 스크립트가 남은 폴더를 알려 줍니다.

## 업데이트

업데이트 전에 [릴리스 노트](https://github.com/Guksu/suta/releases)를 확인하세요.

**Claude Code**는 터미널에서 아래 명령을 실행하고 새 세션을 시작합니다.

```bash
claude plugin marketplace update suta
claude plugin update suta@suta
```

**Codex**는 `codex plugin marketplace upgrade suta`로 마켓플레이스를 갱신한 뒤, 앱의 플러그인 설정에서 suta의 설치 버전을 확인하고 업데이트합니다. 마켓플레이스 갱신만으로 설치된 플러그인까지 바뀌었다고 판단하지 마세요. 변경된 훅의 승인을 요청하면 `/hooks`에서 확인합니다.

**skills CLI**로 설치했다면 설치한 프로젝트에서 `npx skills update suta`를 실행합니다. 범위를 선택하면 해당 범위의 suta를 업데이트합니다. 저장소의 설치 스크립트를 사용했다면 같은 대상 경로로 설치 명령을 다시 실행합니다.

명령 참고: [Claude Code](https://code.claude.com/docs/en/discover-plugins#update-plugins-now) · [Codex 마켓플레이스](https://developers.openai.com/plugins/build/plugins) · [skills CLI](https://skills.sh/docs/cli).

## 동작 방식

스킬 문서와 패턴 문서는 한국어로 쓰여 있습니다. 진입 문서(`SKILL.md`)에는 언어 규칙이 있습니다. 보고, 화면 문구, 접근 이름(스크린 리더가 읽는 이름)은 요청과 프로젝트 화면이 쓰는 언어로 씁니다. 패턴 코드의 한국어 기본 문구(`닫기`·`확인` 등)는 그 언어로 바꿉니다. 해요체나 `word-break: keep-all` 같은 한국어 기준은 한국어 화면에만 적용합니다. 이 규칙이 여러 언어에서 지켜지는지는 재지 않았습니다. 규칙을 넣기 전인 suta 0.9에서 영어 요청 한 번에 영어 화면과 영어 답이 나온 기록이 하나 있습니다. 예시 하나입니다.

1. suta를 한 번 설치합니다. suta는 스킬 하나이고, 에이전트는 시작할 때 suta의 설명문만 읽어 둡니다.
2. 평소처럼 요청합니다. "로그인 화면 만들어줘", "이 버튼 애니메이션 좀 다듬어줘"처럼 말하면 에이전트가 UI 작업임을 알아보고 suta를 엽니다. 스킬 이름을 말할 필요는 없습니다.
3. 에이전트가 진입 문서(`SKILL.md`)의 우선순위·사용 문제의 선·사실 정보 기준을 읽고, 요청에 맞는 문서만 더 읽습니다. 새 화면이면 설계 순서(`references/design.md`)와 디테일 기준(`references/detail.md`), 디자인 기준이 없으면 톤 프리셋(`references/tones.md`)과 기본값(`references/defaults.md`), 기존 화면을 고치면 리모델링 절차(`references/brownfield.md`), 유형이 있는 화면이면 그 유형의 관례, 컴포넌트를 만들면 패턴 카탈로그(`references/catalog.md`)와 고른 패턴의 설명서(`PATTERN.md`)입니다. 끝내기 전에는 스트레스 점검표(`references/stress-check.md`)로 긴 글자·빈 목록·제출 연타·닫히는 중 다시 열기 같은 나쁜 조건을 일부러 걸어 봅니다.
4. 패턴 코드를 프로젝트의 프레임워크와 스타일 방식에 맞게 복사합니다.
5. 통합 검사 스크립트(`scripts/audit.mjs`)를 돌려 찾은 문제를 고칩니다. 이 스크립트는 레이아웃 결함(카드 안 카드·12px 미만 글자·효과 남발·척도 밖 간격)과 모션 결함(레이아웃 애니메이션·`transition: all`·동작 줄이기 누락)을 한 번에 찾습니다. 기존 화면을 고쳤다면 [보존 검사](#보존-검사)를, 브라우저를 쓸 수 있으면 [브라우저 실측](#브라우저-실측)을 더 돌립니다.

| 요청 | suta가 고르는 패턴 |
|---|---|
| "국수집 주문 화면 만들어줘" | `quantity-stepper` · `bottom-sheet` · `loading-button` · `toast-stack` |
| "바텀시트로 메뉴 옵션을 고르게 해줘" | `bottom-sheet` |
| "피드 사진을 핀치줌할 수 있게 해줘" | `pinch-zoom` |
| "애니메이션이 화면마다 제각각이야" | `motion-principles` · `motion-audit` |
| "카드가 너무 많아 답답해, 레이아웃 다듬어줘" | `layout-principles` · `layout-audit` |
| "국수집 메뉴 상세 화면 만들어줘" | `layout-principles`(상세 화면 뼈대) · `stretchy-header` · `quantity-stepper` · `loading-button` |

직접 부르고 싶다면 Claude Code에서는 `/suta:suta`, Codex에서는 `$suta`를 씁니다. 모든 UI 작업에 꼭 쓰게 하려면, 프로젝트의 `AGENTS.md`나 `CLAUDE.md`에 "UI 작업에는 suta 스킬을 따른다" 한 줄을 넣습니다.

> **스킬**은 AI 에이전트가 읽는 설명서입니다. suta는 스킬 하나 안에 패턴 58종을 담고, 필요한 패턴만 그때그때 읽습니다. 그래서 다른 스킬과 함께 설치해도 에이전트의 스킬 목록을 차지하지 않습니다.

### 편집 후 검사

Claude Code·Codex 플러그인으로 설치하면, 에이전트가 파일을 고칠 때마다 그 파일에 레이아웃·모션 검사가 돕니다. 이 검사는 훅으로 돕니다. 훅은 도구가 특정 시점에 자동으로 실행하는 명령입니다.

| 결과 | 에이전트에게 가는 것 |
|---|---|
| error: 11px 미만 글자, 그림 안의 버튼, 화면보다 넓어지는 grid 틀, 레이아웃 속성 애니메이션, `transition: all`, 동작 줄이기 누락 등 사용 문제 | 목록과 고치는 법을 돌려보냅니다. 에이전트는 그 자리에서 고칩니다 |
| warn 중 사용 문제: 입력칸 확대, 대비 부족, 모바일 `100vh`, 확대 막기, 늘어난 사진 등 | `[사용 문제]`로 표시해 앞에 둡니다. 기존 디자인 체계에서도 고칩니다 |
| warn 중 취향: 카드 안 카드, 효과 남발, 척도 밖 간격, 탁한 강조색, 말투 섞임 등 | 편집 중 디자인이 위축되지 않도록 훅에서는 울리지 않습니다. 필요할 때 `scripts/audit.mjs` CLI로 확인합니다 |
| 문제 없음, 검사 대상이 아닌 파일 | 아무것도 출력하지 않습니다 |

- 이번 편집이 바꾼 줄만 봅니다. 원래 있던 문제로는 에이전트를 멈추지 않습니다. 다른 알림이 나갈 때만 "이번 편집과 무관한 기존 error N건"을 한 줄 덧붙입니다. 새로 만든 파일은 전체를 봅니다.
- 검사 대상은 CSS·SCSS·Less·TSX·JSX·Vue·Svelte·HTML(레이아웃·모션)과 TS·JS(모션)입니다. `node_modules`·빌드 폴더와 테스트 파일은 건너뜁니다.
- React Native·Expo 앱은 `StyleSheet.create`의 값(글자 크기·간격·반경·색)과 Reanimated 애니메이션(레이아웃 속성·무한 반복·시간)까지 검사합니다. 웹 패턴 코드를 옮기는 방법은 [React Native로 옮기기](../skills/suta/patterns/layout-principles/references/react-native.md)에 있습니다.
- 문구 검사는 코드 속 한국어 문자열의 끝맺음(해요체·합쇼체)과 개발용 낱말("(데모)"·"테스트 계정")을 봅니다. 40자 넘는 설명 문단과 약관 문장은 세지 않습니다. 두 규칙은 warn이고 훅이 알리는 사용 문제 목록에 들지 않습니다. 그래서 훅에서는 울리지 않고 `scripts/audit.mjs`를 직접 돌릴 때 나옵니다.
- 의도한 예외는 그 줄 위에 이유를 적은 주석으로 남깁니다(`/* layout-audit-ignore: tiny-text — 차트 축 눈금 */`).
- 끄려면 환경 변수 `SUTA_HOOK=off`를 둡니다. Node 22.18 이상이 필요하고, 그보다 낮으면 검사 없이 지나갑니다. 편집을 막지는 않습니다.

## 기존 화면 고치기

이미 동작하는 화면을 다듬는 작업을 브라운필드(brownfield)라고 부릅니다. 이 작업에서 흔한 사고는 겉모습을 정리하다가 링크·폼·이벤트 핸들러를 함께 지우는 것입니다. suta는 이 작업에 리모델링 절차([`references/brownfield.md`](../skills/suta/references/brownfield.md))와 보존 검사(`scripts/preserve.mjs`)를 씁니다.

이런 요청에 씁니다.

- 서비스 중이거나 동작하는 화면의 레이아웃·색·접근성을 기능을 깨지 않고 정리할 때
- AI가 즉흥적으로 만들어 구조와 시각 규칙이 뒤섞인 화면을 다듬을 때
- 같은 프로젝트의 디자인 결정을 여러 세션에 걸쳐 이어 쓸 때([프로젝트 DESIGN.md](#프로젝트-designmd))

디자인 기준이 없는 새 화면을 처음부터 만든다면 이 절차 대신 톤 프리셋(`references/tones.md`)과 설계 순서(`references/design.md`)에서 시작합니다.

### 절차

1. 스냅샷을 저장합니다. 스냅샷은 고치기 전 화면의 링크·폼 필드·핸들러·`id`·제목·버튼 글자를 적어 둔 JSON 파일입니다. 코드를 고치기 전에 만듭니다. 프로젝트 루트에 `DESIGN.md`가 있으면 이때 함께 읽습니다.
2. 진단합니다. 화면의 문제를 두 목록으로 나눕니다. 첫째는 실제 사용 문제입니다. 대비 4.5:1 미만 글자, 12px 미만 글자, 24px 미만 터치 영역, 320·390px 가로 넘침, 키보드와 포커스 누락, `transition: all`, 동작 줄이기 누락이 여기에 듭니다. 둘째는 시각 잡음입니다. 카드 안 카드, 과장된 그라데이션, 파스텔 배지 남발, 같은 상태의 중복 표시, 개발용 문구가 여기에 듭니다. 사용 문제가 없고 이미 정돈된 화면은 갈아엎지 않고 필요한 최소 수정만 제안합니다.
3. 정리합니다. 순서는 덜어내기, 위계·색·여백 정리, 접근성 마감입니다. 라우팅, API 호출, 상태 관리, 폼 제출 구조, 비즈니스 로직은 건드리지 않습니다.
4. 검증합니다. 보존 검사의 error가 0건이고 통합 검사(`audit.mjs`)의 error가 0건인지 확인합니다. 보존 검사의 warn은 의도한 문구·`id` 정리인지 하나씩 확인합니다. 통과하면 스냅샷 파일을 지웁니다. 브라우저를 쓸 수 있으면 [브라우저 실측](#브라우저-실측)도 돌립니다.

### 보존 검사

`<스킬 폴더>`는 suta가 설치된 폴더입니다. 설치 스크립트의 기본 위치는 `.agents/skills/suta`이고, 이 저장소에서는 `skills/suta`입니다. 진입 문서의 작업 절차가 에이전트에게 아래 명령을 실행하게 합니다. 직접 실행해도 됩니다. Node 22.18 이상이 필요합니다.

```bash
# 고치기 전에 스냅샷을 저장한다
node <스킬 폴더>/scripts/preserve.mjs --snapshot src/ --out .suta-snapshot.json

# 고친 뒤에 스냅샷과 비교한다
node <스킬 폴더>/scripts/preserve.mjs --verify .suta-snapshot.json src/
```

경로에는 폴더나 파일을 여러 개 줄 수 있습니다. `--out`을 빼면 스냅샷을 파일로 쓰지 않고 화면에 출력합니다. 메시지는 한국어로 나옵니다.

아래는 링크 하나를 지우고 버튼 글자를 바꾼 뒤에 `--verify`를 돌린 결과입니다. 종료 코드는 1입니다.

```text
누락된 필수 계약 1건 (error — 복구하거나 의도된 삭제면 --ignore로 면제):
- [error] 링크(link) /orders  (src/index.html)

변경·제거된 참고 항목 1건 (warn — 의도된 문구·ID 정리인지 확인):
- [warn] 버튼(button) 주문 접수  (src/index.html)

검사한 파일 1개 — error 1, warn 1
```

고치기 전에 있던 값이 고친 뒤에 없으면 알립니다.

| 종류 | 읽는 것 | 사라지면 |
|---|---|---|
| 링크 `link` | `href`와 `to`의 값. `#` 하나뿐인 값, `javascript:`로 시작하는 값, 스타일시트를 부르는 `<link>` 태그는 뺍니다 | error |
| 폼 필드 `field` | `input`·`select`·`textarea`의 `name` | error |
| 액션 `action` | `form`의 `action`과 클릭·제출·변경·입력·초기화 핸들러. React `onClick`, HTML `onclick`, Vue `@click`, Svelte `on:click` 꼴을 읽습니다 | error |
| 참조된 `id` | `for`·`htmlFor`·`href="#…"`·`aria-labelledby`·`aria-describedby`·`aria-controls`가 가리키는 `id` | error |
| 참조되지 않은 `id` | 위 속성이 가리키지 않는 `id` | warn |
| 제목 `heading` | `h1`~`h6`의 글자 | warn |
| 버튼 `button` | `<button>`의 글자. 글자가 없는 아이콘 버튼은 `aria-label` | warn |

- 값이 남아 있는지만 봅니다. 클래스 이름 변경, 감싼 상자 정리, 구역 이동, 중복 링크 합치기는 통과합니다.
- 대상 파일은 `.html`·`.htm`·`.jsx`·`.tsx`·`.vue`·`.svelte`입니다. `node_modules`·`dist`·`build`·`.next` 같은 의존성·빌드 폴더, 테스트 파일, 타입 선언, 압축 HTML(`.min.html`)은 건너뜁니다.
- 의도한 삭제는 `--ignore link:/old`처럼 종류와 값을 적어 면제합니다. 종류는 `link`·`field`·`action`·`id`·`heading`·`button`입니다. 핸들러는 `--ignore "action:onClick:legacy"`처럼 이벤트 이름까지 적습니다. `--ignore`는 여러 번 쓸 수 있습니다.
- `--strict`를 붙이면 warn도 실패로 봅니다. `--json`을 붙이면 결과를 JSON으로 출력합니다.

| 종료 코드 | 뜻 |
|---|---|
| 0 | 통과. error가 없습니다. warn은 있을 수 있습니다 |
| 1 | error가 있습니다. `--strict`에서는 warn만 있어도 1입니다 |
| 2 | 사용법 오류, 없는 경로, 마크업 파일이 하나도 없는 경로, 읽을 수 없는 스냅샷 파일 |

보존 검사가 잡지 못하는 것은 다음과 같습니다.

- 소스 글자만 읽습니다. 실행 중에 만들어지는 라우트 목록과 설정 파일에서 주입되는 이벤트 연결은 보지 못합니다.
- 핸들러는 속성에 적힌 식의 글자로 비교합니다. 함수 이름만 바꿔도 누락으로 나옵니다. 의도한 변경이면 `--ignore`로 면제합니다.
- `.js`·`.ts` 파일은 대상이 아닙니다. JSX를 `.js` 파일에 쓴 프로젝트에서는 그 파일의 링크와 핸들러를 읽지 못합니다. 스냅샷 저장 결과에 "파일 0개"가 나오면 대상 파일이 없다는 뜻입니다.
- 링크와 핸들러가 남아 있는지만 확인합니다. 눌렀을 때 동작하는지는 확인하지 않습니다. 고친 뒤에는 주요 흐름을 브라우저에서 직접 눌러 봅니다.

## 프로젝트 DESIGN.md

`DESIGN.md`는 프로젝트 루트에 두는 디자인 결정 기록입니다. 분량은 1~2쪽입니다. 세션이나 에이전트가 바뀌어도 같은 프로젝트의 색·여백·규격을 이어 쓰려고 둡니다. 적는 항목은 여섯 가지입니다.

1. 제품 성격과 비주얼 톤. 고른 톤 프리셋 이름이나 브랜드색의 출처, 라이트·다크 지원 여부를 적습니다.
2. 색상 토큰 요약. 표면·글자·강조색·상태 색 4종의 핵심 값과 쓰지 않을 색을 적습니다.
3. 타이포·간격·서비스의 꼴. 글꼴, 본문과 제목 크기, 4px 간격 규칙, 모서리 한 벌과 탭의 꼴을 적습니다.
4. 핵심 컴포넌트·화면 규격. 버튼 높이, 목록과 카드를 가르는 기준, 이 프로젝트에서 쓰는 suta 패턴을 적습니다.
5. 문구·말투 원칙. 말투, 버튼 문구 길이, 숫자와 날짜 표기를 적습니다.
6. 예외 결정 기록. 특정 화면에만 둔 예외의 이유와 날짜를 적습니다.

예시 템플릿은 [`references/brownfield.md`](../skills/suta/references/brownfield.md)의 5절에 있습니다.

| 언제 | 하는 일 |
|---|---|
| 작업을 시작할 때 | `DESIGN.md`가 있으면 가장 먼저 읽고, 적힌 톤·토큰·규격·예외를 기준으로 삼습니다. 없으면 기존 CSS 변수, 스타일 설정 파일, 주요 컴포넌트에서 지금 쓰는 값을 파악합니다 |
| 새 프로젝트의 첫 화면을 확정했을 때, 기존 화면을 고쳐 기준을 세웠을 때 | 파일을 만듭니다 |
| 기준이 바뀌었을 때. 색상 토큰을 더했거나, 특정 화면에 예외를 뒀거나, 리모델링으로 기준을 정리한 경우입니다 | 작업을 끝내기 전에 반영합니다 |

`DESIGN.md`는 [판단 순서](#기존-디자인이-있는-프로젝트)의 둘째 자리인 기존 디자인 체계에 듭니다. 사용자가 명시한 요구가 그 위에 있습니다. suta 기본값은 맨 아래에 있습니다.

`DESIGN.md`와 기존 코드가 다르면 차이의 종류로 가릅니다.

- 사용 문제(대비, 글자 크기, 터치 영역, 넘침, 키보드 접근성)면 사용 문제가 먼저입니다. 코드를 고치고 `DESIGN.md`도 안전한 값으로 함께 고칩니다.
- 취향 차이(모서리 반경, 카드 사용, 비주얼 톤, 말투)면 화면 전체를 임의로 뒤집지 않습니다. 기존 코드에서 주로 쓰는 규칙을 따르거나 사용자에게 한 번 확인합니다. 그다음 정해진 기준에 맞춰 `DESIGN.md`를 하나로 맞춥니다.

## 브라우저 실측

정적 검사(`audit.mjs <경로>`)는 소스 글자만 읽습니다. 화면이 그려진 뒤에야 드러나는 문제는 보지 못합니다. 브라우저 실측은 페이지를 Chromium에서 열어 계산된 스타일과 좌표를 잽니다.

```bash
node <스킬 폴더>/scripts/audit.mjs --url http://localhost:5173/
node <스킬 폴더>/scripts/audit.mjs --url ./dist/index.html --widths 320,390,1280
node <스킬 폴더>/scripts/audit-render.mjs http://localhost:5173/ --click ".menu-button" --wait 300 --json
```

`audit.mjs --url`은 나머지 인자를 `audit-render.mjs`에 그대로 넘깁니다. 두 명령의 결과는 같습니다. 대상은 URL 하나 또는 로컬 HTML 파일 하나입니다. 개발 서버의 화면을 재려면 서버를 먼저 띄웁니다. Node 22.18 이상이 필요합니다.

### 옵션

| 옵션 | 기본값 | 뜻 |
|---|---|---|
| `--widths 320,390,1280` | `320,390,1280` | 잴 화면 폭(px). 쉼표로 나눕니다. 값은 200~4000 사이입니다 |
| `--locale ko-KR` | `ko-KR` | 브라우저 로케일 |
| `--wait 250` | `250` | 페이지가 열린 뒤 기다리는 시간(ms). `--click` 뒤에도 한 번 더 기다립니다. 값은 0~30000 사이입니다 |
| `--click <선택자>` | 없음 | 재기 전에 CSS 선택자에 맞는 첫 요소를 한 번 누릅니다. 패널이나 메뉴를 연 상태를 잴 때 씁니다. 어느 폭에서도 누르지 못하면 종료 코드 2로 끝납니다. 일부 폭에서만 못 눌렀으면 그 폭을 알리고, 누르기 전 화면을 잽니다 |
| `--json` | 꺼짐 | 결과를 JSON으로 출력합니다 |

폭이 768 미만이면 높이 844의 모바일 화면으로 엽니다. 그 이상이면 높이 800으로 엽니다. 정적 검사의 `--warn-only`·`--errors-only`는 `--url`과 함께 쓸 수 없습니다.

### 재는 항목

그려진 화면에서 여덟 가지를 잽니다. 잠긴 버튼의 대비, 사진의 일부 밝은 자리에서만 모자란 대비, suta 토큰이 아닌 변수의 빠진 값은 warn이고 나머지는 모두 error입니다.

| 규칙 | 잡는 것 |
|---|---|
| `horizontal-overflow` | 문서 폭이 화면 폭을 1px 넘게 넘습니다 |
| `tiny-text` | 12px 미만 글자 |
| `small-touch-target` | 가로나 세로가 24px 미만인 버튼·링크·입력 요소. 문단 안의 링크는 뺍니다. 체크 상자와 라디오는 라벨의 크기로 잽니다. 평소 숨겨 둔 건너뛰기 버튼은 뺍니다. 보이는 상자가 작아도 누르는 자리가 24px 이상이면(칸 전체를 덮는 링크 등) 잡지 않습니다 |
| `clipped-text` | 글자가 `overflow: hidden` 영역이나 테두리·바탕이 있는 칸 밖으로 1px 넘게 나갑니다. `text-overflow: ellipsis`를 준 글자는 뺍니다 |
| `occluded-content` | 하단 고정 바나 떠 있는 옆 패널이 본문 글자·표 칸을 가립니다. 하단 바는 문서와 안쪽 스크롤 칸을 끝까지 내렸을 때도 바 밑에 남는 본문이 있는지를 봅니다. 더 내리면 보이는 글자, 옆이나 위에 붙는 줄 머리·표 머리는 잡지 않습니다. `aria-modal="true"` 대화상자와 화면 폭의 85% 이상을 덮는 패널은 뺍니다 |
| `low-contrast` | 글자와 바탕의 대비가 4.5:1 미만입니다. 24px 이상 글자와 18.66px 이상 굵은(700 이상) 글자는 3.0:1 미만일 때 잡습니다. 잠긴(`disabled`) 요소의 글자는 WCAG 예외라 warn으로 알립니다 |
| `text-overlap` | 서로 다른 글자가 3px 이상 겹쳐 둘 다 보입니다. 긴 이름이 가격 밑으로 뻗어 나간 꼴입니다. 가려지거나 잘려 보이지 않는 글자, 별표 같은 기호, 바탕에 묻히는 옅은 장식, 돌아간 글자는 뺍니다. 한쪽만 고정(`fixed`·`sticky`)된 글자와의 겹침도 뺍니다 |
| `missing-token` | 값이 없는 변수를 대체값 없이 썼습니다(`padding: var(--space-6)`). 브라우저는 그 선언을 오류 없이 버려 색·여백·모서리가 빠집니다. 토큰 파일을 불러오지 않은 화면이 대표적입니다. 폭마다 한 줄로 묶어 이름과 자리를 알립니다. suta 토큰이면 error, 다른 이름과 움직임 토큰은 warn입니다. 일부러 비워 둔 값(`--x: ;`), 읽을 수 없는 다른 사이트의 스타일, `::before` 같은 가상 요소, 지금 걸리지 않은 상태(`:hover`)는 보지 않습니다 |

잰 화면이 실제 화면인지도 함께 봅니다.

| 규칙 | 잡는 것 |
|---|---|
| `empty-page` | 글자도 누를 것도 없는 화면. error입니다. 그림·캔버스·iframe·웹 컴포넌트만 보이면 그 안을 재지 못한다고 warn으로 알립니다 |
| `unread-text` | 대비를 재지 못한 글자. 어느 자리로 옮겨도 열린 창이나 바에 덮이거나, 찍는 동안 계속 움직이거나, 뒤의 사진이 뜨지 않거나, 입체로 돌아갔거나, 쪽이 길어 차례가 오지 않은 글자입니다. 폭마다 한 줄로 묶어 수와 까닭을 warn으로 알립니다 |
| `resource-failed` | 받지 못한 파일. 화면과 같은 곳의 스타일이면 error입니다. 스크립트, 그림, 다른 곳의 파일(웹 글꼴 등), 대상 주소의 오류 응답(404 등)은 warn입니다 |

빌드 결과를 파일로 열면 `/assets/`로 시작하는 주소를 찾지 못합니다. 이때는 서버를 띄우고(예: `npx vite preview`) 그 주소로 잽니다. 로컬 파일로 열면 그 화면의 스크립트가 컴퓨터의 다른 파일도 읽을 수 있습니다. 믿을 수 없는 HTML은 파일로 열지 않습니다.

아래는 좁은 화면에서 표가 넘치는 페이지를 잰 결과입니다. 종료 코드는 1입니다.

```text
렌더 검사 대상: http://localhost:5173/
검사 뷰포트: 320px, 390px, 1280px

[320px] [error] horizontal-overflow (document) — 가로 넘침 발생 — 문서 폭 376px가 화면 폭 320px를 56px 넘는다
    상세: scrollWidth=376px, viewport=320px
    → 넘치는 요소에 min-width: 0·overflow-wrap: anywhere·반응형 폭을 적용해 가로 스크롤을 없앤다

렌더 검사 결과: 실패 — error 1, warn 0
```

| 종료 코드 | 뜻 |
|---|---|
| 0 | 모든 폭에서 error가 없습니다 |
| 1 | error가 1건 이상입니다 |
| 2 | 사용법 오류, 없는 HTML 파일, 브라우저를 찾지 못함, 페이지를 열지 못함, 어느 폭에서도 `--click` 대상을 누르지 못함 |

### 브라우저를 찾는 순서

1. `playwright` 또는 `playwright-core` 패키지를 찾습니다. 찾는 곳은 현재 폴더, 스크립트의 상위 폴더, 전역 npm 폴더입니다.
2. 패키지가 없으면 시스템의 Chrome이나 Chromium 실행 파일을 CDP로 직접 조작합니다. CDP(Chrome DevTools Protocol)는 Chrome을 바깥에서 조작하는 통신 규약입니다. Node 22에 들어 있는 WebSocket을 쓰므로 패키지를 더 설치하지 않습니다.

실행 파일은 환경 변수 `CHROME_PATH`, Linux와 macOS의 기본 설치 경로, Playwright가 내려받은 브라우저 폴더 순으로 찾습니다. 기본 경로 목록에 Windows 경로는 없습니다. 다른 위치에 있으면 `CHROME_PATH`로 지정합니다.

둘 다 찾지 못하면 설치 방법과 정적 검사 명령을 안내하고 종료 코드 2로 끝납니다. 환경 변수 `SUTA_RENDER_DISABLE_BROWSER=1`을 두면 브라우저가 있어도 같은 방식으로 끝납니다. 아래는 이 변수를 두고 실행한 출력입니다. 브라우저를 찾지 못했을 때는 첫 줄의 이유만 다릅니다.

```text
안내: SUTA_RENDER_DISABLE_BROWSER=1 환경 변수로 브라우저 실행이 비활성화되었다.
렌더 검사를 실행할 Chromium/Playwright 브라우저를 찾지 못했다.

설치 또는 경로 지정 방법:
  1) Playwright 설치: npm i --no-save playwright && npx playwright install chromium
  2) 시스템 Chrome/Chromium 지정: CHROME_PATH=/usr/bin/google-chrome node audit-render.mjs <URL|HTML파일>

브라우저가 없는 환경에서도 정적 검사는 그대로 쓸 수 있다:
  node audit.mjs <폴더|파일>
```

### 세 검사의 차이

| 검사 | 언제 도는가 | 읽는 것 | 알리는 것 |
|---|---|---|---|
| [편집 후 검사](#편집-후-검사) | 플러그인으로 설치했을 때 에이전트가 파일을 고칠 때마다 | 이번 편집이 바꾼 줄의 소스 | error와 사용 문제 warn |
| 통합 검사 `audit.mjs <경로>` | 직접 실행할 때 | 파일 전체의 소스 | error와 모든 warn |
| 브라우저 실측 `audit.mjs --url` | 직접 실행할 때. 브라우저가 필요합니다 | 브라우저가 그린 화면 | 위 표의 항목 |

편집 후 검사 훅은 브라우저 실측을 돌리지 않습니다. 훅은 정적 검사만 합니다.

### 재지 못하는 것

- 키보드 탭 순서, 스크린 리더가 읽는 내용, 모션의 속도와 느낌은 재지 않습니다. 브라우저나 기기에서 직접 확인합니다.
- 호버와 포커스 상태는 재지 않습니다. 처음 그려진 상태와 `--click` 뒤의 상태만 잽니다.
- `--click`은 요소 하나를 한 번만 누릅니다. 여러 번 눌러야 나오는 상태는 재지 못합니다.
- SVG 안의 글자는 재지 않습니다.
- 사진이나 그림(SVG·캔버스) 위 글자의 대비는 글자를 지우고 찍은 화면의 픽셀로 잽니다. 재는 순간의 사진만 보므로, 동영상이나 넘어가는 사진의 다른 장면은 재지 못합니다. 한 폭에 48장, 12초까지만 찍습니다.
- iframe과 웹 컴포넌트(shadow DOM) 안의 글자는 재지 않습니다. 흰 바탕 위에 따로 깔린 짙은 면(글자의 조상이 아닌 형제 요소)에 놓인 짙은 글자도 놓칩니다.
- 옆 패널 가림은 `aside`, `role="dialog"`, `.kit-desk-panel` 요소가 `position: fixed`나 `absolute`일 때만 봅니다.
- Chromium에서만 잽니다. Safari와 Firefox에서는 재지 않습니다.

## 패턴 58종

이름을 누르면 그 패턴의 설명서가 열립니다. 오른쪽 데모를 누르면 실제로 움직이는 화면을 볼 수 있습니다. 진입 스킬(`SKILL.md`) 색인과 `references/catalog.md`·데모 첫 화면에서는 **핵심 패턴 24종**(일상 화면에서 자주 쓰는 기본 부품·컨트롤·원칙)과 **특수 패턴 34종**(요청에 있을 때만 선택하는 제스처·연출)으로 나눠 보여 줍니다.

### 나타나고 사라지기

| 패턴 | 주요 동작 | 데모 |
|---|---|---|
| [진입/퇴장 애니메이션](../skills/suta/patterns/enter-exit/PATTERN.md) | 요소가 나타나고 사라질 때 CSS 애니메이션 적용 | [데모](https://guksu.github.io/suta/#/enter-exit) |
| [스크롤 리빌](../skills/suta/patterns/scroll-reveal/PATTERN.md) | 스크롤 위치에 따라 콘텐츠가 차례로 등장. 화면보다 긴 요소와 이미 지나간 요소도 감춰진 채 남지 않고, 인쇄할 때는 모두 보임 | [데모](https://guksu.github.io/suta/#/scroll-reveal) |
| [스티키 헤더 전환](../skills/suta/patterns/sticky-header/PATTERN.md) | 큰 제목이 사라지면 고정 헤더에 작은 제목 표시. 스크롤 상자를 지정할 수 있고(`root`), 중간에서 시작하면 움직임 없이 놓임 | [데모](https://guksu.github.io/suta/#/sticky-header) |
| [리스트 재배치](../skills/suta/patterns/flip-list/PATTERN.md) | 목록 순서가 바뀔 때 항목이 부드럽게 이동 | [데모](https://guksu.github.io/suta/#/flip-list) |
| [확대 전환 라이트박스](../skills/suta/patterns/zoom-lightbox/PATTERN.md) | 썸네일 위치에서 화면 중앙으로 확대하며 열기. 포커스 이동·가두기·복귀, 뒤로 가기로 닫기(`closeOnBack`) | [데모](https://guksu.github.io/suta/#/zoom-lightbox) |
| [모달 다이얼로그](../skills/suta/patterns/modal-dialog/PATTERN.md) | 기본 `<dialog>` 기반으로 열기·닫기, Esc 키와 포커스 처리, 뒤로 가기로 닫기(`closeOnBack`) | [데모](https://guksu.github.io/suta/#/modal-dialog) |
| [스프링 물리 모션](../skills/suta/patterns/spring-physics/PATTERN.md) | 드래그 속도를 이어받아 용수철처럼 움직이는 모션. 동작 줄이기 설정이면 목표로 바로 가고, 멈추면 알림(`onRest`). 숫자가 아닌 입력이나 멈추지 않는 설정에서도 끝남 | [데모](https://guksu.github.io/suta/#/spring-physics) |
| [다크모드 전환](../skills/suta/patterns/theme-toggle/PATTERN.md) | 누른 위치에서 원형으로 테마 전환, 선택 저장 및 기기 설정 반영. 다른 탭과 같은 화면의 다른 토글이 함께 바뀜 | [데모](https://guksu.github.io/suta/#/theme-toggle) |
| [늘어나는 이미지 헤더](../skills/suta/patterns/stretchy-header/PATTERN.md) | 큰 이미지 헤더가 스크롤엔 느리게 밀리며 어두워지고, 맨 위에서 당기면 늘어났다 돌아옴 | [데모](https://guksu.github.io/suta/#/stretchy-header) |
| [카드 확장](../skills/suta/patterns/card-expand/PATTERN.md) | 누른 카드가 제자리에서 자라나 상세 화면이 되고 닫으면 그 자리로 줄어드는 공유 요소 전환. 포커스 가두기와 뒤로 가기로 닫기(`closeOnBack`) | [데모](https://guksu.github.io/suta/#/card-expand) |
| [카드 묶음](../skills/suta/patterns/card-stack/PATTERN.md) | 겹친 카드가 누르면 세로로 펼쳐지고, 고른 카드가 맨 위로 올라오며 나머지는 아래로 겹침 | [데모](https://guksu.github.io/suta/#/card-stack) |

### 기다리는 동안

| 패턴 | 주요 동작 | 데모 |
|---|---|---|
| [스켈레톤 시머](../skills/suta/patterns/skeleton/PATTERN.md) | 로딩 중 콘텐츠 자리를 채우는 뼈대와 반짝임 효과. 응답이 200ms 안에 오면 띄우지 않고, 띄우면 400ms는 유지(`createSkeletonGate`) | [데모](https://guksu.github.io/suta/#/skeleton) |
| [숫자 카운트업](../skills/suta/patterns/count-up/PATTERN.md) | 잔액·포인트 등의 숫자를 목표값까지 점진적으로 변경. 굴러가는 중에 값이 바뀌면 보이던 숫자에서 이어 가고, 낭독은 최종값만 | [데모](https://guksu.github.io/suta/#/count-up) |
| [스토리 프로그레스](../skills/suta/patterns/story-progress/PATTERN.md) | 스토리 진행 표시, 길게 눌러 일시 정지, 탭으로 이동. 탭이 가려진 동안은 시간이 흐르지 않음 | [데모](https://guksu.github.io/suta/#/story-progress) |
| [로딩 버튼](../skills/suta/patterns/loading-button/PATTERN.md) | 전송 중·완료 상태를 표시하고 중복 제출 방지. 실패 표시 중에 다시 누르면 바로 재시도 | [데모](https://guksu.github.io/suta/#/loading-button) |
| [무한 스크롤](../skills/suta/patterns/infinite-scroll/PATTERN.md) | 목록 끝에 도달하기 전에 다음 페이지를 불러오고 중복 추가 방지. 실패하면 다시 시도, 목록을 새로 채울 때는 `reset()` | [데모](https://guksu.github.io/suta/#/infinite-scroll) |
| [가상 스크롤](../skills/suta/patterns/virtual-list/PATTERN.md) | 화면에 보이는 항목 중심으로 렌더링해 긴 목록 처리 | [데모](https://guksu.github.io/suta/#/virtual-list) |
| [원형 진행 링](../skills/suta/patterns/progress-ring/PATTERN.md) | SVG 원이 값에 따라 채워지는 진행 표시, 3중 링 겹치기·목표 초과 표시·무한 로딩 | [데모](https://guksu.github.io/suta/#/progress-ring) |

### 누르면 반응하기

| 패턴 | 주요 동작 | 데모 |
|---|---|---|
| [프레스 피드백](../skills/suta/patterns/press-feedback/PATTERN.md) | 누르는 순간 축소되고 손을 떼면 복원되는 효과. 잠긴 요소는 반응하지 않고, 안쪽 버튼을 누를 때 바깥 카드는 그대로 | [데모](https://guksu.github.io/suta/#/press-feedback) |
| [토스트 스택](../skills/suta/patterns/toast-stack/PATTERN.md) | 하단 또는 상단 배너 위치에 여러 알림을 쌓고 각각의 표시 시간이 지나면 닫기. 긴 문구는 줄바꿈, 알림마다 표시 시간 지정(`durationMs`) | [데모](https://guksu.github.io/suta/#/toast-stack) |
| [좋아요 팝](../skills/suta/patterns/like-pop/PATTERN.md) | 하트 클릭·사진 더블 탭에 반응하는 팝 효과. 처음 그릴 때는 튀지 않고, 좋아요 수를 버튼 이름에 포함 | [데모](https://guksu.github.io/suta/#/like-pop) |
| [축하 오버레이](../skills/suta/patterns/celebration/PATTERN.md) | 목표 달성·배지 획득 순간에 지금 화면 위로 한 번 뜨는 축하 | [데모](https://guksu.github.io/suta/#/celebration) |
| [카트 플라이](../skills/suta/patterns/cart-fly/PATTERN.md) | 상품이 장바구니 아이콘으로 날아가는 효과. 목적지가 없거나 숨겨져 있으면 날리지 않고 바로 담김 처리 | [데모](https://guksu.github.io/suta/#/cart-fly) |
| [툴팁](../skills/suta/patterns/tooltip/PATTERN.md) | 마우스·키보드 입력에 맞춰 표시하고 여유 공간에 따라 뒤집거나 밀어서 배치. 말풍선을 가리킬 수 있고 Esc로 닫힘. 터치로는 뜨지 않음 | [데모](https://guksu.github.io/suta/#/tooltip) |
| [폼 에러 흔들림](../skills/suta/patterns/form-shake-error/PATTERN.md) | 입력 오류가 있는 필드를 흔들고 오류 메시지 표시 | [데모](https://guksu.github.io/suta/#/form-shake-error) |

### 화면 이동

| 패턴 | 주요 동작 | 데모 |
|---|---|---|
| [탭 인디케이터 슬라이드](../skills/suta/patterns/tab-indicator/PATTERN.md) | 선택한 탭으로 밑줄이 부드럽게 이동. 탭이 넘치면 선택한 탭이 보이게 스크롤하고(`revealTab`), 방향키로 이동 | [데모](https://guksu.github.io/suta/#/tab-indicator) |
| [스냅 캐러셀](../skills/suta/patterns/carousel/PATTERN.md) | 옆으로 밀면 카드 단위로 정렬되는 슬라이더. 자동 넘김은 탭이 가려지거나 사용자가 조작하면 멈춤 | [데모](https://guksu.github.io/suta/#/carousel) |
| [햄버거 메뉴](../skills/suta/patterns/hamburger-menu/PATTERN.md) | 메뉴 아이콘을 닫기 아이콘으로 바꾸고 패널 표시. 포커스 이동·가두기·복귀, 넓은 화면에서 닫기(`closeAboveWidth`), 뒤로 가기로 닫기(`closeOnBack`). 나오는 쪽은 글의 방향을 따름(`side="start"`) | [데모](https://guksu.github.io/suta/#/hamburger-menu) |
| [화면 전환](../skills/suta/patterns/page-transition/PATTERN.md) | 헤더·탭바를 유지하며 이동 방향에 맞춰 화면 전환. 브라우저 뒤로·앞으로와 맞추기(`syncHistory`), 새 화면으로 포커스 이동 | [데모](https://guksu.github.io/suta/#/page-transition) |
| [드롭다운 메뉴](../skills/suta/patterns/dropdown-menu/PATTERN.md) | 공간에 맞춰 위치를 바꾸고 방향키·첫 글자(한글 초성 포함)로 이동하는 액션 메뉴. 브라우저의 맨 위 층에 떠서 조상의 `overflow`에 잘리지 않음 | [데모](https://guksu.github.io/suta/#/dropdown-menu) |
| [스크롤 반응 유리 GNB](../skills/suta/patterns/glass-nav/PATTERN.md) | 맨 위에서는 투명, 내려가면 유리로 전환. 아래로 스크롤하면 숨고 올리면 나타나거나 알약 하나로 축소. 링크를 누르면 그 섹션으로 이동하고 활성 알약이 따라옴 | [데모](https://guksu.github.io/suta/#/glass-nav) |
| [하단 탭 바(GNB)](../skills/suta/patterns/bottom-nav/PATTERN.md) | 최상위 화면 4~5개를 오가는 하단 고정 메뉴(높이 52·라벨 12/500·현재 탭 600). 개수 배지·새 소식 점, 상세·장바구니에서 숨기기, 키보드가 올라오면 숨기기, 홈 표시줄(안전 영역) 피하기 | [데모](https://guksu.github.io/suta/#/bottom-nav) |

### 손가락 제스처 (모바일)

| 패턴 | 주요 동작 | 데모 |
|---|---|---|
| [바텀시트](../skills/suta/patterns/bottom-sheet/PATTERN.md) | 아래에서 시트를 열고 드래그로 높이 조절·닫기. 포커스 이동·가두기·복귀, 안쪽 스크롤 영역(`.sheet-scroll`), 뒤로 가기로 닫기(`closeOnBack`) | [데모](https://guksu.github.io/suta/#/bottom-sheet) |
| [당겨서 새로고침](../skills/suta/patterns/pull-to-refresh/PATTERN.md) | 목록 상단을 당기면 저항감과 함께 새로고침 | [데모](https://guksu.github.io/suta/#/pull-to-refresh) |
| [밀어서 삭제](../skills/suta/patterns/swipe-to-delete/PATTERN.md) | 옆으로 밀어 액션 버튼(단일 삭제 또는 보관·나중에·삭제 여러 개) 표시, 끝까지 밀면 마지막 액션 실행. 열린 행의 내용을 누르면 닫힘. `dir="rtl"` 화면에서는 반대쪽으로 밂 | [데모](https://guksu.github.io/suta/#/swipe-to-delete) |
| [피드 핀치줌](../skills/suta/patterns/pinch-zoom/PATTERN.md) | 두 손가락으로 사진을 확대하고 놓으면 복원 | [데모](https://guksu.github.io/suta/#/pinch-zoom) |
| [끌어내려 닫는 뷰어](../skills/suta/patterns/swipe-dismiss-viewer/PATTERN.md) | 사진을 아래로 끌어 축소하며 닫고 원래 위치로 복귀. 열리면 닫기 버튼으로 포커스가 가고 닫히면 돌아옴 | [데모](https://guksu.github.io/suta/#/swipe-dismiss-viewer) |
| [끌어서 순서 바꾸기](../skills/suta/patterns/drag-to-reorder/PATTERN.md) | 드래그 또는 방향키로 목록 순서 변경. Esc를 누르거나 제스처가 끊기면 원래 순서로 | [데모](https://guksu.github.io/suta/#/drag-to-reorder) |
| [길게 눌러 메뉴](../skills/suta/patterns/long-press-menu/PATTERN.md) | 길게 누르거나 우클릭하면 항목이 떠오르고 뒤가 흐려지며 옆에 액션 메뉴 표시. Enter·Space로도 열리고, 항목을 잠글 수 있음 | [데모](https://guksu.github.io/suta/#/long-press-menu) |
| [가장자리 스와이프 뒤로가기](../skills/suta/patterns/edge-swipe-back/PATTERN.md) | 왼쪽 가장자리(`dir="rtl"`이면 오른쪽)를 끌면 이전 화면이 따라 나오고, 놓으면 거리·속도로 돌아갈지 판정 | [데모](https://guksu.github.io/suta/#/edge-swipe-back) |

### 입력 요소

| 패턴 | 주요 동작 | 데모 |
|---|---|---|
| [커스텀 셀렉트](../skills/suta/patterns/select/PATTERN.md) | 키보드 조작과 스크린 리더를 지원하는 드롭다운. 타이핑으로 찾기, 잠긴 옵션, React 없이 쓰는 코어(`createSelect`) | [데모](https://guksu.github.io/suta/#/select) |
| [아코디언](../skills/suta/patterns/accordion/PATTERN.md) | CSS로 높이를 전환하며 콘텐츠 펼치기·접기. 열림 상태를 밖에서 제어(`openIds`), 제목 단계 지정(`headingLevel`) | [데모](https://guksu.github.io/suta/#/accordion) |
| [토글 스위치](../skills/suta/patterns/switch/PATTERN.md) | 기본 체크박스를 활용한 켜기·끄기 스위치. 누르는 영역 44px, 고대비 모드에서도 켜짐이 보임 | [데모](https://guksu.github.io/suta/#/switch) |
| [플로팅 라벨 입력](../skills/suta/patterns/floating-label/PATTERN.md) | 입력 상태에 따라 안내 문구를 상단 라벨로 전환. 도움말·오류 문구 자리(`helperText`·`errorText`)와 잠긴 모양 | [데모](https://guksu.github.io/suta/#/floating-label) |
| [체크박스 · 라디오](../skills/suta/patterns/checkbox-radio/PATTERN.md) | 선택 상태에 맞춰 체크 표시와 라디오 점에 모션 적용. 부분 선택(`indeterminate`)과 오류 테두리 | [데모](https://guksu.github.io/suta/#/checkbox-radio) |
| [인증번호 입력](../skills/suta/patterns/otp-input/PATTERN.md) | 입력·삭제 시 칸 이동, 인증번호 붙여넣기 지원. 문자 자동 입력처럼 한 칸에 들어온 코드 전체를 칸마다 나눔 | [데모](https://guksu.github.io/suta/#/otp-input) |
| [세그먼트 컨트롤](../skills/suta/patterns/segmented-control/PATTERN.md) | 선택 칸 뒤로 흰 배경이 미끄러져 이동, 네이티브 라디오 그룹 기반. 칸마다 잠글 수 있음 | [데모](https://guksu.github.io/suta/#/segmented-control) |
| [휠 피커](../skills/suta/patterns/wheel-picker/PATTERN.md) | 위아래로 굴려 가운데 칸에 스냅되는 드럼 피커, 3D 기울기·클릭·키보드 병행. 숨겨진 채 만들어도 보일 때 자리를 다시 맞춤 | [데모](https://guksu.github.io/suta/#/wheel-picker) |
| [검색어 자동완성](../skills/suta/patterns/search-suggest/PATTERN.md) | 입력이 멈추면 검색하고 이전 응답이 최신 결과를 덮지 않도록 처리. 한글 조합 중의 키는 건너뛰고, 결과 없음을 알림(`isEmpty`) | [데모](https://guksu.github.io/suta/#/search-suggest) |
| [범위 슬라이더](../skills/suta/patterns/range-slider/PATTERN.md) | 두 손잡이로 최솟값·최댓값을 조절하는 범위 입력. 잠금(`disabled`), 끌기가 끝났을 때 알림(`onChangeEnd`) | [데모](https://guksu.github.io/suta/#/range-slider) |
| [수량 스테퍼](../skills/suta/patterns/quantity-stepper/PATTERN.md) | 버튼으로 수량 조절, 길게 눌러 가속, 최솟값에서 삭제 전환. 버튼을 키보드로 누를 수 있고 바뀐 값을 낭독 | [데모](https://guksu.github.io/suta/#/quantity-stepper) |
| [파일 업로드](../skills/suta/patterns/file-upload/PATTERN.md) | 파일 드롭, 미리보기·진행률 표시, 거절 사유 안내. 빈 파일과 같은 파일 다시 고르기를 거절하고, 실패한 파일은 다시 시도(`onRetry`) | [데모](https://guksu.github.io/suta/#/file-upload) |

### 표면과 스타일

| 패턴 | 주요 동작 | 데모 |
|---|---|---|
| [유리판 (글라스모피즘)](../skills/suta/patterns/glass-surface/PATTERN.md) | 뒤 배경이 흐릿하게 비치는 반투명 카드·GNB·모달, 흐림 미지원 시 불투명 판으로 전환. 누를 수 있는 유리는 링크나 버튼으로(`as`) | [데모](https://guksu.github.io/suta/#/glass-surface) |
| [화면 바탕 부품 한 벌](../skills/suta/patterns/screen-kit/PATTERN.md) | 디자인 기준이 없는 화면을 새로 지을 때 먼저 까는 부품. 앱 홈부터 업무 도구, 가게 웹사이트, 소개 페이지까지 화면 유형마다 CSS 파일이 하나씩 있다. 무엇이 들었는지는 표 아래 [화면 바탕 부품에 든 것](#화면-바탕-부품에-든-것)에 있다 | [데모](https://guksu.github.io/suta/#/screen-kit) |

### 화면 바탕 부품에 든 것

글자 굵기와 크기, 간격은 같은 종류의 실제 화면을 재서 정했습니다. 바탕 글자는 400이고 제목·금액·주 버튼·고른 것만 600입니다. 넓은 화면의 값은 창이 아니라 화면 틀의 폭으로 바뀝니다.

| 화면 | 든 것 |
|---|---|
| 앱 홈 | 가장 큰 덩어리 아홉 꼴(답 하나, 맡긴 일, 진열대, 지금 때, 내 물건, 값 띠, 실물 판, 이어서, 지도)과 그 아래 둘째 구역 |
| 앱 목록·상세 | 앱 머리와 상단 바, 검색칸, 사진 분류 줄, 칩 줄, 상품 칸과 행 목록, 옵션 구역, 하단 고정 바 |
| 장바구니·내 예약·가계부·주문 내역 | 화면째 조립하는 부품과 합계·날짜·예산을 셈하는 코어 |
| 설정·학습 홈·커뮤니티 | 프로필 줄과 스위치 행, 오늘 목표 링과 이어서 하기 카드, 글 행과 댓글 입력 바 |
| 로그인·요금제·결제 | 폼 옆에 창 끝까지 닿는 그림 면, 모두 동의 약관, 양·값·버튼이 한 밑선에 서는 요금제 줄, 폰에서 한 줄로 접히는 결제 요약 |
| AI 채팅 | 날짜로 묶은 지난 대화, 그림으로 고르는 첫 물음, 말풍선 없는 답(견주는 그림·막대·값 줄), 보내기가 멈추기로 바뀌는 입력창 |
| 대시보드 | 답 머리, 지표 한 줄, 앞 기간과 견주는 막대, 좁으면 목록이 되는 표 |
| 업무 도구 | 옆 메뉴·상태 탭·도구 줄·데이터 표·일괄 처리 줄·옆 패널. 하루 종일 켜 두는 화면은 가장 큰 면을 그 일의 축으로 세우는 여덟 꼴(시간 판, 단계 칸, 전표 판, 자리 판, 급한 줄, 날짜 막대, 경로, 한 건) |
| 상품이 많은 가게 | 상품이 서른 개를 넘는 웹 가게의 머리 세 꼴과 바닥글 세 꼴, 목록 아홉 꼴(가진 물건을 다 꺼내 놓은 장면, 화면 폭이 눈금인 줄, 실제 크기로 견주는 벽, 표본판, 규격 목록 등), 상세 다섯 꼴. 사는 사람이 무엇을 견주는지로 고른다 |
| 웹진·매거진 | 홈 여덟 꼴과 기사 네 꼴(길 글, 여러 개를 하나씩, 문답, 그림이 말하는 글), 잰 값이 꺾이는 글의 머리와 절정. 얼마나 자주 나오는지와 글의 재료로 고른다 |
| 가게·브랜드 웹사이트 | 첫 화면 꼴 열한 가지, 아래 구역 열한 가지, 닫는 장면, 상세와 신청 칸 |
| 예약 웹사이트 | 사진 묶음, 달력과 이어 고르는 시간 칸, 따라오는 예약 패널, 예약 완료 |
| 소프트웨어·앱 소개 | 첫 화면 꼴 열두 가지, 아래 구역 여덟 가지, 요금 네 가지, 닫는 장면 |

사진이 없는 항목이 4개 중 1개 이하면 그 칸만 회색 칸과 선 아이콘으로 두고, 넘으면 행 목록으로 바꿉니다. 그림으로 채우지 않습니다.

### 원칙과 검토

| 패턴 | 주요 동작 | 데모 |
|---|---|---|
| [모션 원칙과 토큰](../skills/suta/patterns/motion-principles/PATTERN.md) | 시간 7단계·이징 5종·스태거·눌림 짝·reduced-motion을 토큰 한 벌로 정하고, 움직임 종류별로 어느 값을 쓸지 정한 원칙. 패턴 CSS의 시간·이징이 이 토큰을 거쳐 토큰 파일을 넣으면 따라온다 | [데모](https://guksu.github.io/suta/#/motion-principles) |
| [모션 검사](../skills/suta/patterns/motion-audit/PATTERN.md) | CSS·JS를 훑어 레이아웃 속성 애니메이션·reduced-motion 누락·시간 범위 밖 등을 `file:line`으로 찾고 고치는 패턴을 안내 | [데모](https://guksu.github.io/suta/#/motion-audit) |
| [레이아웃 원칙과 토큰](../skills/suta/patterns/layout-principles/PATTERN.md) | 레이아웃 원칙, 화면 유형별 관례, 간격·글자·굵기·반경·색·그림자·겹치는 순서·상호작용 상태 토큰 한 벌(구성은 표 아래에) | [데모](https://guksu.github.io/suta/#/layout-principles) |
| [레이아웃 검사](../skills/suta/patterns/layout-audit/PATTERN.md) | CSS·JSX·HTML을 훑어 카드 안 카드·11px 미만 글자·효과 남발·색이 든 번지는 그림자·그림자 값 4종 이상·척도 밖 간격·문단 가운데 정렬·옅은 색 면·색 계열 과다·탁한 강조색·대비가 모자란 강조색 짝·따뜻한 강조색 옆 푸른 회색·색각 이상에서 같아지는 뜻 색 짝(오류·완료, 금·은·동)·이모지 아이콘·개발용 문구·말투 섞임·랜딩의 01·02·03 번호 목록·제품 화면 그림 안의 버튼·세로로 쌓인 아이콘 버튼·화면보다 넓어지는 grid 틀·스크롤 칸 밖으로 새는 숨김 글자·글자 앞 색 점으로 표시한 상태·강조색으로 채운 상태·등급 값·화면 전체에 깐 베이지 바탕·굵은 글자가 절반을 넘는 화면·모바일 웹뷰의 100vh와 입력칸 확대 등을 `file:line`으로 찾고 고칠 원칙을 안내 | [데모](https://guksu.github.io/suta/#/layout-audit) |

레이아웃 원칙 패턴에는 다음이 들어 있습니다.

- 순서·위계·묶음·정렬·강조 원칙 12개
- 화면 유형 28종의 관례(장바구니·주문서, 내 예약, 필터·정렬, 글쓰기와 작성 폼, 대시보드·리포트, 관리 표·작업 목록, 기사·리뷰, 채팅방·알림·AI 채팅·쇼핑 앱·은행·증권·학습 홈·게이미피케이션, 커뮤니티 글 목록·상세 포함), 가게·브랜드·예약 웹사이트와 소비재 소개의 관례(실제 웹사이트 50곳에서 잰 값, 첫 화면 꼴 열한 가지와 아래쪽 구역·닫는 장면), 하단 탭 바·모바일 웹뷰·콘텐츠 그림·가로로 넘기는 줄의 관례
- 앱 홈에서 가장 큰 덩어리를 고르는 안내(`app-first-block.md`). 가장 자주 묻는 것에서 출발해 아홉 꼴 가운데 하나를 고릅니다
- 하루 종일 켜 두는 업무 화면의 안내(`desk-boards.md`). 가장 큰 면을 그 일의 축(시각·자리·날짜)으로 세우는 여덟 꼴과 처리하는 조작을 다룹니다
- 매체의 홈과 기사(`media-shapes.md`), 상품이 많은 가게의 목록과 상세(`catalog-shapes.md`)의 안내. 실제 매체 39곳과 가게 48곳에서 잰 값입니다
- 웹의 로그인·가입, 요금제, 구독 결제, AI 채팅의 안내(`web-flows.md`). 실제 로그인 화면 15곳과 요금제 쪽 18곳에서 잰 값입니다
- 행사·전시·축제 웹의 안내(`event-shapes.md`). 실제 행사 웹 35곳에서 잰 값입니다
- 작업실·포트폴리오 웹의 안내(`work-shapes.md`). 실제 사이트 37곳에서 잰 값입니다
- 선 아이콘 한 벌(탭 바·머리·버튼 같은 틀)
- 그림 아이콘 한 벌(`illustrations.ts`, 57개) — 빈 상태·배너·혜택 같은 큰 콘텐츠 칸에 쓰는 색이 든 평면 그림(Microsoft Fluent Emoji Flat, MIT). 목록 행은 선 아이콘이고, 상품·메뉴·가게 사진 자리와 분류 줄에는 쓰지 않는다
- 콘텐츠 그림(`content-art.css`) — 배너·빈 상태·로고 자리에 쓰는 단순한 장면 14종과 로고·바로가기 표시 2종, 색 한 벌 7종
- 글자·색·면 기준(무채색 + 강조색 하나 + 상태 색 4종인 정보·완료·주의·오류, 시세 화면은 상승·하락 색 짝을, 게이미피케이션은 보상 그림의 금·은·동을 따로 — 밝은 채움 원판 위 같은 계열 짙은 잉크로 아이콘·순위 숫자)
- 톤 프리셋 3종(`tone-presets.css`·`tonePresets.ts`). 브랜드색이 없는 새 화면에서 고르는 색 한 벌입니다. 이름은 `clean-product`(맑은 파랑, 기본)·`editorial-calm`·`crisp-commerce`(거의 검정, 사진이 색을 채우는 상품 화면)이고, 화면 틀에 `data-suta-tone`을 붙여 씁니다. 같은 요소나 조상에 `data-theme="dark"`를 붙이면 다크 값으로 바뀝니다. 고르는 기준은 `references/tones.md`에 있습니다
- 서비스의 꼴(`identity.ts`·`scripts/identity.mjs`). 서비스 이름에서 모서리(각진·중간·둥근)·글꼴(한국어 5종, 영어 5종)·탭(밑줄·회색 통)·하단 탭 바(선·고른 칸만 채움·늘 채움·알약) 한 벌을 정해 CSS로 냅니다. 같은 이름은 늘 같은 벌입니다. 받은 근거는 `--corner`·`--font`·`--tabs`·`--nav`로 고정하고, `--design`은 `DESIGN.md`에 적을 줄을 냅니다. 색은 정하지 않습니다. 기준은 `references/identity.md`에 있습니다
- 색 역할 토큰. 표면 4단계(`canvas`·`surface`·`surface-elevated`·`surface-subtle`), 글자 3단계, 선 3종과 보조 아이콘 색, 호버·눌림 색, 상태 색 4종(색마다 옅은 바탕색과 채운 면 위 글자색)입니다. 토큰 파일에 다크 값(`data-theme="dark"`)이 함께 들어 있습니다
- 색 조합 기준과 도구 — 맑은 강조색(잘 만든 앱 31곳의 밝기·채도 범위), 강조색에 맞춘 무채색, `scripts/palette.mjs '<강조색>'`가 대비 4.5:1을 지킨 한 벌을 출력(`--both`는 라이트·다크 두 벌, `--preset <이름>`은 톤 프리셋의 값). `--check`는 뜻이 반대인 색 짝(오류·완료, 등락, 금·은·동)을 색각 이상 시뮬레이션(Viénot 1999·Brettel 1997)으로 재서 OKLab 거리를 표로 낸다
- 글꼴 기준 — 한국어 UI 글꼴 한 벌(`--font-sans`), 제목용 글꼴은 짧은 제목에만. 업종과 읽는 조건에 따른 본문 크기·큰 글자의 굵기와 자간·명조(`--font-serif`)와 고정폭(`--font-mono`)을 쓰는 자리(업종 9개 웹사이트 48곳에서 잰 값)
- 문구 기준 — 잘 만든 앱의 UI 문구 7,539개로 정한 말투(해요체 하나)와 버튼·대화상자·오류·빈 상태·토스트의 꼴
- 층 기준(`elevation.md`) — 놓인 것·붙은 것·뜬 것·덮는 것 네 층, 그림자 3단계와 스크림, 겹치는 순서 5단계(공개 웹사이트 47곳에서 잰 값)
- 간격·글자·굵기·반경·색·글꼴·그림자·겹치는 순서 토큰 한 벌
- 상호작용 상태 한 벌 — 포커스 링(2px, 바깥 2px·잘리는 칸만 안쪽 −2px, 강조색)·호버(정밀 포인터에서만, 면을 5% 어둡게)·잠김(흐리게 하지 않고 옅은 바탕 + 옅은 글자). 패턴들의 포커스 링이 이 토큰을 쓴다
- AI가 흔히 만드는 화면 11개와 고친 화면 비교

## 구성

```text
skills/suta/                         설치되는 스킬
├─ SKILL.md                         늘 읽는 진입 문서: 우선순위 · 사용 문제의 선 · 사실 정보 · 읽을 문서 표 · 끝내기 전 확인 · 패턴 색인
├─ references/
│  ├─ tones.md                      비주얼 톤 프리셋 3종과 적용법
│  ├─ identity.md                   서비스마다 다른 꼴: 모서리·글꼴·탭·하단 탭 바 한 벌과 역할 토큰 표
│  ├─ design.md                     화면 설계 순서: 화면의 일에서 뼈대를 끌어낸다 · 맞는 화면 유형이 없을 때 빌리는 법
│  ├─ detail.md                     디테일 기준: 견본 데이터 · 값의 종류에 맞는 조작 · 컴포넌트 상태 · 마감
│  ├─ defaults.md                   디자인 기준이 없을 때의 기본값 · 레이아웃·모션 값
│  ├─ brownfield.md                 기존 화면 리모델링 절차 · 프로젝트 DESIGN.md 규격
│  ├─ checklist.md                  기준이 없을 때·화면 유형별 마무리 확인
│  ├─ concept.md                    생각 하나: 이 서비스에만 있는 사실 하나로 웹사이트 전체를 짜는 법
│  ├─ eye-pass.md                   눈으로 고치기: 캡처를 열어 볼 순서 · 시안 티가 나는 곳 · 사진 고르는 법
│  ├─ stress-check.md               스트레스 점검표: 최악 데이터 · 중간에 끼어드는 조작 · 레이아웃 이동
│  └─ catalog.md                    패턴 카탈로그(핵심 24·특수 34, 한 줄 설명, 자동 생성)
├─ scripts/
│  ├─ audit.mjs                     통합 검사: 레이아웃·모션 규칙을 한 번에. --url을 주면 브라우저 실측으로 넘김
│  ├─ audit-render.mjs              브라우저 실측: 그려진 화면의 넘침·글자 크기·터치 영역·잘림·가림·대비
│  ├─ preserve.mjs                  보존 검사: 고치기 전후의 링크·폼 필드·핸들러·id 비교
│  ├─ palette.mjs                   색 조합 도구: 강조색 하나나 톤 프리셋에서 라이트·다크 한 벌
│  ├─ identity.mjs                  서비스의 꼴 도구: 서비스 이름에서 모서리·글꼴·탭·하단 탭 바 한 벌
│  ├─ kit-css.mjs                   부품 CSS 추리기: 화면 파일이 쓰는 부품 규칙만 뽑아 CSS 한 벌로
│  ├─ post-edit-hook.mjs            편집 후 검사 훅 (Claude Code·Codex 플러그인)
│  └─ *.ts                          위 스크립트의 순수 로직 (auditAll · hookCore · preserveCore · renderAuditCore · kitCssCore)
└─ patterns/bottom-sheet/
   ├─ PATTERN.md                    사용 시점 · 구현 이유 · 사용법 · 옵션 · 주의사항
   └─ assets/
      ├─ createSheetDrag.ts         프레임워크에 독립적인 드래그 로직
      ├─ bottom-sheet.css           움직임과 상태 정의
      └─ BottomSheet.tsx            React 컴포넌트
```

패턴 코드는 패턴 단위로 복사해 쓸 수 있습니다. 여러 패턴이 함께 쓰는 로직은 각 패턴에 같은 파일로 들어 있고, 저장소 검사 스크립트가 원본과 같은지 확인합니다.

## 저장소 구조

```text
suta/
├─ skills/suta/                     설치되는 스킬: SKILL.md + 참조 문서(references/) + 검사 스크립트(scripts/) + 패턴 58종(patterns/)
├─ .claude-plugin/                  Claude Code 마켓플레이스·플러그인 정보 (저장소 루트가 곧 플러그인, 편집 후 검사 훅 포함)
├─ .codex-plugin/                   Codex 플러그인 정보 (스킬 + 편집 후 검사 훅)
├─ .agents/plugins/                 Codex 마켓플레이스 정보
├─ AGENTS.md                        모든 코딩 에이전트를 위한 작업 지침 (단일 출처)
├─ CLAUDE.md                        Claude Code 전용 보충 (AGENTS.md를 가져옴)
├─ .agents/skills/add-skill/        패턴 추가 절차 (저장소 관리용, 일반 설치 목록에서는 숨김)
├─ demo/                            Vite + React 데모 사이트
├─ evals/                           선택 평가: 트리거(trigger.json)와 패턴(selection/), 퍼블리싱 벤치마크(benchmark/)
├─ scripts/                         검사 · 선택 평가 · 카탈로그 생성 · 벤치마크(benchmark/) · 설치 스크립트
└─ docs/                            상세 안내 · 설계 · 조사 · 화면 비교 · 릴리스 노트 · 작업 기록 · 규칙
```

## 개발

### 데모 실행

```bash
npm install
npm run dev
```

브라우저에서 [로컬 데모](http://localhost:5173/suta/)를 엽니다. 같은 네트워크의 휴대폰에서 확인하려면 `npm run dev -- -- --host`로 실행합니다.

### 검증

| 명령어 | 확인 항목 |
|---|---|
| `npm test` | Vitest + jsdom 테스트 |
| `npm run lint` | 코드 린트 |
| `npm run build` | 배포용 빌드 |
| `npm run catalog` | 진입 스킬의 패턴 색인(`SKILL.md`)과 카탈로그(`references/catalog.md`)를 각 `PATTERN.md`와 데모 목록에서 다시 만듦 |
| `node scripts/validateSkills.mjs` | 진입 스킬·패턴 구조, 참조 문서의 경로와 진입 문서 연결, 색인·카탈로그 동기, 공유 코드 일치, README 배지 숫자 |
| `node scripts/evalSelection.mjs` | 선택 평가: UI 요청에 suta가 걸리는지(`evals/trigger.json`), 요청에 맞는 패턴이 골라지는지(`evals/selection/`) |
| `npm run validate` | 위 두 검사 + 레이아웃·모션 통합 검사(error만 출력)를 한 번에 |

`main`에 변경이 올라가면 GitHub Pages로 데모가 자동 배포됩니다.

## 기여하기

패턴 문서와 코드가 원본입니다. 데모는 `assets/`를 직접 불러오며, 코드를 복사하지 않습니다.

코딩 에이전트로 작업한다면 [`AGENTS.md`](../AGENTS.md)가 공통 지침입니다. Claude Code·Codex·Cursor·Gemini CLI·Copilot 모두 같은 규칙과 같은 패턴 추가 절차(`.agents/skills/add-skill/`)를 읽습니다.

### 패턴 추가

1. 선택 평가를 먼저 씁니다. `evals/selection/{이름}.json`에 이 패턴이 골라져야 하는 요청 3개와 골라지면 안 되는 이웃 요청 3개를 적습니다.
2. 설명서 `skills/suta/patterns/{이름}/PATTERN.md`를 만듭니다. `name`은 폴더명과 맞춥니다. `description`은 3인칭으로 무엇을 하고 언제 쓰는지만 적습니다(80~300자). 첫 문장이 카탈로그의 한 줄 요약이 됩니다. 본문은 사용 시점 → 구현 이유 → 사용법(React / 순수 JS) → 옵션 → 주의사항 순서로 작성합니다.
3. `assets/`에 구현 코드를 넣습니다. CSS와 프레임워크에 독립적인 로직입니다. 로직은 테스트부터 작성하고, 동작 줄이기 설정을 반영합니다.
4. 데모를 등록합니다. `demo/src/demos/{이름}/`에서 `@skills/{이름}/assets/...`를 불러오고, `demo/src/demos/index.ts`에 등록합니다.
5. `npm run catalog`로 진입 스킬의 패턴 색인과 카탈로그를 다시 만듭니다.
6. 빌드·린트·테스트·구조 검사·선택 평가(`npm run validate`)를 실행합니다. 그다음 브라우저에서 동작을 확인하고, 모션의 속도·감속·접근성 설정을 검토합니다.

패턴 표는 이 문서와 영어판(`guide.en.md`)에 한 행씩 더합니다. 패턴이나 테스트 수가 바뀌면 README 배지도 갱신해야 구조 검사를 통과합니다.

### 관련 문서

- [퍼블리싱 벤치마크](benchmark.md): 일반 Claude Code와 suta를 설치한 Claude Code 비교
- [에이전트 작업 지침](../AGENTS.md)
- [작업 규칙](harness-rules.md)
- [저장소 설계](design/2026-08-19-fe-skills.md)
- [추가 예정 패턴과 작업 계획](plans/)
