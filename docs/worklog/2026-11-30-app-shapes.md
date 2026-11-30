# 앱 화면 꼴 — 승인된 넷째 초안을 screen-kit·토큰·검사·문서에 반영 (0.25.0)

| 항목 | 내용 |
|------|------|
| 날짜 | 2026-11-30 |
| 작성 | Claude Code |
| 관련 경로 | `skills/suta/patterns/screen-kit/`, `skills/suta/patterns/layout-principles/assets/layout-tokens.css`·`layoutTokens.ts`(두 벌), `skills/suta/patterns/layout-audit/assets/auditLayout.ts`, `skills/suta/patterns/bottom-nav/`, `skills/suta/SKILL.md`, `skills/suta/references/`(defaults·checklist·detail), `skills/suta/patterns/layout-principles/references/`(tone·screen-conventions·principles), `demo/src/demos/screen-kit/`, `docs/worklog/assets/2026-11-30-app-shapes.jpg` |

## 1. 개요

suta 기본값으로 만든 앱 화면(글자 탭·상자 없는 칸·각진 사진·가는 선·점 + 글자 상태)을 사용자가 여러 번 거절했다 — "프로덕션 제품의 생동감이 없다, 탁하고 죽었다, AI스럽다", "텍스트 옆에 동그라미 있는 건 전형적인 AI slop". 국내 서비스 19곳·해외 제품 32곳·디자인 시스템 15곳을 재고 캡처를 본 조사에서, 국내 18곳 중 17곳·해외 23곳 중 18곳의 주 버튼이 유채색이었고 UI 유채색 수의 중앙값은 1이었다. 국내 모바일 첫 화면은 23%가 사진·그림이었고, 디자인 시스템 13곳은 모두 상태를 2톤 이상(채움 + 글자)으로 그렸다. 토큰 값만 손본 셋째 초안(글자 크기·색을 올렸지만 글자 탭·상자 없는 칸·점 상태는 그대로)은 거절됐다. 꼴을 바꾼 넷째 초안(굵은 글자 단계·채운 칩·둥근 사진·회색 바탕 위 흰 카드·상태 칩과 큰 상태 글자·큰 하단 주 버튼)이 승인됐다("이 방향 좋아. 반영해"). 이번 작업은 그 꼴을 스킬의 부품·토큰·검사·문서·데모에 옮긴 것이다.

## 2. 작업내용

![AS-IS · TO-BE](assets/2026-11-30-app-shapes.jpg)

같은 데모(`#/screen-kit`)의 휴대폰 틀 390, 위 960px. 왼쪽부터 홈·메뉴 목록, 주문 내역(이번에 새로 만든 화면이라 AS-IS 칸은 비어 있다), 대시보드, 설정, 상세. AS-IS는 변경 전 데모를 먼저 찍었다.

**토큰** — `layout-tokens.css`와 `layoutTokens.ts`(layout-principles·layout-audit 두 벌, 바이트 같음). 기존 이름은 그대로 두고 더했다.

- 굵기 `--weight-medium` 500·`--weight-extrabold` 800(다섯 단계, 한 화면 4단계까지).
- 글자 `--text-name` 15(격자 이름·현재 값·작은 버튼)·`--text-price` 17(가격·큰 주 버튼).
- 반경 `--radius-tag` 6(꼬리표·상태 칩·순위 칩)·`--radius-surface` 16(흰 카드·지표 칸·분류 칸·큰 주 버튼).

**screen-kit 부품**

