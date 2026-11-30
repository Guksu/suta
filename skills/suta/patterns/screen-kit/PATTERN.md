---
name: screen-kit
description: 앱·웹 화면의 바탕 부품 한 벌(screen kit)을 구현한다. 앱 머리·쪽 머리 큰 제목·검색칸·사진 분류 줄·채운 칩 줄·사진 틀·상품 칸·둥근 카드·상태 칩·진행 단계 막대·사진 머리·옵션 구역·하단 고정 바·날짜 띠·시간 칸·프로필 줄·설정 행·답 머리·지표 칸·표다. "앱 홈, 메뉴 목록, 주문 내역, 예약 페이지, 메뉴 상세, 알림 켜고 끄는 설정 페이지, 매출 대시보드 만들어줘, product detail page, order history" 요청을 기준 없이 새로 지을 때 먼저 복사한다.
---

# screen-kit — 화면 바탕 부품 한 벌

라이브 데모: https://guksu.github.io/suta/#/screen-kit

## 언제 쓰는가

디자인 기준(토큰·컴포넌트·브랜드 가이드·일관된 기존 화면)이 없는 프로젝트에서 홈·목록·주문 내역·예약·폼·상세·설정·대시보드 화면을 **새로** 만들 때, 화면의 일에 맞는 부품을 먼저 복사하고 그 위에 짓는다. 이 부품들은 suta 우선순위의 맨 끝(suta 기본값)이다.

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
- 채운 꼴 — 알약 칩(고른 것 검정 채움 + 흰 글자), 회색 채움 검색칸, 둥근 사진(12)과 사진 위 순위·품절 칩, 회색 바탕 위 흰 둥근 카드(16), 회색 지표 칸, 큰 하단 주 버튼(56).
- 상태는 점이 아니다 — 옅은 회색 작은 칩(+ 글자, 취소만 빨강 글자)이나 큰 굵은 글자 + 진행 단계 막대.
- **채움은 주 행동·고른 것·작은 표식에만.** 강조색(기본 거의 검정)으로 채우는 것은 화면의 주 행동 버튼, 사용자가 고른 것(고른 칩·탭·날짜·켜진 스위치), 순위·개수 같은 작은 표식(사진 위 순위·품절 알약 포함)뿐이다. 상태·등급·분류 같은 데이터 값은 채우지 않는다 — 글자(굵기)·옅은 회색 칩·윤곽선으로 그리고, 행 안의 상태 선택(select)은 윤곽선 꼴이다. 관리 표·긴 목록의 상태는 정상 값은 글자로, 손봐야 할 예외 값(연체·휴면·실패)만 칩이나 빨강 글자로 둔다 — 모든 행에 같은 칩을 달지 않는다(검사 규칙 `filled-status`).
- 색은 사진·굵은 빨강 할인율에서 난다. 강조색은 그대로 거의 검정(받은 브랜드색이 없을 때).
- 가는 구분선과 작은 회색 설명을 줄인다. 덩어리는 간격·면·굵기로 가른다.
- 홈·목록의 꼴은 앱 머리 → 회색 검색칸 → 사진 분류 줄(요청에 분류가 있을 때 — 아래 "사진 분류 줄", 분류 이름은 바꾸지 않는다) → 정렬 칩 줄 → 상자 없는 2열 상품 칸(사진 위 순위·품절 칩, 꼬리표) → 담은 수량·금액이 든 하단 주문 버튼이다. 사진 없는 상품이 목록의 4개 중 1개를 넘으면 2열 칸 대신 행 목록이다(아래 "사진 없는 상품·메뉴 칸").
- 하단 탭 바는 요청이 탭이나 오갈 화면 여럿을 말할 때만 둔다. 매출·주문 내역처럼 화면 하나를 요청받았으면 "앱 화면"이라도 넣지 않는다(0.25 시험 실행의 매출 화면 두 판 모두 요청에 없는 탭 바를 넣었다).

목록·격자는 그대로 상자 없이 둔다. 흰 카드는 주문 하나·설정 묶음처럼 한 덩어리로 읽히는 묶음에만 한 겹 쓰고, 카드 안에 카드를 두지 않는다. 넓은 화면 웹의 수상작 값(사진 모서리 0, 밑줄 글자 탭)이 맞는 화면은 공개 변수로 되돌린다(`--kit-frame-radius: 0`).

