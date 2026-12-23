---
name: screen-kit
description: 앱·웹 화면의 바탕 부품 한 벌(screen kit)을 구현한다. 큰 제목·검색칸·사진 분류 줄·칩 줄·사진 틀·상품 칸·상태 칩·옵션·날짜 띠·시간 칸·프로필 줄·설정 행·관리 표·옆 패널·이어서 하기 카드·레슨 목록·글 행·댓글이다. "앱 홈, 메뉴 목록, 주문 내역, 예약 페이지, 메뉴 상세, 알림 켜고 끄는 설정, 매출 대시보드, 고객 관리 표, 내 작업, 채용 공고, 학습 홈, 코스 상세, 커뮤니티 글, product detail page, order history, admin data table" 요청에 먼저 복사한다.
---

# screen-kit — 화면 바탕 부품 한 벌

라이브 데모: https://guksu.github.io/suta/#/screen-kit

## 언제 쓰는가

디자인 기준(토큰·컴포넌트·브랜드 가이드·일관된 기존 화면)이 없는 프로젝트에서 홈·목록·주문 내역·예약·폼·상세·설정·대시보드·랜딩 화면을 **새로** 만들 때, 화면의 일에 맞는 부품을 먼저 복사하고 그 위에 짓는다. 이 부품들은 suta 우선순위의 맨 끝(suta 기본값)이다.

- 사용자가 카드·그림자·모서리·색을 정했으면 요청을 따른다. 부품의 공개 변수로 맞추거나, 그 부분만 쓰지 않는다.
- 프로젝트에 디자인 체계가 있으면 그 컴포넌트를 쓴다. 이 패턴의 값으로 바꾸지 않는다.

왜 글이 아니라 코드인가. 상 받은 서비스 화면 46쪽(국내 18곳·해외 13곳)과 suta가 만든 화면을 같은 방법으로 쟀더니, 차이는 간격·본문 크기가 아니라 네 곳에 있었다.

| 차이 | 상 받은 화면 | 기준 없이 만든 화면 | 이 패턴의 부품 |
|---|---|---|---|
| 사진 | 첫 화면의 56~68%(중앙값)가 사진·그림, 사진 모서리 0(웹) | 0% — 회색 칸 + 사진 아이콘 | 사진 틀(앱 화면은 모서리 12). 사진이 없으면 그림으로 채우지 않고 꼴을 바꾼다(사진 없는 칸·행 목록) |
| 위계 | 가장 큰 글자 ÷ 본문이 국내 1.73(모바일)·2.5(데스크톱) | 1.07~2.0, 목록에 쪽 제목이 없다 | 쪽 제목 24/800(앱)·40/800(넓은 화면) |
| 상자 | 카드 테두리·그림자 중앙값 0개, 사진이 곧 칸 | 그림자 카드 격자, 예약 폼의 테두리 상자 37개 | 상자 없는 상품 칸, 채움 칩, 입력칸 묶음 |
| 글꼴 | 31곳 중 30곳이 글꼴 파일을 불러왔다 | 0곳 — 기기마다 다른 글꼴, 숫자와 한글이 섞인다 | 아래 "글꼴 불러오기" |

같은 기준을 글(관례 문서)로도 적어 두었지만 시험 실행 2번 중 0번이 그 문서를 읽었다. 그래서 값을 복사해 쓰는 CSS로 준다.

**앱 화면(모바일 폭)의 꼴 — 2026-11-30 승인.** 위 표의 값으로 만든 앱 화면(글자 탭·상자 없는 칸·각진 사진·가는 선·점 + 글자 상태)을 사용자가 "프로덕션 제품의 생동감이 없다, 탁하고 죽었다"고 거절했다. 토큰 값만 올린 셋째 초안도 거절됐다. 국내 서비스 19곳·해외 제품 32곳·디자인 시스템 15곳을 재고 캡처를 본 뒤 꼴을 바꾼 넷째 초안이 승인됐다 — 국내 18곳 중 17곳·해외 23곳 중 18곳의 주 버튼이 유채색이었고(UI 유채색 수 중앙값 1), 디자인 시스템 13곳 모두 상태를 채움 + 글자 2톤 이상으로 그렸다. 그래서 앱 화면의 기본은 `screen-kit-app.css`의 꼴이다.

- 글자 단계가 굵다 — 쪽 제목 24/800, 구역 제목 20/800, 핵심 숫자 40/800, 가격 17/800, 격자 이름 15/600, 행 이름 16/500, 칩 14/600(고른 것 700).
- 채운 꼴 — 알약 칩(고른 것 강조색 채움 + `--color-on-accent` 글자), 회색 채움 검색칸, 둥근 사진(12)과 사진 위 순위·품절 칩, 바탕 위 흰 둥근 카드(16), 회색 지표 칸, 큰 하단 주 버튼(56).
- 상태는 점이 아니다 — 옅은 회색 작은 칩(+ 글자, 취소만 빨강 글자)이나 큰 굵은 글자 + 진행 단계 막대.
- **채움은 주 행동·고른 것·작은 표식에만.** 강조색(`--color-accent`)으로 채우는 것은 화면의 주 행동 버튼, 사용자가 고른 것(고른 칩·탭·날짜·켜진 스위치), 순위·개수 같은 작은 표식(사진 위 순위·품절 알약 포함)뿐이다. 이어서 하기 카드(학습 홈)는 덩어리 전체가 주 행동이라 강조색 단색(`surface="solid"`)이나 연한 틴트 바탕(`surface="soft"`, `--color-accent-soft` 위 어두운 글자 + 강조색 버튼)을 쓴다 — 화면에 하나만. 상태·등급·분류 같은 데이터 값은 채우지 않는다 — 글자(굵기)·옅은 회색 칩·윤곽선으로 그리고, 행 안의 상태 선택(select)은 윤곽선 꼴이다. 관리 표·긴 목록의 상태는 정상 값은 글자로, 손봐야 할 예외 값(연체·휴면·실패)만 칩이나 빨강 글자로 둔다 — 모든 행에 같은 칩을 달지 않는다(검사 규칙 `filled-status`).
- 색은 사진·굵은 빨강 할인율·강조색(`--color-accent`)에서 난다. 받은 브랜드색이 없으면 화면 성격에 맞는 4종 비주얼 톤 프리셋(`tone-presets.css`)을 연결한다(사진이 많은 커머스는 `crisp-commerce`).
- 가는 구분선과 작은 회색 설명을 줄인다. 덩어리는 간격·면·굵기로 가른다.
- 홈·목록의 꼴은 앱 머리 → 회색 검색칸 → 사진 분류 줄(요청에 분류가 있을 때 — 아래 "사진 분류 줄", 분류 이름은 바꾸지 않는다) → 정렬 칩 줄 → 상자 없는 2열 상품 칸(사진 위 순위·품절 칩, 꼬리표) → 담은 수량·금액이 든 하단 주문 버튼이다. 사진 없는 상품이 가게 전체 항목의 4개 중 1개를 넘으면 2열 칸 대신 행 목록이다(분류·정렬·검색으로 거른 뒤에도 그 꼴)(아래 "사진 없는 상품·메뉴 칸").
- 하단 탭 바는 요청이 탭이나 오갈 화면 여럿을 말할 때만 둔다. 매출·주문 내역처럼 화면 하나를 요청받았으면 "앱 화면"이라도 넣지 않는다(0.25 시험 실행의 매출 화면 두 판 모두 요청에 없는 탭 바를 넣었다).

**데스크톱 업무 도구의 꼴 — 2026-11-30 초안 승인.** 관리 표·작업 목록·거르기 있는 목록(고객 관리·내 작업·채용 공고)은 `screen-kit-desk.css`다. 커머스 밖 진단(suta 0.26, 2026-12-01)에서 이 화면들은 부품이 없어 손으로 그렸고, 상태 선택을 검정으로 채우고 모든 행에 "활성" 칩을 달았다. 실제 제품 12곳(GitHub·GitLab·shadcn/ui·Primer·Ant Design·Carbon·Sentry·Supabase·점핏·원티드·LinkedIn·Vercel)의 공개 화면을 재 보니 무채색 제품은 색이 아니라 밀도·정렬·글자 위계·조작 부품으로 제품처럼 보였다(행 48~56·머리 40·칸 글자 14·체크 보이는 16·행 안 조작 28). 강조색은 그대로 거의 검정이다.

- 정상 값은 글자, 예외 값만 표시한다. 빨강은 화면마다 한 종류의 자리(작업의 "N일 지남", 고객의 탈퇴 요청, 공고의 D-3 이하).
- 우선순위·등급은 글자만(가장 높은 것만 굵게). 글자 앞에 작은 표식(색 점·동그라미·신호 막대 아이콘)을 두지 않는다 — 사용자가 "글자 옆 동그라미"를 AI 티로 짚었다.
- 정보 없는 꾸밈 칸을 두지 않는다 — 이름 첫 글자 원, 회사 첫 글자 칸. 로고·사진이 없는 목록 행의 닻은 그 행의 실제 값(마감 D-day·날짜·수량)이다. 단, 커뮤니티 글쓴이 줄·댓글의 아바타 자리는 실제 제품이 지키는 구조 자리라 둔다 — 받은 사진, 없으면 옅은 회색 원 + 사람 선 아이콘(`user`)이고, 이름 첫 글자·색은 넣지 않는다.
- 일괄 처리는 열 머리 줄이 같은 자리에서 "N명 선택 · 행동" 줄로 바뀌는 꼴, 옆 패널은 스크림 없이 표 위를 덮는다(폭 400).
- 데스크톱 밀도 값은 이 파일에만 있다. 기존 부품(글자 탭·회색 칩·지표 칸·버튼·검색칸·상자 없는 표)은 새로 만들지 않고 크기 변수만 바꿔 쓴다 — 모바일 앱 값(버튼 56·행 56·검색칸 48)은 그대로다.

**학습 홈·커뮤니티의 꼴 — 2026-12-02 초안 승인.** 학습 홈·코스 상세는 `screen-kit-learn.css`, 커뮤니티 목록·글 상세는 `screen-kit-community.css`다. 커머스 밖 진단(suta 0.26, 2026-12-01)에서 두 화면은 깔끔했지만 기준 판보다 평평했다 — 이어서 하기를 회색 면에 두고, 복습 단어를 표 행으로 펼치고, 인기 글을 회색 상자에 쌓고, 사진 자리를 그림으로 지어냈다. 학습 제품 14곳·커뮤니티 16곳의 공개 쪽과 앱 마켓 스크린샷 11개 앱을 보고 그린 초안을 사용자가 승인했다.

- 이어서 하기 카드(학습 홈)는 덩어리 전체가 주 행동이라 주 행동 버튼의 확장으로 강조색을 채운다 — 화면에 하나만. 흰 글자·흰 버튼 52, 칸 막대(레슨 수만큼)와 "레슨 3/5"가 든다. 받은 표지가 있으면 왼쪽 위 64.
- 연속 학습 불꽃(`flame`)도 보상 그림이다 — 동 채움(`--color-reward-bronze`) + 같은 계열 잉크 윤곽(`--color-reward-bronze-ink`)으로 그리고, 이모지 불꽃은 쓰지 않는다. 앱 머리 오른쪽에 "23 일"과 함께 둔다.
- 오늘 목표 링(하루)과 이어서 하기의 칸 막대(레슨)를 함께 둔다 — 서로 다른 것을 센다. 숫자(링·"8분 더"·요일 체크·연속 일수·%)는 `learnProgress.ts`가 한 값에서 센다.
- 강의 표지·글 사진은 받은 것만 둔다. 없으면 그 자리가 없다(글 열이 폭을 다 쓴다) — 그라데이션·도형·그림으로 지어내지 않는다.
- 분류는 글자다. 분류마다 색 꼬리표를 달지 않는다. 반응 수는 회색 선 아이콘 + 숫자, 빨강은 내가 누른 공감(하트 채움)에만.
- 단, 커뮤니티 글쓴이 줄·댓글의 아바타 자리는 실제 제품이 지키는 구조 자리라 둔다 — 받은 사진, 없으면 옅은 회색 원 + 사람 선 아이콘(`user`)이고, 이름 첫 글자·색은 넣지 않는다. 크기는 글쓴이 40·댓글 32·답글 24.
- 인기 글은 상자 없이 순위 숫자 + 제목 한 줄. 댓글 입력 바는 반응 막대가 바 높이만큼 올라간 뒤에만 아래에 붙는다(`composerDock`) — 진단의 suta 판은 고정 바가 공감 버튼을 반쯤 가렸다.

**랜딩·서비스 소개의 꼴.** `screen-kit-landing.css`다. 상단 내비 → 히어로(`center`·`split`, 제품 화면 `role="img"` + 720 미만 모바일 별도 시각물) → 기능 좌우 교차(`flip`) → 같은 규격 열의 요금제(추천 1개만 강조색 테두리, 월간/연간 계산은 `landingPricing.ts`) → 네이티브 `<details>`/`<summary>` FAQ → 마지막 행동 띠(`soft`/`solid`) → 푸터로 구성한다.

목록·격자는 그대로 상자 없이 둔다. 흰 카드는 주문 하나·설정 묶음처럼 한 덩어리로 읽히는 묶음에만 한 겹 쓰고, 카드 안에 카드를 두지 않는다. 넓은 화면 웹의 수상작 값(사진 모서리 0, 밑줄 글자 탭)이 맞는 화면은 공개 변수로 되돌린다(`--kit-frame-radius: 0`).

**기술 선택:** CSS가 모양을 모두 맡는다(막대 줄의 높이도 CSS 변수 하나로 넘긴다 — 차트 라이브러리가 아니다). 넓은 화면 값은 화면 폭이 아니라 **화면 틀(`.kit-screen`)의 폭**으로 바뀐다(컨테이너 쿼리). 미리보기 틀·사이드바 옆처럼 창보다 좁은 자리에서도 모바일 값이 맞게 나온다. TypeScript는 시간 칸의 구간 고르기(`slotRange.ts`, 의존성 0), 사진 분류 줄을 쓸지와 끝 칸 간격(`categoryRow.ts`, 의존성 0), 상품 목록을 격자로 둘지 행 목록으로 둘지(`productList.ts`, 의존성 0), 막대 높이 비율(`barShare`)·값 글자를 둘 칸(`chartValueMarks`), 진행 단계의 지남·지금·남음(`stepStates`), 데스크톱 업무 도구의 여러 행 고르기·정렬·쪽 넘김 범위·고른 조건과 개수·메뉴 키(`deskList.ts`, 의존성 0), 마감 D-day와 작업 묶음(`deadline.ts`, 의존성 0 — 날짜만 UTC로 세 시간대에 밀리지 않는다), 랜딩 요금제의 결제 주기별 금액·절약률(`landingPricing.ts`, 의존성 0)만 한다. 사이에 예약된 칸이 끼면 구간이 끊기는 판정이 화면 코드에 흩어지면 겹친 예약이 생긴다.

| 파일 | 층 | 복사 대상 |
|------|-----|----------|
| `assets/screen-kit.css` | 바탕 — 화면 틀(컨테이너)·앱 화면 여백(`.kit-app`)·쪽 머리·탭 줄·버튼(작은 버튼)·하단 고정 바(홈의 주문 바·상세의 담기 바)·사진 틀·상단 바·개수 배지·꼬리표·구역 띠·앱 화면 열·낭독 전용 글자 | 모든 화면 |
| `assets/screen-kit-app.css` | 앱 화면 — 회색 바탕·앱 머리·머리 아래 한 줄·채운 칩 줄·검색칸·구역 머리·흰 둥근 카드·카드 머리·상태 칩·큰 상태 글자·진행 단계 막대·사진 줄·행동 버튼 줄 | 앱 화면(모바일 폭) 모두 |
| `assets/screen-kit-list.css` | 목록 — 사진 분류 줄·목록 머리(개수·정렬)·상품 격자·상품 칸(할인·정가·보조 줄·순위 칩·품절 칩·담기와 담은 수)·사진 없는 칸(`.kit-cell-none`)·행 목록(`.kit-list` — 글자 열 + 썸네일 96). 맨 위 주석에 상품 칸 마크업 한 벌(꼬리표·담은 수 배지·주문 바 포함), 행 목록 절에 행 마크업 | 홈·목록 화면 |
| `assets/screen-kit-form.css` | 예약·입력 — 본문 + 요약 두 열·구역 머리·사진 카드·날짜 띠·시간 칸·입력칸 묶음·요약 패널 | 예약·폼 화면 |
| `assets/screen-kit-detail.css` | 상세 — 사진 머리·이름 묶음·옵션 구역·하나 고르는 칸·체크 행·수량 줄(하단 고정 바는 바탕 파일) | 상세 화면 |
| `assets/screen-kit-settings.css` | 설정 — 프로필 카드·묶음 이름·흰 둥근 묶음 안의 행(현재 값 + 꺾쇠, 스위치 자리, 읽기만 하는 줄)·묶음 아래 안내·글자 링크 | 설정 화면 |
| `assets/screen-kit-dashboard.css` | 대시보드 — 답 머리(+ 늘고 준 색)·기간·목표 막대·회색 지표 칸·두 열 판·막대 줄·상자 없는 표·상태 표시·순위 목록 | 대시보드 화면 |
| `assets/screen-kit-desk.css` | 데스크톱 업무 도구 — 밀도(`.kit-desk`)·옆 메뉴와 위 막대·쪽 머리·도구 줄·데이터 표 밀도(체크·두 줄 이름·정렬 머리·행 메뉴 칸)·일괄 처리 줄·메뉴·행 안 상태 선택·옆 패널·작업 묶음과 작업 행·완료 원·거르기 옆 칸·정렬 고르기·값 칸이 닻인 목록 행·쪽 넘김·좁은 폭 고르기 모드와 아래 행동 줄. 바탕·앱(칩·검색칸)·대시보드(표·상태·지표 칸) 파일과 함께 | 관리 표·작업 목록·거르기 있는 목록 |
| `assets/deskList.ts` | 코어 — `toggleId`·`pageCheckState`·`togglePage`(여러 행 고르기, 머리 체크는 지금 쪽만), `nextSort`·`ariaSortOf`, `pageRange`("248명 중 1–12")·`pagerItems`(1 2 3 … 21), `toggleFilter`·`chosenFilters`·`matchesFilters`·`countOptions`(조건마다 고르면 보일 수), `menuKeyAction`(위아래·숫자 키·Esc) | 업무 도구 화면이면(순수 JS도) |
| `assets/deadline.ts` | 코어 — `daysBetween`·`deadlineOf`(D-day·임박 3일·상시)·`overdueDays`("N일 지남")·`dueGroup`(밀림·오늘·이번 주·나중) | 마감·작업 묶음이 있으면(순수 JS도) |
| `assets/slotRange.ts` | 코어 — `timeSlots`·`pickSlotRange`·`inSlotRange`·`slotRangeTime` | 시간 칸이 있으면 |
| `assets/productList.ts` | 코어 — `listKind({ total, withPhoto })`·`listKindOf({ items, hasPhoto })`: 가게 전체 항목에서 사진 없는 항목이 4개 중 1개 이하면 `grid`, 넘으면 `rows`(거른 목록으로 다시 재지 않는다) | 상품·메뉴 목록에 사진 없는 항목이 있으면(순수 JS도) |
| `assets/categoryRow.ts` | 코어 — `categoryRowKind`(사진 분류 줄인가 칩 줄인가)·`categoryLabelEm`·`categoryRowGap`·`fitCategoryRow`(끝 칸이 반쯤 보이게, 걸친 칸에 포커스가 가면 넘김, 칸을 다시 그리면 다시 잰다) | 분류 줄이 있으면 — 목록 CSS와 함께(순수 JS도) |
| `assets/ScreenKit.tsx` | React 래퍼 — `PageHead`·`PhotoFrame`·`NoPhoto`·`ProductCell`(+ 담은 수 `count`, 행 목록 `layout="rows"`)·`ActionBar`·`FieldGroup`·`Field`·`SummaryPanel`. 바탕·앱·목록·예약 CSS를 불러온다 | React 프로젝트만 |
| `assets/ScreenKitApp.tsx` | React 래퍼 — `AppBar`·`ChipRow`·`SearchField`·`CategoryRow`(+ `categoryRowKind`, `categoryRow.ts`도 복사)·`StateChip`·`Steps`(+ `stepStates`)·`ItemRow`. 바탕·앱 CSS를 불러온다(`CategoryRow`는 목록 CSS도 필요하다) | 앱 화면(React) |
| `assets/ScreenKitDetail.tsx` | React 래퍼 — `OptionSection`·`PickGroup`·`CheckList`. 바탕·상세 CSS를 불러온다(`ActionBar`는 `ScreenKit.tsx`) | 상세 화면(React) |
| `assets/ScreenKitSettings.tsx` | React 래퍼 — `ProfileRow`·`SettingsGroup`·`SettingsRow`. 바탕·앱·설정 CSS를 불러온다 | 설정 화면(React) |
| `assets/ScreenKitDashboard.tsx` | React 래퍼 — `AnswerHead`·`Periods`·`Goal`·`Metrics`·`BarChart`(+ 막대 높이 `barShare`, 값 글자 칸 `chartValueMarks`). 바탕·앱·대시보드 CSS를 불러온다 | 대시보드 화면(React) |
| `assets/ScreenKitDesk.tsx` | React 래퍼 — `DeskShell`·`DeskHead`·`DeskCheck`·`DeskTableHead`(열 머리 ↔ 일괄 처리 줄)·`SortHeader`·`ChoiceMenu`·`StatusSelect`·`RowMenu`·`DeskPanel`·`Pager`·`FilterRail`·`ChosenChips`·`SortChoice`·`DeadlineAnchor`·`TaskGroup`·`DoneCheck`. 바탕·앱·대시보드·데스크 CSS를 불러온다(`deskList.ts`·`deadline.ts`도 복사) | 업무 도구 화면(React) |
| `assets/screen-kit-learn.css` | 학습 홈·코스 상세 — 연속 기록 표식·오늘 목표 링·이어서 하기 카드(강조색 채움)와 칸 막대·요일 줄·강의 진도 행과 진도 줄·복습 칩·주간 막대의 목표선·학습 홈 판(좁으면 한 열, 960 이상 본문 \| 360)·단원 묶음과 레슨 행·하단 바 글자 | 학습 홈·코스 상세 |
| `assets/screen-kit-community.css` | 커뮤니티 목록·글 상세 — 인기 글 순위·반응 수·글 행과 썸네일·사진 수 배지·글쓰기 알약·글 머리·작성자 줄과 아바타·본문·글 사진 묶음과 "1/3"·반응 막대와 공감 토글·댓글과 답글·글쓴이 칩·댓글 입력 바 | 커뮤니티 목록·글 상세 |
| `assets/learnProgress.ts` | 코어 — `goalProgress`(링 진행률·남은 양, 올려 센다)·`ringStroke`·`lessonSegments`·`percentOf`(내림)·`streakOf`(연속·오늘 하면·최장)·`weekRow`(월~일, 한 날·놓친 날·오늘·앞으로)·`curriculum`(단원·레슨 상태, 지금 단원 뒤는 잠김)·`goalLineShare`(목표선과 축) | 학습 홈·코스 상세(순수 JS도) — `ringGeometry.ts`도 복사 |
| `assets/communityFeed.ts` | 코어 — `thumbCount`("+2")·`photoLayout`(1장·2장·줄)·`photoPill`("1/3")·`photoKey`(화살표·Home·End, rtl)·`toggleLike`·`composerDock`(입력 바를 붙여도 되는가)·`canSend`·`hiddenComments`·`rankBy` | 커뮤니티(순수 JS도) |
| `assets/ringGeometry.ts` · `assets/carouselCore.ts` | 공유 코어 — `progress-ring`·`carousel`에서 복사한 파일(첫 줄 `@shared-core`). 링의 둘레·dashoffset, 사진 줄의 지금 사진 추적·스냅 자리로 넘기기 | 학습 홈의 링 · 글 사진이 세 장 이상이면 |
| `assets/ScreenKitLearn.tsx` | React 래퍼 — `StreakMark`·`TodayGoal`·`Segments`·`ContinueCard`·`WeekRow`·`ProgressLine`·`CourseList`·`UnitGroup`·`ReviewTerms`·`GoalChart`(대시보드의 `BarChart` + 목표선). 바탕·앱·대시보드·학습 CSS를 불러온다 | 학습 홈·코스 상세(React) |
| `assets/ScreenKitCommunity.tsx` | React 래퍼 — `ReactionCount`·`PostRow`·`PopularList`·`Avatar`·`AuthorLine`·`PhotoStrip`·`LikeToggle`·`ReactionBar`·`CommentThread`·`Composer`·`WriteButton`. 바탕·앱·커뮤니티 CSS를 불러온다 | 커뮤니티(React) |
| `assets/screen-kit-landing.css` | 랜딩·서비스 소개 — 상단 내비·히어로(`center`/`split`, 모바일 별도 시각물)·구역 머리·기능 교차(`flip`)·요금제(토글·같은 규격 열·추천 1개)·자주 묻는 질문(`<details>`/`<summary>`)·마지막 행동 띠(`soft`/`solid`)·푸터 | 랜딩·서비스 소개 화면 |
| `assets/landingPricing.ts` | 코어 — `resolvePlanPrice`(월간/연간 결제 주기에 따른 표시 금액·절약률 `savingsPercent`·연간 청구 여부 `billedAnnually`, 무료·문의 플랜 방어) | 랜딩 요금제가 있으면(순수 JS도) |
| `assets/ScreenKitLanding.tsx` | React 래퍼 — `LandingNav`·`LandingHero`·`LandingFeature`·`LandingPricing`(+ `resolvePlanPrice`)·`LandingFaq`·`LandingCtaBand`·`LandingFooter`. 바탕·랜딩 CSS를 불러온다 | 랜딩·서비스 소개(React) |