- 새 파일 `screen-kit-app.css` — 회색 바탕(`.kit-canvas`)·앱 머리(`.kit-appbar`, 24/800, 들어온 화면 20/800)·개수 배지(`.kit-count`)·머리 아래 한 줄·채운 칩 줄(`.kit-chips`·`.kit-chip`, 36/44, 고른 것 검정 채움 + 흰 글자 700)·검색칸(`.kit-search`, 48/12)·구역 머리(`.kit-block-head`, 대시보드 파일에서 옮김, 20/800)·흰 카드(`.kit-card`, 16)·카드 머리·꼬리표(`.kit-tag`)·상태 칩(`.kit-state`, 옅은 회색 + 14/700, `data-tone="danger"`만 빨강 글자)·큰 상태 글자(`.kit-state-title` 24/800)·진행 단계(`.kit-steps`, 막대 6 + 이름, 지금 800)·사진 줄(`.kit-item`)·행동 버튼 줄(`.kit-actions`).
- 새 파일 `ScreenKitApp.tsx` — `AppBar`·`ChipRow`·`SearchField`·`CategoryRow`·`StateChip`·`Steps`·`stepStates`·`ItemRow`.
- 바탕(`screen-kit.css`) — 쪽 제목 28/700 → 24/800(넓은 화면 40/800), 사진 틀 모서리 0 → 12(상세의 사진 머리는 0), 버튼 모서리 8 → 12·16/600 → 16/700(윤곽선 600), 작은 버튼 `.kit-button-small`(44·15/600), 앱 화면 여백 `.kit-app`(20).
- 목록 — 그림 분류 줄 `.kit-categories`(칸 60·모서리 16, 고른 분류는 이름 800만), 상품 칸 사진 5:4, 이름 15/400 → 15/600, 가격 16/700 → 17/800, 순위 칩 `.kit-cell-rank`, 품절 표시를 사진 가운데 검정 알약으로, 보조 줄 12 → 14/500(`data-tone="danger"`면 빨강 700), 꼬리표. `ProductCell`에 `rank`·`tags`·`noteTone`·`labels.rank`.
- 대시보드 — 답 머리 56/700 → 40/800(넓으면 56), 비교 차이 `data-trend="up|down"`(초록·빨강), 목표 막대 `.kit-goal`(+ `Goal`), 지표 줄(선으로 나눈 한 줄) → 회색 지표 칸(16, 값 24/800), 기간을 채운 칩으로, 막대 값 글자는 가장 높은 막대와 강조 막대에만(`chartValueMarks`, `values="all"`로 되돌림), 표의 상태 `[data-attention]`을 점 + 글자 → 빨강 글자의 채운 작은 칩, 순위 숫자 `.kit-rank-number`.
- 설정 — 폭 가득 흰 목록 + 선 → 회색 바탕 위 흰 둥근 묶음(16), 행 사이 선 없음, 묶음 이름 13/600 → 15/700, 프로필 줄 → 프로필 카드 + 작은 버튼(`ProfileRow`의 `action`·`avatar`), href·onClick 없는 읽기만 하는 행(`SettingsRow`, 앱 버전).
- 상세 — 이름 26/700 → 24/800, 가격 22/700 → 20/800, 옵션 제목 800, 하단 고정 바 버튼 52 → 56·모서리 16·17, `ActionBar`에 `align="center"`(홈의 주문 바).
- `bottom-nav` — 높이 56 → 60, 라벨 400 → 600, 현재 탭 600 → 700.

**초안의 약점 고침**

- 분류 칸의 고름과 정렬 칩의 고름이 둘 다 선택처럼 보였다 → 분류 칸의 고름은 이름 굵기·주 글자색만(그림 칸 테두리·흰 면 없음), 두 줄 사이 24. 문서에 "한 화면 위쪽에 채운 고름 줄은 하나".
- 초안은 그림이 없는 "칼국수" 분류를 "음료"로 바꿨다 → 스킬은 요청한 분류를 바꾸지 않는다. 맞는 그림이 하나라도 없으면 줄 전체를 그림 없는 칩 줄로, 정렬은 글자 버튼으로(PATTERN·defaults·checklist·screen-conventions). 데모는 가게 메뉴 데이터를 직접 정하는 화면이라 칼국수를 국수에 넣고 그림이 있는 분류(전체·국수·만두·곁들임)를 썼다.
- 막대마다 값 숫자가 붙어 어수선했다 → 가장 높은 막대와 지금 막대만 값, 나머지는 축.

**검사 규칙** — layout-audit 31 → 32.

