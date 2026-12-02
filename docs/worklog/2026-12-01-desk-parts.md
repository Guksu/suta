# 격자·행 목록의 판정 단위와 데스크톱 업무 도구 부품 (0.28.0)

| 항목 | 내용 |
|------|------|
| 날짜 | 2026-12-01 |
| 작성 | Claude Code |
| 관련 경로 | `skills/suta/patterns/screen-kit/assets/screen-kit-desk.css`(새 파일)·`ScreenKitDesk.tsx`(새 파일)·`deskList.ts`(새 파일)·`deadline.ts`(새 파일)·`productList.ts`·`screen-kit.css`·`screen-kit-app.css`·`screen-kit-dashboard.css`·`screen-kit-list.css`·`ScreenKit.tsx`, `skills/suta/patterns/screen-kit/PATTERN.md`·`references/markup.md`, `skills/suta/SKILL.md`, `skills/suta/references/defaults.md`·`checklist.md`·`detail.md`·`design.md`, `skills/suta/patterns/layout-principles/references/screen-conventions.md`·`tone.md`·`PATTERN.md`·`assets/icons.ts`·`assets/content-art.css`, `demo/src/demos/screen-kit/CustomersScreen.tsx`·`TasksScreen.tsx`·`JobsScreen.tsx`(새 파일)·`HomeScreen.tsx`·`ScreenKitDemo.tsx`·`screen-kit-demo.css`, `demo/src/demos/index.ts`, `demo/src/tests/deskList.test.ts`·`deadline.test.ts`·`screenKitDesk.test.tsx`(새 파일)·`productList.test.ts`, `evals/selection/screen-kit.json`, 매니페스트 3개, README 2벌, `docs/guide.md`·`guide.en.md`, `docs/worklog/assets/2026-12-01-desk-parts.jpg`·`2026-12-01-desk-parts-390.jpg` |

## 1. 개요

두 가지를 했다.

- **1부.** 0.27.0의 `listKind`는 보이는 목록마다 다시 판정했다. 그래서 같은 화면에서 분류를 바꾸면 격자와 행 목록이 오갔다(데모 홈: "전체"는 격자, "만두"는 행 목록). 사용자 결정대로 판정을 가게(목록) 전체 항목으로 한 번만 하고, 분류·정렬·검색으로 거른 뒤에도 그 꼴을 유지한다.
- **2부.** 커머스 밖 진단(`2026-12-01-breadth-diagnosis.md`)의 약점 1번이었다. 관리 표·작업 목록·공고 목록에 맞는 부품이 없어 suta 0.26은 8번 중 0번 부품을 썼다. 실제 제품 12곳을 재서 그린 초안(`admin1/`)을 사용자가 승인했다. 그 초안을 사용자 결정대로 고쳐 `screen-kit`의 데스크톱 업무 도구 부품으로 넣었다.

## 2. 작업내용

### 1부 — 격자·행 목록의 판정 단위

- `productList.ts` 머리 주석과 `listKindOf`의 설명을 바꿨다. 이제 "가게 전체 항목으로 한 번, 거른 뒤에도 그 꼴"이다. 함수는 그대로이고 바뀐 것은 부르는 쪽이다.
- 테스트 1개를 더했다(`productList.test.ts`). 데모 메뉴 9개를 전체로 재면 격자다. 같은 데이터를 만두·음료로 거르면 행 목록이 나온다. 그래서 거른 목록으로 재지 않는다는 것을 적었다.
- 데모 홈: `LIST_KIND`를 모듈에서 한 번 잰다. "만두"(2개 중 1개 사진 없음)·"음료"(1개 중 1개)를 골라도 격자에 회색 칸이 남는다. Playwright로 확인했다(전체 격자 9칸 중 회색 2, 만두 격자 2칸 중 회색 1, 음료 격자 1칸 중 회색 1).
- 같은 문장을 grep으로 전수 확인해 고쳤다("보이는 목록마다"·"한 목록에서"·"목록의 4개 중 1개")
  - `screen-kit/PATTERN.md`: 홈 꼴, 파일 표, 사용 예시(`allItems`로), "사진 없는 상품·메뉴 칸", 상태와 경계
  - `markup.md`, `screen-kit-list.css`·`screen-kit.css`·`ScreenKit.tsx`의 주석
  - `screen-conventions.md`: 콘텐츠 그림, 사진 없는 칸, 커머스 상품 목록
  - `defaults.md`, `checklist.md`, `detail.md`, `tone.md`, `content-art.css`, `SKILL.md`, `demo/src/demos/index.ts` 사용 예시, `docs/guide.md`·`guide.en.md`