화면 유형마다 CSS 파일 하나다. 바탕(`screen-kit.css`)에, 앱 화면이면 `screen-kit-app.css`를, 그리고 그 화면의 파일을 더해 복사한다 — 홈·목록 `screen-kit-list.css`, 주문 내역은 앱 파일만, 상세 `-detail.css`, 설정 `-settings.css`, 대시보드 `-dashboard.css`, 폼·예약 `-form.css`. 데스크톱 업무 도구(관리 표·작업 목록·거르기 있는 목록)는 바탕 + 앱(칩·검색칸) + 대시보드(상자 없는 표·상태·지표 칸) + `-desk.css` 네 파일이다 — 표·칩·지표 칸을 데스크 파일에 다시 만들지 않았다(한 부품 한 곳). 학습 홈·코스 상세는 바탕 + 앱(머리·흰 카드·구역 머리) + 대시보드(주간 막대 `.kit-chart`) + `-learn.css`, 커뮤니티 목록·글 상세는 바탕 + 앱(머리·칩 줄) + `-community.css`다. 랜딩·서비스 소개는 바탕(`screen-kit.css`) + `screen-kit-landing.css` 두 파일이다(앱 CSS는 쓰지 않는다). 값을 읽고 손으로 다시 그리지 말고 파일을 연다 — 0.25 시험 실행에서 파일을 열지 않은 홈은 순위 칩·꼬리표가 빠졌다. 하단 고정 바(`.kit-actionbar` — 홈의 주문 바와 상세의 담기 바)·개수 배지(`.kit-count`)·꼬리표(`.kit-tags`)는 홈·목록과 상세가 함께 쓰므로 바탕 파일에 있다 — 0.25.1 시험 실행 두 번 모두 상세 파일에만 있던 주문 바를 찾지 못하고 손으로 그렸다. 상세의 사진 머리·대시보드의 순위 사진을 React로 그리면 `ScreenKit.tsx`의 `PhotoFrame`을 쓴다 — 그 파일도 복사하고, 목록·예약 CSS가 없으면 그 두 import 줄을 지운다.

스위치는 `switch`, 수량 스테퍼는 `quantity-stepper`, 하단 탭 바는 `bottom-nav` 패턴의 파일이다(탭 바 기본값 60·라벨 12/600·현재 탭 700 + 채운 아이콘이 이 꼴에 맞춰져 있다) — 이 패턴은 그것을 놓는 자리만 정한다. 선 아이콘은 `layout-principles` 패턴의 파일이다. 경로로 가져와 함께 복사한다(import로 엮지 않는다).

- `patterns/layout-principles/assets/icons.ts`(React는 `Icon.tsx`) — 분류 줄의 "전체"(`category`)와 사진이 없는 분류 칸·상품 칸(`NoPhoto`)의 선 아이콘. 학습·커뮤니티 부품은 아이콘을 넘겨받는다 — `flame`(채움)·`play`·`check`·`lock`·`pencil`·`message`·`heart`·`bookmark`·`share`·`user`·`more`.
- 상품·메뉴 사진 자리에는 콘텐츠 그림(`content-art.css`)·그림 아이콘(`illustrations.ts`)을 쓰지 않는다 — 사진이 없으면 위 "사진 없는 상품·메뉴 칸"대로 꼴이 바뀐다.
- 값의 토큰은 `patterns/layout-principles/assets/layout-tokens.css`다. 없어도 숫자 기본값으로 그려진다.

TS가 아닌 프로젝트에 복사할 때는 타입 표기를 벗겨 .js·.jsx로 저장한다 — 로직은 그대로다.

## 부품과 값

| 부품 | 클래스 | 값과 근거 |
|---|---|---|
| 화면 틀 | `.kit-screen` | 화면의 가장 바깥 요소(main)에 하나. 이름 있는 컨테이너 `kit`다. 없으면 부품이 모바일 값 그대로다. 안쪽의 상자 크기를 `border-box`로 스스로 정한다(명시도 0 — 프로젝트에 전역 리셋이 없어도 행 72·체크 16이 그 값으로 그려지고, 프로젝트가 따로 준 값이 이긴다) |
| 앱 화면 여백 | `.kit-app` | 화면 틀에 함께 붙인다. 좌우 여백 20(`--kit-app-inline`) — 흰 카드는 12 안쪽에 놓여 카드 안 글자가 32에서 시작한다 |
| 쪽 머리 | `.kit-head` · `-title` · `-sub` | 제목 모바일 24/800, 화면 틀 768px 이상 40/800. 행간 1.3, 자간 −2%, `text-wrap: balance`. 보조 한 줄 14(넓으면 16) 보조 글자색. 모바일은 크기보다 굵기로 앞에 선다. 쪽마다 하나. 앱 화면은 쪽 제목이 머리 줄에 든다(`.kit-appbar`) |
| 탭 줄 | `.kit-tabs` · `.kit-tab` | 화면을 큰 구역으로 나누는 탭(웹, 상세의 정보·후기)에만. 앱 화면의 목록 거르개는 채운 칩 줄(`.kit-chips`)이다. 글자 탭 15, 현재 칸은 600 + 2px 밑줄(주 글자색), 칸 높이 44, 가로로 넘긴다. 모양만 — 밑줄이 미끄러지는 움직임은 `tab-indicator` |
| 목록 머리 | `.kit-list-head` · `-count` · `-sort` | 왼쪽 "메뉴 6"(숫자만 주 글자색), 오른쪽 정렬 글자 버튼. 14/500. 분류를 칩 줄로 그릴 때 정렬은 여기 글자 버튼이다(채운 고름 줄은 하나) |
| 사진 분류 줄 | `.kit-categories` · `.kit-category` · `-media` · `-label` | 칸 하나가 버튼 하나(66×95, `aria-pressed` — 화면을 옮기면 링크 + `aria-current`). 둥근 사진 58(안쪽 1px 옅은 테) + 아래 이름 13/500 보조색 한 줄. 사진은 그 분류에 속한 항목의 사진(가장 많이 팔린 것), `alt=""` — 이름이 뜻을 전한다. 사진이 없는 칸만 같은 원의 회색 바탕 + 선 아이콘 26(`icons.ts`에서 뜻이 가장 가까운 것, 없으면 음식은 `utensils`·물건은 `package`). "전체"는 회색 원 + `category`(2×2 격자). 고른 분류는 채우지 않는다 — 사진 둘레 2px 주 글자색 고리(2 떨어뜨림) + 이름 700. 포커스 링은 칸 전체(둥근 모서리 12)라 고리와 갈린다. 칸 폭 고정, 가로로 넘기고 두 줄로 접지 않는다 — 끝 칸이 반쯤 잘려 보인다(`fitCategoryRow`가 간격 2~24를 맞추고, JS가 없으면 목록 CSS의 폭 구간 규칙이 어림한다) |
| 상품 격자 | `.kit-grid` | 모바일 2열(가로 12·세로 28), 화면 틀 600px 3열, 900px 4열(가로 24·세로 40). 세로 간격이 가로의 2배 이상이라 글이 위 사진에 붙어 읽힌다 |
| 상품 칸 | `.kit-cell` · `-media` · `-name` · `-price` · `-discount` · `-original` · `-note` · `-rank` · `-add` · `-flag` · `-soldout` · `-link` | 테두리·그림자·바탕 없음. 둥근 사진(5:4, `--kit-cell-ratio`) → 이름 15/600 두 줄 말줄임 → 가격 17/800 주 글자색(할인율만 굵은 `--color-danger`, 정가 12 옅은 글자 취소선) → 보조 줄 14/500(서둘러야 할 사실만, `data-tone="danger"` 빨강 700) → 꼬리표(`.kit-tags`). 짧은 특징(멸치 육수·곱빼기 가능·다시 파는 날)은 꼬리표, 서둘러야 할 사실(얼마 안 남음·품절 사유)은 보조 줄 하나다. 정렬·순위에 쓰라고 받은 숫자(주문 수·후기 수)를 칸마다 "주문 412 · 후기 186" 줄로 더하지 않는다. 순위는 사진 왼쪽 위 검정 칩 24(모서리 6, 흰 숫자 14/800). 담기는 사진 오른쪽 아래 36 원(누르는 영역 44), 담은 수는 그 원의 오른쪽 위 검정 개수 배지(`.kit-cell-add > .kit-count`, 숫자는 버튼 이름 안에). 품절은 사진 흐리게 + 가운데 검정 알약 "품절" + 옅은 글자(흰 면 5.6:1). 품절은 사진 위 알약 하나로 적는다 — 보조 줄·꼬리표에 "품절"·"오늘 품절"을 다시 쓰지 않고, 알약에 없는 정보(다시 파는 때·품절 사유)만 둔다. |
| 하단 고정 바 | `.kit-actionbar` · `-total` · `-space` · `[data-align="center"]` | 홈의 주문 바와 상세의 담기 바가 같은 부품이다. 큰 주 버튼 하나(56, 모서리 16, 17/700)에 행동 이름 왼쪽 + 합계 오른쪽. 홈의 주문 바는 담은 것이 있을 때만 두고 `data-align="center"`로 수량·금액을 버튼 글자에 넣는다("2개 · 14,500원 주문하기"). 하단 탭 바 위에 붙이면 `inset-block-end`를 탭 바 높이(60)로. 기본 `position: sticky` — 화면의 맨 끝 요소로 두면 스크롤하는 동안 아래에 붙고, 끝에서는 마지막 내용 아래 제자리로 와서 가리지 않는다. 아래 여백에 `env(safe-area-inset-bottom)`. 창에 고정하려면 `data-fixed` + 본문 끝 `.kit-actionbar-space`(바 높이 81 + 안전 영역) |
| 개수 배지 | `.kit-count` | 아이콘 버튼 위 빨강 원 18 + 흰 숫자 12/700(장바구니에 담은 수·새 소식의 수). 상품 칸의 담기 원 위에서는 검정(내가 담은 수). 글자 앞 상태 점이 아니다. 보이는 숫자가 버튼 이름 안에 낱말로 들어가게 `aria-label`을 쓰지 않고 낭독 글자로 이름을 쓴다 — `<span class="kit-sr">장바구니, 담은 메뉴 </span><span class="kit-count">2</span><span class="kit-sr">개</span>` |
| 꼬리표 | `.kit-tags` · `.kit-tag` | 짧은 특징 한 마디(멸치 육수·포장 할인·내일 다시 팔아요). 옅은 회색 채움 24(모서리 6) + 12/600 보조색. 색 배지(BEST·NEW)가 아니다. 서둘러야 할 사실은 꼬리표가 아니라 상품 칸의 보조 줄 |
| 사진 틀 | `.kit-frame` | `aspect-ratio`(기본 1) + `object-fit: cover` + 옅은 무채색 바탕 + 모서리 12(`--radius-card`). 화면 폭 가득한 사진(`.kit-hero`)은 0. 그 항목의 실제 사진만 — 사진이 없으면 격자는 같은 틀의 `.kit-cell-none`(회색 칸 + 선 아이콘), 행 목록·상세는 자리를 두지 않는다 |
| 버튼 | `.kit-button` · `.kit-button-outline` · `.kit-button-small` | 높이 48, 16/700, 모서리 12. 윤곽선 버튼은 600. 작은 버튼은 44·15/600 — 카드 끝 행동(가게에 전화·후기 쓰기). 채운 버튼은 주 행동 하나. 잠기면 회색 면(`--disabled-*`). 포커스·호버·눌림은 상태 토큰(`--focus-ring-*`·`--hover-mix`·`--motion-press-scale`) |
| 본문 + 요약 | `.kit-split` | 좁으면 한 열, 화면 틀 960px 이상이면 본문 \| 340 패널(간격 72), 패널은 `position: sticky` |
| 구역 | `.kit-section` · `-head` · `-title` · `-hint` | 구역 사이는 1px 선 + 위아래 32. 구역 제목 20/700, 고르는 법 한 줄 14 |
| 사진 카드 | `.kit-choices` · `.kit-choice` · `-input` · `-name` · `-mark` · `-meta` | 숨긴 라디오 + 사진 틀(모서리 8) + 이름 + 보조 줄. 고른 것은 사진 둘레 강조색 2px 윤곽선(간격 3) + "선택됨" 글자 |
| 날짜 띠 | `.kit-days` · `.kit-day` · `-week` · `-date` | 7칸 같은 폭. 요일 12 옅은 글자 + 숫자 20/600. 고른 날은 강조색 원 44(좁으면 칸에 맞춰 줄어든다). 쉬는 날은 옅은 글자 + 줄 |
| 시간 칸 | `.kit-slot-band` · `.kit-slot-label` · `.kit-slots` · `.kit-slot` | 구간 라벨(오전·오후) + 격자 4열(화면 틀 480px 이상 6열, 라벨은 왼쪽 열). 칸 높이 44, 옅은 회색 채움. 고른 칸은 강조색 채움 + 600, 고를 수 없는 칸은 채움 없이 옅은 글자 + 줄 + `disabled` |
| 입력칸 묶음 | `.kit-fields` · `.kit-field` · `-label` · `-input` · `-message` | 칸 여러 개를 한 면(둘레 1px, 모서리 8)에 쌓고 칸 사이 1px 선. 좁으면 라벨 위(칸 높이 64), 화면 틀 480px 이상 라벨 왼쪽 120 열(칸 높이 56). 입력 글자 16 |
| 요약 패널 | `.kit-summary` · `-title` · `-answer` · `-sub` · `-rows` · `-total` · `-note` | 테두리 없는 옅은 바탕 면(모서리 12). 답(날짜·시간) 24/700, 항목별 내역, 합계 32/700, 버튼 52 폭 가득 |

### 앱 화면 — `screen-kit-app.css`

| 부품 | 클래스 | 값과 근거 |
|---|---|---|
| 회색 바탕 | `.kit-canvas` | 흰 카드를 놓는 화면(주문 내역·설정)의 화면 틀에. 옅은 회색(`--color-canvas`). 흰 바탕에 흰 카드를 두면 카드가 보이지 않는다 |
| 앱 머리 | `.kit-appbar` · `-title` · `.kit-icon-button` | 높이 56. 제목이 머리 줄에 든다 — 탭의 첫 화면 24/800, 뒤로 버튼이 있는 들어온 화면 20/800(`data-size="sub"`). 오른쪽 아이콘 버튼 44 |
| 머리 아래 한 줄 | `.kit-appbar-sub` | 평점·픽업 시간·위치 같은 사실 14/500 보조색, 숫자만 주 글자색 굵게. 사이는 가운뎃점 — 1px 세로 선을 긋지 않는다 |
| 칩 줄 | `.kit-chips` · `.kit-chip` | 알약 36(누르는 영역 44), 좌우 16, 사이 8, 14/600. 고른 칩(`aria-pressed`·`aria-selected`·`aria-current`)은 검정 채움(`--kit-chip-on`) + 흰 글자 700, 나머지 옅은 회색 채움(회색 바탕 위면 흰 면). 한 화면 위쪽에 채운 고름 줄은 하나. 가로로 넘긴다 |
| 검색칸 | `.kit-search` · `-input` | 회색 채움 48(모서리 12), 돋보기 20 + 입력 16/500(16 미만이면 iOS가 확대한다). 링은 칸 전체(`:focus-within`). 검색 화면으로 가는 버튼이면 `button.kit-search` |
| 구역 머리 | `.kit-block-head` · `-title` · `-aside` | 제목 20/800 + 오른쪽 보조 14/500(개수·단위·전체 보기). 화면 여백 안에 바로 둘 때 `data-inset`(위 32) |
| 흰 카드 | `.kit-card` | 모서리 16, 안쪽 20, 좌우 12 띄움, 카드 사이 12. 테두리·그림자 없음(놓인 것). 카드 안에 카드를 두지 않는다 |
| 카드 머리 | `.kit-card-head` · `.kit-card-link` | 왼쪽 날짜·방식 14/500 보조색, 오른쪽 상태 칩이나 "주문 상세 >" 글자 링크 600(누르는 영역 44) |
| 상태 칩 | `.kit-state` · `[data-tone="danger"]` | 배달 완료·픽업 완료·취소됨 — 주문 카드처럼 행이 적고 상태가 행의 일일 때. 옅은 회색 채움 28(모서리 6) + 14/700 주 글자, 취소·실패·대기 초과만 빨강 글자. 강조색(검정)으로 채우지 않는다. 행이 많은 관리 표·긴 목록에는 모든 행에 달지 않는다 — 그 자리는 아래 대시보드의 상태 표시(`.kit-status`: 정상 값은 글자, 예외 값만 칩)다. 색 점 + 글자로 그리지 않는다(검사 규칙 `status-dot`) |
| 큰 상태 글자 | `.kit-state-title` · `.kit-state-sub` | 지금 진행 중인 하나 — "조리 중이에요" 24/800 + 한 줄 16/500(시각·남은 시간만 주 글자색 700) |
| 진행 단계 | `.kit-steps` · `.kit-step` · `[data-state]` | `<ol>` 항목마다 칸 막대 6(사이 4) + 단계 이름 14. 지난·지금 단계는 주 글자색 막대, 지금 단계 이름 800 + `aria-current="step"`, 남은 단계는 옅은 글자. 지난 단계에 낭독 글자 "완료" |
| 사진 줄 | `.kit-item` · `-text` · `-name` · `-sub` · `-value` | 썸네일 56(모서리 12) + 이름 16/700 · 보조 14/500 + 오른쪽 값 17/800. 카드 머리 바로 아래면 위 16, 큰 상태 글자 아래면 24 |
| 행동 버튼 줄 | `.kit-actions` | 작은 윤곽선 버튼(`.kit-button-outline.kit-button-small`) 한두 개를 폭 가득 같은 폭으로(사이 8) |

