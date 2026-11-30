# 검정 채움의 자리와 사진 없는 상품·메뉴 칸 (0.27.0)

| 항목 | 내용 |
|------|------|
| 날짜 | 2026-12-01 |
| 작성 | Claude Code |
| 관련 경로 | `skills/suta/patterns/screen-kit/assets/productList.ts`(새 파일)·`ScreenKit.tsx`·`screen-kit-list.css`·`screen-kit.css`·`screen-kit-detail.css`·`screen-kit-app.css`·`screen-kit-dashboard.css`·`ScreenKitApp.tsx`, `skills/suta/patterns/layout-audit/assets/auditLayout.ts`·`PATTERN.md`, `skills/suta/SKILL.md`, `skills/suta/references/defaults.md`·`checklist.md`·`detail.md`, `skills/suta/patterns/layout-principles/references/screen-conventions.md`·`tone.md`·`PATTERN.md`·`assets/content-art.css`·`assets/illustrations.ts`, `skills/suta/patterns/screen-kit/PATTERN.md`·`references/markup.md`, `demo/src/demos/screen-kit/HomeScreen.tsx`, `demo/src/demos/layout-principles/LayoutPrinciplesDemo.tsx`·`layout-principles-demo.css`, `demo/src/demos/index.ts`, `demo/src/tests/productList.test.ts`(새 파일)·`screenKit.test.tsx`·`auditLayout.test.ts`, 매니페스트 3개, README 2벌 배지, `docs/guide.md`·`guide.en.md`, `docs/worklog/assets/2026-12-01-no-photo-cells.jpg` |

## 1. 개요

커머스 밖 진단(`2026-12-01-breadth-diagnosis.md`)에서 두 약점이 나왔다. 사용자가 둘 다 넣기로 정했다.

- **A.** "고른 것 = 검정 채움" 규칙이 상태·등급 표시로 번졌다. 내 작업 화면의 상태 선택 "진행 중"이 검정 채움이라 화면에서 가장 무거운 요소가 됐다. 고객 표에서는 VIP 등급이 검정 칩이었고, 행 20개 모두에 "활성" 회색 칩이 붙었다.
- **B.** 사진 없는 자리를 콘텐츠 그림으로 채우는 범위가 음식에 맞춰져 있었다. 커뮤니티 화면의 고양이 칸(`art--pet`)은 회색 덩어리로 읽혔다. 사용자는 초안 다섯 가지를 보고 "적으면 회색 칸 + 선 아이콘, 많으면 행 목록"을 골랐다.

## 2. 작업내용

### A. 검정 채움은 주 행동·고른 것·작은 표식에만

**규칙**(같은 문장으로 넣음)

- 강조색(기본 거의 검정)으로 채우는 것은 세 가지뿐이다.
  1. 화면의 주 행동 버튼
  2. 사용자가 고른 것(고른 칩·탭·날짜·켜진 스위치)
  3. 순위·개수 같은 작은 표식(사진 위 순위·품절 알약 포함)
- 상태·등급·분류 같은 데이터 값은 채우지 않는다. 글자(굵기)·옅은 회색 칩·윤곽선으로 그린다. 행 안의 상태 선택(select)은 윤곽선 꼴이다.
- 관리 표·긴 목록의 상태는 정상 값을 글자로 둔다. 손봐야 할 예외 값(연체·휴면·실패)만 칩이나 빨강 글자다. 모든 행에 같은 칩을 달지 않는다.
- 사진 위 품절 알약은 ③(사진 위 표식)으로 두었다. 0.25에서 승인된 꼴이고, 사진 위에서는 채워야 읽힌다.

**넣은 곳**