- 데모 셸의 설명 문단에 0.27 이전 문장("사진이 없는 메뉴는 … 콘텐츠 그림입니다")이 남아 있었다. 함께 고쳤다.
- 그대로 둔 것은 사진 없는 행의 굵은 회색 "품절" 꼬리표, 배달 가게 카드의 그림 제거, 프로필·게시물 격자·객실·채팅 사진의 그림 대역이다(사용자 결정).

### 2부 — 데스크톱 업무 도구 부품

**실측 12곳 요약**(초안 `admin1/reference.jpg` — 로그인 없이 공개 화면만)

| 곳 | 본 값 |
|---|---|
| GitHub 이슈 | 두 줄 행 65, 제목 16/500, 메타 12, 아바타 20, 옆 메뉴 256, 버튼 32 |
| shadcn/ui 작업 표 | 행 49, 머리 40, 칸 14/400, 체크 16(누르는 칸도 16), 상태는 선 아이콘 + 글자, 완전 무채색 |
| Primer DataTable | 행 37, 머리 38(12/600), 칸 12, 선 1px |
| Ant Design Table | 행 55, 머리 55, 칸 14, 체크 16, 고른 행은 옅은 면 |
| Carbon DataTable | 일괄 처리 막대 48이 열 머리 자리를 덮는다, "N items selected", 상태는 글자 |
| Sentry 이슈 | 행 안 선택 약 28(윤곽선 알약), 우선순위는 신호 막대 아이콘 |
| GitLab 작업 | 행 86, 꼬리표마다 다른 색(많아지면 읽기 어렵다) |
| 점핏·원티드·LinkedIn | 공고 목록의 닻은 회사 사진·로고 — 받은 이미지가 없으면 쓸 수 없다 |
| Supabase·Vercel | 표 밀도 참고(머리 38~40, 칸 12~14) |

- 모아 보면 행 37~86, 머리 38~40(55), 칸 글자 12~14, 체크 보이는 16, 데스크톱 버튼 32~36, 행 안 선택 약 28이다. 무채색 제품(shadcn 작업 표·Primer·GitHub 이슈)은 색이 아니라 밀도·정렬·글자 위계로 제품처럼 보였다.

**사용자 결정(초안에서 바꿔 반영)**

- 강조색 기본은 거의 검정 그대로다.
- 채용 목록의 닻은 마감 칸이다. 행 왼쪽 64 회색 칸에 D-day와 날짜를 두고, 3일 이하는 빨강이다. 이것을 "로고·사진이 없는 목록 행의 닻은 그 행의 실제 값"으로 일반화했다.
- 내 작업의 우선순위는 글자만이다. 신호 막대 아이콘을 뺐고 "긴급"만 굵다. 글자 앞에 작은 표식을 두지 않는다.
- 고객 표의 이름 첫 글자 원을 뺐다. 이름(14/600) + 회사(12/500) 두 줄이다. 모바일 두 줄 행과 옆 패널의 신원 줄에서도 뺐다.
- 일괄 처리는 표 머리 줄이 같은 자리에서 "N명 선택 · 행동" 줄로 바뀌는 꼴이다.
- 옆 패널은 표 위를 덮는다(폭 400, 스크림 없음).
- 함께하는 사람은 이름 글자로 쓴다. 상태 선택은 모든 상태가 같은 윤곽선 28이다. 빨강은 화면마다 한 종류의 자리다.
- 데스크톱 밀도 값은 데스크톱 전용 파일에만 둔다.

**부품**(`screen-kit-desk.css`, 클래스 `kit-desk-*`)

- 밀도 `.kit-desk`(화면 틀에)
  - 버튼 36·작은 버튼 28·글자 14, 탭 40/14·고른 탭 700, 칩 32, 검색칸 36 흰 윤곽선
  - `--kit-inline` 0
- 앱 바깥 틀
  - 1024 이상: 옆 메뉴 240 + 본문
  - 1024 미만: 위 막대 52 + 메뉴 버튼이 옆 메뉴를 본문 위에 연다(Esc·바깥 누름으로 닫힘)