입력칸 묶음과 요약 패널은 근거가 약하다. 상 받은 공개 화면에서 폼은 1쪽(의사 찾기 폼 — 입력칸 셋을 한 면에 쌓고 1px 선으로 나눔, 칸 높이 64)뿐이었고, 나머지 값은 사용자가 승인한 초안에서 왔다. 프로젝트에 입력칸 모양이 있으면 그것을 쓴다.

### 상세 — `screen-kit-detail.css`

| 부품 | 클래스 | 값과 근거 |
|---|---|---|
| 사진 머리 | `.kit-hero` · `-bar` · `-actions` · `-button` · `-count` | 화면 폭 가득 `.kit-frame`(비율 1, `--kit-hero-ratio`, 모서리 0). 위에 뜬 원 버튼 44(흰 92% + 가장 낮은 그림자 — 밝은 사진 위에서도 보인다), 위 여백에 `env(safe-area-inset-top)`. 사진 장수는 오른쪽 아래 어두운 알약 12(흰 글자 4.5:1 이상) |
| 이름 묶음 | `.kit-info` · `-name` · `-price` · `-desc` · `-meta` | 이름 24/800(화면의 큰 제목, 자간 −2%) → 가격 20/800 바로 아래(설명 뒤로 밀지 않는다) → 설명 16 보조 글자색 → 한 줄 메타 14 옅은 글자(숫자만 주 글자색 굵게) |
| 구역 띠 | `.kit-band`(바탕 파일) | 8px 옅은 바탕 — 이름 묶음과 옵션 사이 같은 큰 구역 사이 |
| 옵션 구역 | `.kit-option` · `-head` · `-title` · `-hint` | 위아래 24, 구역 사이 1px 선. 제목 17/800 + 오른쪽 "하나 선택"·"여러 개 선택" 14 옅은 글자. 상자로 감싸지 않는다 |
| 하나 고르는 칸 | `.kit-picks` · `.kit-pick` · `-input` · `-face` · `-extra` | 숨긴 네이티브 라디오(화살표 키·폼 제출은 브라우저). 칸 높이 48, 회색 채움. 고른 칸은 주 글자색 채움 + 600 — 강조색이 아니라 주 글자색이라 브랜드색과 겹치지 않는다(`--kit-pick-on`). 2열(`--kit-pick-columns`) |
| 체크 행 | `.kit-checks` · `.kit-check` · `-input` · `-box` · `-name` · `-price` | 행 전체가 라벨인 실제 `input[type=checkbox]` + 그린 상자 22(테두리 흰 면 3.45:1) + 이름 16 + 오른쪽 추가 금액 16 보조색. 행 높이 52, 행 사이 1px 선 |
| 수량 줄 | `.kit-qty` | 왼쪽 제목, 오른쪽 끝 스테퍼. 자리만 — 스테퍼는 `quantity-stepper`(터치 화면이면 `--qty-height: 2.75rem`) |

### 설정 — `screen-kit-settings.css`

| 부품 | 클래스 | 값과 근거 |
|---|---|---|
| 상단 바 | `.kit-topbar` · `.kit-icon-button`(바탕 파일) | 높이 52, 아이콘 버튼 44. 글리프가 본문 왼쪽 선에 맞게 바 여백을 10 줄인다. 바로 아래 쪽 머리는 위 여백 4 |
| 프로필 카드 | `.kit-profile` · `-avatar` · `-text` · `-name` · `-sub` · `-action` · `.kit-chevron` | 흰 둥근 카드(16, 안쪽 20). 원 56(옅은 바탕 — 첫 글자 20/800이나 채운 사람 아이콘) + 이름 17/800 + 보조 14/500. 오른쪽은 작은 버튼(`.kit-profile-action` 36, 옅은 회색 채움 14/700 "내 정보 수정")이나, 카드 전체가 링크면 꺾쇠 |
| 묶음 | `.kit-group` · `-label` · `-note` | 묶음 이름 15/700 보조색(위 24), 묶음 아래 안내 14/500 보조색. 묶음 안 글자와 같은 선(32)에서 시작한다. 묶음 사이는 간격 — 띠가 필요 없다 |
| 행 | `.kit-rows` · `.kit-row` · `-link` · `-label` · `-value` · `-desc` | 흰 둥근 묶음(`.kit-rows`, 모서리 16, 좌우 12 띄움) 안에서 묶음 폭 가득(누르는 영역도), 높이 56(`--kit-row-height`), 행 사이 선 없음. 라벨 16/500, 현재 값 15/500 보조색 + 꺾쇠(흰 면 3.45:1). href·onClick이 없으면 읽기만 하는 줄(앱 버전, `data-static`, 꺾쇠 없음). 설명 줄 14/500은 결과가 낯선 행에만. 화면 틀에 `.kit-canvas` |
| 스위치 행 | `.switch.kit-row-switch` | `switch` 패턴의 `label.switch`가 행 전체가 된다 — 라벨 글자 왼쪽, 트랙 오른쪽 끝(보이는 순서만 뒤집는다). 행 어디를 눌러도 켜지고, 접근 이름은 보이는 라벨이다 |
| 글자 링크 | `.kit-text-links` · `.kit-text-link` · `-danger` | 맨 아래. 로그아웃 15/600 보조 글자색, 탈퇴 `--color-danger`. 누르는 높이 44 |
| 앱 화면 열 | `.kit-column`(바탕 파일) | 좁으면 아무것도 하지 않는다. 화면 틀 768px 이상이면 옅은 바탕 가운데 흰 열(560, 위아래 48 띄움, 모서리 `--radius-card`). 안쪽 부품은 열 폭을 보므로 모바일 값 그대로 — 상세에도 쓴다 |

### 대시보드 — `screen-kit-dashboard.css`

| 부품 | 클래스 | 값과 근거 |
|---|---|---|
| 답 머리 | `.kit-answer` · `-main` · `-label` · `-value` · `-compare` | 라벨 16/600 보조색(화면의 제목) → 큰 수치 40/800(320 폭에서는 틀 폭의 10%로 32까지, 화면 틀 768px 이상 56), 자간 −3% → 비교 한 줄 16/500. 차이는 `<b data-trend="up">` 800 — 늘면 완료 초록, 줄면(`down`) 빨강, 화살표·부호를 함께 |
| 기간 | `.kit-periods` · `.kit-period` | 채운 칩 줄(`.kit-chips` · `.kit-chip`, 앱 CSS) — 고른 것은 검정 채움 + 흰 글자, `aria-pressed`. 앱 화면은 답 머리 위, 넓은 화면은 답 머리 오른쪽 |
| 목표 막대 | `.kit-goal` · `-line` · `-bar` | "목표까지 216,000원 남았어요" 15/600 + 오른쪽 "86%" 17/800 → 막대 10(트랙 선 색, 채움 주 글자색, `--kit-goal-value` 0~1). 막대는 값을 말하는 그림(`role="img"`) |
| 지표 칸 | `.kit-metrics` · `.kit-metric` · `-value` · `-sub` | 회색 채움 칸(모서리 16, 안쪽 16, 사이 8). 라벨 14/600 보조색 · 값 24/800 · 보조 14/500(손봐야 할 것만 `data-tone="danger"` 빨강 700). 좁으면 2열, 600px 이상 한 줄 |
| 두 열 판 | `.kit-board` · `.kit-board-full` | 좁으면 한 열, 960px 이상 본문 \| 320(간격 72). 긴 구역(표)은 `.kit-board-full`로 두 열에 걸친다 |
| 구역 머리 | `.kit-block-head` · `-title` · `-aside` | 앱 CSS의 부품 — 제목 20/800 + 오른쪽 보조 14(단위·전체 보기) |
| 막대 줄 | `.kit-chart` · `-col` · `-bar` · `-value` · `-label` | 높이 200, 막대 사이 8, 위 모서리 6. 무채색 막대 + 강조할 하나만 주 글자색(`data-emphasis`). 값 글자 12/600은 가장 높은 막대와 강조한 막대에만(`chartValueMarks`, 나머지 칸은 빈 줄) — 막대마다 붙이면 어수선하다. 축 12, 단위는 구역 머리에. `role="img"` + 값을 말하는 `aria-label`. 높이는 칸마다 `--kit-chart-value`(0~1). 값 없는 칸은 `data-empty`. 막대는 그림이다 — 요청이 막대를 눌러 값을 보는 기능을 말하지 않으면 버튼으로 만들지 않는다. 버튼으로 만들면 접근 이름이 보이는 글자(시각 "12시", 값 "21.8")로 시작해야 한다 — 덧붙일 말은 뒤에 붙이거나 `.kit-sr` 낭독 글자로(보이는 "11"과 다른 `aria-label`로 덮은 0.25 시험 실행은 axe `label-content-name-mismatch` 11곳) |
| 표 | `.kit-table` · `-name` · `-key` · `-num` · `-sub` | 상자 없음. 머리 12 옅은 글자, 행 1px 선, 숫자 오른쪽 정렬 `tabular-nums`. 화면 틀 600px 미만이면 행마다 "이름 + 핵심 값 / 나머지 한 줄" 목록(머리 행은 낭독 전용) — 열을 빼지 않는다 |
| 상태 | `.kit-status` · `[data-attention]` | 관리 표·긴 목록의 상태·등급 열. 정상 값은 글자 14/500 보조색, 손봐야 할 예외 값(연체·휴면·실패)만 작은 칩(옅은 회색 + 빨강 글자 700, 모서리 6). 모든 행에 칩을 달지 않고, 등급(VIP)·상태를 강조색으로 채우지 않는다(검사 규칙 `filled-status`). 행 안에서 상태를 바꾸는 선택은 윤곽선 꼴. 점 + 글자로 그리지 않는다(검사 규칙 `status-dot`) |
| 순위 목록 | `.kit-ranks` · `.kit-rank` · `-number` · `-text` · `-name` · `-sub` · `-value` | 순위 숫자 17/800 + 사진 48(`.kit-frame`, 모서리 12) + 이름 16/600 · 보조 14/500 + 값 800 |

### 데스크톱 업무 도구 — `screen-kit-desk.css`

| 부품 | 클래스 | 값과 근거 |
|---|---|---|
| 밀도 | `.kit-desk` | 화면 틀(`.kit-screen`)에 함께 붙인다. 기존 부품의 공개 변수만 바꾼다 — 버튼 36(`--kit-button-height`)·작은 버튼 28·글자 14, 탭 40/14·고른 탭 700(`--kit-tab-height`·`--kit-tab-size`·`--kit-tab-current-weight`), 칩 32(`--kit-chip-height`), 검색칸 36 흰 윤곽선(`--kit-search-bg`·`--kit-search-line`). 좌우 여백 `--kit-inline`은 0 — 본문(`.kit-desk-main`)이 여백을 가진다. 모바일 앱 값과 토큰은 그대로 |
| 바깥 틀 | `.kit-desk-shell` · `.kit-desk-nav` · `-brand` · `-nav-label` · `-nav-list` · `-nav-item` · `-nav-count` · `.kit-desk-bar` · `-bar-title` · `.kit-desk-main` | 화면 틀 1024 이상 옆 메뉴 240(옅은 바탕, 항목 36 14/500 보조색, 고른 메뉴 회색 면 + 700, 손볼 수 12/600 옅은 숫자) \| 본문(안쪽 32). 1024 미만은 위 막대 52의 메뉴 버튼 44가 옆 메뉴를 본문 위에 연다(Esc·바깥 누름으로 닫힘). 작업 공간 이름만 — 지어낸 로고 칸 없이. 바깥 틀은 화면 높이를 채운다(`100dvh`, 앞 줄 `100vh`) — 목록이 짧아도 옆 메뉴 면이 아래까지 닿는다. 표가 있는 본문은 머리·도구 줄·표를 최대 폭 840(`--kit-desk-table-max`)으로 묶어 왼쪽에 둔다 |
| 쪽 머리 | `.kit-desk-head` · `.kit-desk-count` · `.kit-desk-actions`(+ `.kit-head-title`·`.kit-head-sub`) | 제목 24/800 + 개수 15/600 옅게 또는 보조 한 줄, 오른쪽 주 버튼 하나 + 윤곽선. 넓어도 24다 — 실측 12곳의 도구 화면 제목은 20~24였다 |
| 상태 탭 줄 | `.kit-tabs` · `.kit-tab` · `.kit-tab-count`(바탕 파일) | 40·14, 탭마다 개수. 상태 드롭다운 대신 |
| 도구 줄 | `.kit-desk-tools` · `.kit-desk-push` · `.kit-desk-filter-value` · `.kit-desk-text-button` | 검색칸(`.kit-search`, 36 윤곽선, 최대 320) · 거르기(윤곽선 36 "등급 **전체**" — 값만 주 글자색 700) · 오른쪽 끝 정렬 글자 버튼(13/600) |
| 데이터 표 | `.kit-table.kit-desk-table` · `.kit-desk-checkcell` · `.kit-desk-menucell` · `.kit-desk-open` · `.kit-desk-sub` · `.kit-desk-em` · `.kit-desk-sort` · `col` 의 `--kit-desk-col` | 대시보드 파일의 상자 없는 표(`.kit-table`)에 밀도만 더한다. 600 이상 머리 40(12/600 보조색), 행 56(두 줄 이름)·48(`data-density="compact"`), 칸 좌우 12·글자 14/500. 이름 칸은 이름 버튼 14/600(최소 높이 24, `::after`로 행 전체를 덮어 옆 패널을 연다) + 둘째 줄 12/500 옅게. 1024 이상 고정 열 폭(`<col style="--kit-desk-col: 128px">`, 이름 열이 남는 폭 — 본문 최대 폭 840 안에서). 정렬 머리는 th의 `aria-sort` + 버튼, 정렬된 열만 주 글자색 + 화살표. 상태는 `.kit-status`(정상 글자, 가벼운 예외 `data-attention="quiet"` 회색 칩, 행동이 필요한 예외 `data-attention` 빨강). 가장 높은 등급만 `.kit-desk-em`(굵게). 고른 행 `data-selected`, 패널이 열린 행 `data-open` — 옅은 회색. 600 미만은 대시보드 파일의 두 줄 행에 정상 상태·체크·행 메뉴를 숨기고 이름의 둘째 줄을 아래 줄 맨 앞으로 |
| 체크 상자 | `.kit-desk-check` · `-input` · `-box` | 실제 `input[type=checkbox]`를 누르는 칸 32 전체에 깐다(보이는 상자 16, 모서리 4). 일부만 고르면 `indeterminate`(가로 막대). 600 미만은 22/44. 상세의 체크 행(`.kit-check`, 행 전체 라벨 22)과 따로 둔 것은 칸 하나짜리 조작이라서다 |
| 일괄 처리 줄 | `tr.kit-desk-bulk` · `.kit-desk-bulk-inner` · `.kit-desk-bulk-count` | 고른 행이 생기면 열 머리 줄(40)이 같은 자리에서 바뀐다 — 옅은 회색, 머리 체크(일부) · "3명 선택" 14/700(`role="status"`) · 작은 윤곽선 버튼 28 · 오른쪽 끝 "선택 해제". 떠 있는 검정 막대가 아니다(초안 비교에서 사용자가 고름) |
| 메뉴 | `.kit-desk-menu-wrap` · `.kit-desk-menu` · `.kit-desk-menu-item` · `.kit-desk-menu-end` | 행 메뉴(더 보기 `.kit-desk-icon` 32)·상태 선택·거르기 버튼이 같은 메뉴다 — 폭 180 이상, 항목 36, 모서리 12, `--shadow-raised`. 고른 항목 700 + 체크, 나머지에 숫자 키 1~N. 아래에 자리가 없으면 위로(`data-side="top"`), 왼쪽으로 넘치면 왼쪽 끝에 맞춘다(`data-align="start"`). 위험한 항목 `data-tone="danger"` |
| 행 안 상태 선택 | `.kit-desk-select` | 윤곽선 28(모서리 8, 1px 진한 선, 흰 면, 13/600 + 꺾쇠). 모든 상태가 같은 꼴, 완료만 보조 글자색(`data-done`). 채우지 않는다 — 주 버튼이 늘 가장 무겁다 |
| 옆 패널 | `.kit-desk-panel` · `-panel-inner` · `-panel-bar` · `-panel-title` · `-panel-body` · `-panel-name` · `-panel-sub` · `.kit-desk-facts` · `.kit-desk-section` · `-section-head` · `-section-title` · `.kit-desk-lines` · `.kit-desk-line-date` · `-line-name` · `-line-value[data-void]` · `.kit-desk-note` · `.kit-desk-inline-form` | 1024 이상 비고정은 바깥 틀(`.kit-desk-shell`)의 셋째 열로 본문 옆에 나란히 붙어(1024~1439는 320·1440 이상은 400, 왼쪽 1px 선·그림자 없음) 표 열을 가리지 않는다. 1024 미만이나 창 고정(`data-fixed`)은 바깥 틀 오른쪽 끝에 놓여 표 위를 덮는 400(스크림 없음, `--shadow-raised`). 안쪽이 화면 위에 붙어 따라온다(sticky, 최대 `100dvh`). 머리 줄 56(제목 14/700 · 이전·다음 32 · 편집 · 닫기). 본문 20 안쪽: 이름 20/800 → 이름-값(라벨 열 64) → 회색 지표 칸 셋(`.kit-metrics`, 값 17/800) → 짧은 줄 목록(날짜 56 · 이름 · 값, 44, 취소는 취소선) → 메모. 패널은 이름 있는 컨테이너라 안쪽 부품이 패널 폭을 본다 |
| 작업 묶음·작업 행 | `.kit-desk-group` · `-group-head` · `-group-title` · `-group-count` · `.kit-desk-fold` · `.kit-desk-columns` · `.kit-desk-tasks` · `.kit-desk-task[data-done]` · `-task-name` · `-task-meta` · `.kit-desk-project` · `.kit-desk-people` · `.kit-desk-priority[data-level]` · `.kit-desk-due[data-today]` · `.kit-desk-due-date` · `.kit-desk-late` | 묶음 머리 40(접기 32 · 제목 15/700 · 개수 · 오른쪽 더하기, 아래 1px 진한 선). 작업 행 44 격자(`--kit-desk-task-columns` — 기본 완료 40 · 이름 · 프로젝트 128 · 함께하는 사람 104 · 우선순위 80 · 마감 152 · 상태 120). 열 이름 줄은 보이기만(`aria-hidden`) — 칸마다 `.kit-sr` 이름. 우선순위는 글자만(긴급만 굵게), 함께하는 사람은 이름 글자, 지난 마감은 "N일 지남" 빨강 600. 1024 미만은 두 줄(이름 / 프로젝트 · 마감 · 우선순위 높음 이상 + 오른쪽 상태 선택, 함께하는 사람은 뺀다, 지났으면 날짜 대신 "N일 지남"만) |
| 완료 원 | `.kit-desk-done` · `-done-input` · `-done-mark` | 보이는 18 원(1.5px), 누르는 칸 32(600 미만 22/44). 완료는 강조색 채움 + 흰 체크 — 사용자가 고른 것이라 채운다 |
| 거르기 옆 칸 | `.kit-desk-browse[data-filters-open]` · `.kit-desk-filters` · `-filters-head` · `-filters-title` · `-filter-group` · `-filter-group-title` · `-filter-group-head` · `.kit-desk-options` · `.kit-desk-option` · `-option-count` | 1024 이상 왼쪽 232 + 목록(간격 48). "조건" 16/800 + "초기화", 묶음마다 위 1px 선 + 접기(제목 14/700), 선택지 줄 32(체크 16 · 이름 14 · 오른쪽 개수 13 옅게, 고르면 600). 개수는 고르면 보일 수(`countOptions`). 1024 미만은 `data-filters-open`일 때만 목록 위에 |
| 고른 조건 칩 | `.kit-chips` · `.kit-chip`(앱 파일) · `.kit-desk-filter-toggle` · `.kit-desk-badge` | 회색 칩 32 + ×, 끝에 "모두 지우기" 글자 버튼. 1024 미만은 맨 앞에 "조건" 윤곽선 알약 36 + 고른 수 배지 20(개수 표식이라 채운다) — 옆 칸을 연다 |
| 정렬 고르기 | `.kit-desk-list-head` · `.kit-desk-sorts` · `.kit-desk-sort-select` | 넓은 폭은 글자 라디오(32, 고른 것 700 주 글자색, 나머지 옅게, 화살표로 옮긴다), 600 미만은 네이티브 선택(16px — iOS 확대 방지) |
| 값 칸이 닻인 목록 행 | `.kit-desk-rows` · `.kit-desk-row` · `.kit-desk-anchor[data-tone]` · `-anchor-value` · `-anchor-sub` · `-row-org` · `-row-title` · `-row-value[data-muted]` · `-row-due` · `.kit-desk-toggle` | 왼쪽 64 회색 칸(모서리 12)에 그 행의 실제 값 — 마감이면 D-day 17/800(3일 이하 빨강 `data-tone="soon"`) + 날짜 12/600, 마감이 없으면 "상시". 가운데 회사 14/600 보조색 → 제목 17/700(링크가 행 전체를 덮는다) → 꼬리표(`.kit-tags`), 오른쪽 값 열 176(15/700, 내규는 보조색) · 켜고 끄는 아이콘 40(스크랩, `aria-pressed`면 채운 아이콘). 600 미만은 마감 칸 대신 아래 줄 "12월 2일 마감 D-2" |
| 쪽 넘김 | `.kit-desk-pager[data-align][data-more]` · `.kit-desk-range` · `.kit-desk-pages` · `.kit-desk-page` · `.kit-desk-gap` · `.kit-desk-more` | 왼쪽 "248명 중 1–12"(가운데 정렬이면 없음), 오른쪽 이전 · 번호 · 다음 32. 지금 쪽은 회색 면 + 700(`aria-current="page"`, 검정 채움 아님). 600 미만은 "더 보기" 윤곽선 48 폭 가득(쓰면 번호를 숨긴다) 또는 번호 44 |
| 좁은 폭 고르기 | `.kit-desk-pick-head` · `.kit-desk-table[data-picking]` · `.kit-desk-bulkbar` | 600 미만에서만 보인다. 목록 머리 "30명 중 1–12 · 선택" → 고르기 모드(체크 22/44가 행 왼쪽, 고른 행 옅은 회색) + 아래 고정 행동 줄(같은 폭 윤곽선 48, 흰 바탕 + 위 선, 안전 영역) |