- `SKILL.md` 절차 4: 한 줄. 상태 색 점 줄과 합쳐서 바탕 부품 밑이 아니라 절차 4 바로 아래 단계로 올렸다. 어느 화면에나 걸리기 때문이다.
- 같은 규칙을 넣은 문서
  - `defaults.md` 4절: 새 항목 "채움은 주 행동·고른 것·작은 표식에만"
  - `defaults.md`의 고칠 곳: 덜어내기 1절, 배지 행, 손봐야 할 항목 행, 상태 행, 상태 색 값 행
  - `checklist.md`: 새 확인 줄 하나, 손봐야 할 항목 줄, 취향 경고 목록에 `filled-status`
  - `tone.md` 6절(새 항목)·9절
  - `screen-conventions.md`: 공통 표의 "상태", 목록·피드 세부, 대시보드 표의 상태·등급 열, 랜딩 제품 화면 속 상태
  - `detail.md` 4절
  - `screen-kit/PATTERN.md`: 앱 꼴 목록, 상태 칩·상태 표시 행, 주의사항
  - `markup.md`
  - CSS 주석: `screen-kit-app.css`의 `.kit-state`, `screen-kit-dashboard.css`의 `.kit-status`
  - `layout-principles/PATTERN.md` 목록 행
- **"상태는 칩"류 문장을 전수 확인해 고친 목록**
  - "채운 작은 칩"이라 적어 강조색 채움으로 읽힐 수 있던 곳을 "옅은 회색 작은 칩"으로 바꿨다. `screen-kit-app.css` 머리 주석·316줄, `ScreenKitApp.tsx`의 `StateChip`, `screen-conventions.md` 공통 표, `detail.md` 4절·7절, `tone.md` 6절·9절 체크, `checklist.md` 16줄, `layout-audit/PATTERN.md`의 `status-dot` 고칠 방법, `auditLayout.ts`의 `status-dot` fix 문구, `markup.md` 막대 줄 아래 문장
  - 행이 많은 곳에서 "모든 행에 칩"으로 읽힐 수 있던 곳에 "관리 표·긴 목록은 예외 값에만" 단서를 더했다. `defaults.md` 상태 행·상태 색 값, `checklist.md` 11줄, `screen-kit/PATTERN.md`의 `.kit-state`·`.kit-status` 행, `markup.md` 표 설명
  - 그대로 둔 곳이 셋 있다. 셋 다 "고른 것"이라 규칙에 맞는다.
    - 주문 내역의 "상태 칩 줄(고른 것 검정 채움)": 거르개 칩 줄이다.
    - `SKILL.md` 요청 범위 표의 "요청한 상태를 상태 칩으로"
    - 데모 주문 내역·대시보드: 회색 칩과 예외만 칩
  - 랜딩 절의 "강조색은 … 제품 화면 속 상태 칩에 쓴다"를 "제품 화면 속 고른 항목에(상태 값도 강조색으로 채우지 않는다)"로 바꿨다.

**검사 규칙 `filled-status`**(32 → 33, warn·취향, TDD 테스트 11개)

- 어디서 잡는가
  - 선택자 마지막 요소의 클래스 낱말이 status·state·grade·tier·level·vip·membership 중 하나이거나 `select`일 때 본다.
  - 같은 규칙의 배경이 거의 검정(OKLCH 밝기 0.4 미만·채도 0.05 미만)이거나 강조색 변수여야 한다. 파일 안의 변수 정의를 따라간다.
  - 글자가 흰색이거나 강조색 위 글자 변수여야 한다.
- 무엇을 빼는가
  - 고른 것(`aria-pressed`·`aria-selected`·`aria-current`·`:checked`·`.is-active`·`.selected`)
  - `::before`·`::after`
  - 버튼의 누름 상태(낱말 btn·button·cta·action·press·submit)
  - 면 변수(`--surface`·`--bg` 등)로 칠한 어두운 테마, `[data-theme=dark]`·`.dark` 선택자
  - Tailwind 클래스는 보지 않는다.
- 보존 묶음 13개(실행 42개) 전후

| | 고치기 전 검사기 | 고친 뒤 |
|---|---|---|
| `filled-status` | 0 | 2 — `breadth-v0260` 내 작업 `index.html:160`(`.status.s-doing`)·고객 관리 `index.html:128`(`.chip--vip`) |
| warn 전체 | 105 | 107 — 다른 규칙의 수는 그대로 |

- 데모 `demo/src`를 처음 돌렸을 때 오탐 2건이 나왔다.
  - 프레스 피드백 데모의 `.press-state-fill`: 버튼의 누름 상태다.
  - 데모 셸 어두운 테마의 `.controls select`: 면이 `--surface`라 원래 어둡다.