**기술 선택:** CSS가 모양을 모두 맡는다(막대 줄의 높이도 CSS 변수 하나로 넘긴다 — 차트 라이브러리가 아니다). 넓은 화면 값은 화면 폭이 아니라 **화면 틀(`.kit-screen`)의 폭**으로 바뀐다(컨테이너 쿼리). 미리보기 틀·사이드바 옆처럼 창보다 좁은 자리에서도 모바일 값이 맞게 나온다. TypeScript는 시간 칸의 구간 고르기(`slotRange.ts`, 의존성 0), 사진 분류 줄을 쓸지와 끝 칸 간격(`categoryRow.ts`, 의존성 0), 상품 목록을 격자로 둘지 행 목록으로 둘지(`productList.ts`, 의존성 0), 막대 높이 비율(`barShare`)·값 글자를 둘 칸(`chartValueMarks`), 진행 단계의 지남·지금·남음(`stepStates`)만 한다. 사이에 예약된 칸이 끼면 구간이 끊기는 판정이 화면 코드에 흩어지면 겹친 예약이 생긴다.

| 파일 | 층 | 복사 대상 |
|------|-----|----------|
| `assets/screen-kit.css` | 바탕 — 화면 틀(컨테이너)·앱 화면 여백(`.kit-app`)·쪽 머리·탭 줄·버튼(작은 버튼)·하단 고정 바(홈의 주문 바·상세의 담기 바)·사진 틀·상단 바·개수 배지·꼬리표·구역 띠·앱 화면 열·낭독 전용 글자 | 모든 화면 |
| `assets/screen-kit-app.css` | 앱 화면 — 회색 바탕·앱 머리·머리 아래 한 줄·채운 칩 줄·검색칸·구역 머리·흰 둥근 카드·카드 머리·상태 칩·큰 상태 글자·진행 단계 막대·사진 줄·행동 버튼 줄 | 앱 화면(모바일 폭) 모두 |
| `assets/screen-kit-list.css` | 목록 — 사진 분류 줄·목록 머리(개수·정렬)·상품 격자·상품 칸(할인·정가·보조 줄·순위 칩·품절 칩·담기와 담은 수)·사진 없는 칸(`.kit-cell-none`)·행 목록(`.kit-list` — 글자 열 + 썸네일 96). 맨 위 주석에 상품 칸 마크업 한 벌(꼬리표·담은 수 배지·주문 바 포함), 행 목록 절에 행 마크업 | 홈·목록 화면 |
| `assets/screen-kit-form.css` | 예약·입력 — 본문 + 요약 두 열·구역 머리·사진 카드·날짜 띠·시간 칸·입력칸 묶음·요약 패널 | 예약·폼 화면 |
| `assets/screen-kit-detail.css` | 상세 — 사진 머리·이름 묶음·옵션 구역·하나 고르는 칸·체크 행·수량 줄(하단 고정 바는 바탕 파일) | 상세 화면 |
| `assets/screen-kit-settings.css` | 설정 — 프로필 카드·묶음 이름·흰 둥근 묶음 안의 행(현재 값 + 꺾쇠, 스위치 자리, 읽기만 하는 줄)·묶음 아래 안내·글자 링크 | 설정 화면 |
| `assets/screen-kit-dashboard.css` | 대시보드 — 답 머리(+ 늘고 준 색)·기간·목표 막대·회색 지표 칸·두 열 판·막대 줄·상자 없는 표·상태 표시·순위 목록 | 대시보드 화면 |
| `assets/slotRange.ts` | 코어 — `timeSlots`·`pickSlotRange`·`inSlotRange`·`slotRangeTime` | 시간 칸이 있으면 |
| `assets/productList.ts` | 코어 — `listKind({ total, withPhoto })`·`listKindOf({ items, hasPhoto })`: 사진 없는 항목이 4개 중 1개 이하면 `grid`, 넘으면 `rows` | 상품·메뉴 목록에 사진 없는 항목이 있으면(순수 JS도) |
| `assets/categoryRow.ts` | 코어 — `categoryRowKind`(사진 분류 줄인가 칩 줄인가)·`categoryLabelEm`·`categoryRowGap`·`fitCategoryRow`(끝 칸이 반쯤 보이게, 걸친 칸에 포커스가 가면 넘김, 칸을 다시 그리면 다시 잰다) | 분류 줄이 있으면 — 목록 CSS와 함께(순수 JS도) |
| `assets/ScreenKit.tsx` | React 래퍼 — `PageHead`·`PhotoFrame`·`NoPhoto`·`ProductCell`(+ 담은 수 `count`, 행 목록 `layout="rows"`)·`ActionBar`·`FieldGroup`·`Field`·`SummaryPanel`. 바탕·앱·목록·예약 CSS를 불러온다 | React 프로젝트만 |
| `assets/ScreenKitApp.tsx` | React 래퍼 — `AppBar`·`ChipRow`·`SearchField`·`CategoryRow`(+ `categoryRowKind`, `categoryRow.ts`도 복사)·`StateChip`·`Steps`(+ `stepStates`)·`ItemRow`. 바탕·앱 CSS를 불러온다(`CategoryRow`는 목록 CSS도 필요하다) | 앱 화면(React) |
| `assets/ScreenKitDetail.tsx` | React 래퍼 — `OptionSection`·`PickGroup`·`CheckList`. 바탕·상세 CSS를 불러온다(`ActionBar`는 `ScreenKit.tsx`) | 상세 화면(React) |
| `assets/ScreenKitSettings.tsx` | React 래퍼 — `ProfileRow`·`SettingsGroup`·`SettingsRow`. 바탕·앱·설정 CSS를 불러온다 | 설정 화면(React) |
| `assets/ScreenKitDashboard.tsx` | React 래퍼 — `AnswerHead`·`Periods`·`Goal`·`Metrics`·`BarChart`(+ 막대 높이 `barShare`, 값 글자 칸 `chartValueMarks`). 바탕·앱·대시보드 CSS를 불러온다 | 대시보드 화면(React) |