**누르는 영역.** WCAG 2.2 2.5.8(최소 대상 크기, AA)은 24×24다. 실측 12곳의 데스크톱 표 안 조작은 체크 보이는 16(shadcn/ui·Ant Design·Primer — shadcn은 누르는 칸도 16이라 간격 예외로만 통과), 행 안 선택 약 28(Sentry), 도구 버튼 32~36이었다. 그래서 표 안의 체크는 보이는 16에 누르는 칸 32(행 48~56 안에 든다), 행 안 조작은 28, 아이콘 버튼 32, 도구 줄은 36이다 — 모두 24를 넘는다. 손가락으로 누르는 600 미만 폭에서는 44다(체크·완료 원은 칸 자체를 44로, 보이는 36 버튼은 위아래 4를 덧댄다).

**표와의 관계.** 데이터 표는 대시보드 파일의 상자 없는 표(`.kit-table`)를 그대로 쓴다 — 좁은 화면에서 "이름 + 핵심 값 / 나머지 한 줄"로 바뀌는 규칙(검사 규칙 `table-squeeze`가 보는 컨테이너 쿼리 안의 `display` 변경)도 그 파일 하나에 있다. 데스크 파일은 600 이상의 밀도와 체크·메뉴 칸만 더한다.

### 학습 홈·코스 상세 — `screen-kit-learn.css`

| 부품 | 클래스 | 값과 근거 |
|---|---|---|
| 연속 기록 표식(L1) | `.kit-learn-streak` · `-days` · `-unit` | 앱 머리 오른쪽 끝. 채운 `flame` 20 + 숫자 17/800 + "일" 14/600, 누르는 영역 44. 불꽃은 동 채움 + 같은 계열 잉크 윤곽(보상 그림 — 이름에 flame이 든 내부 변수라 검사 `hue-count`가 UI 색과 따로 센다). 보이는 숫자가 버튼 이름 안에 낱말로 들게 낭독 이름(`.kit-sr`)을 쓴다. 누르면 이번 주 기록·달력 시트 |
| 오늘 목표(L2) | `.kit-learn-goal` · `.kit-learn-ring` · `-ring-track` · `-ring-value` · `-ring-label` · `-ring-done` · `-ring-goal` · `.kit-learn-goal-text` · `-goal-title` · `-goal-sub` | 흰 카드 안. 링 96(선 10, 트랙 선 색, 채움 주 글자색 — 값이라 강조색 채움이 아니다) 가운데 "12분" 24/800 + "/ 20분" 13/500. 링과 글 사이 16, 남은 것 20/800("8분 더 하면 오늘 목표 달성" — 숫자에 색을 칠하지 않는다), 마감 14/500(시각만 700). 링은 `role="progressbar"` |
| 이어서 하기 카드(L3) | `.kit-learn-continue` · `-continue-top` · `-continue-text` · `.kit-learn-cover` · `.kit-learn-kicker` · `.kit-learn-lesson-title` · `.kit-learn-segments` · `.kit-learn-segment[data-state]` · `.kit-learn-continue-row` · `-continue-meta` · `.kit-button.kit-learn-go` | 강조색 채움, 모서리 16, 안쪽 20, 화면에 하나. 윗줄 13/600 흰 70% → 레슨 이름 24/800 두 줄까지 → 칸 막대(레슨 수만큼, 높이 6·사이 4, 지난 칸 흰색·지금 칸 절반·남은 칸 흰 25%, `role="img"`) → 메타 14/500(앞 숫자만 700) → 흰 버튼 52(글자 강조색 700, 채운 `play` 18). 받은 표지만 왼쪽 위 64(모서리 12). 포커스 링은 면 위 글자색으로 뒤집는다 |
| 요일 줄(L4) | `.kit-learn-week` · `.kit-learn-day[data-state][data-today]` · `-day-mark` · `.kit-learn-week-note` | 7칸 같은 폭(월~일). 요일 12/500 옅은 글자 + 원 32: 한 날 강조색 채움 + 흰 체크(해낸 것 — 완료 표시), 아직 안 한 오늘 2px 고리 + 요일 700, 놓친 날 옅은 회색 채움, 앞으로의 날 옅은 선. 상태는 낭독 글자로도. 아래 "최장 41일 · 오늘 목표를 채우면 24일" 13/500 |
| 강의 진도 행(L5) | `.kit-learn-courses` · `.kit-learn-course` · `-course-cover` · `-course-text` · `-course-name` · `-course-sub` · `.kit-learn-progress` · `-progress-value` · `.kit-learn-bar` · `.kit-learn-complete` | 행 전체가 링크, 행 사이 1px 선. 받은 표지만 96×54(16:9, 모서리 8) — 없으면 자리 없이 글 열이 폭을 다 쓴다. 이름 16/700 두 줄 + 강사·단원 13/500 + "46%" 14/800 + 가는 막대 4(트랙 선 색, 채움 주 글자색, `--kit-learn-value` 0~1). 다 들었으면 체크 + "수강 완료" 14/600 보조색 |
| 복습 묶음(L7) | `.kit-learn-terms` · `.kit-learn-term` · `-term-meaning` · `-term-more` · `.kit-learn-review-action` | 회색 채움 칩 32(모서리 8, 단어 14/700 + 뜻 13/500 보조색) 3~5개 + "외 4개" 13/600 + 윤곽선 버튼 48 폭 가득. 표 행으로 펼치지 않는다 |
| 주간 막대 + 목표선 | `.kit-learn-chart` · `.kit-learn-goal-line` · `.kit-learn-legend` | 대시보드 파일의 막대 줄(`.kit-chart`, 높이 168)에 점선 목표선 하나. 지난 7일(오늘이 오른쪽 끝), 값 글자는 가장 높은 막대와 오늘만, 오늘만 주 글자색. 선 높이는 `--kit-learn-goal`(0~1) — 목표가 가장 큰 값보다 크면 축을 목표까지 늘린다(`goalLineShare`의 `max`를 `BarChart`에) |
| 학습 홈 판 | `.kit-learn` · `.kit-learn-board` · `.kit-learn-main` · `.kit-learn-side` · `[data-order]` | 회색 바탕(`.kit-canvas`) 위 흰 카드. DOM은 본문 열(이어서 하기·코스·복습) → 옆 열(목표·요일·주간)이고, 좁으면 두 열 상자를 풀어(`display: contents`) `data-order` 1~6으로 목표 → 이어서 하기 → 요일 → 코스 → 복습 → 주간 순서에 놓는다. 옆 열 덩어리에는 누르는 것이 없어 Tab 순서는 두 폭에서 보이는 순서와 같다. 화면 틀 960 이상이면 1120 가운데, 제목 40/800, 본문 \| 360(간격 24), 카드 안쪽 32, 레슨 이름 32 |
| 단원 묶음(L6) | `.kit-learn-head-progress` · `-head-note` · `.kit-learn-unit` · `-unit-title` · `-unit-head` · `-unit-no` · `-unit-text` · `-unit-name` · `-unit-meta` · `-unit-chevron` · `-unit-note` | 쪽 머리(`.kit-head`) 아래 진도 줄 + "레슨 13개 중 6개 끝냄". 단원은 1px 선으로 나누고, 머리 68은 제목 안의 버튼(`aria-expanded`): 번호 칸 24(모서리 6, 회색, 13/800) + 이름 16/700 + "레슨 5개 · 38분" 13/500 + 꺾쇠 44(펴면 위를 본다, 200ms). 잠긴 단원은 "2단원을 끝내면 열려요" 13 |
| 레슨 행(L6) | `.kit-learn-lessons` · `.kit-learn-lesson[data-state]` · `.kit-learn-state` · `-lesson-name` · `-lesson-no` · `-lesson-time` · `.kit-learn-resume` | 행 48. 상태 원 20(24 칸 가운데 — 단원 번호 칸과 같은 세로선): 완료 강조색 채움 + 흰 체크 12, 지금 2px 고리 + 점 8(`aria-current="step"`, 이름 700), 남음 회색 테 1.5(흰 면 3:1), 잠김 자물쇠 16(링크가 아니다, 이름 보조색). "01" 600 옅은 글자 + 이름 15/500(단원 이름과 같은 선 56에서 시작) + 오른쪽 시간 13 `tabular-nums`. 상태 이름은 낭독 글자로도. 아래 하단 고정 바(`.kit-actionbar[data-align=center]`) "▶ 레슨 3 이어서 하기" |

### 커뮤니티 목록·글 상세 — `screen-kit-community.css`

| 부품 | 클래스 | 값과 근거 |
|---|---|---|
| 인기 글 순위(C6) | `.kit-comm-popular` · `-popular-list` · `-popular-row` · `.kit-comm-rank` · `-popular-title` | 상자 없이 행 3개(48). 구역 머리 20/800 + "공감 많은 순" 14 보조색. 순위 숫자 20/800(폭 24, 주 글자색 — 색을 칠하지 않는다) + 제목 15/600 한 줄 말줄임 + 오른쪽 반응 수. 순위는 `ol`의 순서가 말한다 |
| 반응 수 | `.kit-comm-count` · `.kit-comm-counts` | 회색 선 아이콘 16(`message`·`heart`) + 13/500 옅은 글자 `tabular-nums`, 사이 12. 목록에서는 빨강을 쓰지 않는다 |
| 글 행(C1) | `.kit-comm-feed` · `.kit-comm-post` · `-post-text` · `.kit-comm-category` · `-post-title` · `.kit-comm-excerpt` · `-post-foot` · `.kit-comm-meta` | 행 전체가 링크, 위아래 16, 행 사이 1px 선. 분류 13/500 보조색(꼬리표 아님) → 제목 16/700 두 줄 → 본문 첫 줄 14 보조색 한 줄 → 메타 13/500 옅은 글자("망원2동 · 1시간 전") ↔ 반응 수. 글자만 있는 행 약 110 |
| 썸네일·사진 수(C2) | `.kit-comm-thumb` · `.kit-comm-photo-count` | 받은 사진이 있는 글만 오른쪽 72(모서리 8, 글 열 위쪽 맞춤). 장수는 오른쪽 아래 검정 60% 알약 20 + 흰 12/700 "+2"(보이는 한 장 말고 남은 수, 아이콘 없이) |
| 글쓰기(C7) | `.kit-comm-write[data-fixed]` | 목록 끝에 둔다. 강조색 채운 알약 52 + `pencil` 18 + 15/700, `--shadow-raised`(떠 있는 것). 기본 sticky — 스크롤하는 동안 오른쪽 아래 16에 뜨고, 끝에서는 마지막 글 아래 제자리라 글을 가리지 않는다. 앱 셸이면 `data-fixed`, 하단 탭 바가 있으면 `--kit-comm-write-bottom`을 탭 바 높이 + 16 |
| 글 머리 | `.kit-comm-head` · `.kit-comm-category` · `.kit-comm-title` | 상단 바(뒤로) 아래 분류 13 → 제목 24/800 |
| 작성자 줄(C3) | `.kit-comm-author` · `.kit-comm-avatar[data-size]` · `.kit-comm-who` · `-name` · `-who-meta` | 아바타 40 + 이름 15/700 + 메타 13/500 + 오른쪽 더 보기 44. 아바타는 받은 사진, 없으면 옅은 회색 원 + 사람 선 아이콘(40은 22, 댓글 32는 18, 답글 24는 14). 이름 첫 글자·색을 넣지 않는다. 그림은 장식(`aria-hidden`) — 이름이 옆 글자다 |
| 본문 | `.kit-comm-article` | 16, 행간 1.6, 문단 사이 12 |
| 글 사진 묶음(C8) | `.kit-comm-photos[data-layout]` · `.kit-comm-photo` · `.kit-comm-photo-pill` | `photoLayout`대로 — 1장 폭 가득 4:3, 2장 나란히 1:1, 3장부터 가로로 넘기는 줄(240, 사이 8, 끝 칸 반쯤 보임, 스냅) + 사진마다 오른쪽 위 "1/3" 알약. 줄은 포커스를 받아 화살표·Home·End로 넘긴다(손으로 넘긴 자리에서 이어서). 모서리 12 |
| 반응 막대(C4) | `.kit-comm-reactions` · `.kit-comm-like[aria-pressed]` · `-reaction-text` · `-reaction-end` | 본문 아래 한 줄. 공감 토글 윤곽선 알약 36(누르는 영역 44, `heart` 18 + "공감 31" 14/600) — 누르면 하트만 `--color-danger` 채움 + 수 700, 방금 누른 때만 한 번 튄다(transform). "댓글 14" 14/600 보조색, 오른쪽 끝 저장·공유 아이콘 버튼 44 |
| 댓글(C5) | `.kit-comm-comments` · `-comments-title` · `.kit-comm-thread` · `.kit-comm-comment` · `-comment-main` · `-comment-head` · `-comment-name` · `.kit-comm-writer` · `-comment-meta` · `-comment-body` · `-comment-actions` · `.kit-comm-text-button[aria-pressed]` · `.kit-comm-replies` · `.kit-comm-more` | 구역 띠(`.kit-band`) 뒤 "댓글 14" 20/800. 아바타 32 + 이름 14/700 + 메타 12/500 + 본문 15 행간 1.5 + 글자 버튼 "공감 2 · 답글 달기" 13/600(32, 누르는 영역 44). 답글은 44 들여쓰고 아바타 24, 글쓴이면 "글쓴이" 옅은 회색 칩 20(12/600). 맨 아래 "댓글 9개 더 보기" 15/600 |
| 댓글 입력 바(C9) | `.kit-comm-composer[data-docked]` · `-composer-input` · `.kit-comm-send` | 화면의 맨 끝 요소. 높이 64(+ 안전 영역), 회색 채운 입력 44(알약, 16px — iOS 확대 방지) + "등록" 15/700(글이 없으면 잠긴 옅은 글자). 기본은 본문 끝 제자리, `data-docked`면 아래에 붙는다(sticky). React의 `Composer`는 반응 막대(`anchor`)가 바 높이만큼 올라간 뒤에만 붙인다(`composerDock`) — 본문을 읽는 동안 공감 버튼을 가리지 않는다 |

### 랜딩(서비스 소개) — `screen-kit-landing.css`

| 부품 | 클래스 | 값과 근거 |
|---|---|---|
| 상단 내비 | `.kit-land-nav` · `-nav-inner` · `.kit-land-brand` · `-nav-menu` · `-nav-links` · `-nav-link` · `-nav-cta` | `position: sticky` 상단 고정 + 반투명 유리 배경(`blur(12px)`), 아래 1px 선. 안쪽 최대 1120(`--kit-land-max`), 최소 높이 64. 브랜드 17/700(누르는 높이 44), 링크 14/500(`aria-current="page"`면 600), 오른쪽 주 CTA 하나. 720 미만은 메뉴 줄이 2행으로 내려가 가로 스크롤(포커스 링 안쪽 `-2px`), 720 이상은 한 줄 가운데 배치 |
| 히어로 | `.kit-land-hero[data-layout]` · `-hero-inner` · `-hero-copy` · `-hero-title` · `-hero-lead` · `-hero-actions` · `-hero-note` · `-hero-visual` · `.kit-land-visual-desktop` · `.kit-land-visual-mobile` | `center`(기본 — 제목·한 줄 안내·버튼은 가운데, 리드 문단은 `fit-content` + 왼쪽 정렬이라 여러 줄일 때도 시작선이 흔들리지 않는다)와 `split`(960 이상 `1fr \| 1.15fr` 좌우 배치). 제목 32/700(720 이상 40/700, `--kit-land-hero-size`), 리드 16 최대 65ch. 시각물은 테두리·배경 없는 슬롯(`role="img"` + `aria-label`, 모서리 16) — `mobileVisual`을 주면 720 미만에서 `.kit-land-visual-mobile`만 보인다 |
| 기능 교차 구역 | `.kit-land-feature[data-flip]` · `-feature-inner` · `-feature-copy` · `.kit-land-section-head` · `.kit-land-eyebrow` · `.kit-land-section-title` · `.kit-land-section-desc` · `.kit-land-points` · `.kit-land-point` · `-point-icon` · `.kit-land-feature-visual` | 윗줄 `.kit-land-eyebrow`(14/600 강조 글자색) → 구역 제목 24/700(720 이상 32/700) → 설명 16 → 체크포인트 목록(15/500 + 아이콘 20). 720 이상 2열 교차(`data-flip="true"`면 `order: -1`로 시각물을 왼쪽에 — 시각물이 순수 그림이라 키보드 Tab 순서가 어긋나지 않는다) |
| 요금제 | `.kit-land-pricing` · `-pricing-inner` · `-pricing-top` · `.kit-land-billing` · `-billing-btn[aria-pressed]` · `.kit-land-plans` · `.kit-land-plan[data-featured]` · `-plan-head` · `-plan-title-row` · `-plan-name` · `-plan-badge` · `-plan-desc` · `-plan-price-row` · `-plan-price` · `-plan-unit` · `-plan-saving` · `-plan-features` · `-plan-feature` · `-plan-action` | 월간/연간 결제 알약 토글(44 높이, 고른 쪽 흰 면 + 600, 누를 때 축소). 카드 열은 720 이상 `repeat(auto-fit, minmax(220px, 1fr))` 같은 규격, 안쪽 여백 24(960 이상 32). 추천 플랜 하나만 `data-featured="true"`(2px 강조색 테두리 + 연한 강조 틴트 배경 + 작은 배지). 가격 32/700 `tabular-nums`, 연간 절약률(`savingsPercent`)·표시 금액은 `resolvePlanPrice`가 한 곳에서 계산한다. 끝 행동 버튼은 `margin-block-start: auto`로 같은 바닥 선에 맞춘다 |
| 자주 묻는 질문 | `.kit-land-faq` · `-faq-inner` · `-faq-list` · `-faq-item` · `-faq-q` · `-faq-chevron` · `-faq-a` | 최대 760(`--kit-land-faq-max`) 가운데 열. 네이티브 `<details>`/`<summary>`로 키보드·스크린 리더 동작을 그대로 쓰고, 위아래 1px 선으로 나눈다. 질문 16/600(누르는 높이 44 이상) + 꺾쇠(열리면 180도 회전, 200ms, `prefers-reduced-motion`에서 끔), 답변 15 최대 65ch |
| 마지막 행동 띠 | `.kit-land-cta-band[data-surface]` · `-cta-inner` · `-cta-copy` · `-cta-title` · `-cta-desc` · `-cta-actions` | 모서리 24(`--kit-land-cta-radius`), 720 이상 `1fr \| auto` 배치. `data-surface="soft"`(기본 — `--color-accent-soft` 바탕 + 주 글자색) 또는 `data-surface="solid"`(`--color-accent` 채움 + `--color-on-accent` 글자, 안쪽 `.kit-button`·포커스 링 색을 자동 반전) |
| 푸터 | `.kit-land-footer` · `-footer-inner` · `-footer-top` · `-footer-brand` · `-footer-logo` · `-footer-desc` · `-footer-cols` · `-footer-heading` · `-footer-list` · `-footer-link` · `-footer-footnote` | 위 1px 선 + `--color-canvas` 바탕. 720 이상 브랜드 열(`minmax(220px, 1fr)`) \| 링크 열(`minmax(0, 2fr)`, `auto-fit` 140px 열), 링크 최소 높이 32, 맨 아래 1px 선 + 사업자·법적 안내 12px |