- 두 꼴을 테스트로 먼저 적고 뺐다. 지금 `skills/suta`·`demo/src` warn 0이다.

### B. 사진 없는 상품·메뉴 칸

**후보 다섯과 고른 이유**(초안 `base5/` — `cell-options.jpg`·`cell-one-missing.jpg`·`cell-mostly-missing.jpg`·`cell-all-missing.jpg`·`cell-detail.jpg`)

| 후보 | 꼴 | 판단 |
|---|---|---|
| A | 색 바탕 접시 + 그림 아이콘(지금까지의 규칙) | 사진 옆에서 스티커처럼 튄다. 문구점 상품은 병·텀블러로 그려져 거짓을 말한다 |
| **B** | 옅은 회색 칸 + 선 아이콘 | **고름 — 사진 없는 항목이 적을 때.** 분류 줄의 사진 없는 칸과 같은 말투라 자리 표시로 읽히고 튀지 않는다 |
| C | 옅은 회색 칸 + 이름 조판 22/800 | 바로 아래 이름과 같은 말이 두 번 나온다. 상세 머리에서는 34/800 이름이 제목과 겹친다 |
| D | 사진 있는 것만 격자 + 나머지 행 | 순위·정렬 순서가 깨진다(1위 장조림이 2·3위 아래로 내려간다) |
| **E** | 행 목록 — 오른쪽 썸네일 96, 사진이 없으면 자리 없음 | **고름 — 사진 없는 항목이 많을 때.** 순서를 지키고, 사진이 있는 행만 썸네일이다 |

- 상세(`cell-detail.jpg`)는 D·E의 "사진 머리 없음"을 골랐다. B의 회색 머리 + 아이콘 56은 비어 보였다.

**규칙**

1. 사진 없는 항목이 4개 중 1개 이하(8개면 2개 이하)인 경우
   - 사진 격자를 그대로 둔다.
   - 빈 칸만 옅은 회색 칸 + 선 아이콘으로 채운다. 아이콘은 뜻이 가장 가까운 것을 고르고, 없으면 음식 `utensils`·물건 `package`다.
2. 그보다 많은 경우
   - 목록 전체를 행 목록으로 바꾼다. 글자 열 + 오른쪽 썸네일 96이다.
   - 사진이 없는 행은 썸네일 자리를 두지 않는다.
   - 순위 칩은 이름 앞에 두고, 순서는 그대로다.
3. 사진이 하나도 없으면 썸네일 없는 행 목록이다.
4. 상세에 사진이 없으면 사진 머리를 두지 않고, 상단 바 아래에 바로 이름을 둔다.
5. 다른 항목의 사진을 빌리지 않는다. 사진 자리를 그림으로 지어 채우지 않는다.

**부품**

- `productList.ts`(새 코어, 의존성 0)
  - `listKind({ total, withPhoto })` → `'grid' | 'rows'`. 사진 없는 항목이 전체의 1/4 이하면 grid다.
  - 빈 목록은 grid다. 수는 0 이상 정수로 내림한다.
  - `listKindOf({ items, hasPhoto })`도 함께 둔다.
  - 테스트 6개(TDD, 함수를 쓰기 전에 실패를 확인했다)
- `ScreenKit.tsx`
  - `PhotoFrame`은 이제 사진만 그린다. `src`가 필수가 됐고, `art`·`children` 옵션과 `ArtScene`·`ArtTone` 타입은 없앴다.
  - 새 `NoPhoto({ icon })`는 `kit-frame kit-cell-none`이다(`aria-hidden`).
  - `ProductCell`에 `layout="rows"`를 더했다.
    - 글자 열 `.kit-cell-text`가 먼저 오고, 사진은 그 뒤의 썸네일이다.
    - 사진이 없는 행은 `media`를 비운다.
    - 순위 칩은 이름 앞에 둔다.
    - 사진이 없는 행의 품절은 꼬리표 줄 맨 앞의 `data-tone="strong"` 꼬리표다. A 규칙대로 채우지 않는다.
    - 사진이 없는 행의 담기 버튼은 행 끝에 둔다.