- 쪽 머리(제목 24/800 + 개수 + 행동), 상태 탭 줄(개수), 도구 줄(검색·거르기·정렬)
- 데이터 표(`.kit-table.kit-desk-table`)
  - 체크 칸, 두 줄 이름(이름 버튼이 행을 덮어 패널을 연다), 정렬 머리, 고정 열 폭(`col --kit-desk-col`), 행 메뉴 칸
  - 고른 행·열린 행은 옅은 회색이다.
- 일괄 처리 줄 `tr.kit-desk-bulk`, 메뉴(행 메뉴·상태 선택·거르기 공용), 행 안 상태 선택 `.kit-desk-select`
- 옆 패널 `.kit-desk-panel`(안쪽 sticky, `data-fixed` 선택). 짧은 줄 목록·메모·이름-값을 담는다.
- 작업 묶음·작업 행
  - 1024 이상: 열 칸 격자
  - 1024 미만: 두 줄
- 완료 원, 거르기 옆 칸(조건마다 개수·접기), 정렬 고르기(글자 라디오 ↔ 네이티브 선택)
- 값 칸이 닻인 목록 행(`.kit-desk-anchor`), 쪽 넘김(범위 글자·번호·"더 보기")
- 600 미만 고르기 모드와 아래 행동 줄

**코어**(TDD — 테스트를 먼저 쓰고 실패를 확인했다)

- `deskList.ts`
  - 고르기: `toggleId`·`pageCheckState`·`togglePage` — 머리 체크는 지금 쪽만 본다.
  - 정렬: `nextSort`·`ariaSortOf`
  - 쪽: `pageRange` — 범위를 맞추고, 거르기로 줄면 마지막 쪽으로 간다. `pagerItems` — 1 2 3 … 21, 생략이 한 쪽만 가리면 그 번호를 보인다.
  - 조건: `toggleFilter`·`chosenFilters`·`matchesFilters`·`countOptions` — 같은 묶음의 조건을 빼고 센다.
  - 메뉴 키: `menuKeyAction` — 위아래·Home·End·Enter·숫자 1~N·Esc·Tab
  - 테스트 22개
- `deadline.ts`
  - `daysBetween` — 날짜 부분만 UTC로 센다.
  - `deadlineOf` — D-day, 3일 이하 임박, 상시, 지남
  - `overdueDays`
  - `dueGroup` — 밀림·오늘·이번 주(월~일)·나중
  - 테스트 10개

**React 래퍼**(`ScreenKitDesk.tsx`)

- `DeskShell`·`DeskHead`·`DeskCheck`(indeterminate)
- `DeskTableHead`: 머리 체크는 두 줄에서 같은 요소다. "선택 해제" 뒤에는 포커스를 머리 체크로 옮긴다.
- `SortHeader`, `ChoiceMenu`, `StatusSelect`, `RowMenu`
- `DeskPanel`
  - `role="dialog"` + `aria-modal="false"` + `aria-labelledby`
  - 열면 본문으로 포커스, Esc·닫기로 닫으면 연 요소(`returnFocus`)로 돌아간다.
  - 이전·다음 버튼을 둔다.
- `Pager`, `FilterRail`, `ChosenChips`, `SortChoice`, `DeadlineAnchor`, `TaskGroup`, `DoneCheck`
- 메뉴는 `dropdown-menu`·`select`를 가져오지 않는다. 필요한 최소만 넣었다 — 위아래·숫자 키·Esc·바깥 누름·포커스 되돌리기, 아래·왼쪽 자리 재기.
- 컴포넌트·CSS 테스트 28개

**기존 부품과 합친 것·나눈 것**

- 합친 것: 새로 만들지 않고 크기 변수만 더했다.
  - 바탕 파일: `.kit-tab`(`--kit-tab-height`·`--kit-tab-size`·`--kit-tab-current-weight`), `.kit-button`(`--kit-button-size`·`--kit-button-padding`·`--kit-button-small-size`·`--kit-button-small-padding`)
  - 앱 파일: `.kit-chip`(`--kit-chip-height`·`--kit-chip-padding`), `.kit-search`(`--kit-search-bg`·`--kit-search-line`·`--kit-search-padding`)
  - 대시보드 파일: `.kit-metrics`·`.kit-metric`(`--kit-metrics-columns`·`--kit-metric-padding`·`--kit-metric-label-size`·`--kit-metric-value-size`·`--kit-metric-last-span`)
  - 기본값은 모두 전과 같다. 모바일 앱 값은 그대로다.