**근거.** 앱 화면의 홈·주문 내역·대시보드·설정 꼴은 국내 서비스 19곳·해외 제품 32곳·디자인 시스템 15곳의 실측과 캡처를 본 뒤 그린 초안을 사용자가 눈으로 승인한 것이다(2026-11-30). 상세의 옵션·하단 바는 상 받은 화면 조사(공개 화면 46쪽)에서 보지 못했다 — 목록·예약에서 통한 원칙을 옮기고 사용자가 초안을 승인했다. 설정은 레퍼런스 앱 30곳 161장의 다수(폭 가득 목록)와 다르다 — 아래 "관례와 다른 곳"에 있다.

## 사용 방법 — React

앱 홈·메뉴 목록. 상품 칸은 사진이 있으면 `PhotoFrame`, 없으면 `NoPhoto`(회색 칸 + 선 아이콘)다 — 가게 전체 메뉴에서 사진 없는 항목이 4개 중 1개를 넘으면 `listKindOf`가 `rows`를 돌려주고 목록 전체가 행 목록(`ul.kit-list` + `layout="rows"`, 사진이 없는 행은 `media` 없이)이 된다. 분류 칸은 그 분류에서 가장 많이 팔린 메뉴의 사진이고, 사진이 없는 분류(음료)만 선 아이콘이다. 고른 분류는 고리 + 굵은 이름, 채운 고름은 정렬 칩 줄 하나다.

```tsx
import { ActionBar, NoPhoto, PhotoFrame, ProductCell } from './ScreenKit'
import { AppBar, CategoryRow, ChipRow, SearchField } from './ScreenKitApp'
import { listKindOf } from './productList'
import { BottomNav } from './BottomNav' // bottom-nav 패턴
import { Icon } from './Icon' // layout-principles — 선 아이콘

const HomeScreen = ({ allItems, items, cart }) => {
  // 가게 전체 메뉴로 한 번 — 사진 없는 항목이 4개 중 1개를 넘으면 'rows'. 분류·검색으로 거른 items로 다시 재지 않는다
  const kind = listKindOf({ items: allItems, hasPhoto: (item) => Boolean(item.photo) })
  return (
  <main className="kit-screen kit-app">
    <AppBar title="성수 국수집" actions={<a className="kit-icon-button" href="/cart"><CartIcon /><span className="kit-sr">장바구니, 담은 메뉴 </span><span className="kit-count">{cart.count}</span><span className="kit-sr">개</span></a>} />
    <p className="kit-appbar-sub"><b>★ 4.8</b><span>후기 1,284</span><span aria-hidden="true">·</span><span>픽업 15분</span></p>
    <SearchField label="메뉴 검색" placeholder="메뉴를 찾아보세요" value={query} onChange={setQuery} />
    <CategoryRow label="메뉴 분류" value={category} onChange={setCategory}
      options={[
        { value: 'all', label: '전체', icon: <Icon name="category" size={26} /> },
        { value: 'noodle', label: '국수', photo: '/photos/janchi.webp' }, // 국수 중 가장 많이 팔린 메뉴의 사진
        { value: 'kalguksu', label: '칼국수', photo: '/photos/deulkkae.webp' },
        { value: 'drink', label: '음료', icon: <Icon name="coffee" size={26} /> }, // 사진이 없는 분류 — 그 칸만 아이콘
      ]} />
    <ChipRow label="정렬" value={sort} onChange={setSort} options={[{ value: 'popular', label: '인기순' }, { value: 'price', label: '낮은 가격순' }]} />
    <div className="kit-block-head" data-inset=""><h2 className="kit-block-title">오늘 많이 찾은 메뉴</h2><p className="kit-block-aside">메뉴 {items.length}개</p></div>
    <ul className={kind === 'grid' ? 'kit-grid' : 'kit-list'}>
      {items.map((item, index) => (
        <ProductCell key={item.id} layout={kind} name={item.name} href={`/menu/${item.id}`} price={item.priceText}
          rank={index < 3 ? index + 1 : undefined} tags={item.tags} note={item.left} noteTone={item.left ? 'danger' : undefined} soldOut={item.soldOut}
          onAdd={() => add(item.id)} count={cart.countOf(item.id)}
          // 사진이 없으면 격자는 회색 칸 + 선 아이콘, 행 목록은 썸네일 자리 없음 — 다른 메뉴의 사진·그림으로 채우지 않는다
          media={item.photo ? <PhotoFrame src={item.photo} alt="" /> : kind === 'grid' ? <NoPhoto icon={<Icon name={item.icon ?? 'utensils'} size={40} strokeWidth={1.5} />} /> : undefined} />
      ))}
    </ul>
    {cart.count > 0 && <ActionBar label={`${cart.count}개 · ${cart.totalText} 주문하기`} align="center" />}
    <BottomNav items={TABS} path="/home" />
  </main>
  )
}
```

`tags`는 짧은 특징(멸치 육수·곱빼기 가능), `note`는 서둘러야 할 사실(오늘 3그릇 남았어요) 하나다. 정렬·순위에 쓰라고 받은 주문 수·후기 수는 칸에 줄로 더하지 않는다. `count`를 주면 담기 원 위에 담은 수 배지가 붙고, 버튼 이름이 "잔치국수 담기, 담은 수 1개"가 된다(다른 언어는 `labels.inCart`).

**사진 분류 줄을 쓸지.** 음식·상품처럼 분류마다 대표 사진을 고를 수 있는 홈·목록의 분류 줄은 사진 분류 줄이 기본이다. `categoryRowKind({ categories })`("전체" 빼고)가 `'chips'`를 돌려주면 `CategoryRow` 대신 `ChipRow`로 그리고, 정렬은 목록 머리의 글자 버튼(`.kit-list-sort`)으로 내린다 — 채운 고름 줄이 둘이 되지 않게.

- 받은 사진이 하나도 없다. 사진이 없는 분류가 몇 개 섞인 것은 괜찮다 — 그 칸만 회색 원 + 선 아이콘이고 줄은 그대로다.
- 이름 하나라도 66 칸의 한 줄을 넘는다(13px로 한글 다섯 자, 영문 아홉 자 안팎 — `categoryLabelEm`이 어림한다).
- 분류가 10개를 넘는다.
- 분류가 아니라 거르는 조건(맵기·1인분·포장 가능)이다 — 글자로는 알 수 없으니 화면을 만드는 쪽이 칩 줄로 정한다.

분류 칸의 사진은 그 분류에 속한 실제 항목의 사진이다. 다른 분류의 사진을 빌리거나(칼국수 칸에 잔치국수 사진) 비슷한 사진으로 채우지 않는다 — 그림이 거짓을 말한다. 그림 아이콘(`illustrations.ts`)·첫 글자·사진 대역 그림(`art--food`)도 칸에 넣지 않는다. 58px에서 무엇인지 안 읽히거나 이모지 스티커처럼 튄다(2026-11-30 초안 비교). 분류 이름은 요청 그대로 둔다.

**사진 없는 상품·메뉴 칸**(사용자 결정 2026-12-01). 그 항목의 실제 사진만 쓴다 — 다른 항목의 사진을 빌리지 않고, 사진 자리를 그림(콘텐츠 그림·그림 아이콘 접시)으로 지어 채우지 않는다. `listKind`(`productList.ts`)가 가게(목록) 전체 항목으로 한 번 정한다 — 분류·정렬·검색으로 거른 뒤에도 그 꼴을 유지한다(사용자 결정 2026-12-01). 보이는 목록마다 다시 재면 같은 화면에서 분류를 바꿀 때 격자와 행 목록이 오간다. 거른 목록이 격자면 그 안의 사진 없는 칸은 회색 칸 + 선 아이콘이다.

1. 가게 전체 항목에서 사진 없는 항목이 4개 중 1개 이하(8개면 2개 이하)면 사진 격자를 그대로 두고 빈 칸만 옅은 회색 칸 + 선 아이콘(`NoPhoto` · `.kit-cell-none` — 뜻이 가장 가까운 선 아이콘, 없으면 음식 `utensils`·물건 `package`. 분류 줄의 사진 없는 칸과 같은 말투)이다.
2. 그보다 많으면 목록 전체를 행 목록으로 바꾼다(`ProductCell layout="rows"` · `ul.kit-list`) — 글자 열 + 오른쪽 썸네일 96(모서리 12), 사진이 없는 행은 썸네일 자리 없음, 순위 칩은 이름 앞, 순서는 그대로. 사진이 있는 행의 품절은 썸네일 위 알약, 없는 행은 꼬리표 줄 맨 앞의 굵은 꼬리표 "품절"(채우지 않는다).
3. 사진이 하나도 없으면 썸네일 없는 행 목록이다.
4. 상세에 사진이 없으면 사진 머리(`.kit-hero`)를 두지 않고 상단 바(`.kit-topbar`) 아래 바로 이름 묶음이다.

초안 다섯 가지를 그려 사용자가 골랐다 — 색 바탕 접시 + 그림 아이콘(사진 옆에서 스티커처럼 튄다), 회색 칸 + 선 아이콘(고름 — 적을 때), 회색 칸 + 이름 조판(바로 아래 이름과 같은 말이 두 번), 사진 있는 것만 격자 + 나머지 행(순위·정렬 순서가 깨진다), 행 목록(고름 — 많을 때). 상세의 회색 머리는 비어 보였다.

주문 내역 카드. 상태는 점이 아니라 큰 굵은 글자 + 진행 단계, 지난 주문은 상태 칩이다.

```tsx
import { PhotoFrame } from './ScreenKit'
import { AppBar, ChipRow, ItemRow, StateChip, Steps } from './ScreenKitApp'

<main className="kit-screen kit-app kit-canvas">
  <AppBar title="주문 내역" />
  <ChipRow label="주문 거르기" value={filter} onChange={setFilter} options={FILTERS} />
  <section className="kit-card" aria-label="진행 중인 주문">
    <div className="kit-card-head"><span>포장 · 오늘 18:42 주문</span><a className="kit-card-link" href="/orders/1842">주문 상세 ›</a></div>
    <p className="kit-state-title">조리 중이에요</p>
    <p className="kit-state-sub"><b>18:57</b>에 가져가실 수 있어요 · 약 12분</p>
    <Steps label="주문 진행" steps={['주문 접수', '조리 중', '픽업 준비 완료']} current={1} />
    <ItemRow media={<PhotoFrame src="/photos/janchi.webp" alt="" />} name="잔치국수 2, 손만두 1" sub="메뉴 3개 · 카드 결제" value="21,500원" />
    <div className="kit-actions">
      <a className="kit-button kit-button-outline kit-button-small" href="tel:…">가게에 전화</a>
      <a className="kit-button kit-button-outline kit-button-small" href="/map">길 안내</a>
    </div>
  </section>
  <article className="kit-card">
    <div className="kit-card-head"><span>11월 24일 (월) · 포장</span><StateChip tone="danger">취소됨</StateChip></div>
    <ItemRow media={<PhotoFrame src="/photos/bibim.webp" alt="" />} name="비빔국수 1, 손만두 1" sub="가게 사정으로 취소돼 14,700원을 환불했어요" />
  </article>
</main>
```

예약 화면. 시간 칸은 코어로 구간을 고르고, 칸은 클래스로 그린다.

```tsx
import { useState } from 'react'
import { Field, FieldGroup, PageHead, SummaryPanel } from './ScreenKit'
import { inSlotRange, pickSlotRange, slotRangeTime, timeSlots, type SlotRange } from './slotRange'

const SLOTS = timeSlots({ from: '09:00', to: '12:00' })
const BOOKED = new Set([2, 3]) // 10:00·10:30

const BookingScreen = () => {
  const [range, setRange] = useState<SlotRange>(null)
  const time = slotRangeTime({ slots: SLOTS, range })
  return (
    <main className="kit-screen">
      <PageHead title="회의실 예약" sub="오늘부터 7일 안에서 30분 단위로 예약할 수 있어요." />
      <div className="kit-split">
        <div>
          <section className="kit-section" aria-labelledby="time-title">
            <div className="kit-section-head">
              <h2 id="time-title" className="kit-section-title">시간</h2>
              <p className="kit-section-hint">시작 칸과 끝 칸을 차례로 눌러 주세요</p>
            </div>
            <div className="kit-slot-band">
              <p className="kit-slot-label">오전</p>
              <ul className="kit-slots">
                {SLOTS.map((slot, index) => (
                  <li key={slot}>
                    <button
                      type="button"
                      className="kit-slot"
                      disabled={BOOKED.has(index)}
                      aria-label={BOOKED.has(index) ? `${slot} 예약됨` : undefined}
                      aria-pressed={BOOKED.has(index) ? undefined : inSlotRange({ range, index })}
                      onClick={() => setRange(pickSlotRange({ range, index, blocked: BOOKED }))}
                    >
                      {slot}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <section className="kit-section" aria-labelledby="who-title">
            <div className="kit-section-head">
              <h2 id="who-title" className="kit-section-title">예약자</h2>
            </div>
            <FieldGroup labelledBy="who-title">
              <Field label="이름" autoComplete="name" />
              <Field label="연락처" inputMode="tel" autoComplete="tel" placeholder="010-0000-0000" />
            </FieldGroup>
          </section>
        </div>
        <SummaryPanel
          title="예약 요약"
          answer={time && `${time.from} – ${time.to}`}
          placeholder="시간을 골라 주세요"
          totalLabel="합계"
          total={time ? `${(time.minutes / 60) * 15000}원` : '0원'}
          action={<button type="submit" className="kit-button" disabled={!time}>예약하기</button>}
        />
      </div>
    </main>
  )
}
```

## 사용 방법 — 순수 HTML·JS (React 없음)

바탕 `screen-kit.css`에 그 화면의 CSS 하나(목록 `-list`, 예약 `-form`, 상세 `-detail`, 설정 `-settings`, 대시보드 `-dashboard`)를 불러오고 마크업만 맞춘다. 아래 격자는 네 칸 중 한 칸만 사진이 없어 격자 그대로다(넘으면 `ul.kit-list` 행 목록 — 마크업은 `screen-kit-list.css`의 "행 목록" 주석).

```html
<main class="kit-screen">
  <div class="kit-head">
    <h1 class="kit-head-title">오늘 구운 빵</h1>
    <p class="kit-head-sub">성수점 · 주문하면 10분 뒤 픽업</p>
  </div>
  <ul class="kit-grid">
    <li class="kit-cell">
      <div class="kit-cell-media">
        <div class="kit-frame kit-cell-none" aria-hidden="true"><!-- icons.ts의 utensils 선 아이콘 40 --></div>
        <button type="button" class="kit-cell-add"><!-- 더하기 아이콘 aria-hidden --><span class="kit-sr">소금빵 담기</span></button>
      </div>
      <p class="kit-cell-name">소금빵</p>
      <p class="kit-cell-price"><span>3,500원</span></p>
      <p class="kit-cell-note">오전 11시에 나와요</p>
    </li>
    <!-- 사진이 있는 칸 셋(<img class="kit-frame" src="…" alt="">) -->
  </ul>
</main>
```

사진 카드(장소·상품을 사진으로 고르기) — 라디오를 숨겨 두어 화살표 키와 폼 제출은 브라우저가 한다.

```html
<fieldset class="kit-choices">
  <legend class="kit-sr">회의실</legend>
  <label class="kit-choice">
    <input class="kit-choice-input" type="radio" name="room" value="small" checked />
    <span class="kit-frame art art--room art--sand" style="--kit-frame-ratio: 4 / 3" aria-hidden="true"></span>
    <span class="kit-choice-name">작은방 <span class="kit-choice-mark" aria-hidden="true">선택됨</span></span>
    <span class="kit-choice-meta">4인 · 시간당 15,000원</span>
  </label>
</fieldset>
```

사진 분류 줄은 `references/markup.md`의 마크업에 `categoryRow.ts`의 `fitCategoryRow(줄)`을 한 번 붙인다(끝 칸 간격·걸친 칸으로 넘기기). `categoryRow.ts`는 목록 CSS와 함께 복사한다 — 순수 JS면 타입 표기만 벗겨 `categoryRow.js`로 두고 `import { fitCategoryRow } from './categoryRow.js'`. 칸을 JS로 나중에 그려도 된다(줄의 자식이 바뀌면 다시 잰다). 누르면 고른 칸의 `aria-pressed`만 바꾼다.

시간 칸은 `slotRange.ts`의 `pickSlotRange`를 눌릴 때마다 불러 구간을 바꾸고, 각 칸의 `aria-pressed`를 `inSlotRange`로 다시 쓴다. 날짜 띠는 `<button class="kit-day" aria-pressed="true|false">`에 `<span class="kit-day-week">`·`<span class="kit-day-date">`를 넣는다. 월·요일 전체 이름이 필요하면 `aria-label`로 보이는 글자를 덮지 말고 `<span class="kit-sr">11월</span>`처럼 낭독 전용 글자를 덧붙인다 — 보이는 "토 28"과 다른 접근 이름("11월 28일 토요일")은 음성 명령으로 누를 수 없다(axe `label-content-name-mismatch`, 0.21 시험 실행에서 7곳).

## 사용 방법 — 상세·설정·대시보드 (React)

메뉴 상세. 합계는 늘 (기본가 + 고른 옵션) × 수량 한 곳에서 계산하고, 하단 바를 화면의 맨 끝에 둔다.

```tsx
import { ActionBar, PhotoFrame } from './ScreenKit'
import { CheckList, OptionSection, PickGroup } from './ScreenKitDetail'
import { QuantityStepper } from './QuantityStepper' // quantity-stepper 패턴

<main className="kit-screen">
  <div className="kit-column">
    <div className="kit-hero">
      <PhotoFrame src="/photos/janchi.webp" alt="잔치국수" loading="eager" />
      <div className="kit-hero-bar">
        <a className="kit-hero-button" href="/menu" aria-label="뒤로"><ChevronLeft /></a>
        <button type="button" className="kit-hero-button" aria-label="공유"><Share /></button>
      </div>
      <span className="kit-hero-count"><span className="kit-sr">사진 </span>1 / 3</span>
    </div>
    <div className="kit-info">
      <h1 className="kit-info-name">잔치국수</h1>
      <p className="kit-info-price">7,000원</p>
      <p className="kit-info-desc">멸치와 다시마로 우린 맑은 육수에 소면을 말았어요.</p>
      <ul className="kit-info-meta"><li><b>15분</b> 뒤 픽업</li><li>오늘 <b>42그릇</b> 남음</li></ul>
    </div>
    <div className="kit-band" />
    <OptionSection title="면 양" hint="하나 선택" titleId="size">
      <PickGroup name="size" labelledBy="size" value={size} onChange={setSize}
        options={[{ value: 'regular', label: '보통' }, { value: 'large', label: '곱빼기', extra: '+1,500원' }]} />
    </OptionSection>
    <OptionSection title="추가" hint="여러 개 선택" titleId="addon">
      <CheckList labelledBy="addon" values={addons} onChange={setAddons}
        options={[{ value: 'egg', label: '달걀지단 더', price: '+1,000원' }]} />
    </OptionSection>
    <section className="kit-option kit-qty" aria-labelledby="qty">
      <h2 id="qty" className="kit-option-title">수량</h2>
      <QuantityStepper value={count} onChange={setCount} min={1} max={20} label="잔치국수 수량" />
    </section>
    <ActionBar label="담기" total={won(totalOf({ size, addons, count }))} onClick={add} />
  </div>
</main>
```

설정. 회색 바탕 위 흰 둥근 묶음이다. 스위치는 `switch` 패턴의 `Switch`를 행 안에 넣는다 — `className="kit-row-switch"`와 보이는 `label`만 주면 행 전체가 누르는 영역이 된다.