화면 유형마다 CSS 파일 하나다. 바탕(`screen-kit.css`)에, 앱 화면이면 `screen-kit-app.css`를, 그리고 그 화면의 파일을 더해 복사한다 — 홈·목록 `screen-kit-list.css`, 주문 내역은 앱 파일만, 상세 `-detail.css`, 설정 `-settings.css`, 대시보드 `-dashboard.css`, 폼·예약 `-form.css`. 값을 읽고 손으로 다시 그리지 말고 파일을 연다 — 0.25 시험 실행에서 파일을 열지 않은 홈은 순위 칩·꼬리표가 빠졌다. 하단 고정 바(`.kit-actionbar` — 홈의 주문 바와 상세의 담기 바)·개수 배지(`.kit-count`)·꼬리표(`.kit-tags`)는 홈·목록과 상세가 함께 쓰므로 바탕 파일에 있다 — 0.25.1 시험 실행 두 번 모두 상세 파일에만 있던 주문 바를 찾지 못하고 손으로 그렸다. 상세의 사진 머리·대시보드의 순위 사진을 React로 그리면 `ScreenKit.tsx`의 `PhotoFrame`을 쓴다 — 그 파일도 복사하고, 목록·예약 CSS가 없으면 그 두 import 줄을 지운다.

스위치는 `switch`, 수량 스테퍼는 `quantity-stepper`, 하단 탭 바는 `bottom-nav` 패턴의 파일이다(탭 바 기본값 60·라벨 12/600·현재 탭 700 + 채운 아이콘이 이 꼴에 맞춰져 있다) — 이 패턴은 그것을 놓는 자리만 정한다. 선 아이콘은 `layout-principles` 패턴의 파일이다. 경로로 가져와 함께 복사한다(import로 엮지 않는다).

- `patterns/layout-principles/assets/icons.ts`(React는 `Icon.tsx`) — 분류 줄의 "전체"(`category`)와 사진이 없는 분류 칸·상품 칸(`NoPhoto`)의 선 아이콘.
- 상품·메뉴 사진 자리에는 콘텐츠 그림(`content-art.css`)·그림 아이콘(`illustrations.ts`)을 쓰지 않는다 — 사진이 없으면 위 "사진 없는 상품·메뉴 칸"대로 꼴이 바뀐다.
- 값의 토큰은 `patterns/layout-principles/assets/layout-tokens.css`다. 없어도 숫자 기본값으로 그려진다.

TS가 아닌 프로젝트에 복사할 때는 타입 표기를 벗겨 .js·.jsx로 저장한다 — 로직은 그대로다.

## 부품과 값

| 부품 | 클래스 | 값과 근거 |
|---|---|---|
| 화면 틀 | `.kit-screen` | 화면의 가장 바깥 요소(main)에 하나. 이름 있는 컨테이너 `kit`다. 없으면 부품이 모바일 값 그대로다 |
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

**근거.** 앱 화면의 홈·주문 내역·대시보드·설정 꼴은 국내 서비스 19곳·해외 제품 32곳·디자인 시스템 15곳의 실측과 캡처를 본 뒤 그린 초안을 사용자가 눈으로 승인한 것이다(2026-11-30). 상세의 옵션·하단 바는 상 받은 화면 조사(공개 화면 46쪽)에서 보지 못했다 — 목록·예약에서 통한 원칙을 옮기고 사용자가 초안을 승인했다. 설정은 레퍼런스 앱 30곳 161장의 다수(폭 가득 목록)와 다르다 — 아래 "관례와 다른 곳"에 있다.