- 데이터 표는 대시보드 파일의 `.kit-table`을 그대로 쓴다.
  - 600 미만의 두 줄 행 규칙도 그 파일 한 곳에 있다. 검사 규칙 `table-squeeze`가 보는 컨테이너 쿼리 안의 `display` 변경이다.
  - 데스크 파일은 600 이상의 밀도와 체크·메뉴 칸, 600 미만의 정상 상태·메뉴 숨김만 더한다.
- `.kit-status`에 `data-attention="quiet"`(회색 칩 + 보조색, 휴면)를 더했다. 빨강은 행동이 필요한 예외에만 남긴다.
- 바탕 파일에 `.kit-tab-count`(탭 옆 개수)를 더했다. 탭의 일부라 바탕에 둔다.
- 나눈 것
  - 데스크 체크 상자(`.kit-desk-check`, 칸 하나짜리 조작, 16/32)를 상세의 체크 행(`.kit-check`, 행 전체 라벨 22)과 따로 뒀다.
  - 아이콘 버튼 32(`.kit-desk-icon`)를 화면 머리의 44(`.kit-icon-button`)와 따로 뒀다.
- 테스트로 고정: 데스크 파일이 `.kit-table`·`.kit-chip`·`.kit-tab`·`.kit-button`·`.kit-metric`·`.kit-search`·`.kit-tag`·`.kit-status`로 시작하는 규칙을 다시 정의하지 않는다.

**문서**(같은 말로 한꺼번에)

- `SKILL.md` 절차 4
  - 화면별 파일: "데스크톱 업무 도구는 `-app.css`·`-dashboard.css`에 `-desk.css`·`deskList.ts`·`deadline.ts`"
  - 채움 줄: "이름 첫 글자 원·지어낸 로고 칸 같은 정보 없는 꾸밈 칸도 두지 않는다 — 행의 닻은 실제 값"
  - 사진 줄: "가게 전체 항목에서"
  - 읽을 문서 표에 "관리 표·작업 목록"
- 덜어낸 것
  - 검사 구분의 규칙 이름 나열 11개 → 4개 + "등"
  - 넘침·크기 표의 "지표 칸 금액 잘림" 행. `checklist.md` 대시보드 절과 화면 관례에 같은 내용이 있다.
- 본문 28,977 → **28,893바이트**. description은 그대로다(트리거 평가 통과).
- `screen-kit/PATTERN.md`
  - description(296자), 데스크 꼴 소개, 기술 선택, 파일 표 4행, 화면별 파일 문단
  - 새 표 "데스크톱 업무 도구", 누르는 영역 근거, 표와의 관계
  - 사용 예시 3개, 상태와 경계 8행, 커스터마이즈, 함께 쓰는 패턴, 주의사항 4줄
- `markup.md`: 새 절 "데스크톱 업무 도구"(바깥 틀·표·일괄 처리·옆 패널·고르기 모드·작업 행·메뉴·거르기 옆 칸·공고 행)
- `screen-conventions.md`
  - 새 절 "관리 표·작업 목록(데스크톱 업무 도구)"
  - 목록·피드에 행의 닻, 필터·정렬에 데스크톱 거르기 옆 칸
  - 대시보드: 왼쪽 메뉴 현재 항목을 회색 면 + 700으로 바꾸고, 새 절을 가리킨다.
- 화면 유형 24 → 25종: `layout-principles/PATTERN.md`(description 300자), `design.md`, README 2벌, guide 2벌
- `defaults.md` 5절에 "데스크톱 업무 도구 밀도"·"관리 표의 표시" 두 행, `checklist.md`에 새 절
- 선 아이콘 72 → 78: users·download·bookmark·hash·inbox·arrow-up-down. `tone.md`·`layout-principles/PATTERN.md`를 맞췄다.
- guide 2벌의 screen-kit 행, `demo/src/demos/index.ts` 설명 두 벌, `npm run catalog`

**데모**(`#/screen-kit` 마지막 세 그림, 국수집 테마, 한국어·영어 두 벌)