```tsx
import { AppBar } from './ScreenKitApp'
import { ProfileRow, SettingsGroup, SettingsRow } from './ScreenKitSettings'
import { Switch } from './Switch' // switch 패턴

<main className="kit-screen kit-app kit-canvas">
  <div className="kit-column">
    <AppBar title="설정" size="sub" leading={<a className="kit-icon-button" href="/my" aria-label="뒤로"><ChevronLeft /></a>} />
    <ProfileRow name="김국수" sub="010-****-2817" avatar={<UserIcon filled />} action={<a className="kit-profile-action" href="/my/profile">내 정보 수정</a>} />
    <SettingsGroup label="알림" note="혜택 알림은 밤 9시부터 아침 8시까지 보내지 않아요.">
      <li className="kit-row"><Switch className="kit-row-switch" label="주문 알림" checked={order} onChange={setOrder} /></li>
      <li className="kit-row"><Switch className="kit-row-switch" label="이벤트·혜택 알림" checked={promo} onChange={setPromo} /></li>
    </SettingsGroup>
    <SettingsGroup label="화면">
      <SettingsRow label="언어" value="한국어" href="/settings/language" />
      <SettingsRow label="테마" value="기기 설정 따름" onClick={openThemeSheet} />
      <SettingsRow label="앱 버전" value="3.2.0 최신" /> {/* href·onClick이 없으면 읽기만 하는 줄 */}
    </SettingsGroup>
    <div className="kit-text-links">
      <button type="button" className="kit-text-link" onClick={logout}>로그아웃</button>
      <a className="kit-text-link kit-text-link-danger" href="/settings/leave">탈퇴하기</a>
    </div>
  </div>
</main>
```

대시보드. 견본 숫자는 한곳에 모으고 지표·막대·표를 같은 데이터에서 계산한다.

```tsx
import { AnswerHead, BarChart, Goal, Metrics, Periods } from './ScreenKitDashboard'

<main className="kit-screen kit-app">
  <Periods label="기간" value={period} onChange={setPeriod} options={PERIOD_OPTIONS} />
  <AnswerHead
    label="오늘 매출 · 18:42 기준"
    value="1,284,000원"
    compare={<><b data-trend="up"><ArrowUp />+96,000원 (8.1%)</b> 지난주 금요일보다</>}
  />
  <Goal label="목표까지 216,000원 남았어요" value="86%" ratio={0.856} name="목표 1,500,000원의 86%" />
  <Metrics items={[{ label: '주문', value: '148건', sub: '지난주 139건' }, { label: '픽업 대기', value: '3건', sub: '6분째 기다리는 주문', tone: 'danger' }]} />
  <div className="kit-board">
    <section aria-labelledby="chart">
      <div className="kit-block-head"><h2 id="chart" className="kit-block-title">시간대별 매출</h2><p className="kit-block-aside">단위 천 원</p></div>
      <BarChart label="시간대별 매출 막대 그래프, 단위 천 원. 11시 98, 12시 236, … 18시 350(지금)" data={HOURS} emphasis={7} /> {/* 값 글자는 가장 높은 막대와 지금 막대에만 */}
    </section>
    <section aria-labelledby="rank">…순위 목록(ol.kit-ranks)…</section>
    <section className="kit-board-full" aria-labelledby="orders">…표…</section>
  </div>
</main>
```

## 사용 방법 — 데스크톱 업무 도구 (React)

고객 관리 표. 고르기·정렬·쪽은 `deskList.ts`, 모양은 클래스다. 견본 숫자(탭 개수·"30명 중 1–12")는 같은 데이터에서 센다. 관리 표의 첫 쪽에 받은 견본이 보이게 한다. 요청이 준 견본 행이 기본 정렬의 첫 쪽에 먼저 서게, 지어낸 행은 그 뒤로 가는 값으로 둔다.

```tsx
import { ChoiceMenu, DeskCheck, DeskHead, DeskPanel, DeskShell, DeskTableHead, Pager, RowMenu, SortHeader } from './ScreenKitDesk'
import { SearchField } from './ScreenKitApp'
import { pageCheckState, pageRange, toggleId, togglePage, type SortState } from './deskList'

const range = pageRange({ total: rows.length, page, perPage: 12 })
const pageRows = rows.slice(range.from - 1, range.to)
const pageIds = pageRows.map((row) => row.id)

<div className="kit-screen kit-desk">
  <DeskShell brand="성수 국수집 관리자" navLabel="관리 메뉴" menuLabel="메뉴 열기" nav={NAV}
    overlay={open && (
      <DeskPanel title="고객 정보" closeLabel="닫기" onClose={() => setOpenId(null)}
        prevLabel="이전 고객" nextLabel="다음 고객" onPrev={prev} onNext={next} returnFocus={() => document.getElementById(`row-${open.id}`)}>
        <p className="kit-desk-panel-name">{open.name}</p>
        …이름-값(dl.kit-desk-facts)·지표 칸(Metrics)·최근 내역(ul.kit-desk-lines)·메모…
      </DeskPanel>
    )}>
    <DeskHead title="고객" count="30명" level={1} actions={<button type="button" className="kit-button">고객 추가</button>} />
    <div className="kit-tabs" role="tablist" aria-label="고객 상태">
      <button type="button" role="tab" className="kit-tab" aria-selected>전체<span className="kit-tab-count">30</span></button>
      …활성 22 · 휴면 6 · 탈퇴 요청 2…
    </div>
    <div className="kit-desk-tools">
      <SearchField label="고객 검색" placeholder="이름, 회사, 전화번호" value={query} onChange={setQuery} />
      <ChoiceMenu label="등급" value={grade} options={GRADES} onChange={setGrade} className="kit-button kit-button-outline" srLabel={false}>
        등급 <span className="kit-desk-filter-value">{gradeName}</span>
      </ChoiceMenu>
    </div>
    <table className="kit-table kit-desk-table">
      <colgroup><col /><col /><col style={{ '--kit-desk-col': '96px' }} />…</colgroup>
      <DeskTableHead checkState={pageCheckState({ selected, pageIds })} onToggleAll={() => setSelected(togglePage({ selected, pageIds }))} allLabel="이 쪽 모두 선택"
        selectedCount={selected.length} selectedText={`${selected.length}명 선택`} span={6}
        actions={<button type="button" className="kit-button kit-button-outline kit-button-small">등급 바꾸기</button>}
        clearLabel="선택 해제" onClear={() => setSelected([])}>
        <th scope="col">이름 · 회사</th>
        <th scope="col">등급</th>
        <SortHeader label="최근 주문일" sortKey="date" sort={sort} onSort={setSort} />
        <SortHeader label="누적 금액" sortKey="amount" sort={sort} onSort={setSort} numeric />
        <th scope="col">상태</th>
        <th scope="col" className="kit-desk-menucell"><span className="kit-sr">더 보기</span></th>
      </DeskTableHead>
      <tbody>
        {pageRows.map((row) => (
          <tr key={row.id} data-selected={selected.includes(row.id) || undefined} data-open={row.id === openId || undefined}>
            <td className="kit-desk-checkcell"><DeskCheck checked={selected.includes(row.id)} onChange={() => setSelected(toggleId({ selected, id: row.id }))} label={`${row.name} 선택`} /></td>
            <td className="kit-table-name">
              <button type="button" id={`row-${row.id}`} className="kit-desk-open" onClick={() => setOpenId(row.id)}>{row.name}</button>
              <span className="kit-desk-sub">{row.company ?? '개인 고객'}</span>
            </td>
            <td className={row.grade === 'VIP' ? 'kit-desk-em' : 'kit-table-sub'}>{row.grade}</td>
            <td className="kit-table-sub">{row.lastOrder}</td>
            <td className="kit-table-key kit-table-num">{won(row.amount)}</td>
            <td>{row.status === '활성' ? <span className="kit-status">활성</span> : <span className="kit-status" data-attention={row.status === '휴면' ? 'quiet' : ''}>{row.status}</span>}</td>
            <td className="kit-desk-menucell"><RowMenu label={`${row.name} 더 보기`} items={[{ label: '메모 남기기', onSelect: memo }]} /></td>
          </tr>
        ))}
      </tbody>
    </table>
    <Pager total={rows.length} page={range.page} perPage={12} onPage={setPage} rangeText={({ from, to, total }) => `${total}명 중 ${from}–${to}`}
      label="고객 목록 쪽" prevLabel="이전 쪽" nextLabel="다음 쪽" pageSuffix="쪽" moreLabel="더 보기" onMore={more} hasMore={shown < rows.length} />
  </DeskShell>
</div>
```

내 작업 — 묶음은 오늘 날짜에서 계산한다(`dueGroup`). 상태 선택은 모든 상태가 같은 윤곽선이다.

```tsx
import { DoneCheck, StatusSelect, TaskGroup } from './ScreenKitDesk'
import { dueGroup, overdueDays } from './deadline'

<TaskGroup title="밀린 작업" count={items.length} foldLabel="밀린 작업 접기" addLabel="밀린 작업에 작업 추가" onAdd={add}>
  {items.map((task) => (
    <li key={task.id} className="kit-desk-task" data-done={task.done || undefined}>
      <DoneCheck checked={task.done} onChange={toggleDone} label={`${task.name} 완료`} />
      <span className="kit-desk-task-name">{task.name}</span>
      <span className="kit-desk-task-meta">
        <span className="kit-desk-project"><span className="kit-sr">프로젝트 </span>{task.project}</span>
        <span className="kit-desk-people"><span className="kit-sr">함께하는 사람 </span>{task.people.join(', ') || '—'}</span>
        <span className="kit-desk-priority" data-level={task.level}><span className="kit-sr">우선순위 </span>{LEVEL[task.level]}</span>
        <span className="kit-desk-due"><span className="kit-sr">마감 </span><span className="kit-desk-due-date">11월 27일</span><span className="kit-desk-late">{overdueDays({ due: task.due, today })}일 지남</span></span>
      </span>
      <div><StatusSelect label={`${task.name} 상태`} value={task.status} options={['할 일', '진행 중', '검토 중', '완료']} onChange={setStatus} done={task.done} /></div>
    </li>
  ))}
</TaskGroup>
```

채용 공고 — 왼쪽 거르기 옆 칸, 목록 행의 닻은 마감 칸이다. 조건 옆 개수는 `countOptions`(같은 묶음의 조건을 빼고 센 수)다.

```tsx
import { ChosenChips, DeadlineAnchor, FilterRail, SortChoice } from './ScreenKitDesk'
import { chosenFilters, countOptions, matchesFilters, toggleFilter } from './deskList'

<div className="kit-desk-browse" data-filters-open={open || undefined}>
  <FilterRail id="rail" title="조건" resetLabel="초기화" onReset={() => setSelected({})} groups={railGroups} selected={selected}
    onToggle={({ group, value }) => setSelected(toggleFilter({ selected, group, value }))} groupSuffix="조건 접기" countSuffix="개" />
  <section aria-labelledby="jobs-title">
    <div className="kit-desk-list-head">
      <h1 id="jobs-title" className="kit-head-title">채용 공고 <span className="kit-desk-count">{rows.length}개</span></h1>
      <SortChoice label="정렬" value={sort} onChange={setSort} options={SORTS} />
    </div>
    <ChosenChips label="고른 조건" chosen={chosenFilters({ groups, selected })} removeSuffix=" 조건 빼기" onRemove={remove} clearLabel="모두 지우기" onClear={clear}
      leading={<button type="button" className="kit-button kit-button-outline kit-desk-filter-toggle" aria-expanded={open} aria-controls="rail" onClick={toggle}>조건</button>} />
    <ul className="kit-desk-rows">
      <li className="kit-desk-row">
        <DeadlineAnchor due="2026-12-02" today={today} dateText="12.2" alwaysText="상시" label="마감 2일 전, 12월 2일" />
        <div>
          <p className="kit-desk-row-org">성수 본점</p>
          <a className="kit-desk-row-title" href="/jobs/1">주방 보조 (오전)</a>
          <ul className="kit-tags"><li className="kit-tag">신입</li><li className="kit-tag">서울 성동구</li><li className="kit-tag">아르바이트</li></ul>
        </div>
        <p className="kit-desk-row-value">시급 12,000원</p>
        <p className="kit-desk-row-due" data-tone="soon">12월 2일 마감<b>D-2</b></p>
        <button type="button" className="kit-desk-toggle" aria-pressed="true" aria-label="성수 본점 주방 보조 스크랩"><BookmarkIcon /></button>
      </li>
    </ul>
  </section>
</div>
```

React가 아니면 같은 마크업에 코어만 잇는다 — `references/markup.md`의 "데스크톱 업무 도구".

## 사용 방법 — 학습 홈·커뮤니티 (React)

학습 홈. 숫자는 한 값에서 센다 — 오늘 한 분과 목표, 공부한 날 목록, 코스의 끝낸 레슨 수. 아이콘은 `layout-principles`의 `Icon.tsx`를 넘긴다.

```tsx
import { AppBar } from './ScreenKitApp'
import { ContinueCard, CourseList, GoalChart, StreakMark, TodayGoal, WeekRow, curriculum, goalProgress, percentOf, streakOf, weekRow } from './ScreenKitLearn'
import { Icon } from './Icon'

const streak = streakOf({ today, doneDates }) // { current: 23, ifTodayDone: 24, longest: 41 }
const goal = goalProgress({ done: 12, goal: 20 }) // { remaining: 8, reached: false }
const course = curriculum({ units: [4, 5, 4], doneCount: 6 }) // current: { unit: 1, lesson: 2 }

<main className="kit-screen kit-app kit-canvas">
  <div className="kit-learn">
    <AppBar title="오늘의 수업" actions={<StreakMark days={streak.current} unit="일" label={(d) => `연속 학습 ${d}일, 달력 보기`} icon={<Icon name="flame" size={20} strokeWidth={1.5} filled />} onClick={openCalendar} />} />
    <div className="kit-learn-board">
      <div className="kit-learn-main">
        <div data-order="2">
          <ContinueCard label="이어서 하기" kicker="손칼국수 기초 코스 · 2단원 멸치 육수 내기" title="레슨 3 · 멸치 내장 손질하고 볶기"
            count={5} current={course.current.lesson} segmentsLabel="레슨 5개 중 2개 끝냄, 3번째 진행 중"
            meta={<><b>레슨 3/5</b> · 약 8분</>} action={<><Icon name="play" size={18} />이어서 하기</>} />
        </div>
        <section className="kit-card" data-order="4" aria-label="수강 중인 코스">…<CourseList items={[{ href, name, sub, percent: percentOf({ done: 6, total: 13 }) }]} /></section>
      </div>
      <div className="kit-learn-side">
        <div data-order="1">
          <TodayGoal label="오늘 목표" done={12} goal={20} doneText="12분" goalText="/ 20분" ringLabel="오늘 목표 20분 중 12분"
            title={goal.reached ? '오늘 목표를 채웠어요' : `${goal.remaining}분 더 하면 오늘 목표 달성`} sub={<>오늘 <b>밤 12시</b>까지 하면 연속 기록이 이어져요</>} />
        </div>
        <section className="kit-card" data-order="3" aria-label="이번 주 기록">…<WeekRow label="이번 주" days={weekRow({ today, doneDates }).map(toCell)} /></section>
        <section className="kit-card" data-order="6" aria-label="최근 7일">…<GoalChart label="최근 7일 학습 시간. …" goal={20} legend="하루 목표 20분" data={last7} /></section>
      </div>
    </div>
  </div>
</main>
```

코스 상세는 쪽 머리(`.kit-head`) → `.kit-learn-head-progress`(`ProgressLine` + 한 줄) → 단원마다 `UnitGroup`(레슨 상태는 `curriculum`이 낸다, `icons={{ done: <Icon name="check" size={12} strokeWidth={3} />, locked: <Icon name="lock" size={16} /> }}`) → `ActionBar`(`align="center"`, 글자는 `<span className="kit-learn-resume">`)다. 화면 틀 안에 `.kit-column`을 두면 넓은 창에서 560 열이 된다.

커뮤니티 목록과 글 상세.

```tsx
import { AppBar, ChipRow } from './ScreenKitApp'
import { AuthorLine, Avatar, CommentThread, Composer, LikeToggle, PhotoStrip, PopularList, PostRow, ReactionBar, ReactionCount, WriteButton, rankBy, toggleLike } from './ScreenKitCommunity'

// 목록
<ul className="kit-comm-feed" aria-label="글 목록">
  {posts.map((post) => (
    <li key={post.id}>
      <PostRow href={post.href} category="맛집" title={post.title} excerpt={post.excerpt} meta="망원2동 · 1시간 전"
        counts={<><ReactionCount icon={<Icon name="message" size={16} />} value={14} label="댓글" /><ReactionCount icon={<Icon name="heart" size={16} />} value={31} label="공감" /></>}
        photo={post.photos ? { src: post.photos[0], count: post.photos.length } : undefined} />
    </li>
  ))}
</ul>
<WriteButton label="글쓰기" icon={<Icon name="pencil" size={18} />} href="/write" />

// 글 상세 — 입력 바는 맨 끝, anchor는 반응 막대
const reactions = useRef<HTMLDivElement>(null)
<AuthorLine avatar={<Avatar photo={author.photo} icon={<Icon name="user" size={22} />} />} name="국수좋아" meta="망원2동 · 1시간 전" menu={…} />
<PhotoStrip label="사진 3장" photos={[{ src, alt: '바지락칼국수' }, …]} />
<ReactionBar ref={reactions} like={<LikeToggle liked={like.liked} count={like.count} label="공감" icon={<Icon name="heart" size={18} />} onChange={() => setLike(toggleLike(like))} />} comments="댓글 14" actions={…} />
<div className="kit-band" />
<section className="kit-comm-comments">…<CommentThread items={comments} /></section>
<Composer label="댓글" placeholder="댓글을 남겨 보세요" sendLabel="등록" anchor={reactions} onSubmit={send} />
```

React가 아니면 마크업은 `references/markup.md`의 "학습 홈·코스 상세"·"커뮤니티 목록·글 상세" 절, 숫자는 `learnProgress.ts`·`communityFeed.ts`(타입 표기만 벗긴다)다. 사진 줄은 `carouselCore.ts`의 `observeActiveSlide`·`scrollToSlide` + `photoKey`, 입력 바는 스크롤마다 `composerDock`으로 `data-docked`를 켜고 끈다.

## 사용 방법 — 랜딩·서비스 소개 (React)

바탕 틀(`.kit-screen`) 안에 상단 내비 → 히어로 → 기능 교차 구역 → 요금제 → FAQ → 마지막 행동 띠 → 푸터를 차례로 놓는다. 히어로와 기능 구역의 `visual`은 비상호작용 그림(`role="img"` + `visualLabel`)으로 두고, 720px 미만에서 가로가 좁으면 `mobileVisual`로 한 열 그림을 따로 준다. `LandingPricing`은 내부에서 `resolvePlanPrice`를 호출해 결제 주기에 따른 금액·절약률(`savingsLabel`)을 맞추며, 순수 JS나 별도 요금 카드를 그릴 때도 `resolvePlanPrice({ monthly, annual, billing })`를 직접 불러 쓸 수 있다.

```tsx
import { LandingCtaBand, LandingFaq, LandingFeature, LandingFooter, LandingHero, LandingNav, LandingPricing } from './ScreenKitLanding'

const LandingScreen = () => (
  <div className="kit-screen">
    <LandingNav
      brand="성수 면공방"
      links={[{ label: '기능', href: '#features', current: true }, { label: '요금제', href: '#pricing' }, { label: '자주 묻는 질문', href: '#faq' }]}
      action={<a className="kit-button kit-button-small" href="#start">무료로 시작하기</a>}
    />
    <main>
      <LandingHero
        layout="center"
        title="동네 국수집 예약과 주문을 한 화면에서"
        lead="전화 응대와 종이 장부 대신 손님 예약·포장 주문을 한곳에 모았어요."
        actions={<><a className="kit-button" href="#start">14일 무료 체험</a><a className="kit-button kit-button-outline" href="#features">기능 보기</a></>}
        note="카드 등록 없이 바로 체험 · 1분 만에 매장 열기"
        visual={<div aria-hidden="true">…데스크톱 제품 화면 조각…</div>}
        mobileVisual={<div aria-hidden="true">…모바일 한 열 화면 조각…</div>}
        visualLabel="성수 면공방 오늘 예약 현황과 주문 목록 화면"
      />
      <LandingFeature
        eyebrow="실시간 예약"
        title="시간대별 좌석과 포장 주문을 한눈에"
        description="점심 피크 시간에도 중복 예약 없이 남은 좌석만 열어 둡니다."
        points={['30분 단위 예약 칸 자동 마감', '포장 픽업 시각 알림 자동 발송']}
        visual={<div aria-hidden="true">…예약 시간 칸 화면 조각…</div>}
        visualLabel="점심시간 예약 칸과 픽업 알림 미리보기"
      />
      <LandingPricing
        title="매장 규모에 맞는 요금제"
        billingLabels={{ group: '결제 주기', monthly: '월간 결제', annual: '연간 결제' }}
        plans={[
          { id: 'free', name: '동네 첫걸음', monthly: 0, annual: 0, formatPrice: (a) => `${(a ?? 0).toLocaleString()}원`, unit: '/ 월', features: ['월 100건 주문', '메뉴판 링크 1개'], action: <a className="kit-button kit-button-outline" href="#start">무료로 시작</a> },
          { id: 'pro', name: '바쁜 가게', featured: true, badge: '추천', monthly: 29000, annual: 23000, formatPrice: (a) => `${(a ?? 0).toLocaleString()}원`, unit: '/ 월', savingsLabel: (p) => `${p}% 절약`, features: ['무제한 주문·예약', '카카오 알림톡 연동'], action: <a className="kit-button" href="#start">14일 무료 체험</a> },
          { id: 'team', name: '다지점 운영', monthly: null, formatPrice: () => '별도 문의', features: ['지점별 통합 정산', '전담 온보딩 지원'], action: <a className="kit-button kit-button-outline" href="#contact">도입 문의</a> },
        ]}
      />
      <LandingFaq
        title="자주 묻는 질문"
        items={[
          { question: '무료 체험이 끝나면 자동으로 결제되나요?', answer: '아니요. 카드를 미리 받지 않으며, 원할 때만 유료 요금제로 전환합니다.', defaultOpen: true },
          { question: '기존 메뉴 데이터를 옮길 수 있나요?', answer: '엑셀이나 기존 메뉴판 사진을 올리면 바로 등록해 드립니다.' },
        ]}
      />
      <LandingCtaBand
        surface="solid"
        title="오늘 점심 장사부터 바로 써 보세요"
        description="설치 없이 웹에서 1분 만에 매장 페이지를 열 수 있어요."
        actions={<a className="kit-button" href="#start">무료로 시작하기</a>}
      />
    </main>
    <LandingFooter
      brand="성수 면공방"
      description="동네 식당을 위한 주문·예약 도구"
      columns={[{ title: '서비스', links: [{ label: '기능 소개', href: '#features' }, { label: '요금 안내', href: '#pricing' }] }]}
      footnote="© 성수 면공방 · 서울특별시 성동구"
    />
  </div>
)
```