- `status-dot`(warn · 취향). 가로·세로 4~10px + 둥근 모서리 + 유채색(또는 값을 모르는 변수) 채움의 원이 글자 앞에 놓인 상태 표시. `::before`·`::after`는 그 자리에서, 빈 요소는 바로 뒤에 글자·JSX 식·글자를 담은 인라인 태그가 올 때, 모양(`.dot`)과 색(`.dot--ok`)이 다른 규칙에 나뉘어도 함께 본다. Tailwind `w-2 h-2 rounded-full bg-{색}`. 빼는 것: 무채색, 12px 이상, absolute·fixed(아이콘 위 배지·아바타 위 접속 표시), 자기·조상 이름이 캐러셀·페이지·안 읽음·배지·알림·스위치·라디오·체크·손잡이·슬라이더·진행·단계·타임라인·범례·차트·글머리·로딩인 것, 뒤에 블록·버튼이 오는 것. 취향으로 둔 이유: 글자가 뜻을 전하므로 읽기·조작을 해치지 않는다(사용 문제 목록 `USABILITY_WARN_RULES`에 넣지 않았다). 테스트 9개(TDD, 먼저 실패 확인).
- `font-weight-variety` 문턱 4 → 5종, `font-size-variety` 7 → 9종 — 승인된 꼴이 굵기 4단계(500·600·700·800)·글자 8단계를 쓰므로, 옛 문턱이면 그 꼴로 만든 화면마다 "줄여라"가 나가 모델을 옛 꼴로 되돌린다. 메시지·고칠 방법도 새 토큰으로.
- 실제 산출물: 보존 묶음 5개(`fidelity-pilot`·`kit-pilot-accent`·`kit-pilot-v020`·`-v021`·`-v022`)를 풀어 산출물 13개를 검사 — 0건. 손으로 찾아본 둥근 요소(장바구니 버튼 44·체크 표시 20·완료 표시 48·사진 위 하트 26 등)는 모두 12px 이상이거나 상태 점이 아니어서 오탐도 0, 잡아야 할 사례도 없었다. 승인 전 AS-IS 초안 HTML(`asis-orders`·`asis-dashboard`)로 확인: 주문 내역 5건(배달 완료·취소됨·픽업 완료·조리 중 — 모두 맞음), 대시보드 1건(픽업 대기, 맞음). 대시보드 막대 위 "지금" 값 앞의 점 1개는 조상 이름(`.chart`) 때문에 빠졌다 — 범례 오탐을 줄이려고 뺀 자리라 놓친 것이다. 스킬 전체(`skills/suta`, 215개)와 데모(`demo/src`, 133개)는 0건.

**점 관련 문장을 고친 목록**(`grep`으로 "점"이 든 문장 전수 확인)

- 상태 점을 권하거나 상태를 "글자만, 알약 없이"로 정한 문장 — 고침:
  - `references/defaults.md` 4절 손봐야 할 항목 행("상태는 색 글자에 점·아이콘을 더한다") → 채운 작은 칩 + `status-dot`.
  - `references/defaults.md` 4절 상태 행("상태 색 글자 … 배경 알약은 씌우지 않는다") → 상태 칩·큰 상태 글자, 목록 행의 짧은 사실만 색 글자.
  - `references/defaults.md` 1절 덜어내기("색 배지·상태 알약 → 글자") → 색 알약·글자 앞 점 → 글자, 상태는 회색 칩.
  - `references/defaults.md` 5절 상태 색 행("글자로, 알약·색 상자 없이") → 색 알약·점 없이, 상태 칩은 회색 채움.
  - `patterns/screen-kit/PATTERN.md` 대시보드 상태 행("손봐야 할 것만 점(오류 빨강)") → 빨강 글자의 채운 작은 칩. `screen-kit-dashboard.css`의 `::before` 점을 지웠다.
  - `patterns/layout-principles/references/tone.md` 6절("상태 색은 글자로 쓴다. 배경 알약 …") → 색 알약 금지 + 상태 점 금지 + 회색 상태 칩.
  - `patterns/layout-principles/references/screen-conventions.md` 목록·피드("상태는 상태 색 글자 … 배경 알약을 씌우지 않는다") → 짧은 사실은 글자, 주문·예약 상태는 회색 칩.
  - `references/checklist.md`("손봐야 할 항목은 … 색 글자로 표시됐다") → 빨강 글자의 상태 칩.
  - `SKILL.md`("요청한 상태를 상태 배지로") → 상태 칩으로, 절차 4에 점 금지 한 줄.
  - `references/detail.md`("상태는 배지") → 채운 작은 칩, 4절 끝에 데이터 상태 문단.