- 넓은 틀은 업무 도구만 1280까지 넓어진다. 휴대폰 390 틀로 바꿀 수 있다.
- 고객 관리 — 성수 국수집 관리자의 단체 주문 고객 30명(웨딩홀 잔치국수·학교·회사)
  - 탭 개수·"30명 중 1–12"·패널의 평균 주문을 같은 데이터에서 센다.
  - 휴면은 회색 칩, 탈퇴 요청만 빨강이다.
- 내 작업 — 본사의 망원점 오픈·여름 메뉴·직원 교육 작업 12개. 묶음과 "N일 지남"은 오늘(11월 30일)에서 계산한다.
- 채용 공고 — 지점·본사 공고 14개
  - 조건 옆 개수는 `countOptions`다.
  - 기본으로 성동구·마포구를 골라 둔다(10개, 2쪽).

**선택 평가** — `evals/selection/screen-kit.json`

- should 4개를 더했다: 관리자 고객 표·내 작업·채용 공고·admin data table.
- shouldNot 1개를 더했다: 드롭다운 메뉴 하나.
- 새 요청 3개가 실패하는 것을 먼저 확인했다. 그 뒤 description을 고쳐 25/25, 전체 501/501이다.

**확인**

![AS-IS · TO-BE](assets/2026-12-01-desk-parts.jpg)

1280×800 첫 화면이다. 윗줄 AS-IS는 커머스 밖 진단의 suta 0.26.0 첫 실행(유일한 실행) 캡처다. 아랫줄 TO-BE는 데모 캡처(한국어)다. 왼쪽부터 고객 관리·내 작업·채용 공고다.

![AS-IS · TO-BE](assets/2026-12-01-desk-parts-390.jpg)

같은 세 화면의 390×844 첫 화면이다.

- 승인된 초안과 나란히 견줬다. 사용자 결정으로 바꾼 곳(우선순위 글자만, 첫 글자 원 없음) 말고 달라진 곳은 아래 3절에 적었다.
- 게이트 3: Playwright Chromium, 틀 폭 320·390·768·1280·1440, 한국어·영어, 세 화면(30가지)
  - 가로 넘침 0, 틀 밖으로 나간 요소 0(가로로 넘기는 탭·칩 줄 안은 뺐다), 잘린 글자 0
  - 24 미만 누르는 칸 0(행을 덮는 이름·제목 링크는 행이 칸이라 뺐다)
  - 같은 줄 버튼의 가운데 높이 차이 1.5px 넘는 곳 0 — 머리 줄·패널 머리·도구 줄·일괄 처리 줄·위 막대
  - axe(wcag2a·2aa·21a·21aa·22aa·best-practice) 0
- 상태별 axe 0: 일괄 처리 줄, 옆 패널(1280·390), 390 고르기 모드, 열린 행 메뉴·상태 메뉴, 390 조건 옆 칸 열림
- 키보드 흐름
  - 행 체크 Space → 일괄 처리 줄 → "선택 해제" Enter → 포커스가 머리 체크로 간다.
  - 정렬 머리 Enter → `aria-sort`가 바뀐다.
  - 행 메뉴 Enter·ArrowDown·Esc → 더 보기 버튼으로 돌아온다.
  - 등급 메뉴 ArrowDown·"2" → VIP 4명
  - 이름 Enter → 패널 본문 포커스 → Esc → 그 이름 버튼으로 돌아온다.
  - 상태 선택 ArrowDown·"3" → 검토 중, 포커스는 선택 버튼으로 돌아온다.
  - 완료 원 Space, 묶음 접기 Enter, 조건 Space, 스크랩 Enter
- 누르는 칸: 체크 32(390에서 44), 완료 원 32(44), 390 아래 행동 줄 버튼 48
- 처음 돌렸을 때 찾아 고친 것
  - 패널 `aside[role=dialog]`가 axe `aria-allowed-role`에 걸렸다 → `div`로 바꿨다.
  - 데모 셸의 `button` 규칙이 새어 들어와 패널 머리 버튼이 어긋났다 → 줄 안 버튼을 `align-self: center`로 못박았다.
  - 390 등급 메뉴가 틀 왼쪽 밖으로 49px 나갔다 → 메뉴가 왼쪽 끝에 맞춘다(`data-align="start"`).
  - 영어 "In progress"가 상태 열(104)을 넘쳤다 → 120으로 넓혔다.
  - 지난 작업의 모바일 줄 "11월 27일3일 지남"이 붙어 보였다 → 날짜를 숨기고 "N일 지남"만 둔다.
  - 패널 최근 주문 날짜가 한 달 밀렸다 → 데모 계산을 고쳤다.