React가 아니면 `references/markup.md`의 "랜딩·서비스 소개" 절 마크업에 `landingPricing.ts`의 타입 표기만 벗긴 `resolvePlanPrice`를 붙여 월간/연간 토글을 잇는다.

## 사용 방법 — 표·순위·스위치 행 (마크업)

표는 이름 칸에 `kit-table-name`, 핵심 값(금액) 칸에 `kit-table-key`, 숫자 칸에 `kit-table-num`을 단다. 화면 틀이 600px보다 좁으면 행이 "이름 + 핵심 값 / 나머지 칸 한 줄"로 바뀐다. 앱 화면(머리·검색칸·분류 줄·칩 줄·카드·상태 칩·진행 단계)·순위 목록(`ol.kit-ranks`)·스위치 행(`label.switch.kit-row-switch`)·막대 줄의 순수 HTML은 `references/markup.md`에 있다.

## 관례와 다른 곳

`layout-principles`의 화면 관례와 다르게 정한 곳이다. 사용자가 승인한 초안을 따랐다.

| 관례 | 이 부품 | 이유 |
|---|---|---|
| 상세: 옵션은 굵은 제목 + 라디오 행, 고른 것은 강조색 링 + 점 | 하나 고르는 칸은 회색 채움 칸, 고른 것은 주 글자색 채움 | 선택지가 2~3개면 칸이 한눈에 비교된다. 선택지가 4개 이상이거나 설명이 붙으면 라디오 행(`checkbox-radio`)이 맞다 |
| 상세: 음식 메뉴의 수량은 가격과 한 줄 | 옵션이 있으면 수량 줄을 옵션 아래에 따로 둔다 | 옵션이 단가를 바꾸므로 단가 → 수량 → 합계(하단 바) 순서가 맞다. 옵션이 없으면 `.kit-qty`를 가격 줄에 써도 된다 |
| 대시보드: 옅은 바탕 + 흰 패널, 지표는 고른 지표의 큰 그래프로 바뀌는 탭 | 흰 면 + 회색 지표 칸, 지표는 고정 | 가게 하나의 오늘 화면처럼 볼 것이 적은 대시보드(승인된 꼴). 메뉴가 많은 관리 도구는 관례의 패널 방식이 맞을 수 있다. 지표를 탭으로 쓰면 칸을 `button`으로 감싸고 `tab-indicator`를 쓴다 |
| 설정: 폭 가득 흰 목록 + 가는 선(레퍼런스 앱 30곳 중 26곳) | 회색 바탕 위 흰 둥근 묶음, 행 사이 선 없음 | 사용자가 폭 가득 목록 꼴을 "탁하다"고 거절하고 흰 둥근 묶음을 승인했다(2026-11-30). 기존 앱이 폭 가득 목록이면 `--kit-rows-radius: 0`·`--kit-card-inline: 0`으로 되돌린다 |
| 목록·홈: 사진 모서리 0(수상작 웹 43쪽 중 42쪽) | 사진 모서리 12 | 국내 앱 10곳 캡처의 메뉴·상품 사진은 둥글었고, 승인된 꼴도 둥글다. 넓은 화면 웹은 `--kit-frame-radius: 0` |
| 대시보드: 기간은 프리셋 + 직접 선택(+ 비교) | 프리셋 알약만 | 직접 선택이 요청에 있으면 알약 끝에 "직접 선택"을 더해 달력 시트를 연다(프로젝트) |
| 대시보드: 지표 숫자는 이름의 2~3배 | 값 24 ÷ 라벨 14 = 1.7배(800 대 600) | 화면의 답은 40의 답 머리가 맡고, 지표 칸은 그 아래 근거라 한 단계 낮췄다. 굵기 차이가 크기 차이를 돕는다 |

## 글꼴 불러오기

글꼴 파일은 이 스킬에 넣지 않는다(Pretendard의 글자 묶음 파일은 모두 3.1MB). `--font-sans`의 첫 이름이 `"Pretendard Variable"`이라, 아래 중 하나로 파일을 불러오면 부품 전체가 그 글꼴로 그려진다. Pretendard는 SIL Open Font License 1.1이다 — 상업적으로 쓰고 프로그램에 넣어 배포할 수 있다. 글꼴만 따로 팔 수 없고, 고친 판에는 "Pretendard" 이름을 쓸 수 없다.

| 길 | 방법 | 쓸 때 |
|---|---|---|
| 꾸러미 | `npm i pretendard` + `import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'` | 번들러가 있는 프로젝트. 화면에 쓰인 글자 묶음만 받는다(빵집 목록·회의실 예약 화면 하나가 10~11개, 263~291KB) |
| 파일 복사 | 꾸러미의 `dist/web/variable/woff2-dynamic-subset/` 폴더와 CSS를 정적 폴더에 복사하고, 라이선스 전문(OFL)을 함께 둔다 | 번들러 없는 정적 사이트. 외부 의존 0 |
| CDN | `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">` — 버전을 고정한다 | 한 줄로 끝낼 때. 외부 파일을 막은 환경에서는 쓸 수 없다 |

외부 파일이 금지된 한 파일 산출물이면 파일 없이 `--font-sans` 목록만 쓴다. 기기마다 다르게 그려진다. 맥은 Apple SD Gothic Neo, 윈도는 맑은 고딕이 한글을 그린다. 한국어 글꼴이 하나뿐인 리눅스 환경에서는 한글과 숫자가 다른 글꼴로 섞여 그려졌다. 목록에서 한국어 글꼴을 라틴 시스템 글꼴보다 앞에 두면 섞이지 않을 수 있지만 맥·윈도·안드로이드에서 확인하지 못해 토큰 순서는 바꾸지 않았다. 글꼴 파일을 base64로 넣는 것은 굵기 하나가 259~273KB(base64로 약 1.33배)라 권하지 않는다.

## 상태와 경계

패턴을 붙인 뒤 화면에서 생기는 상황이다. "처리"가 `assets`면 이 패턴의 코드가 하고, `프로젝트`면 옮기는 쪽에서 챙긴다.

| 상황 | 어떻게 되어야 하나 | 처리 |
|---|---|---|
| 상품·메뉴 사진이 아직 없다 | 그림으로 지어 채우지 않는다. 가게 전체 항목의 4개 중 1개 이하면 그 칸만 `NoPhoto`(회색 칸 + 뜻이 가까운 선 아이콘), 넘으면 행 목록(`layout="rows"`, 사진이 없는 행은 썸네일 없음), 상세는 사진 머리 없이 상단 바 아래 이름(`listKind` — 거른 뒤에도 같은 꼴) | `assets` · 프로젝트(아이콘 고르기) |
| 사진을 불러오는 중이다 | 틀이 비율대로 자리를 잡고 옅은 무채색 바탕이 보인다. 글이 밀리지 않는다. `width`·`height`도 주면 더 일찍 자리를 잡는다 | `assets` |
| 사진 틀과 `.art`를 같은 요소에 쓴다 | 그림이 깨지지 않는다 — 틀은 `.art`에 비율·모서리를 변수로만 넘기고, 모양 속성은 사진(`:not(.art)`)에만 준다. 불러오는 순서와 상관없다 | `assets` |
| 이름이 길다 | 두 줄에서 말줄임. 가격 줄은 칸 폭에서 줄을 바꾸고 칸 밖으로 나가지 않는다 | `assets` |
| 담은 수를 담기 버튼에 보인다 | 담기 원 위 검정 개수 배지(`count`). 숫자는 버튼 이름 안에 낱말로 든다 — 이름을 `aria-label`로 덮고 배지에 `aria-hidden`을 달면 화면의 "1"과 이름 "잔치국수 담기, 1개 담음"이 어긋난다(axe `label-content-name-mismatch`, 0.25.1 시험 실행 2곳. axe는 화면에 보이는 글자로 견주고, 한글 "1개"는 한 낱말로 읽는다) | `assets` |
| 보이는 글자가 있는 버튼·링크에 긴 이름을 준다 | 이름은 보이는 글자로 시작한다 — `aria-label`로 덮지 말고 보이는 글자 뒤에 `.kit-sr` 낭독 글자를 덧붙인다(막대 "12시" + " 매출 218,000원", 날짜 "토 28" + "11월"). 아이콘과 숫자 배지만 있는 버튼은 낭독 글자로 이름을 쓰고 배지 숫자를 그 문장 안에 둔다(WCAG 2.5.3 — 음성 명령은 보이는 글자로 누른다) | 프로젝트 |
| 품절 | 담기 버튼이 없고 사진 위 "품절", 글자는 옅은 글자색(대비 4.5:1 이상). 칸의 자리·규격은 같다. 품절은 사진 위 알약 하나로 적는다 — 보조 줄·꼬리표에 "품절"·"오늘 품절"을 다시 쓰지 않고, 알약에 없는 정보(다시 파는 때·품절 사유)만 둔다. `ProductCell`은 `note`를 걸러 내지 않는다 — `soldOut`이면 `note`에는 다시 파는 때·품절 사유만 넘긴다 | `assets` · 프로젝트(글) |
| 칸 전체를 눌러 상세로 간다 | `href`를 주면 이름 링크가 칸을 덮고, 담기 버튼은 그 위에서 따로 눌린다. 칸을 통째로 `a`로 감싸지 않는다 | `assets` |
| 시간 칸 사이에 예약된 칸이 낀다 | 이어서 고를 수 없으니 누른 칸에서 새로 시작한다. 예약된 칸은 눌러도 그대로다 | `assets`(`pickSlotRange`) |
| 고를 수 없는 칸·쉬는 날 | 채움 없이 옅은 글자 + 줄, `disabled`, 이유가 든 이름(`10:00 예약됨`). 색만으로 알리지 않는다 | `assets`(모양) · 프로젝트(이름) |
| 입력 오류 | 칸 안쪽 빨강 선, 라벨 빨강, 칸 아래 한 줄(무엇을 어떻게 고칠지), `aria-invalid` + `aria-describedby` | `assets`(`Field`) · 프로젝트(문장·검사 시점) |
| 아직 아무것도 고르지 않았다 | 요약 패널의 답 자리에 할 일("시간을 골라 주세요"), 주 버튼은 같은 자리에서 잠김(회색 면) | `assets`(모양) · 프로젝트(조건) |
| 320px 폭 | 날짜 원이 칸(41)에 맞춰 줄고, 시간 칸은 4열, 입력칸은 라벨 위. 가로로 넘치지 않는다 | `assets` |
| 모바일 앱 화면의 예약 폼 | 요약 패널은 본문 아래로 내려간다. 앱 관례는 합계와 주 버튼이 든 하단 고정 바다 — 그때는 패널 대신 하단 바를 둔다(`env(safe-area-inset-bottom)`) | 프로젝트 |
| 탭을 바꿀 때 밑줄이 움직여야 한다 | 이 패턴은 정지 모양만이다. `tab-indicator`를 함께 쓴다 | 프로젝트 |
| 동작 줄이기 | 버튼·담기의 누름 축소를 끈다. 칩·검색칸·목표 막대는 움직임이 없다 | `assets` |
| 고대비(`forced-colors`) | 칩·상태 칩·꼬리표·지표 칸에 테두리가 생기고, 고른 칩·지난 단계 막대·목표 막대는 `Highlight` | `assets` |
| 오른쪽에서 왼쪽으로 쓰는 글(`dir="rtl"`) | 논리 속성(`inline-start`·`inline-end`)이라 담기·품절 표시·패널 열이 거울처럼 놓인다 | `assets` |
| 상세: 하단 바가 마지막 옵션을 가린다 | 바를 화면의 맨 끝 요소로 두면(sticky) 끝까지 내렸을 때 바가 마지막 내용 아래 제자리로 온다. 창에 고정(`data-fixed`)했으면 본문 끝에 `.kit-actionbar-space` | `assets` · 프로젝트(고정을 고를 때) |
| 상세: 하단 바가 하단 탭 바와 겹친다 | 상세에는 하단 탭 바를 두지 않는다(관례 "하단 탭 바") | 프로젝트 |
| 상세: 고를 수 없는 옵션(품절) | 칸·행이 `disabled` + 옅은 글자 + 줄. 이유("품절")는 이름에 글자로 붙인다 | `assets`(모양) · 프로젝트(이유) |
| 상세: 필수 옵션을 아직 고르지 않았다 | 하단 바 버튼을 잠그지 말고 누르면 그 구역으로 옮겨 안내 한 줄을 보인다 — 잠긴 버튼은 이유를 말하지 않는다 | 프로젝트 |
| 설정: 행이 링크·버튼 | 행 전체가 누르는 영역(높이 56, 화면 폭 가득), 포커스 링은 행 안쪽. 접근 이름은 라벨 + 현재 값(보이는 글자) | `assets` |
| 설정: 스위치 행을 누른다 | 행 어디를 눌러도 켜지고 꺼진다(`label`). 켜짐은 강조색, 꺼짐은 옅은 트랙 + 1px 테두리 — 손잡이 위치로도 갈린다. 저장 실패 시 되돌리기·알림은 `switch` 패턴 | `assets` · `switch` |
| 설정: 행이 적어 아래가 빈다 | 화면 바탕(`.kit-canvas`)이 끝까지 회색이라 묶음 아래가 그대로 끝난다. 요청에 없는 행(고객센터·약관·버전)을 더하지 말고 보고에 제안한다 | `assets` · 프로젝트 |
| 앱: 분류에 사진이 없다 | 그 칸만 회색 원 + 선 아이콘. 다른 분류의 사진을 빌리거나 분류 이름을 바꾸지 않는다. 받은 사진이 하나도 없으면 줄 전체를 칩 줄(`ChipRow`)로 그리고 정렬은 글자 버튼(`.kit-list-sort`)으로 — 채운 고름 줄이 둘이 되지 않게 | `assets` · 프로젝트(사진) |
| 앱: 분류 줄과 칩 줄이 둘 다 고름이다 | 사진 분류 줄의 고름은 고리 + 굵은 이름(채우지 않는다), 칩 줄은 검정 채움 — 한 줄에만 채운 고름 | `assets` |
| 앱: 분류 칸이 줄 끝에 걸친다 | 걸친 칸이 넘길 수 있다는 표시다. 키보드로 그 칸에 가면 `fitCategoryRow`가 줄을 넘겨 칸 전체를 보인다(브라우저는 반쯤 보이는 칸에 포커스가 가도 넘기지 않는다). JS 없이 CSS만 쓰면 목록 CSS의 폭 구간 규칙이 화면 틀(`.kit-screen`, 컨테이너 kit) 폭마다 간격을 2~21로 벌려 끝 칸을 반쯤 걸치게 한다(앱 여백 20 기준 어림, 360 폭·칸 일곱이면 11.75 — 간격 2 그대로면 여섯째 칸이 4px만 보였다. 390·320은 2 그대로). 화면 틀이 없거나 칸 폭을 바꿨으면 `fitCategoryRow`가 있어야 맞는다. 포커스 넘김은 JS로만 된다 | `assets` |
| 앱: 상태 글자가 길다("가게 사정으로 취소됨") | 상태 칩은 한 줄 짧은 말(2~5자)만, 이유는 사진 줄의 보조 글자로 | 프로젝트 |
| 앱: 카드 안에 묶음이 또 있다 | 카드를 겹치지 않는다 — 카드 안은 간격(16·24)과 굵기로 나눈다. 회색 채움 칸(검색·지표)을 흰 카드 안에 두는 것은 상자가 아니라 입력·값의 면이라 괜찮다 | 프로젝트 |
| 앱: 하단 고정 바와 하단 탭 바가 함께 있다(홈의 주문 바) | 주문 바를 탭 바 바로 위에 붙인다(`inset-block-end: var(--bottom-nav-height)`). 상세·장바구니에서는 탭 바를 두지 않는다 | 프로젝트 |
| 회색 바탕 화면을 넓은 창에서 연다 | `.kit-canvas .kit-column`은 흰 판을 깔지 않는다 — 흰 카드가 회색 바탕 위 560 열에 그대로 놓인다 | `assets` |
| 상세·설정을 넓은 창에서 연다 | `.kit-column` — 옅은 바탕 가운데 흰 열(560). 하단 바도 열 폭이다 | `assets` |
| 대시보드: 320px에서 큰 금액 | 큰 수치가 화면 틀 폭의 11%(최소 36)로 줄어 아홉 자리가 한 줄에 든다. 지표 값은 칸 안에서 줄을 바꾼다(잘리지 않는다) | `assets` |
| 대시보드: 좁은 화면의 표 | 행마다 "이름 + 핵심 값 / 나머지 한 줄" 목록. 열을 빼지 않고, 머리 행은 낭독 전용으로 남는다. 표의 `display`를 바꾸면 일부 브라우저(사파리)가 표 의미를 버린다 — 낭독이 중요하면 `role="table"`·`row`·`cell`을 함께 단다 | `assets` · 프로젝트(역할) |
| 대시보드: 값이 없는 막대 칸 | 아직 오지 않은 시간·쉬는 날은 0이 아니라 `null` — 막대와 값 글자가 없고, 그림 이름에 "없음"을 적는다 | `assets`(`barShare`) · 프로젝트(문장) |
| 대시보드: 두 열의 길이가 다르다 | 짧은 쪽 아래가 빈다고 요청에 없는 구역을 더하지 않는다. 짧은 목록을 비슷한 길이의 구역(그래프) 옆에 두고 긴 구역(표)은 `.kit-board-full`로 두 열에 걸치거나, 한 열로 푼다 | 프로젝트 |
| 업무 도구: 쪽을 넘기면 고른 행 | 다른 쪽의 고름은 남고, 머리 체크는 지금 쪽만 본다(전체·일부·없음). "N명 선택"은 모든 쪽의 고른 수다 | `assets`(`pageCheckState`·`togglePage`) |
| 업무 도구: "선택 해제"를 누른다 | 일괄 처리 줄이 열 머리 줄로 돌아오고 포커스는 머리 체크로 간다(누른 버튼이 사라지므로) | `assets`(`DeskTableHead`) |
| 업무 도구: 거르기로 총수가 줄었다 | 쪽 번호가 마지막 쪽으로 맞춰지고 "30명 중 25–30"처럼 범위가 총수를 넘지 않는다. 조건을 바꾸면 1쪽으로 | `assets`(`pageRange`) · 프로젝트(1쪽으로) |
| 업무 도구: 옆 패널이 열린 채 다른 행을 누른다 | 패널 내용만 바뀌고, 닫으면 지금 열린 행으로 포커스가 돌아온다(`returnFocus`). 표는 계속 눌린다 | `assets` · 프로젝트(`returnFocus`) |
| 업무 도구: 마지막 행의 메뉴 | 아래에 자리가 없으면(창과 화면 틀 중 좁은 쪽) 위로 연다 | `assets` |
| 업무 도구: 결과가 없다 | 표 대신 한 줄 — 무엇이 없고 무엇을 바꿔 보라("조건을 하나 빼 보세요"). 조건 칩과 "모두 지우기"는 남는다 | 프로젝트 |
| 업무 도구: 600 미만 폭 | 표는 두 줄 행(정상 상태·행 메뉴 숨김, 열을 빼지 않는다), 체크는 "선택"을 눌러야 보이고 아래 행동 줄이 붙는다. 쪽 넘김은 "더 보기" | `assets` |
| 업무 도구: 마감이 오늘·지났다·없다 | 오늘 D-day(빨강), 지난 공고는 `closed`(목록에서 빼는 것이 보통), 없으면 "상시". 시간대에 밀리지 않게 날짜만 센다 | `assets`(`deadlineOf`) · 프로젝트(지난 공고) |
| 대시보드: 막대·축·값이 많다 | 막대 줄은 값 몇 개(7~12칸)까지다. 계열이 여럿이거나 축 눈금·툴팁·확대가 필요하면 차트 라이브러리를 쓰고 색 기준(무채색 + 강조 하나)만 가져간다 | 프로젝트 |
| 학습: 오늘 목표를 넘겼다·0분이다 | 링은 한 바퀴에서 멈추고(값은 최대), 글은 "오늘 목표를 채웠어요"로 바꾼다(`goalProgress`의 `reached`). 0분이면 채움 원을 그리지 않는다. 남은 분은 올려 센다 | `assets` · 프로젝트(문구) |
| 학습: 오늘 아직 안 했다 | 연속 기록은 어제까지로 세고(자정 전까지 살아 있다) "오늘 목표를 채우면 24일"을 함께 쓴다. 요일 줄의 오늘은 고리 | `assets`(`streakOf`·`weekRow`) |
| 학습: 강의 표지가 없다·일부만 있다 | 없는 코스는 표지 자리 없이 글 열이 폭을 다 쓴다. 그라데이션·도형·그림으로 지어내지 않는다 | `assets` |
| 학습: 단원을 다 끝냈다·코스를 다 끝냈다 | 단원 메타에 "완료", 지난 단원은 접어 둔다. 코스를 다 끝내면 지금 레슨이 없어(`current: null`) 하단 바는 다른 행동(처음부터 다시 보기)이다 | `assets` · 프로젝트 |
| 학습: 잠긴 레슨 | 링크가 아니다(누를 수 없다) — 자물쇠 + 보조색 이름 + 단원 위 여는 조건 한 줄. 차례 없이 듣는 코스면 `lockUnits: false` | `assets` |
| 커뮤니티: 사진이 없는 글·한 장·여러 장 | 목록은 사진이 있는 글만 72 + "+N"(한 장이면 배지 없음). 상세는 1장 폭 가득·2장 나란히·3장부터 줄 + "1/3" | `assets`(`thumbCount`·`photoLayout`) |
| 커뮤니티: 글쓴이 사진이 없다 | 옅은 회색 원 + 사람 선 아이콘. 이름 첫 글자·색 원을 쓰지 않는다 | `assets` |
| 커뮤니티: 입력 바와 반응 막대 | 반응 막대가 화면 아래 띠(바 높이)에 있는 동안 바는 본문 끝 제자리 — 막대가 그만큼 올라가면 붙는다. 넓은 창·스크롤 칸 안 모두 잰다(문서에서 capture로 스크롤을 듣는다) | `assets`(`Composer`) |
| 커뮤니티: 공감 수를 서버가 늦게 준다 | 누르면 바로 바꾸고(`toggleLike`, 0 아래로 내려가지 않는다) 실패하면 되돌린다 | 프로젝트 |