- 다른 점이라 그대로 두고 구분을 적은 문장:
  - 캐러셀 페이지 점 — `defaults.md` 5절, `screen-conventions.md` 공통 표(둘 다 "넘기는 장의 위치 표시라 상태 점과 다르다" 덧붙임), `checklist.md` 시작 안내, `carousel/PATTERN.md`.
  - 새 소식 점·개수 배지 — `defaults.md` 하단 탭 바 행, `screen-conventions.md` 배지 행("아이콘 위 표시"), `bottom-nav/PATTERN.md`.
  - 안 읽음 점 — `screen-conventions.md` 알림 절(행 오른쪽 위 8, 강조색 — 상태 글자가 아닌 표시).
  - 라디오 가운데 점(`checkbox-radio`, `screen-kit` "관례와 다른 곳"), 진행 링의 둥근 끝(`progress-ring`), 색각 이상 문장의 "점·테두리·막대"(`tone.md` 2절 — 색만으로 가르지 말라는 내용이라 유지), React Native `dotUp`·`dotDown` 예시(`react-native.md`, 시세 면 색 짝).
- 같은 규칙을 함께 고친 문서: `SKILL.md`, `references/defaults.md`(4절 "앱 화면의 기본 꼴" 새 하위 절, 설정·카드·사진·칩·보조 버튼·굵기·가격·값 표), `references/checklist.md`, `references/detail.md`, `layout-principles/references/tone.md`(글자 역할 표·굵기·면 표·체크리스트), `screen-conventions.md`(공통 표·하단 탭 바·홈·목록·격자·주문 내역 새 항목·설정·대시보드), `principles.md`, `layout-principles/PATTERN.md`, `layout-audit/PATTERN.md`, `screen-kit/PATTERN.md`·`references/markup.md`, `bottom-nav/PATTERN.md`, `toast-stack/PATTERN.md`(탭 바 높이), `docs/guide.md`·`guide.en.md`.
- "상자에 담지 않는다"와 "흰 카드"의 경계: 목록·격자는 상자 없이, 주문 하나·설정 묶음처럼 한 덩어리로 읽히는 묶음은 회색 바탕 위 흰 카드 한 겹, 지표는 회색 채움 칸, 카드 안 카드는 금지 — defaults·screen-conventions·tone·checklist·screen-kit에 같은 문장으로.

**SKILL.md** — 절차 4의 바탕 부품 안내를 앱 화면 꼴로 바꾸고 상태 점 금지 한 줄을 넣었다. 편집 후 검사가 이미 고칠 방법과 함께 돌려주는 규칙(작은 글자·`transition: all` 등)의 설명과 훅 안내를 줄였다. 본문 28,933 → 28,842바이트(검사 스크립트 기준 1바이트 적을 수 있다). description은 그대로.

**데모** — `demo/src/demos/screen-kit/`: 메뉴 목록 → 홈(`HomeScreen.tsx`), 주문 내역 새로(`OrdersScreen.tsx`), 대시보드를 휴대폰 틀 기본 + 앱 머리·기간 칩·목표 막대·지표 칸·탭 바로(넓은 틀은 사이트 머리), 설정을 회색 바탕 + 흰 묶음 + 탭 바로, 상세에 `.kit-app`. 하단 탭 바 `AppTabs.tsx`(bottom-nav 그대로, 데모 틀 안에서는 sticky). 한국어·영어 두 벌. `index.ts` 설명 갱신, `npm run catalog`.

**선택 평가** — `evals/selection/screen-kit.json`에 should 3개(주문 내역·앱 홈·order history)를 먼저 넣어 실패 확인 후 description을 고쳤다. 첫 고침에서 기존 should 3개가 떨어지고 layout-principles의 "흰 바탕에 선만" 요청을 빼앗아 단어를 조정했다. 496/496.