- 게이트
  - `npm run build`·`lint`·`test`(1,772 통과, 배지 1,651은 검사 스크립트 기준)·`validate` 통과
  - `audit.mjs` `skills/suta`·`demo/src` error 0·warn 0
- 게이트 4(모션): 움직이는 것은 접기 꺾쇠의 회전(`transform`, 200ms ease-out 토큰)뿐이다. 동작 줄이기에서 끈다. 메뉴·패널은 나타날 때 움직이지 않는다.

**동작이 바뀌는 것**

- 상품·메뉴 목록의 격자/행 목록 판정을 가게 전체로 한 번 한다. 분류를 바꿔도 꼴이 바뀌지 않는다. 보이는 목록으로 재던 코드는 함수가 그대로라 오류가 나지 않는다. 다만 문서가 가리키는 사용법이 바뀌었다.
- 바탕·앱·대시보드 파일에 공개 변수를 더했다. 기본값은 같아서, 변수를 주지 않은 화면은 그대로다.
- 대시보드 지표 칸의 홀수 마지막 칸 규칙이 `--kit-metric-last-span`을 거친다.
- 선 아이콘 6개를 더했다(72 → 78).
- 화면 관례가 25종이 됐다. 대시보드 절의 왼쪽 메뉴 현재 항목은 이제 회색 면 + 700이다. 받은 브랜드색이 있으면 강조색 면도 된다.
- `SKILL.md`에서 검사 규칙 이름 나열과 "지표 칸 금액 잘림" 행이 빠졌다.

## 3. 주의사항

- **모델 실행으로 재지 않았다.** 커머스 밖 요청에서 모델이 `-desk.css`를 열어 옮기는지는 다음 시험에서 본다. 진입 문서에 파일 이름을 한 줄로 가리켰다.
- **초안과 달라진 곳**(사용자 결정 말고)
  - 탈퇴 요청: 초안은 빨강 글자뿐이었다. 지금은 대시보드 파일의 `.kit-status[data-attention]`을 그대로 써서 회색 칩 + 빨강 700이다. 한 부품 한 곳을 지키려고 그랬다. 초안대로 하려면 그 규칙 하나를 바꾸면 된다.
  - "활성" 글자: 보조색 #525252다(`.kit-status`). 초안은 옅은 글자 #686868이었다.
  - 글자 크기: 공고 제목과 D-day가 18 → 17이다. `font-size-variety`가 토큰 밖 값 둘(13·18)을 잡기 때문이다. 토큰 밖은 13 하나만 남겼다.
  - 모서리: 행 안 상태 선택·작은 버튼 6 → 8, 메뉴 10 → 12. `radius-variety`가 토큰 밖 값과 4종을 함께 잡기 때문이다. 체크 상자 4는 남겼다.
  - 검색칸 글자 14 → 16: iPad도 16 미만 입력칸을 확대한다.
  - 작업 공간 로고 칸(검정 사각 + 첫 글자)을 뺐다. 지어낸 로고 칸 금지와 맞추려고 이름만 둔다.
  - 옆 패널의 이니셜 48을 뺐다. 첫 글자 원 결정을 패널에도 적용했다.
  - 모바일 고객 행의 둘째 줄은 12(대시보드 파일 공용)다. 날짜는 "2026.11.28" 그대로다(초안 13·"11.28 주문").
  - 상태 열 104 → 120: 영어 때문이다.
  - 편집 버튼이 28이다(초안 32).
  - 600~1023 폭의 작업 행은 두 줄이다(초안에 없던 폭).