## 커스터마이즈 포인트

모두 공개 변수다. 화면 틀이나 조상에 선언한다(부품 요소 자신에 선언해도 된다).

| 대상 | 변수 |
|---|---|
| 좌우 여백 | `--kit-inline`(기본 `--page-inline`, 16; `.kit-app`이면 `--kit-app-inline` 20) — 넓은 틀 안에서 여백을 틀이 가지면 `0` |
| 쪽 제목 크기 | `--kit-title-size`(`--text-title`, 24)·`--kit-title-size-wide`(`--text-hero`, 40)·`--kit-appbar-title-size`(24) |
| 칩·검색 | `--kit-chip-gap`(8)·`--kit-chip-bg`(옅은 회색)·`--kit-chip-on`(고른 칩 채움, 주 글자색)·`--kit-chip-on-text`·`--kit-search-height`(48)·`--kit-search-radius`(12) |
| 카드·상태 | `--kit-card-inline`(12)·`--kit-card-gap`(12)·`--kit-card-padding`(20)·`--kit-card-radius`(16)·`--kit-state-bg`·`--kit-steps-track`·`--kit-steps-fill`·`--kit-item-thumb`(56)·`--kit-count-bg`(개수 배지, 오류 빨강) |
| 분류·상품 칸 | `--kit-category-size`(사진 원 58)·`--kit-category-width`(칸 폭 66)·`--kit-category-gap`(2)·`--kit-category-label-size`(13)·`--kit-category-icon`(26)·`--kit-category-ring`(고리 색, 주 글자색)·`--kit-cell-ratio`(5 / 4)·`--kit-cell-count-bg`(담은 수 배지, 주 글자색) |
| 탭 | `--kit-tab-gap`(24)·`--kit-tab-current`(주 글자색 — 강조색으로 바꿀 수 있다) |
| 격자 | `--kit-grid-columns`(2)·`--kit-grid-columns-mid`(3)·`--kit-grid-columns-wide`(4)·`--kit-grid-row-gap`(28)·`--kit-grid-column-gap`(12)·`--kit-grid-row-gap-wide`(40)·`--kit-grid-column-gap-wide`(24) |
| 사진 틀 | `--kit-frame-ratio`(1 — 장소 `4 / 3`, 옷 `4 / 5`, 상품 칸 안은 `--kit-cell-ratio`)·`--kit-frame-radius`(`--radius-card`, 12 — 넓은 화면 웹은 0) |
| 버튼 | `--kit-button-height`(`--control-height`, 48)·`--kit-button-small-height`(44)·`--kit-button-radius`(`--radius-card`, 12)·`--kit-button-outline`(윤곽선 색) |
| 사진 카드 | `--kit-choice-columns`(2)·`--kit-choice-columns-wide`(3)·`--kit-choice-radius`(8) |
| 날짜·시간 | `--kit-day-count`(7)·`--kit-slot-columns`(4)·`--kit-slot-columns-wide`(6)·`--kit-accent-text`(강조 글자색 — 기본은 `--color-accent-text`, 없으면 강조색. `scripts/palette.mjs`가 흰 면 4.5:1을 지킨 값을 낸다) |
| 입력칸 묶음 | `--kit-fields-line`·`--kit-fields-radius` |
| 요약·두 열 | `--kit-aside-width`(340)·`--kit-split-gap`(72)·`--kit-sticky-top`(24)·`--kit-summary-padding`(24)·`--kit-summary-padding-wide`(32)·`--kit-summary-radius`(12)·`--kit-summary-line`·`--kit-summary-button-height`(52) |
| 상세 | `--kit-hero-ratio`(1)·`--kit-info-name-size`(26)·`--kit-info-price-size`(22)·`--kit-pick-columns`(2)·`--kit-pick-on`(고른 칸 채움, 주 글자색)·`--kit-pick-on-text`·`--kit-pick-radius`·`--kit-check-line`(체크 상자 테두리) |
| 하단 고정 바 | `--kit-actionbar-button-height`(56)·`--kit-actionbar-button-radius`(16)·`--kit-actionbar-height`(81, 고정 바 자리) |
| 설정 | `--kit-row-height`(56)·`--kit-rows-radius`(흰 묶음 모서리 16 — 폭 가득 목록이면 0)·`--kit-chevron`(꺾쇠 색)·`--kit-row-hover`·`--kit-band`(띠 높이 8)·`--kit-column-width`(넓을 때 열 폭 560) |
| 데스크톱 업무 도구 | `--kit-desk-nav-width`(240)·`--kit-desk-panel`(400)·`--kit-desk-filters-width`(232)·`--kit-desk-row`(56, `data-density="compact"`면 48)·`--kit-desk-col`(`col`마다 고정 폭)·`--kit-desk-table-max`(표가 있는 본문의 최대 폭 840 — 열이 많으면 고정 열 폭 합 + 이름 열 240~280)·`--kit-desk-task-columns`(작업 행 격자)·`--kit-desk-row-value`(목록 행의 값 열 176)·`--kit-desk-check-size`(16)·`--kit-desk-done-size`(18)·`--kit-desk-line-strong`(윤곽선·묶음 머리 선 #d4d4d4)·`--kit-desk-icon`(아이콘 #7a7a7a)·`--kit-desk-nav-bg`·`--kit-desk-nav-current`·`--kit-desk-row-hover`·`--kit-desk-row-selected`. 기존 부품의 밀도 변수 — `--kit-button-size`·`--kit-button-padding`·`--kit-button-small-size`·`--kit-button-small-padding`·`--kit-tab-height`·`--kit-tab-size`·`--kit-tab-current-weight`·`--kit-chip-height`·`--kit-chip-padding`·`--kit-search-bg`·`--kit-search-line`·`--kit-search-padding`·`--kit-metrics-columns`·`--kit-metric-padding`·`--kit-metric-label-size`·`--kit-metric-value-size`·`--kit-metric-last-span` |
| 대시보드 | `--kit-answer-size`(clamp 32~40)·`--kit-answer-size-wide`(56)·`--kit-trend-up`(완료 초록)·`--kit-trend-down`(오류 빨강)·`--kit-goal-track`·`--kit-goal-fill`(`--color-accent`)·`--kit-metric-bg`·`--kit-metric-radius`(16)·`--kit-chart-height`(200)·`--kit-chart-bar`(무채색 막대)·`--kit-chart-emphasis`(강조 막대, `--color-accent`)·`--kit-attention`(손봐야 할 상태 글자색, 오류 빨강)·`--kit-board-aside`(320)·`--kit-board-gap`(72) |
| 학습 | `--kit-learn-flame`·`--kit-learn-flame-ink`(불꽃 채움·윤곽 — 기본 동 보상 색)·`--kit-learn-ring-size`(96)·`--kit-learn-ring-track`·`--kit-learn-ring-fill`(`--color-accent`)·`--kit-learn-continue-sub`(단색 카드 윗줄·메타 글자 — 기본 92%)·`surface="soft"`(`--color-accent-soft` 연한 틴트 바탕 + 어두운 글자 + 강조색 버튼)·`--kit-learn-title-size`(24, 넓으면 32)·`--kit-learn-day-line`·`--kit-learn-bar-track`·`--kit-learn-bar-fill`(`--color-accent`)·`--kit-learn-chart-height`(168)·`--kit-learn-goal-line`·`--kit-learn-mark-line`(남은 레슨 테, #949494 — 흰 면 3:1)·`--kit-learn-side`(360)·`--kit-learn-max`(1120) |
| 커뮤니티 | `--kit-comm-thumb`(72)·`--kit-comm-photo-size`(줄의 사진 240)·`--kit-comm-avatar-bg`·`--kit-comm-avatar-ink`·`--kit-comm-like`(누른 하트, 오류 빨강)·`--kit-comm-like-pop`(350ms)·`--kit-comm-composer-height`(64)·`--kit-comm-write-bottom`(16) |
| 랜딩 | `--kit-land-max`(1120)·`--kit-land-inline`(16)·`--kit-land-head-max`(구역 머리 최대 폭 640)·`--kit-land-copy-max`(히어로 글 최대 폭 640)·`--kit-land-hero-size`(32, 720 이상 40)·`--kit-land-hero-gap`(32)·`--kit-land-visual-radius`(16)·`--kit-land-section-py`(48, 720 이상 64)·`--kit-land-plan-bg`·`--kit-land-plan-border`·`--kit-land-plan-radius`(16)·`--kit-land-faq-max`(760)·`--kit-land-cta-bg`(`--color-accent-soft`)·`--kit-land-cta-fg`·`--kit-land-cta-radius`(24)·`--kit-land-footer-bg`(`--color-canvas`) |

색·글자 크기·간격은 프로젝트 토큰(`--color-*`·`--text-*`·`--space-*`·`--radius-*`)을 먼저 읽는다. 강조색은 `--color-accent` 하나이며, 브랜드색이 없으면 `tone-presets.css`의 4종 비주얼 톤 프리셋 중 하나를 루트에 붙여 연결한다.

## 함께 쓰는 패턴

- `layout-principles` — 토큰(`layout-tokens.css`·`tone-presets.css`), 선 아이콘(`icons.ts` — 사진 없는 칸), 그림인 것이 분명한 자리의 콘텐츠 그림(`content-art.css`·`illustrations.ts` — 빈 상태·배너, 상품 사진 자리가 아니다), 화면 유형별 관례(`patterns/layout-principles/references/screen-conventions.md`).
- `tab-indicator` — 탭을 바꿀 때 밑줄이 옆으로 따라가게.
- `quantity-stepper`·`cart-fly` — 담기 뒤 수량·담기 애니메이션이 요청에 있을 때.
- `bottom-sheet` — 정렬·필터 조건을 고르는 시트, 모바일 예약의 날짜 고르기.
- `loading-button` — 예약하기를 누른 뒤 진행 중 잠금.
- `skeleton` — 목록을 불러오는 동안 같은 칸 모양의 자리.
- `switch` — 설정의 켜고 끄는 행. 이 패턴은 행 안에 놓는 자리(`.kit-row-switch`)만 정한다.
- `quantity-stepper` — 상세의 수량 줄. 이 패턴은 줄의 자리(`.kit-qty`)만 정한다.
- `carousel`·`zoom-lightbox` — 상세 사진을 넘기거나 키울 때. 사진 장수 표시(`.kit-hero-count`)는 모양만이다.
- `bottom-sheet` — 설정의 테마·언어 행을 누르면 그 자리에서 고르는 시트.
- `count-up` — 대시보드 큰 수치가 바뀔 때 숫자를 올리는 움직임이 요청에 있으면.
- `dropdown-menu`·`select` — 업무 도구의 메뉴가 하위 메뉴·검색·여러 고르기를 요구할 때. 이 패턴의 메뉴(`ChoiceMenu`·`RowMenu`)는 상태 선택·행 메뉴에 필요한 최소(위아래·숫자 키·Esc·바깥 누름·포커스 되돌리기)다.
- `toast-stack` — 일괄 처리 뒤 "3명에게 메시지를 보냈어요" 같은 알림.
- `progress-ring` — 학습 홈 링의 기하(`ringGeometry.ts`)를 복사해 쓴다. 링이 차오르는 움직임이나 여러 겹 링이 요청에 있으면 그 패턴의 컴포넌트를 쓴다.
- `carousel` — 글 사진 줄의 지금 사진 추적·넘기기(`carouselCore.ts`)를 복사해 쓴다. 점·화살표가 요청에 있으면 그 패턴이다.
- `like-pop` — 더블탭 하트 버스트가 요청에 있을 때. 반응 막대의 공감 토글은 하트 한 번 튀기만 한다.
- `accordion` — 단원 묶음의 높이까지 움직여야 하면(여기 단원은 `hidden`으로 바로 접힌다).
- `bottom-nav` — 앱 화면의 하단 탭 바. 기본값(60·라벨 12/600·현재 탭 700 + 채운 아이콘)이 이 패턴의 꼴에 맞춰져 있다.

## 주의사항

- **요청과 기존 체계가 먼저다.** 요청이 카드·그림자·색을 정했으면 그대로 따르고, 이 부품은 정하지 않은 부분에만 쓴다.
- **쪽마다 큰 제목 하나.** 쪽 머리를 구역마다 반복하면 위계가 다시 평평해진다. 구역 제목은 `.kit-section-title`·`.kit-block-title`(20)이다.
- **상태·등급 값을 강조색으로 채우지 않는다.** 채움은 주 행동 버튼·고른 것(칩·탭·날짜·켜진 스위치)·순위·개수 표식에만이다. 이어서 하기 카드(학습 홈)는 덩어리 전체가 주 행동이라 주 행동 버튼의 확장으로 강조색 단색(`surface="solid"`)이나 연한 틴트 바탕(`surface="soft"`, `--color-accent-soft` 위 어두운 글자 + 강조색 버튼)을 쓴다 — 화면에 하나만. 관리 표·긴 목록은 정상 값은 글자, 손봐야 할 예외 값만 칩이나 빨강 글자 — 모든 행에 같은 칩을 달지 않는다. 행 안의 상태 선택은 윤곽선 꼴이다. 검사 규칙 `filled-status`가 상태·등급 이름의 요소를 검정·강조색으로 채우고 흰 글자를 얹은 것을 잡는다.
- **상태를 글자 앞 색 점으로 표시하지 않는다.** 상태 칩(`.kit-state`)이나 큰 상태 글자 + 진행 단계(`.kit-steps`)다. 검사 규칙 `status-dot`이 점 + 글자를 잡는다. 개수 배지·페이지 점·안 읽음 점은 상태 글자가 아니다.
- **채운 고름 줄은 하나.** 사진 분류 줄의 고름은 고리 + 굵은 이름이고, 채운 고름은 정렬 칩 줄 하나다. 분류를 칩 줄로 그리면 정렬은 글자 버튼이다.
- **분류 칸의 사진은 그 분류의 사진이다.** 다른 분류의 사진을 빌리지 않는다. 사진이 없는 칸만 회색 원 + 선 아이콘이다.
- **카드는 한 겹.** 목록·격자는 상자 없이, 주문·설정 묶음만 바탕 위 흰 카드다. 카드 안에 카드를 두지 않는다.
- **`.kit-screen`을 잊지 말 것.** 없으면 넓은 화면에서도 2열·28px 제목 그대로다. `container-type: inline-size`라 이 요소의 폭은 내용이 아니라 부모가 정한다 — 내용 폭에 맞춰 줄어드는 요소(인라인 블록·flex 항목의 `width: auto`)에 붙이지 않는다.
- **사진 틀에 모양을 직접 덮어쓰지 말 것.** `.kit-frame.art`에 `display`·`background`·`aspect-ratio`를 쓰면 그림이 깨진다. 비율·모서리는 변수로 바꾼다.
- **입력칸의 `outline: none`은 칸 전체의 포커스 링(`:focus-within`)과 한 짝이다.** 링을 지우면 키보드 포커스가 보이지 않는다.
- **선택은 색만으로 알리지 않는다.** 날짜·시간은 `aria-pressed`(또는 라디오의 `aria-checked`)와 굵기, 칩은 채움 반전(`--color-accent` 면 + `--color-on-accent` 글자)과 굵기, 분류는 굵기, 사진 카드는 윤곽선 + "선택됨" 글자다.
- **시간 칸에 테두리를 더하지 말 것.** 칸 수가 많아 선이 칸보다 많아진다. 고를 수 없는 칸에서 채움을 빼서 "잠김"과 "고를 수 있음"을 나눈다.
- 가격 숫자는 `tabular-nums`다. 금액 형식(쉼표·통화)은 프로젝트가 맞춘다.
- **켜진 스위치는 강조색 토큰(`--color-accent`) 그대로다.** 받은 브랜드색이나 고른 톤 프리셋의 강조색을 그대로 따르고, 스위치만 다른 색을 따로 두지 않는다 — 꺼짐과는 손잡이 위치와 트랙 테두리로도 갈린다.
- **견본 숫자는 한곳에서 계산한다.** 상세의 합계 = (기본가 + 옵션) × 수량, 대시보드의 합계 = 막대 값의 합, 주문당 금액 = 합계 ÷ 주문 수, 지표의 대기 수 = 표에서 센 수.
- **보이는 글자와 다른 `aria-label`로 덮지 않는다.** 행·버튼의 이름은 보이는 글자(라벨 + 값, 행동 + 합계)다. 보충이 필요하면 `.kit-sr` 글자를 덧붙인다.
- **하단 바는 화면의 맨 끝 요소로 둔다.** 뒤에 다른 내용이 오면 sticky가 그 내용 위에 붙는다.
- **업무 도구는 정상 값을 글자로, 예외만 표시한다.** 모든 행에 "활성" 칩을 달지 않고, 상태·등급·우선순위를 채우지 않는다. 빨강은 화면마다 한 종류의 자리다.
- **글자 앞에 작은 표식을 두지 않는다.** 우선순위 신호 막대·진행 고리·색 점 없이 글자(긴급만 굵게)다. 이름 첫 글자 원·회사 첫 글자 칸처럼 정보 없는 꾸밈 칸도 두지 않는다 — 행의 닻은 그 행의 실제 값(마감·날짜·수량)이다. 단, 커뮤니티 글쓴이 줄·댓글의 아바타 자리는 실제 제품이 지키는 구조 자리라 둔다 — 받은 사진, 없으면 옅은 회색 원 + 사람 선 아이콘(`user`)이고, 이름 첫 글자·색은 넣지 않는다.
- **데스크톱 밀도는 `.kit-desk` 안에서만.** 같은 화면에 모바일 앱 부품을 섞으면 그 부품도 36·28로 줄어든다 — 모바일 앱 화면에는 `.kit-desk`를 붙이지 않는다.
- **이어서 하기 카드는 화면에 하나.** 강조색 카드가 둘 이상이면 주 행동이 갈린다. 유채 톤에서 단색 덩어리가 무거우면 `surface="soft"`로 연한 틴트 바탕(`--color-accent-soft`) + 강조색 버튼을 쓰고, 코스 상세의 하단 바처럼 같은 화면에 채운 주 버튼이 따로 있으면 카드를 흰 카드 + 보조 버튼으로 낮춘다.
- **표지·글 사진·아바타 사진은 받은 것만.** 지어낸 표지·그림 썸네일·이름 첫 글자 원을 두지 않는다. 자리 없는 꼴(글 열이 폭을 다 쓴다)이 부품에 들어 있다.
- **입력 바는 맨 끝, 반응 막대를 `anchor`로.** 처음부터 붙이면(`data-docked`) 짧은 휴대폰 화면에서 공감 버튼을 가린다.
- **옆 패널 뒤에 스크림을 깔지 않는다.** 표는 계속 눌려야 한다. 모달이 필요한 일(삭제 확인)은 `modal-dialog`다.