**게이트**

- `npm run build`·`npm run lint` 통과. `npm test` 122파일 1,639개 통과(한 번도 흔들리지 않음). `npm run validate` — 구조 통과(패턴 58), 선택 평가 496/496, 통합 검사 error 0. `audit.mjs skills/suta` error 0·warn 0.
- 브라우저(Playwright Chromium): 390·768·1280 × 휴대폰 틀, 1280 × 넓은 틀, 한국어·영어 — 페이지·틀 가로 넘침 0, 잘린 글자 0, 틀 밖 요소 0. axe-core(WCAG 2.0~2.2 A·AA): 색 대비 등 위반 0. `target-size`는 틀이 스크롤된 자리에서 sticky 탭 바·주문 바 밑에 깔린 행·버튼에서만 났다 — 바를 흐름 안으로 돌려 다시 재면 틀 안 위반이 0이 되는 것을 확인했다(남는 12건은 데모 셸의 폭 고르기 라디오).
- 44px: 새 부품의 버튼·칩·행·링크는 44 이상(칩은 `::after`로). 스크립트가 44 미만으로 센 것은 모두 덮는 요소가 따로 있는 경우(상품 칸 이름 링크 — 칸 전체를 덮는 `::after`, 검색 입력 — 48 라벨 안)이거나 기존 부품(예약 폼 입력 32 — 64 칸 안, 수량 스테퍼 42)이다.

## 3. 주의사항

- **기존 화면에서 동작이 바뀌는 것.** screen-kit을 이미 복사해 쓴 화면은 다시 복사하면 바뀐다: 사진 모서리 0 → 12, 쪽 제목 28/700 → 24/800, 버튼 모서리 8 → 12·700, 상품 이름 600·가격 17/800, 상세 이름·가격 크기, 하단 고정 바 52 → 56(고정 바 자리 77 → 81), 대시보드 지표 줄 → 회색 칸·답 수치 56 → 40(모바일), 막대 값 글자가 두 칸에만(`values="all"`로 되돌림), 설정이 회색 바탕 위 흰 묶음(흰 바탕 화면에 그대로 두면 묶음이 보이지 않는다 — `.kit-canvas`를 붙이거나 `--kit-rows-radius: 0`), `Periods`가 칩 클래스를 단다(앱 CSS 필요), `SettingsRow`에 href·onClick이 모두 없으면 이제 버튼이 아니라 읽기만 하는 줄이다. `bottom-nav` 높이 56 → 60·라벨 600이라 본문 아래 여백(`--bottom-nav-height`)이 4 늘어난다.
- **검사 문턱이 느슨해졌다.** `font-weight-variety`(5종부터)·`font-size-variety`(9종부터)가 전보다 늦게 알린다. 승인된 꼴과 부딪히지 않게 하려고 한 것이다.
- **`status-dot`의 한계.** 빠뜨리는 것: 조상 이름에 chart·step·list 같은 낱말이 있으면 진짜 상태 점도 뺀다. absolute로 띄운 `::before` 점(본문에 padding을 두고 점을 띄우는 방식)도 뺀다. 이름이 상태가 아닌 CSS만 있고 마크업이 없으면 판단하지 않는다. 오탐 가능성: 지도 노선·차트 범례를 조상 이름 없이 그리면 잡힌다(무시 주석에 이유). 실제 산출물 13개에는 점이 아예 없어 잡는 비율은 재지 못했다.
- **근거.** 승인된 꼴은 초안 4장(홈·주문 내역·대시보드·설정)을 사용자가 눈으로 승인한 것이다. 모델 실행으로 다시 재지 않았다 — 모델이 새 부품을 실제로 쓰는지, 판정이 나아지는지는 모른다.
- 데모 셸의 폭 고르기 라디오가 axe `target-size`(24px 미만)에 걸린다. 패턴 밖이라 이번에 고치지 않았다.
- 예약 폼 화면(웹)은 이번 꼴의 대상이 아니라 그대로다(버튼 모서리·굵기만 바탕을 따라 바뀌었다).