- **고객 표의 첫 쪽에는 예외 상태가 없다.** 최근 주문순이라 휴면·탈퇴 요청이 2~3쪽에 있다. 비교 이미지의 TO-BE도 첫 상태 그대로라 모든 행이 "활성" 글자다. 휴면 탭을 누르면 보인다. → 아래 덧붙임에서 견본 데이터로 고쳤다(비교 이미지는 0.28.0 당시 그대로).
- 메뉴의 자리 재기(위로·왼쪽 끝)는 열린 뒤 `useEffect`에서 한다. 한 프레임 동안 원래 자리에 보일 수 있다.
- 옆 패널은 바깥 틀의 오른쪽에 `position: absolute` + 안쪽 sticky다. 틀이 창보다 짧거나, 바깥에 스크롤 칸이 따로 있는 앱 셸에서는 `data-fixed`가 맞을 수 있다. 데모 틀(휴대폰 스크롤 칸·넓은 틀)에서만 확인했다.
- 좁은 폭(600 미만)의 표는 대시보드 파일의 `display` 변경을 쓴다. 사파리에서 표 의미가 사라질 수 있다(기존 주의와 같다).
- 무채색으로 제품처럼 보이는가
  - 밀도·정렬·글자 위계는 초안과 같아졌다.
  - 그래도 고객 표 첫 쪽은 회색 글자 열이 고르게 반복되어 1280에서 단조롭다.
  - 채용 공고는 마감 칸이 행마다 닻이 되어 가장 제품 같다.
  - 사진·로고·색이 없는 화면의 "탁하다" 위험은 남는다. 사용자가 강조색을 거의 검정으로 유지하기로 정했다.
- 확인하지 못한 것: 실제 휴대폰·iPad, 사파리·파이어폭스, 화면 낭독기의 실제 낭독, `forced-colors` 화면, `dir="rtl"`.

## 덧붙임 — 데모 고객 표의 예외 행

고객 표의 기본 정렬(최근 주문순) 첫 쪽에 예외 행이 없어, 1280에서 "활성" 회색 글자만 반복되고 이 표의 요점(정상 값은 글자, 예외만 눈에 띄게)이 보이지 않았다. 사용자 결정대로 정렬 규칙과 부품은 그대로 두고 견본 데이터만 고쳤다. 탈퇴 요청 고객 임태윤(일반·주문 5건·누적 132,000원·2024년 가입)의 최근 주문일을 2025-12-24 → 2026-11-26으로 옮겼다. 탈퇴 요청은 최근에 주문한 고객도 할 수 있어(이사 등) 말이 된다. 같은 날 주문한 장미정보다 데이터 순서가 앞이라 첫 쪽 5번째에 서고, 1280 첫 화면(10~11행)과 390 첫 화면(6~7행)에 모두 보인다. 휴면은 마지막 주문 뒤 오래 접속이 없는 상태라 첫 쪽의 주문일(11월 11~30일, 오늘에서 19일 안)과 맞지 않는다. 그래서 첫 쪽에 두지 않았다. 다른 탈퇴 요청 고객(류시안, 2026-04-18)은 그대로 3쪽에 둬서, 예외 행은 첫 쪽에 하나다. 상태별 수는 바꾸지 않았다(활성 22·휴면 6·탈퇴 요청 2, `PATTERN.md`·`markup.md`의 예시 수와 같다). 옆 패널의 최근 주문은 최근 주문일에서 17일씩 거슬러 계산하므로 11.26·11.09·10.23·10.06이 된다. 평균 주문 26,400원과 누적 금액은 그대로다. 한국어·영어 모두 같은 행이 같은 자리에 선다. 테스트는 이 견본 값에 기대지 않아 고치지 않았다. Playwright Chromium으로 1280·390, 두 언어를 열어 확인했다. 예외 행이 첫 화면에 있었고, 가로 넘침·틀 밖 요소·잘린 글자는 0이었다(390의 `thead`는 의도한 화면 밖 숨김이라 뺐다).

![AS-IS · TO-BE](assets/2026-12-01-desk-demo-rows.jpg)

고객 표 1280×800 첫 화면(한국어)의 전후다. 0.28.0의 화면 비교 이미지(`2026-12-01-desk-parts.jpg`·`-390.jpg`)는 다시 찍지 않았다. 병합된 PR 본문이 그 이미지를 커밋 주소로 걸고 있고, 0.28.0 당시 상태의 기록으로 남긴다. 확인하면서 부품의 결함을 하나 찾았다. 600 미만 두 줄 행에서 예외 상태 칸 앞에 가운뎃점(·)이 남아, 날짜와 떨어진 채 칩 바로 왼쪽에 붙는다. 휴면 탭의 기존 행에도 있다. `screen-kit-desk.css`의 `.kit-desk-table td:has(> .kit-status[data-attention])::before { content: none }`(명시도 0,3,1)이 대시보드 파일의 가운뎃점 규칙(0,3,2)에 진다. 사용자 결정(부품은 바꾸지 않음)에 따라 고치지 않았다.