- 행 목록을 기존 `.kit-item`과 합치지 않고 따로 둔 이유
  - `.kit-item`(앱 파일)은 주문 카드 안의 한 줄이다. 썸네일 56이 왼쪽에 오고 값이 오른쪽에 온다.
  - 행 목록은 상품 격자의 다른 꼴이다. 같은 `li.kit-cell` 마크업과 같은 칸 부품(순위·품절·꼬리표·담기)을 쓴다.
  - `.kit-rows`라는 이름은 이미 설정 파일에 있어 `.kit-list`로 했다(`.kit-list-head` 바로 아래에 오는 목록이다).
- CSS는 홈·목록 실행이 여는 `screen-kit-list.css` 한 곳에 뒀다(`.kit-cell-none`·`.kit-list`·`.kit-cell-text`). 다른 파일에 없음을 테스트로 고정했다.
  - 공개 변수: `--kit-cell-none-color`(#9e9e9e — 장식 아이콘), `--kit-cell-none-icon`(40), `--kit-list-thumb`(96)
  - 굵은 꼬리표(`.kit-tag[data-tone='strong']`)는 `.kit-tag`와 함께 `screen-kit.css`에 둔다.
- `screen-kit-detail.css`
  - 머리 주석에 "사진이 없으면 `.kit-hero` 없이 `.kit-topbar` 아래 `.kit-info`"를 적었다.
  - `.kit-topbar + .kit-info`는 위 여백을 4로 둔다. 상단 바 아래 52에서 이름이 56에 선다.

**그림을 남긴 자리와 뺀 자리**

- 뺀 자리
  - 상품·메뉴 사진 자리: 격자 칸·행 썸네일·상세 머리·장바구니·주문 줄
  - 배달 가게 카드 사진
  - 피드·글 목록 썸네일
  - 쇼핑 알림의 상품 사진(이제 회색 원 + `package`)
- 가게 카드를 뺀 이유: 3장 묶음이 곧 "가게의 메뉴 셋"이다. 그래서 메뉴 사진 자리와 같다고 판단했다.
- 남긴 자리
  - 빈 상태, 배너·혜택
  - 시작 안내(강조색 한 벌로 그린 장면)
  - 지출·계좌 분류·알림 종류 같은 아이콘 자리
  - 실제 로고가 없는 로고 자리(`art--mark`)
- 범위를 정하지 않고 그대로 둔 자리. 화면 관례 "콘텐츠 그림" 절에 목록으로 적었다.
  - 프로필 사진 `art--person`
  - 사진 SNS 프로필의 게시물 격자·하이라이트
  - 객실·별실 고르기 썸네일 `art--room`(데모 예약 폼 포함)
  - 채팅방 사진 메시지
- `content-art.css` CSS(장면 14종·표시 2종)는 지우지 않았다. 머리 주석과 `dish` 주석·예시를 "쓰지 않는 자리"로 바꿨다.

**문서**(같은 말로 한꺼번에)

- `SKILL.md` 절차 4의 사진 줄을 바꿨다.
- 그 밖에 고친 곳
  - `content-art.css`: 머리 주석, `dish` 주석
  - `screen-kit.css`: `.kit-frame` 주석
  - `screen-kit-list.css`: 머리 주석, 사진 없는 칸·행 목록 절(마크업 포함)
  - `screen-kit-detail.css`: 머리
  - `screen-kit/PATTERN.md`: 비교 표, 홈 꼴, 파일 표(`productList.ts` 행), 의존 파일, React·HTML 사용 예시, 사진 틀 행, 상태와 경계 표, 관련 패턴, 새 절 "사진 없는 상품·메뉴 칸"
  - `markup.md`
  - `screen-conventions.md`
    - "콘텐츠 그림" 절: "사진 자리를 비워 두지 않는다"·"장면은 내용과 맞춘다"를 "사진 없는 상품·메뉴 칸"·"그림이 남는 자리"로 바꿈. 그림 아이콘의 "큰 칸에만" 줄도 고침
    - 홈(가게 카드), 목록·피드, 격자, 상세, 알림, 커머스 상품 목록
  - `defaults.md`: 2절, 3절, 4절(새 항목), 레이아웃 표 사진 행, 배지 행, 아이콘 행, 이미지 비율 값
  - `checklist.md`: 13줄, 아이콘 자리 줄, 배달 줄
  - `tone.md`: 1절, 5절 표, 7절
  - `detail.md`: 1절 사진 자리, 7절 표 두 행
  - `layout-principles/PATTERN.md`: 파일 표 두 행, 홈 행
  - `illustrations.ts`: 머리 주석
  - `layout-audit/PATTERN.md`: 콘텐츠 그림 문장
  - `guide.md`·`guide.en.md`: screen-kit·layout-audit 행
- grep 전수 확인("콘텐츠 그림"·"사진이 없으면"·"사진 대역"·"art--") 뒤에도 남은 곳
  - 범위를 정하지 않은 자리(프로필·채팅·객실)
  - 은행 로고 `art--mark`
  - 배너 무늬 `art--shapes`
  - 검사기가 `.art`를 세지 않는다는 문장

**`SKILL.md`** — 본문 28,992 → 28,978바이트(validator 기준). 추가 분을 내기 위해 덜어낸 것은 넷이다.

- "늘 지키는 선"의 무한 스크롤 행: `infinite-scroll` 패턴 문서에 있다.
- 넘침 표의 "짧은 영어 더미로만 확인한다" 행: "끝내기 전에"의 320·390·가장 긴 값 확인과 같다.
- 검사가 돌려주는 목록의 "열 없는 화면 높이 grid": `grid-blowout` error가 고칠 방법과 함께 알린다.
- 한계 절의 문구 검사 설명을 한 줄로 줄였다.

description은 그대로다.

**데모**

- `#/screen-kit` 홈: 김치만두·유자차의 콘텐츠 그림을 뺐다. 보이는 목록마다 `listKindOf`로 꼴을 정한다.
  - 전체: 9개 중 2개가 사진이 없어 격자 그대로다. 두 칸은 회색 칸 + `utensils`·`coffee` 40이다.
  - 만두: 2개 중 1개가 사진이 없어 행 목록이다. 손만두는 썸네일 96, 김치만두는 썸네일 없음이다.
  - 음료: 1개 중 1개가 사진이 없어 썸네일 없는 행 목록이다.
  - 영어의 "1 dishes"를 "1 dish"로 고쳤다.
- `#/layout-principles` ⑩
  - 분류 바로가기를 그림 아이콘에서 그 분류의 둥근 사진으로 바꿨다. 카페만 회색 원 + `coffee`다. 0.26 사진 분류 줄과 맞췄다.
  - 글 목록 썸네일은 글에 붙은 실제 사진(들깨 칼국수·콩국수·반죽 써는 사진)만 쓴다. 사진이 없는 글(비빔국수 질문·고양이 이름)은 자리가 없다.
  - 고양이·창가·포장 용기 그림 칸을 없앴다. 글 둘(콩국수·반죽)은 실제 사진이 있는 글로 바꿨다. 한국어·영어 두 벌이다.
- `demo/src/demos/index.ts` screen-kit 사용 예시: 4개 중 1개 사진 없음 → 격자 + `NoPhoto`, `listKindOf` 사용

**확인**

![AS-IS · TO-BE](assets/2026-12-01-no-photo-cells.jpg)

- 그림 구성
  - 윗줄 AS-IS는 고치기 전 데모(`git archive HEAD`를 풀어 띄움), 아랫줄 TO-BE는 고친 뒤다.
  - 왼쪽부터 홈 전체(휴대폰 틀 전체 높이), 만두 분류, 음료 분류, layout-principles ⑩이다. 모두 한국어다.
- 승인된 초안과 나란히 봤다.
  - 회색 칸 + 선 아이콘: `best-grid.png`와 같다(사진 칸과 같은 5:4·모서리 12, 아이콘 40·선 1.5).
  - 행 목록: `best.png`와 같다(순위 칩 20 이름 앞, 이름 16/600, 가격 17/800, 썸네일 96, 행 사이 1px 선, 위아래 16).
  - 상세: `cell-detail.jpg`의 D·E와 같다(검증용 정적 페이지 — 상단 바 아래 52에서 이름 56).
- 브라우저: Playwright Chromium, 한국어·영어, 창 320·390·768·1280, 홈의 전체·만두·음료와 ⑩
  - 가로 넘침 0, 잘린 이름·가격·꼬리표 0, 칸이 틀 밖으로 나간 것 0
  - 행 목록 썸네일 96×96, 사진 없는 칸 아이콘 40
  - 순위 칩이 이름 앞
  - 머리 줄 찜·장바구니 중심 높이가 모든 폭에서 같다.
  - ⑩의 `.art` 0개, 썸네일 3개
  - axe(wcag2a·2aa·21a·21aa·22aa·best-practice): 0. 단 한국어 320의 전체 목록에서 `target-size` 2곳은 고치기 전 데모에서도 같은 2곳이다(`2026-11-30-photo-categories.md` 3절 — 탭 바 아래 걸린 이름 링크).
- 게이트
  - `npm run build`·`lint`·`test`(1,711 통과, 배지 표기 1,590은 검사 스크립트 기준)·`validate` 통과
  - `audit.mjs` `skills/suta`·`demo/src` error 0·warn 0

**동작이 바뀌는 것**

- `PhotoFrame`의 `src`가 필수다. `art`·`children` 옵션과 `ArtScene`·`ArtTone` 타입이 없어져, 쓰던 코드는 타입 오류가 난다. 격자의 사진 없는 칸은 `NoPhoto`로 바꾼다.
- 사진 없는 상품·메뉴가 목록의 4개 중 1개를 넘는 요청에서는 격자 대신 행 목록이 나온다. 사진이 하나도 없는 요청(지난 시험의 국수집 홈처럼)은 이제 썸네일 없는 행 목록이다. 전에는 콘텐츠 그림 격자였다.
- 레이아웃 검사가 상태·등급 값의 검정 채움에 warn(취향)을 낸다.
- `SKILL.md`에서 무한 스크롤 행과 "짧은 영어 더미" 행이 빠졌다.

## 3. 주의사항

- 모델 실행으로 재지 않았다. 모델이 사진 없는 메뉴에서 `listKind`·`NoPhoto`·`.kit-list`를 옮겨 쓰는지, 상태 선택을 윤곽선으로 그리는지는 다음 시험에서 본다.
- **사진이 없는 행의 품절 꼬리표 색을 초안과 다르게 했다.** 초안 E는 검정 "품절" 꼬리표였다. A 규칙(상태 값은 채우지 않는다)과 맞추려고 회색 꼬리표 + 주 글자색 700으로 했다. 초안대로 검정을 원하면 `.kit-tag[data-tone='strong']` 한 곳만 바꾸면 된다.
- 배달 가게 카드도 사진 대역을 뺐다. 받은 사진이 없는 배달 홈은 가게 카드가 글자 행이 된다. 0.15 판정이 "작은 썸네일의 밋밋한 텍스트 목록"으로 졌던 꼴에 가까워질 수 있다.
- `filled-status`는 이름과 값이 함께 있을 때만 잡는다.
  - 상태를 `.chip--hot`처럼 이름 없는 클래스로 채우면 놓친다.
  - Tailwind(`bg-black text-white`), 인라인 style도 놓친다.
  - 낱말 목록(status·state·grade·tier·level·vip·membership) 밖의 등급 이름(gold·premium)도 놓친다.
  - 반대로 "level"을 다른 뜻으로 쓰는 클래스(레벨 표시가 고른 것인 경우)는 오탐이 날 수 있다. 무시 주석으로 넘긴다.
- 사진 없는 칸의 아이콘 색 `#9e9e9e`는 글자 토큰 밖이다. 장식(`aria-hidden`)이라 대비 기준 밖으로 두었다.
- 1/4 문턱은 초안 비교에서 정한 판단값이다. 5개 중 1개(20%)는 격자, 3개 중 1개(33%)는 행 목록이다.
- 상세의 사진 없는 꼴은 데모 페이지가 없다. 정적 페이지로만 확인했다.
- 데모 홈 휴대폰 틀은 기본이 760 높이라, 그대로면 회색 칸이 첫 화면 밖에 있다. 비교 이미지는 틀 높이를 풀어 찍었다.