## 사용 방법 — React

앱 홈·메뉴 목록. 상품 칸은 사진이 있으면 `PhotoFrame`, 없으면 `NoPhoto`(회색 칸 + 선 아이콘)다 — 사진 없는 항목이 4개 중 1개를 넘으면 `listKindOf`가 `rows`를 돌려주고 목록 전체가 행 목록(`ul.kit-list` + `layout="rows"`, 사진이 없는 행은 `media` 없이)이 된다. 분류 칸은 그 분류에서 가장 많이 팔린 메뉴의 사진이고, 사진이 없는 분류(음료)만 선 아이콘이다. 고른 분류는 고리 + 굵은 이름, 채운 고름은 정렬 칩 줄 하나다.

```tsx
import { ActionBar, NoPhoto, PhotoFrame, ProductCell } from './ScreenKit'
import { AppBar, CategoryRow, ChipRow, SearchField } from './ScreenKitApp'
import { listKindOf } from './productList'
import { BottomNav } from './BottomNav' // bottom-nav 패턴
import { Icon } from './Icon' // layout-principles — 선 아이콘

const HomeScreen = ({ items, cart }) => {
  const kind = listKindOf({ items, hasPhoto: (item) => Boolean(item.photo) }) // 사진 없는 항목이 4개 중 1개를 넘으면 'rows'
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

**사진 없는 상품·메뉴 칸**(사용자 결정 2026-12-01). 그 항목의 실제 사진만 쓴다 — 다른 항목의 사진을 빌리지 않고, 사진 자리를 그림(콘텐츠 그림·그림 아이콘 접시)으로 지어 채우지 않는다. `listKind`(`productList.ts`)가 화면에 보이는 목록마다 정한다(분류를 고르면 그 분류의 항목으로 다시 잰다).

1. 한 목록에서 사진 없는 항목이 4개 중 1개 이하(8개면 2개 이하)면 사진 격자를 그대로 두고 빈 칸만 옅은 회색 칸 + 선 아이콘(`NoPhoto` · `.kit-cell-none` — 뜻이 가장 가까운 선 아이콘, 없으면 음식 `utensils`·물건 `package`. 분류 줄의 사진 없는 칸과 같은 말투)이다.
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
| 상품·메뉴 사진이 아직 없다 | 그림으로 지어 채우지 않는다. 목록의 4개 중 1개 이하면 그 칸만 `NoPhoto`(회색 칸 + 뜻이 가까운 선 아이콘), 넘으면 행 목록(`layout="rows"`, 사진이 없는 행은 썸네일 없음), 상세는 사진 머리 없이 상단 바 아래 이름(`listKind`) | `assets` · 프로젝트(아이콘 고르기) |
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
| 대시보드: 막대·축·값이 많다 | 막대 줄은 값 몇 개(7~12칸)까지다. 계열이 여럿이거나 축 눈금·툴팁·확대가 필요하면 차트 라이브러리를 쓰고 색 기준(무채색 + 강조 하나)만 가져간다 | 프로젝트 |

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
| 대시보드 | `--kit-answer-size`(clamp 32~40)·`--kit-answer-size-wide`(56)·`--kit-trend-up`(완료 초록)·`--kit-trend-down`(오류 빨강)·`--kit-goal-track`·`--kit-goal-fill`·`--kit-metric-bg`·`--kit-metric-radius`(16)·`--kit-chart-height`(200)·`--kit-chart-bar`(무채색 막대)·`--kit-chart-emphasis`(강조 막대, 주 글자색)·`--kit-attention`(손봐야 할 상태 글자색, 오류 빨강)·`--kit-board-aside`(320)·`--kit-board-gap`(72) |

색·글자 크기·간격은 프로젝트 토큰(`--color-*`·`--text-*`·`--space-*`·`--radius-*`)을 먼저 읽는다. 강조색은 `--color-accent` 하나다.

## 함께 쓰는 패턴

- `layout-principles` — 토큰(`layout-tokens.css`), 선 아이콘(`icons.ts` — 사진 없는 칸), 그림인 것이 분명한 자리의 콘텐츠 그림(`content-art.css`·`illustrations.ts` — 빈 상태·배너, 상품 사진 자리가 아니다), 화면 유형별 관례(`patterns/layout-principles/references/screen-conventions.md`).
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
- `bottom-nav` — 앱 화면의 하단 탭 바. 기본값(60·라벨 12/600·현재 탭 700 + 채운 아이콘)이 이 패턴의 꼴에 맞춰져 있다.

## 주의사항

- **요청과 기존 체계가 먼저다.** 요청이 카드·그림자·색을 정했으면 그대로 따르고, 이 부품은 정하지 않은 부분에만 쓴다.
- **쪽마다 큰 제목 하나.** 쪽 머리를 구역마다 반복하면 위계가 다시 평평해진다. 구역 제목은 `.kit-section-title`·`.kit-block-title`(20)이다.
- **상태·등급 값을 강조색으로 채우지 않는다.** 채움은 주 행동 버튼·고른 것(칩·탭·날짜·켜진 스위치)·순위·개수 표식에만이다. 관리 표·긴 목록은 정상 값은 글자, 손봐야 할 예외 값만 칩이나 빨강 글자 — 모든 행에 같은 칩을 달지 않는다. 행 안의 상태 선택은 윤곽선 꼴이다. 검사 규칙 `filled-status`가 상태·등급 이름의 요소를 검정·강조색으로 채우고 흰 글자를 얹은 것을 잡는다.
- **상태를 글자 앞 색 점으로 표시하지 않는다.** 상태 칩(`.kit-state`)이나 큰 상태 글자 + 진행 단계(`.kit-steps`)다. 검사 규칙 `status-dot`이 점 + 글자를 잡는다. 개수 배지·페이지 점·안 읽음 점은 상태 글자가 아니다.
- **채운 고름 줄은 하나.** 사진 분류 줄의 고름은 고리 + 굵은 이름이고, 채운 고름은 정렬 칩 줄 하나다. 분류를 칩 줄로 그리면 정렬은 글자 버튼이다.
- **분류 칸의 사진은 그 분류의 사진이다.** 다른 분류의 사진을 빌리지 않는다. 사진이 없는 칸만 회색 원 + 선 아이콘이다.
- **카드는 한 겹.** 목록·격자는 상자 없이, 주문·설정 묶음만 회색 바탕 위 흰 카드다. 카드 안에 카드를 두지 않는다.
- **`.kit-screen`을 잊지 말 것.** 없으면 넓은 화면에서도 2열·28px 제목 그대로다. `container-type: inline-size`라 이 요소의 폭은 내용이 아니라 부모가 정한다 — 내용 폭에 맞춰 줄어드는 요소(인라인 블록·flex 항목의 `width: auto`)에 붙이지 않는다.
- **사진 틀에 모양을 직접 덮어쓰지 말 것.** `.kit-frame.art`에 `display`·`background`·`aspect-ratio`를 쓰면 그림이 깨진다. 비율·모서리는 변수로 바꾼다.
- **입력칸의 `outline: none`은 칸 전체의 포커스 링(`:focus-within`)과 한 짝이다.** 링을 지우면 키보드 포커스가 보이지 않는다.
- **선택은 색만으로 알리지 않는다.** 날짜·시간은 `aria-pressed`(또는 라디오의 `aria-checked`)와 굵기, 칩은 채움 반전(검정 면 + 흰 글자)과 굵기, 분류는 굵기, 사진 카드는 윤곽선 + "선택됨" 글자다.
- **시간 칸에 테두리를 더하지 말 것.** 칸 수가 많아 선이 칸보다 많아진다. 고를 수 없는 칸에서 채움을 빼서 "잠김"과 "고를 수 있음"을 나눈다.
- 가격 숫자는 `tabular-nums`다. 금액 형식(쉼표·통화)은 프로젝트가 맞춘다.
- **켜진 스위치는 강조색 그대로다.** 받은 브랜드색이 있으면 그 색, 없으면 거의 검정이다. 스위치 때문에 색을 새로 정하지 않는다 — 꺼짐과는 손잡이 위치와 트랙 테두리로도 갈린다.
- **견본 숫자는 한곳에서 계산한다.** 상세의 합계 = (기본가 + 옵션) × 수량, 대시보드의 합계 = 막대 값의 합, 주문당 금액 = 합계 ÷ 주문 수, 지표의 대기 수 = 표에서 센 수.
- **보이는 글자와 다른 `aria-label`로 덮지 않는다.** 행·버튼의 이름은 보이는 글자(라벨 + 값, 행동 + 합계)다. 보충이 필요하면 `.kit-sr` 글자를 덧붙인다.
- **하단 바는 화면의 맨 끝 요소로 둔다.** 뒤에 다른 내용이 오면 sticky가 그 내용 위에 붙는다.
