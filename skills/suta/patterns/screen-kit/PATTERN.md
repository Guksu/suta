---
name: screen-kit
description: 앱·웹 화면의 바탕 부품 한 벌을 구현한다. 분류·사진 칸·옵션·시간 칸·담은 메뉴·상태 칩·프로필 줄·옆 패널이다. "가게 홈페이지, 정기배송 소개·별실 예약 페이지, 앱 홈 화면·상품 격자·메뉴 상세·장바구니·내 예약 목록·가계부·주문 내역·알림 설정·매출 대시보드·고객 관리 표·채용 공고·학습 홈·레슨 목록·커뮤니티 글, 로그인·회원가입·구독 결제, AI 채팅 입력창, restaurant website, product detail page, order history, budget screen, admin table"에 쓴다.
---

# screen-kit — 화면 바탕 부품 한 벌

라이브 데모: https://guksu.github.io/suta/#/screen-kit

## 화면에서 파일 찾기

만들 화면의 줄을 고르고, 그 파일과 아래 절만 본다. CSS 파일의 **머리 주석에 화면 하나를 통째로 조립한 마크업**이 있다. 그 마크업을 옮긴 뒤 내용을 채운다. 값을 보고 손으로 다시 그리면 굵기와 여백이 어긋난다.

| 화면 | CSS(`assets/`) | React | 숫자·판정 코어 | 절 |
|---|---|---|---|---|
| 앱 홈의 가장 큰 덩어리와 그 아래 둘째 구역 | `screen-kit-app-first.css`(지도면 `-app-first-map.css`, 넓은 창에서도 열면 `-app-first-wide.css`) + `screen-kit-app-next.css` | `ScreenKitAppFirst.tsx`·`ScreenKitAppNext.tsx` | `appFirst.ts`(`fitText.ts`·`productList.ts`) | [앱 홈의 첫 덩어리](#앱-홈의-첫-덩어리) |
| 홈·메뉴와 상품 목록 | `screen-kit-list.css` | `ScreenKit.tsx`·`ScreenKitApp.tsx` | `categoryRow.ts`·`productList.ts` | [홈·목록](#홈목록) |
| 장바구니 | `screen-kit-cart.css` | `ScreenKitCart.tsx` | `cartLines.ts` | [장바구니](#장바구니) |
| 내 예약(예약 목록) | `screen-kit-booking.css` | `ScreenKitBooking.tsx` | `deadline.ts` | [내 예약](#내-예약) |
| 가계부·지출·장부 | `screen-kit-ledger.css` | `ScreenKitLedger.tsx` | `ledgerMath.ts` | [가계부](#가계부) |
| 예약하기·입력 폼 | `screen-kit-form.css` | `ScreenKit.tsx` | `slotRange.ts` | [예약하기·입력 폼](#예약하기입력-폼) |
| 상품·메뉴·장소 상세 | `screen-kit-detail.css` | `ScreenKitDetail.tsx` | — | [상세](#상세) |
| 주문 내역·알림처럼 이 표에 없는 앱 화면 | `screen-kit-app.css`만 | `ScreenKitApp.tsx` | — | [주문 내역](#주문-내역) |
| 설정·마이 | `screen-kit-settings.css` | `ScreenKitSettings.tsx` | — | [설정](#설정) |
| 학습 홈·코스 상세 | `screen-kit-learn.css`(+ 주간 막대는 `-dashboard.css`) | `ScreenKitLearn.tsx`·`ScreenKitDashboard.tsx` | `learnProgress.ts`·`ringGeometry.ts` | [학습 홈·코스 상세](#학습-홈코스-상세) |
| 커뮤니티 목록·글·댓글 | `screen-kit-community.css` | `ScreenKitCommunity.tsx` | `communityFeed.ts`·`carouselCore.ts` | [커뮤니티](#커뮤니티) |
| AI 채팅(묻고 답하는 도우미) | `screen-kit-chat.css` | `ScreenKitChat.tsx` | `chatLog.ts` | [AI 채팅](#ai-채팅) |
| 웹의 로그인·가입, 요금제(양만 다를 때), 카드 결제 | `screen-kit-gate.css` + `screen-kit-form.css` + `screen-kit-detail.css` | `ScreenKitGate.tsx` | `gateForm.ts` | [로그인·요금제·결제](#로그인요금제결제) |
| 웹의 요금제(받는 것이 다를 때) | `screen-kit-plans.css` + `screen-kit-landing.css`(월·연 전환) | `ScreenKitPlans.tsx` | | [이어진 요금제 열](#이어진-요금제-열) |
| 행사·전시·축제·공연 웹 | `screen-kit-event.css` + `screen-kit-form.css`(회차 칸) | `ScreenKitEvent.tsx` | `eventPhase.ts` | [`references/event.md`](references/event.md) |
| 작업실·사무소·개인 포트폴리오 웹 | `screen-kit-folio.css` | `ScreenKitFolio.tsx` | 없음 | [`references/folio.md`](references/folio.md) |
| 폰 대시보드(가게 앱의 오늘 매출) | `screen-kit-dashboard.css` | `ScreenKitDashboard.tsx` | — | [폰 대시보드](#폰-대시보드) |
| 웹 판매 현황·관리 대시보드 | `screen-kit-dashboard.css` + `screen-kit-desk.css` | `ScreenKitDashboard.tsx`·`ScreenKitDesk.tsx` | `deskList.ts`·`deadline.ts` | [웹 판매 현황](#웹-판매-현황) |
| 웹 직원 계정·팀원·고객 표 | `screen-kit-desk.css` + `screen-kit-dashboard.css` | `ScreenKitDesk.tsx` | `deskList.ts`·`deadline.ts` | [직원 표·고객 표](#직원-표고객-표) |
| 웹 작업 목록·채용 공고 | `screen-kit-desk.css` + `screen-kit-dashboard.css` | `ScreenKitDesk.tsx` | `deskList.ts`·`deadline.ts` | [작업 목록·채용 공고](#작업-목록채용-공고) |
| 하루 종일 켜 두는 업무 도구의 판(접수·예약판·주방·재고·배차·상담·심사) | `screen-kit-desk.css` → `-desk-frame.css` → `-desk-work.css` → `-desk-work-look.css` → `-desk-board.css` → 쓰는 것만 `-desk-board-list.css`(급한 줄·한 건)·`-desk-board-map.css`(자리·날짜 막대·경로) | `ScreenKitDeskFrame.tsx`·`ScreenKitDeskBoard.tsx`·`-BoardList.tsx`·`-BoardMap.tsx` | `deskBoard.ts`·`deskKeys.ts` | [업무 도구의 판](#업무-도구의-판) |
| 가게·브랜드 웹(홈·상세·먹고 쓰는 물건의 소개) | `screen-kit-site.css` + 첫 화면 `screen-kit-site-heroes.css` + 아래 구역·닫는 장면 `screen-kit-site-sections.css` + 상세는 `screen-kit-detail.css` | `ScreenKitSite.tsx`·`ScreenKitSiteHeroes.tsx`·`ScreenKitSiteSections.tsx`·`ScreenKitDetail.tsx` | `fitText.ts`(폭을 채우는 글자)·`useFitName.ts`(글꼴이 온 뒤 다시 재는 훅)와 래퍼 앞쪽의 순수 함수 | [가게·브랜드 웹](#가게브랜드-웹) |
| 예약 웹(방·스튜디오·숙소)·예약 완료 | `screen-kit-room.css` + 머리와 바닥글은 `screen-kit-site.css` | `ScreenKitRoom.tsx`·`ScreenKitSite.tsx` | `monthGrid.ts`·`slotRange.ts` | [예약 웹](#예약-웹) |
| 상품이 서른 개를 넘는 웹 가게의 목록·상세 | `screen-kit-site.css`(머리·바닥글) → 목록 `screen-kit-catalog.css`(실제 크기로 견주는 꼴이면 `-catalog-scale.css`도) · 상세 `screen-kit-catalog-buy.css` | `ScreenKitCatalog.tsx`·`ScreenKitCatalogBuy.tsx`·`ScreenKitSite.tsx` | `catalogBuy.ts`·`catalogScale.ts`(`fitText.ts`) | `references/catalog.md` |
| └ 모양과 치수로 고르는 가게(그릇·조명·만년필) — 다 꺼내 놓은 자리·치수 표·짚는 상세 | `screen-kit-catalog-table.css` · `screen-kit-catalog-point.css` | `ScreenKitCatalogTable.tsx`·`ScreenKitCatalogPoint.tsx` | `catalogTable.ts`·`catalogPoint.ts`·`catalogPointDraw.ts` | `references/catalog-scene.md` |
| └ 숫자 하나로 고르는 가게(굵기·지름·심) — 화면 폭이 축인 목록·감싼 띠 상세 | `screen-kit-catalog-axis.css` · `screen-kit-catalog-buy.css` + `screen-kit-catalog-wrap.css` | `ScreenKitCatalogAxis.tsx`·`ScreenKitCatalogWrap.tsx`·`ScreenKitCatalogBuy.tsx` | `catalogAxis.ts` | `references/catalog-axis.md` |
| └ 가게의 머리(이름이 가운데·찾는 칸이 선 두 층)와 바닥글(이름이 바닥에 닿는 것·파는 것의 결을 깐 것) | `screen-kit-site.css` → `screen-kit-site-sections.css` → `screen-kit-shop-head.css` | `ScreenKitShopHead.tsx`·`ScreenKitSite.tsx`·`ScreenKitSiteSections.tsx` | — | `references/shop-head.md` |
| 웹진·매거진의 홈·기사·리뷰 | `screen-kit-site.css`(머리·바닥글) → `screen-kit-media.css` → 제호가 표지면 `screen-kit-media-cover.css` · 기사면 `screen-kit-media-article.css`(잰 값이 꺾이는 글이면 `-media-peak.css`도) | `ScreenKitMedia.tsx`·`ScreenKitMediaCover.tsx`·`ScreenKitMediaArticle.tsx`·`ScreenKitMediaPeak.tsx`·`ScreenKitSite.tsx` | `mediaLine.ts`·`mediaPeak.ts`·`fitText.ts`·`useFitName.ts` | `references/media.md` · 절정은 `references/media-peak.md` |
| 소프트웨어·앱 소개(먹고 쓰는 물건의 소개에는 쓰지 않는다) | `screen-kit-landing.css`(머리·요금·질문) + 첫 화면 `screen-kit-landing-heroes.css`(눈금·판이면 `screen-kit-landing-scale-board.css`도) + 아래 구역·닫는 장면 `screen-kit-landing-sections.css` | `ScreenKitLanding.tsx`·`ScreenKitLandingHeroes.tsx`·`ScreenKitLandingSections.tsx` | `landingPricing.ts`·`trackValue.ts`(눈금 위에서 끌기)·`fitText.ts` | [랜딩](#랜딩) |

- **늘 함께:** `screen-kit.css`(바탕 — 화면 틀·상단 바·탭 줄·버튼·하단 고정 바·사진 틀·구역 띠). 앱·업무 화면이면 `screen-kit-app.css`(회색 바탕·앱 머리·칩 줄·검색칸·흰 구역·상태 칩)도 함께 복사한다. 랜딩과 가게·예약 웹에는 필요 없다.
- **토큰:** `patterns/layout-principles/assets/`의 `layout-tokens.css`와 `tone-presets.css`, `patterns/motion-principles/assets/motion-tokens.css`. 디자인 기준이 없으면 톤 프리셋 하나를 `<html>`이나 화면 틀에 붙인다(`data-suta-tone="clean-product"`). 붙이지 않으면 강조색이 거의 검정으로 남는다. 새 프로젝트면 서비스의 꼴(스킬의 `scripts/identity.mjs '<서비스 이름>'`)을 토큰 파일 뒤에 두고, 출력 주석의 `data-suta-tabs`를 같은 요소에 붙인다. 글꼴과 글자색은 `.kit-screen` 안에만 있다. 그 밖에 놓이는 `<dialog>`·토스트를 위해 `body`에도 `font-family: var(--font-sans)`와 `color: var(--color-text)`를 준다. 아래 예제와 머리 주석의 마크업은 이미 붙은 것으로 보고 적지 않았다. 사진이 주인공이 아닌 화면 대부분은 `clean-product`(맑은 파랑)다.
- **React 래퍼**는 맨 위 `import`에 적힌 파일을 함께 복사한다. `ScreenKitApp.tsx`는 `categoryRow.ts`·`stickyHead.ts`를, `ScreenKit.tsx`는 `takeFold.ts`와 앱·목록·폼 CSS를 부른다.
- **아래 예제의 약속:** `Icon`은 `patterns/layout-principles/assets/Icon.tsx`, `won`은 프로젝트의 금액 형식 함수다. 상태 변수의 선언은 줄였다.
- **React가 아니어도 된다.** 래퍼는 같은 클래스 이름을 찍어 낼 뿐이다. 코어(`.ts`)는 의존성이 0이라 타입 표기만 벗겨 쓴다. 빌드 도구 없이 HTML로 만들면 마크업을 먼저 쓰고 스킬의 `scripts/kit-css.mjs index.html --tokens`로 쓰는 규칙만 뽑는다. 검사 예외 주석도 함께 따라온다. 머리 주석에 없는 마크업(고객 관리·작업·공고·학습·커뮤니티·랜딩의 세부)은 `references/markup.md`에 있다. 값이나 꼴이 서로 다르면 CSS 파일과 그 머리 주석이 맞다.

## 언제 쓰는가

디자인 기준(토큰·컴포넌트·브랜드 가이드·일관된 기존 화면)이 없는 프로젝트에서 화면을 **새로** 만들 때 쓴다. suta 우선순위의 맨 끝(suta 기본값)이다.

- 사용자가 카드·그림자·모서리·색을 정했으면 요청을 따른다. 부품의 공개 변수로 맞추거나 그 부분만 쓰지 않는다.
- 프로젝트에 디자인 체계가 있으면 그 컴포넌트를 쓴다. 이 패턴의 값으로 바꾸지 않는다.

왜 글이 아니라 코드인가. 글로만 적은 기준은 잘 지켜지지 않아서, 값을 그대로 옮겨 쓰는 CSS로 준다. 앱 화면은 실제 앱 화면 46장과, 가게·브랜드·예약 웹은 실제 서비스 웹사이트와 나란히 놓고 고친 꼴이다.

## 모든 화면의 규칙

1. **굵기는 `--weight-*` 토큰의 400·500·600이다**(획이 가는 SUIT 벌은 400·600·700). 제목·금액·핵심 숫자·주 버튼·고른 것은 600, 표와 행의 이름·보조 버튼·탭·표 머리는 500, 나머지(설명·라벨·값·보조 줄)는 400이다. 굵은 글자는 화면 글자의 절반을 넘지 않는다. 700·800은 랜딩·매체·가게 웹의 40px 이상 제목에만 쓴다.
2. **구역은 폭 가득한 흰 면이고, 하는 일이 바뀌는 곳에 8px 회색 띠(`.kit-band`)를 둔다.** 띠는 한두 번이고 나머지는 간격 32다(설정·주문 내역처럼 같은 묶음이 되풀이되면 묶음마다). 가게·브랜드·예약 웹은 띠 대신 여백과 사진으로 가른다. 구역 안은 간격과 1px 선으로 나눈다. 카드를 띄우거나 카드 안에 카드를 두지 않는다. 상품 목록·격자는 상자 없이 둔다. 웹 업무 화면은 옅은 회색 바탕 위 흰 칸(1px 옅은 선, 모서리 기본 8 — `--radius-panel`)이다.
3. **하위 화면은 상단 바로 시작한다.** 뒤로 + 가운데 제목 17/600(`.kit-topbar`)이고, 아래에 같은 제목을 크게 다시 두지 않는다. 탭의 첫 화면만 앱 머리(`.kit-appbar`, 24/600)다.
4. **강조색 채움은 주 행동 버튼·고른 것·개수 같은 작은 표식에만 쓴다.** 고른 것은 칩·날짜·켜진 스위치다. 현재 탭·상태 칩·데이터 값의 꼴은 `patterns/layout-principles/references/tone.md` 6절, 큰 덩어리를 칠하는 정해진 자리는 같은 문서 3절의 예외를 따른다.
5. **글자 앞에 작은 표식을 두지 않는다.** 색 점·동그라미·신호 막대로 상태나 우선순위를 표시하지 않는다. 이름 첫 글자 원·회사 첫 글자 칸처럼 정보 없는 꾸밈 칸도 두지 않는다. 커뮤니티 글쓴이의 아바타 자리는 구조 자리라 두되, 받은 사진이 없으면 회색 원 + 사람 선 아이콘이다.
6. **사진은 그 항목의 실제 사진만 쓴다.** 다른 항목의 사진을 빌리거나 그림·그라데이션으로 지어 채우지 않는다. 없을 때의 꼴은 화면마다 부품에 들어 있다.
7. **숫자는 한곳에서 센다.** 합계 = 줄 금액의 합, 지표 = 표에서 센 수, 버튼의 개수 = 담은 수다. 코어가 있으면 코어로 센다. `tabular-nums`는 오른쪽으로 맞춘 금액 열·표·바뀌는 합계·스테퍼에만 붙인다.
8. **요청에 없는 구역·기능을 더하지 않는다.** 앱의 홈이면 하단 탭 바까지 화면의 틀이다(칸 정하는 법은 `screen-conventions.md`의 "하단 탭 바"). 상세·장바구니·예약하기처럼 화면 하나면 두지 않는다.
9. **모서리는 서비스의 꼴 한 벌을 따른다.** 부품은 숫자가 아니라 역할 토큰(`--radius-button`·`-cta`·`-media`·`-chip`·`-panel` …)을 읽는다. 이 문서의 모서리 숫자·"알약"·"원"은 모두 기본값(중간 벌)이고, 벌을 정하면 화면 전체가 함께 바뀐다. 부품 하나의 모서리만 따로 바꾸지 않는다. 업무 화면 틀(`.kit-desk`)은 버튼·검색칸을 작은 버튼 역할(`--radius-button-small`)로 바꿔 준다. 긴 줄(옆 메뉴·메뉴 항목)과 96 이하 썸네일은 12, 체크 상자는 6을 넘지 않는다. 역할 표는 진입 스킬의 서비스의 꼴 문서(identity.md)에 있다.

## 부품과 값

여러 화면이 함께 쓰는 부품이다. 화면 하나에만 쓰는 부품의 값은 그 화면 절에 있다. "15/600"은 글자 크기 15px, 굵기 600이라는 뜻이다.

| 부품 | 클래스 | React | 값 |
|---|---|---|---|
| 화면 틀 | `.kit-screen`(+ `.kit-app`) | — | 넓은 화면 값은 창이 아니라 이 틀의 폭으로 바뀐다(컨테이너 쿼리). `.kit-app`이면 좌우 여백 20 |
| 회색 바탕 | `.kit-canvas` | — | 흰 구역 뒤의 바탕. 머리·칩 줄·탭 줄은 흰 면 |
| 앱 화면 열 | `.kit-column` | — | 넓은 창에서 가운데 560 열 |
| 앱 머리(탭의 첫 화면) | `.kit-appbar` | `AppBar` | 높이 56, 제목 24/600. `size="sub"`는 20/600("12월"처럼 바뀌는 제목). `answer`를 주면 높이 52로 위에 붙고, 첫 덩어리가 지나가면 제목 자리에 답 한 줄이 17/600으로 선다 |
| 상단 바(하위 화면) | `.kit-topbar` | `TopBar` | 높이 52, 가운데 제목 17/600, 위에 붙는다 |
| 쪽 머리(웹 페이지) | `.kit-head` | `PageHead` | 24/600, 틀 768 이상 40/700 |
| 아이콘 버튼·개수 배지 | `.kit-icon-button`·`.kit-count` | — | 누르는 자리 44, 배지 18·12/600 빨강 |
| 글자 탭 줄 | `.kit-tabs`(`data-fill`이면 폭을 똑같이) | `BookingTabs` | 높이 46, 15/500, 현재 탭 600 + 2px 밑줄(주 글자색). 조상에 `data-suta-tabs="track"`이 있으면 `data-fill` 탭만 회색 통(통 48·칸 44, 현재 탭은 흰 칸)이 되고, 옆으로 넘기는 탭 줄은 밑줄 그대로다 |
| 칩 줄 | `.kit-chips`·`.kit-chip` | `ChipRow` | 높이 36, 14/400, 고른 칩만 강조색 채움 + 600 |
| 검색칸 | `.kit-search` | `SearchField` | 높이 44, 모서리 8, 회색 면, 글자 16 |
| 구역 머리 | `.kit-block-head`·`-title`·`-aside` | — | 제목 18/600(`data-size="answer"`면 20), 오른쪽 글자 14/400, 링크는 500 |
| 흰 구역 | `.kit-card`(+ `.kit-card-head`) | — | 폭 가득, 안쪽 20, 사이 8 띠, 모서리 0(넓은 열 안에서는 12) |
| 상태 칩·꼬리표 | `.kit-state`·`.kit-tag` | `StateChip` | 높이 24, 모서리 6, 12/500 회색. 취소만 빨강 글자 |
| 사진 틀 | `.kit-frame` | `PhotoFrame` | 비율 1, 모서리 6. 웹 카탈로그는 `--kit-frame-radius: 0` |
| 버튼 | `.kit-button`·`-outline`·`-small` | — | 48·16/600·모서리 8. 윤곽선은 옅은 테두리 + 500, 작은 것 44·14 |
| 하단 고정 바 | `.kit-actionbar` | `ActionBar` | 버튼 54·17/600·모서리 12, 담은 수는 흰 원 22. 좌우는 화면 좌우 여백(`--kit-inline`)을 따른다. 화면의 맨 끝 요소로 둔다 |
| 구역 띠 | `.kit-band` | — | 8px |

나머지 파일:

| 파일 | 내용 |
|---|---|
| `assets/ScreenKit.tsx` | 바탕·목록·폼 — `PageHead`·`PhotoFrame`·`NoPhoto`·`ListHead`·`ProductCell`·`ActionBar`·`FieldGroup`·`Field`·`SummaryPanel` |
| `assets/ScreenKitApp.tsx` | 앱 화면 — `TopBar`·`AppBar`·`ChipRow`·`SearchField`·`CategoryRow`·`StateChip`·`Steps`·`ItemRow` |
| `assets/stickyHead.ts` | 고정 머리의 판정. `ScreenKitApp.tsx`(앱 머리)와 `ScreenKitDetail.tsx`(사진 위 머리)가 import한다 |
| `assets/takeFold.ts` | 펼친 수량 조절을 접는 타이머. `ScreenKit.tsx`(상품 칸)와 `ScreenKitAppFirst.tsx`(진열대)가 import한다 |
| `assets/ringGeometry.ts`·`assets/carouselCore.ts` | `progress-ring`·`carousel`에서 복사한 공유 코어. 첫 줄의 `@shared-core` 헤더를 남긴다 |
| `references/app-first.md` | 앱 홈의 첫 덩어리 아홉 꼴과 둘째 구역의 마크업·변수·props 전부 |
| `references/desk-board.md` | 업무 도구의 바깥 틀 일곱·부속의 꼴 넷·처리하는 자리·판 여덟 꼴·표의 축 넷·단축키·셈의 props와 변수 전부 |
| `references/catalog.md` | 상품이 많은 가게의 목록 일곱 꼴·상세 세 꼴의 props·마크업·변수·셈·함정 |
| `references/catalog-scene.md` | 다 꺼내 놓은 자리·한 줄 진열·치수 표와 짚는 상세 |
| `references/catalog-axis.md` | 화면 폭이 축인 목록·크기를 따르는 띠와 감싼 띠 상세·전부의 벽 |
| `references/shop-head.md` | 상품이 많은 가게의 머리 둘과 바닥글 둘 — 고르는 기준과 props·마크업·변수 |
| `references/media.md` | 매체의 홈 여덟 꼴·기사 네 꼴의 조립 순서·props·마크업·변수·함정 |
| `references/media-peak.md` | 절정이 있는 기사 — 값이 자라는 머리, 화면을 채우는 절정, 기록표 |
| `references/markup.md` | React 없이 쓰는 세부 마크업 |

## 앱 홈의 첫 덩어리

앱의 홈에는 가장 자주 묻는 것에 답하는 큰 덩어리가 하나 선다. 어느 꼴인지는 `patterns/layout-principles/references/app-first-block.md`에서 고르고, 마크업·변수·props는 이 패턴의 `references/app-first.md`를 본다. 나머지(머리·목록·탭 바)는 아래 "홈·목록"과 같은 부품이다.

| `data-layout` | 여는 까닭 | React |
|---|---|---|
| `answer` | 묻는 값이 하나다 | `FirstAnswer` |
| `status` | 남이 하는 일을 기다린다. 맡긴 것이 없는 날은 고르는 칸으로 바뀐다 | `FirstStatus`·`FirstStatusNone` |
| `shelf` | 고를 것이 여섯 안팎이다 | `FirstShelf` |
| `now` | 정해진 때에 할 일이 하루 여러 번 온다 | `FirstNow` |
| `thing` | 내 것 하나를 계속 돌본다 | `FirstThing` |
| `bands` | 여럿을 지금 값으로 견준다 | `FirstBands` |
| `slots` | 정해진 개수를 없애거나 채운다 | `FirstSlots` |
| `resume` | 하던 것 하나를 잇는다 | `FirstResume` |
| `map` | 위치가 답이다 | `FirstMap` |

- 덩어리를 카드에 담지 않는다. 사진은 화면 양 끝까지 가고 모서리가 없다. 아홉 꼴에서 칠한 면은 `bands`의 맨 앞 띠 하나뿐이다.
- 둘째 구역(`.kit-next`)은 사람이 그 목록을 무엇으로 찾는지로 고른다. 시각이면 시각 행, 날짜면 날짜 행, 눈이면 사진 줄이다. 회색 띠는 바로 위가 흰 목록일 때만 넣는다. 모든 앱의 아래가 "회색 띠 + 제목 + 모두 보기 + 사진 행"이면 다시 한 회사로 보인다.
- 넓은 창에서 하단 탭 바를 숨기는 줄은 앱이 적는다. `@media (min-width: 901px) { .bottom-nav { display: none } }`

```tsx
import { AppBar } from './ScreenKitApp'
import { FirstStatus } from './ScreenKitAppFirst'
import { NextRows, NextSection } from './ScreenKitAppNext'

const Home = () => (
  <main className="kit-screen kit-app">
    <AppBar title="다림방" actions={<BellButton />} />
    <FirstStatus doing="지금 다리는 중" when={<>내일 아침 7시 전에<br />문 앞에 걸어 둘게요</>} href="/orders/128"
      photo={{ src: '/photos/rack.webp' }} left="8점 다림, 2점 남음" />
    <NextSection title="지난 빨래" edge="line">
      <NextRows lead="date" rows={past.map((order) => ({ id: order.id, when: order.day, name: order.items, value: won(order.total) }))} />
    </NextSection>
  </main>
)
```

## 홈·목록

앱 머리 → 평점·픽업 한 줄 → 검색칸 → 사진 분류 줄(요청에 분류가 있을 때) → 목록 머리(개수 + 글자 정렬) → 상자 없는 2열 상품 칸 → 담은 것이 있을 때만 하단 주문 바 순서다. 사진이 주인공이고 글자는 조용하다. 좌우 여백은 사진을 넓히려고 16(`--kit-app-inline: 16px`)으로 줄인다.

| 부품 | 값 |
|---|---|
| 사진 분류 줄 `CategoryRow` | 칸 폭 66, 사진 원 56, 이름 13/400. 고른 칸은 채움 없이 2px 고리 + 이름 600 |
| 목록 머리 `ListHead` | 높이 48, 14px. 개수는 옅게, 정렬은 오른쪽 글자 버튼(보이는 글자 위 투명한 `select`) |
| 상품 격자 `.kit-grid` | 2열(간격 24/8), 틀 600 이상 3열·900 이상 4열(40/24) |
| 상품 칸 `ProductCell` | 사진 5:4·모서리 6, 이름 15/400 두 줄까지, 가격 15/600, 할인율 빨강, 정가 13/400, 보조 줄 13 회색 |
| 사진 위 | 순위는 왼쪽 위 모서리에 붙는 표("1위" 13/600), 담기는 오른쪽 아래 원 36(안 담음은 흰 바탕 +, 담음은 강조색 + 숫자), 품절은 사진 위 검정 알약 |
| 행 목록 `.kit-list` | 글자 열 + 오른쪽 썸네일 96, 이름 16/500, 순위는 이름 앞 글자, 행 사이 1px 선 |

```tsx
import { ActionBar, ListHead, NoPhoto, PhotoFrame, ProductCell } from './ScreenKit'
import { AppBar, CategoryRow, SearchField } from './ScreenKitApp'
import { listKindOf } from './productList'

// 가게 전체 항목으로 한 번만 정한다 — 분류·검색으로 거른 items로 다시 재지 않는다
const kind = listKindOf({ items: allItems, hasPhoto: (item) => Boolean(item.photo) })

const Home = () => (
  <main className="kit-screen kit-app" style={{ '--kit-app-inline': '16px' } as CSSProperties}>
    <AppBar title="성수 국수집" />
    <p className="kit-appbar-sub"><b><Icon name="star" size={16} filled className="kit-star" /><span className="kit-sr">평점 </span>4.8</b><span>후기 1,284개</span><span className="kit-sep">픽업까지 약 15분</span></p>
    <SearchField label="메뉴 검색" placeholder="메뉴 검색" value={query} onChange={setQuery} />
    <CategoryRow label="메뉴 분류" value={category} onChange={setCategory} options={[
      { value: 'all', label: '전체', icon: <Icon name="category" size={26} /> },
      { value: 'noodle', label: '국수', photo: '/photos/janchi.webp' }, // 그 분류에서 가장 많이 팔린 메뉴의 사진
      { value: 'drink', label: '음료', icon: <Icon name="coffee" size={26} /> }, // 사진이 없는 분류 — 그 칸만 아이콘
    ]} />
    <ListHead count={`메뉴 ${items.length}개`} sort={{ label: '정렬', value: sort, onChange: setSort, options: SORTS }} />
    <ul className={kind === 'grid' ? 'kit-grid' : 'kit-list'}>
      {items.map((item, index) => (
        <ProductCell key={item.id} layout={kind} name={item.name} href={`/menu/${item.id}`} price={item.priceText}
          meta={`주문 ${item.orders} · 후기 ${item.reviews}`} note={item.feature} rank={sort === 'popular' && index < 3 ? index + 1 : undefined}
          soldOut={item.soldOut} count={countOf(item.id)} onAdd={() => add(item.id)} onRemove={() => remove(item.id)}
          media={item.photo ? <PhotoFrame src={item.photo} alt="" /> : kind === 'grid' ? <NoPhoto icon={<Icon name="utensils" size={40} strokeWidth={1.5} />} /> : undefined} />
      ))}
    </ul>
    {cartCount > 0 && <ActionBar count={cartCount} label={`${cartTotal} 주문하기`} align="center" onClick={openCart} />}
  </main>
)
```

- **이름 아래 줄은 많아야 셋이다** — 가격, 숫자 줄(`meta`), 특징 줄(`note`). 모두 회색 한 줄이고 꼬리표 칩으로 만들지 않는다. 숫자 줄은 받은 값이면서 이 목록의 정렬·순위 기준일 때만 둔다.
- **담은 메뉴.** 담은 칸의 원은 강조색 바탕에 숫자가 된다. 누르면 그 칸만 −수+로 펼쳐지고, 바깥을 누르거나 3초가 지나면 접힌다. 여러 칸이 늘 펼쳐져 있으면 사진이 조절 막대에 묻힌다. 옵션을 고르는 메뉴는 원을 눌러도 무엇을 담을지 알 수 없으니 `pickHref`로 상세에 보낸다.
- 품절은 사진 위 알약 하나로 적는다 — 보조 줄·꼬리표에 "품절"·"오늘 품절"을 다시 쓰지 않고, 알약에 없는 정보(다시 파는 때·품절 사유)만 둔다. `ProductCell`은 `note`를 걸러 내지 않으니 넘기는 쪽에서 지킨다.

**사진 분류 줄을 쓸지.** `categoryRowKind({ categories })`("전체"는 뺀다)가 `'chips'`를 돌려주면 `ChipRow`로 그린다. 받은 사진이 하나도 없을 때, 이름 하나라도 66 칸의 한 줄을 넘을 때(한글 다섯 자 안팎), 분류가 10개를 넘을 때다. 분류가 아니라 거르는 조건(맵기·1인분)이면 화면을 만드는 쪽이 칩 줄로 정한다. 사진이 없는 분류가 몇 개 섞인 것은 괜찮다. 그 칸만 회색 원 + 선 아이콘이다. 다른 분류의 사진을 빌리거나 분류 이름을 바꾸지 않는다. React가 아니면 `fitCategoryRow(줄)`을 한 번 붙인다. 끝 칸을 반쯤 걸치게 하고, 걸친 칸에 포커스가 가면 줄을 넘긴다.

**사진 없는 상품.** `listKind`가 가게 전체 항목으로 한 번 정하고, 거른 뒤에도 그 꼴을 유지한다.

| 사진 없는 항목 | 꼴 |
|---|---|
| 4개 중 1개 이하 | 격자 그대로. 빈 칸만 `NoPhoto`(회색 칸 + 뜻이 가까운 선 아이콘, 없으면 음식 `utensils`·물건 `package`) |
| 그보다 많다 | 목록 전체를 행 목록(`ul.kit-list` + `layout="rows"`)으로. 사진이 없는 행은 썸네일 자리 없음 |
| 하나도 없다 | 썸네일 없는 행 목록 |

상태:

- 분류·검색 결과가 없다 — 목록 자리에 한 줄로 무엇을 바꿔 볼지 적는다. 분류 줄과 검색칸은 그대로 둔다.
- 이름이 길다 — 두 줄에서 말줄임. 가격 줄은 칸 안에서 줄을 바꾼다.
- 사진 없는 행이 품절이다 — 얹을 사진이 없으니 보조 줄 맨 앞에 굵은 꼬리표 "품절"(래퍼가 한다).
- 하단 탭 바가 함께 있다 — 주문 바를 탭 바 바로 위에 붙인다(`inset-block-end: var(--bottom-nav-height)`).

## 장바구니

상단 바 → 가게 줄 → 띠 → 담은 행 → 띠 → 합계 → 하단 고정 바. 행은 상자에 담지 않고 1px 선으로 나눈다.

| 부품 | 값 |
|---|---|
| 가게 줄 `CartStore` | 가게 이름 18/600, 받는 방법 14/400 회색 |
| 담은 행 `CartLine` | 이름 16/500, 오른쪽 위 빼기 ×(아이콘 18, 누르는 자리 44), 옵션 14 옅게 + "옵션 변경" 500, 낱개 가격 13, 줄 금액 16/600 |
| 담은 행 + 사진(`media`) | 사진 64 → 이름 16/500 · 옵션 14(누르면 바꾼다) · 줄 금액 16/600 → 스테퍼. 행 사이 선과 ×가 없다. 1개에서 −가 휴지통이 되므로 스테퍼에 `onBelowMin={onRemove}`를 준다. 사진으로 고르는 가게에 쓴다 |
| 스테퍼 자리 | `quantity-stepper` 패턴을 자식으로 넣는다. 버튼 34(사진이 앞선 행 36, 열 359 이하 32), 숫자 칸 28 |
| 합계 `CartSum` | 줄 15/400, 결제할 금액은 라벨 15/600·금액 20/600. `size="large"`는 라벨 16·금액 24 — 더하고 뺄 줄이 없어 합계가 한 줄일 때 |
| 빈 장바구니 `CartEmpty` | 선 아이콘 40, 상황 18/600, 할 일 14, 버튼 하나 |

```tsx
import { ActionBar } from './ScreenKit'
import { TopBar } from './ScreenKitApp'
import { CartEmpty, CartLine, CartStore, CartSum } from './ScreenKitCart'
import { cartCount, cartTotal, isCartEmpty, lineLimits, lineTotal, removeLine, restoreLine, setLineCount } from './cartLines'
import { QuantityStepper } from './QuantityStepper' // quantity-stepper 패턴

const Cart = () => (
  <main className="kit-screen kit-app">
    <TopBar title="장바구니" backHref="/menu" />
    <CartStore name="성수 국수집" method="포장" />
    <div className="kit-band" />
    <ul className="kit-cart" aria-label="담은 메뉴">
      {lines.map((line) => (
        <CartLine key={line.id} name={menu[line.id].name} option={menu[line.id].option} onChangeOption={() => openOptions(line.id)}
          count={line.count} unitPrice={won(line.price)} total={won(lineTotal(line))} soldOut={line.soldOut} removed={line.removed}
          onRemove={() => setLines(removeLine({ lines, id: line.id }))} onRestore={() => setLines(restoreLine({ lines, id: line.id }))}>
          <QuantityStepper value={line.count} min={1} max={lineLimits(line).max} label={`${menu[line.id].name} 수량`}
            onChange={(count) => setLines(setLineCount({ lines, id: line.id, count }))} />
        </CartLine>
      ))}
    </ul>
    {isCartEmpty(lines) ? (
      <CartEmpty title="담은 메뉴가 없어요" sub="먹고 싶은 메뉴를 담아 보세요" icon={<Icon name="cart" size={40} strokeWidth={1.5} />} action={<a className="kit-button" href="/menu">메뉴 보러 가기</a>} />
    ) : (
      <>
        <div className="kit-band" />
        <CartSum rows={[{ label: '상품 금액', value: won(cartTotal(lines)) }]} totalLabel="결제할 금액" total={won(cartTotal(lines))} />
        <ActionBar count={cartCount(lines) || undefined} label={cartCount(lines) ? `${won(cartTotal(lines))} 주문하기` : '주문할 수 있는 메뉴가 없어요'} align="center" disabled={!cartCount(lines)} onClick={order} />
      </>
    )}
  </main>
)
```

상태(모두 `cartLines.ts`가 판정한다):

- 1개다 — − 버튼을 흐리게(`aria-disabled`). 0개로 줄여 지우지 않는다. 지우는 일은 ×가 맡는다. 낱개 가격은 줄 금액과 같으니 적지 않는다(래퍼가 2개부터 보인다).
- 최대 수량이다 — + 버튼을 흐리게 하고 `note`에 이유를 적는다("하루 3개까지 담을 수 있어요").
- 담아 둔 사이 재고가 줄었다 — 장바구니를 열 때 `fitLines(lines)`로 맞추고, `reduced`에 든 줄에는 `note`로 이유를 적는다("재고가 줄어 3개로 바꿨어요"). 말없이 줄이지 않는다.
- 방금 뺐다 — 확인 창을 띄우지 않는다. 그 자리에 "비빔국수 2개를 뺐어요 · 되돌리기"가 남고 포커스가 되돌리기로 간다. 되돌릴 수 있는 것은 방금 뺀 하나이고, 화면을 떠날 때는 `shownLines`만 저장한다.
- 품절됐다 — 스테퍼와 금액 자리에 빨강 한 줄, 이름은 옅게, ×는 남긴다. 합계와 담은 수에서도 빠진다. 모두 품절이면 주문 버튼을 잠그고 버튼 글자로 이유를 적는다.

## 내 예약

넣은 예약을 확인하고 바꾸는 화면이다(병원·미용실·식당·수업·숙소). 예약을 넣는 폼은 [예약하기](#예약하기입력-폼)다. 내 예약을 여는 까닭은 "언제 가면 되나"다. 그래서 가게 이름이 아니라 날짜와 시간이 가장 앞에 선다.

상단 바 → 탭 줄(다가오는·지난, 폭 똑같이) → 예약마다 흰 구역 하나(`article`).

| 부품 | 값 |
|---|---|
| 날짜 칸 | 56×64, 모서리 12, 옅은 강조 바탕(`--color-accent-soft`). 월 12/500, 일 24/600 |
| 앞줄 | "토요일 오후 2:30" 17/600 + 남은 날("오늘"·"모레"·"9일 뒤") 13 강조 글자 |
| 장소·내용·담당 | 장소 15, 내용과 담당 14 회색, 금액만 15/500 |
| 버튼 | 윤곽선 작은 버튼 둘. 먼저 권할 쪽(시간 변경)만 강조 글자색 |

```tsx
import { TopBar } from './ScreenKitApp'
import { BookingCard, BookingEmpty, BookingTabs } from './ScreenKitBooking'

const Bookings = () => (
  <main className="kit-screen kit-app kit-canvas">
    <TopBar title="내 예약" backHref="/my" />
    <BookingTabs label="예약" value={tab} onChange={setTab} tabs={[{ value: 'next', label: `다가오는 예약 ${next.length}` }, { value: 'past', label: `지난 예약 ${past.length}` }]}>
      {list.length === 0 && <BookingEmpty icon={<Icon name="calendar-check" size={40} />} title="다가오는 예약이 없어요" sub="예약하면 여기에 날짜순으로 보여요" />}
      {list.map((booking) => (
        <BookingCard key={booking.id} date={booking.date} time={booking.time} today={today} state={booking.state}
          place="성수 국수집" content="손칼국수 면 뽑기 수업, 2명" person="한소면 강사" price="90,000원"
          actions={[{ label: '시간 변경', tone: 'accent', onClick: () => change(booking.id) }, { label: '예약 취소', onClick: () => cancel(booking.id) }]} />
      ))}
    </BookingTabs>
  </main>
)
```

- `date`는 `'2026-12-26'`, `time`은 `'14:30'` 글자 그대로 넘긴다. `new Date()`로 풀면 UTC 자정이라 시간대에 따라 하루가 밀린다.
- 다가오는 예약에 "예약 확정" 칩을 달지 않는다. 정상 상태다. 채운 버튼도 예약마다 되풀이하지 않는다.

**다가오는 예약이 한둘이면** 탭으로 나누지 않고 `BookingNext`로 하나를 세운다. 날짜와 시각 24/600, 사진 120, 장소·인원·금액 세 줄, 버튼 둘, 글자 취소다. 그 아래에 그다음 예약과 지난 예약이 온다. 같은 앱의 주문 화면이 사진을 화면 폭으로 깔았으면 여기서는 깔지 않는다.

상태: 지난 예약(`state="past"`)은 남은 날 문구가 없고 버튼이 "다시 예약"·"후기 쓰기"다. 취소된 예약(`"canceled"`)만 빨강 글자 칩 "취소됨"이 붙고, 금액 자리에 이유와 환불을 `note`로 적는다("가게 사정으로 취소돼 90,000원을 환불했어요"). 취소를 누르면 되돌릴 수 없으니 `modal-dialog`로 한 번 묻는다.

## 가계부

가장 큰 것은 하나다. 예산을 세웠으면 "어디서 샜나"에 답하는 문장이고, 예산이 없으면 쓴 돈이다. 같은 크기의 지표 카드 네 장이나 도넛 + 색 점 범례로 나누지 않는다.

- **예산이 있다**: 달 머리 → 답 문장 22(`FirstAnswer`) → 쓴 돈 34 → 지난달 비교 14 → 예산 막대 하나 → 분류 행(넘은 분류에만 막대) → 번 돈 한 줄 → 띠 → 날짜로 묶은 최근 내역.
- **예산이 없다**: 달 머리 → 쓴 돈(`SpentSummary`) → 분류 색 막대 → 분류 행(색 원) → 번 돈 → 띠 → 최근 내역.

| 부품 | 값 |
|---|---|
| 달 머리 `MonthBar` | 20/600 + 화살표 버튼 44. 갈 달이 없으면 흐리게(`aria-disabled`) |
| 쓴 돈 `SpentSummary` | 라벨 14, 금액 30/600, 비교 문장 15(금액만 600) |
| 예산 막대 `BudgetBar` | 높이 16·모서리 4. 남으면 강조색, 넘으면 빨강. 위에 답 문장이 있으면 `look="ink"`(높이 12, 짙은 회색, 넘은 몫만 빨강) |
| 번 돈 `IncomeBox` | 회색 상자 모서리 12, 이름 15·보조 13·금액 16/600. 위에 답 문장이 있으면 `look="row"`(상자 없는 한 줄) |
| 분류 막대 `CategoryStack` | 한 줄 막대 14, 분류 색. 예산이 없을 때만 쓴다 |
| 분류·내역 행 `LedgerRow` | 원 40, 행 60, 이름 16/400·보조 13·금액 16/600. 목록에 `data-marks="plain"`이면 원 없이 선 아이콘 24, 넘은 분류만 금액 600. `state={row.state}`를 주면 넘은 행 아래에만 4px 막대가 선다 |
| 날짜 묶음 `DayGroup` | 날짜 13 회색 + 같은 행 |

```tsx
import { FirstAnswer } from './ScreenKitAppFirst'
import { BudgetBar, DayGroup, IncomeBox, LedgerRow, MonthBar, MoreButton } from './ScreenKitLedger'
import { categoryRows, dayLabel, earnedIn, groupByDay, monthLabel, monthNav, spentIn, totalBudget } from './ledgerMath'

const spent = spentIn({ entries, month })
const budget = totalBudget(BUDGETS)
const nav = monthNav({ month, today, first: '2026-10' })
const rows = categoryRows({ entries: monthEntries, order: ORDER, budgets: BUDGETS, otherId: 'other' }) // 자리(slot)·금액·예산 상태

const Ledger = () => (
  <main className="kit-screen kit-app">
    <MonthBar title={monthLabel({ month, today })} prevLabel={nav.prev ? '지난달 보기' : '지난달 없음'} nextLabel={nav.next ? '다음 달 보기' : '다음 달 없음'}
      onPrev={nav.prev ? () => setMonth(nav.prev) : undefined} onNext={nav.next ? () => setMonth(nav.next) : undefined} />
    <FirstAnswer sentence="식비가 예산을 넘었어요">
      <p className="kit-ledger-spend"><span className="kit-ledger-amount">{won(spent)}</span> 썼어요</p>
      <p className="kit-ledger-compare">지난달 이맘때보다 152,400원 더</p>
      <BudgetBar look="ink" spent={spent} budget={budget} label="전체 예산의 91%를 썼어요" budgetText={`${won(budget)} 중 91%`} restText="전체 예산은 213,600원 남음" />
    </FirstAnswer>
    <section className="kit-ledger-section" aria-label="분류별 쓴 돈">
      <ul className="kit-ledger-rows" id="categories" data-marks="plain">
        <LedgerRow slot={2} icon={<Icon name="utensils" size={24} />} name="식비" sub="62,000원 초과" subTone="over" state={rows[0].state} value="612,000원" />
      </ul>
      <MoreButton expanded={expanded} controls="categories" onToggle={() => setExpanded(!expanded)}>분류 3개 더 보기</MoreButton>
    </section>
    <IncomeBox look="row" title="번 돈" sub="월급 3,200,000원" amount={`+${won(earnedIn({ entries, month }))}`} />
    <div className="kit-band" />
    <section className="kit-ledger-section">
      <h2 className="kit-block-title">최근 내역</h2>
      {groupByDay(monthEntries).map((day) => (
        <DayGroup key={day.date} label={dayLabel({ date: day.date, today })}>…LedgerRow…</DayGroup>
      ))}
    </section>
  </main>
)
```

- **분류 색(`--chart-1`~`--chart-7`)은 막대의 칸과 그 분류의 원에만 쓴다.** 색은 순위가 아니라 분류에 붙는다. `ORDER`에서 정한 자리(`slotOf`)를 달이 바뀌어도 그대로 쓴다. 여덟 번째부터는 "기타"이고, 기타는 늘 맨 뒤다. 글자와 버튼에는 쓰지 않는다.
- **빨강은 예산을 넘은 곳에만 쓴다.** 쓴 돈에 −나 빨강을 붙이지 않는다. 들어온 돈만 `slot="income"`과 `valueTone="in"`(+와 강조 글자색)이다.
- 구역 제목은 답이다("식비가 예산을 넘었어요"). `answerOf`가 넘은 분류·예산 안·가장 많이 쓴 곳 중 하나를 고르고(일부 분류에만 예산이 있으면 `withinSome` — "예산을 정한 분류는 모두 예산 안이에요"), `withParticle`이 조사(이/가·을/를)를 맞춘다.

상태: 예산이 없으면 `BudgetBar`를 두지 않고 분류 보조 줄은 "쓴 돈의 42%"다. 첫 달이면 비교 문장 자리에 그 사실을 적는다. 지난달 비교는 같은 날까지만 견준다(`compareLastMonth`). 달을 옮기면 `key={month}`로 새로 그려 펼친 목록이 이어지지 않게 한다. 내역이 없는 달은 분류 구역 대신 한 줄로 알린다.

## 예약하기·입력 폼

앱의 하위 화면이면 상단 바 → 폭 가득한 흰 구역들 → 하단 고정 바다. 웹 페이지면 쪽 머리(`PageHead`) 아래에 본문 | 요약 패널 두 열(`.kit-split`)이다. 칸마다 테두리 상자를 씌우지 않는다. 시간은 회색 면, 날짜는 글자, 장소는 사진이 곧 칸이고, 입력칸은 한 면에 쌓아 1px 선으로 나눈다.

| 부품 | 값 |
|---|---|
| 구역 머리 `.kit-section-head` | 제목 18/600, 안내 14 |
| 날짜 띠 `.kit-day` | 7칸, 요일 12, 숫자 18/400. 고른 날은 강조색 원 44 + 600 |
| 시간 칸 `.kit-slot` | 높이 44, 16/400, 모서리 8, 4열(틀 480 이상 6열). 고른 칸은 강조색 채움 + 600 |
| 사진 카드 `.kit-choice` | 2열(넓으면 3열), 모서리 6, 이름 500(고른 것 600) + "선택됨" 12/500 |
| 입력칸 `Field` | 라벨 14/500, 입력 16/400. 묶음 640 미만은 라벨이 위(칸 68), 640부터 라벨이 왼쪽 120(칸 56) |
| 요약 패널 `SummaryPanel` | 폭 340, 모서리 12. 답 20/600, 합계 금액 20/600, 버튼 48 |

```tsx
import { ActionBar, Field, FieldGroup } from './ScreenKit'
import { TopBar } from './ScreenKitApp'
import { inSlotRange, pickSlotRange, slotRangeTime, timeSlots, type SlotRange } from './slotRange'

const SLOTS = timeSlots({ from: '09:00', to: '12:00' })
const BOOKED = new Set([2, 3]) // 10:00·10:30

const RoomBooking = () => {
  const [range, setRange] = useState<SlotRange>(null)
  const time = slotRangeTime({ slots: SLOTS, range })
  return (
    <main className="kit-screen kit-app kit-canvas">
      <TopBar title="별실 예약" backHref="/shop" />
      <form onSubmit={submit}>
        <section className="kit-section" aria-labelledby="time">
          <div className="kit-section-head"><h2 id="time" className="kit-section-title">시간</h2><p className="kit-section-hint">시작 칸과 끝 칸을 차례로 눌러 주세요</p></div>
          <ul className="kit-slots" aria-labelledby="time">
            {SLOTS.map((slot, index) => (
              <li key={slot}>
                <button type="button" className="kit-slot" disabled={BOOKED.has(index)} aria-label={BOOKED.has(index) ? `${slot} 예약됨` : undefined}
                  aria-pressed={BOOKED.has(index) ? undefined : inSlotRange({ range, index })} onClick={() => setRange(pickSlotRange({ range, index, blocked: BOOKED }))}>{slot}</button>
              </li>
            ))}
          </ul>
        </section>
        <section className="kit-section" aria-labelledby="who">
          <div className="kit-section-head"><h2 id="who" className="kit-section-title">예약자</h2></div>
          <FieldGroup labelledBy="who">
            <Field label="이름" autoComplete="name" />
            <Field label="연락처" type="tel" autoComplete="tel" placeholder="010-0000-0000" error={telError} />
          </FieldGroup>
        </section>
        <ActionBar type="submit" align="center" label={time ? `${time.from}부터 ${time.to}까지 예약하기` : '시간을 골라 주세요'} disabled={!time} />
      </form>
    </main>
  )
}
```

- 웹 페이지는 `ActionBar` 대신 `SummaryPanel`이다. 답(고른 날짜·시간) → 금액 줄 → 합계 → 버튼이 들고, 틀 960 이상에서 오른쪽 열에 붙어 따라온다.
- 날짜 칸의 월·요일 전체 이름은 `aria-label`로 덮지 말고 `<span class="kit-sr">11월</span>`처럼 덧붙인다. 보이는 "토 28"과 이름이 다르면 음성 명령으로 누를 수 없다(axe `label-content-name-mismatch`).
- 묶음이 640보다 좁으면 라벨이 입력 위에 앉는다. 예시 글자를 주지 않은 칸은 비었을 때 라벨이 가운데 앉고, 적기 시작하면 위로 올라간다. React는 저절로 되고, HTML은 `placeholder=" "`를 준다. 한 묶음 안에서는 모든 칸에 예시 글자를 주거나 모두 주지 않는다. 섞으면 빈 칸의 라벨 높이가 어긋난다.
- 비밀번호 칸은 `PasswordField`다(오른쪽 "보기" 단추). 주소 찾기·인증 번호 받기처럼 꼭 눌러야 하는 단추에는 `data-fill`을 준다. 칸 안에 다른 단추가 필요하면 `Field`의 `action`에 `.kit-field-action` 단추를 넣는다. 단추에 초점이 있으면 단추에만 링이 선다.
- 카드 번호 아래의 유효기간·비밀번호처럼 짧은 값 둘은 `FieldPair`(`.kit-field-pair`)로 한 줄에 둔다. 셋 이상을 한 줄에 넣지 않는다.
- 라벨은 묶음의 폭이 640 이상이면 왼쪽 120 열로 간다. 화면이 아니라 묶음의 폭이 기준이라, 넓은 창의 좁은 로그인 열(폭 400)에서는 라벨이 칸 위에 남는다. 묶음은 폭이 정해진 자리(블록·격자 칸)에 둔다 — 내용만큼 줄어드는 상자 안에서는 폭이 0이 된다.
- 사진 카드는 라디오를 숨겨 둔 `label.kit-choice`라 화살표 키와 폼 제출을 브라우저가 한다. 마크업은 `screen-kit-form.css`에 있다.

상태:

- 시간 칸 사이에 예약된 칸이 낀다 — 이어서 고를 수 없으니 누른 칸에서 새로 시작한다(`pickSlotRange`).
- 고를 수 없는 칸·쉬는 날 — 채움 없이 옅은 글자 + 줄, `disabled`, 이유가 든 이름("10:00 예약됨"). 색만으로 알리지 않는다.
- 입력 오류 — `error`를 주면 칸 안쪽 빨강 선, 빨강 라벨, 아래 한 줄, `aria-invalid`와 `aria-describedby`가 붙는다. 문장(무엇을 어떻게 고칠지)과 검사 시점은 프로젝트가 정한다.
- 아직 고르지 않았다 — 요약 패널의 답 자리에 할 일(`placeholder`), 주 버튼은 같은 자리에서 잠긴 회색 면.
- 320px 폭 — 날짜 원이 칸에 맞춰 줄고 시간 칸은 4열 그대로다.

## 상세

폭 가득 사진(위에 뜬 원 버튼 + 장수) → 이름·가격·설명 → 띠 → 옵션 구역(사이 1px 선) → 수량 줄 → 하단 고정 바. 옵션을 카드 상자에 담지 않는다.

| 부품 | 값 |
|---|---|
| 사진 머리 `.kit-hero` | 비율 1, 원 버튼 44, 장수 12 |
| 사진 위 머리 `HeroHead` | 흰 원 버튼 44. 사진이 끝나면 흰 바탕 52로 붙고, 이름이 지나가면 가운데 이름 17/600이 선다 |
| 이름 묶음 `.kit-info` | 이름 24/600, 가격 20/600, 설명 16, 메타 14(숫자만 500) |
| 옵션 구역 `OptionSection` | 제목 18/600, 안내 14("하나 선택") |
| 하나 고르는 칸 `PickGroup` | 2열, 높이 48, 모서리 8, 16/400 회색 면. 고른 칸은 강조색 채움 + 600. 칸마다 양·추가 금액이 붙으면 `stacked`(두 줄, 높이 60). 고르지 않고 냈으면 `error`에 한 문장 |
| 체크 행 `CheckList` | 높이 52, 상자 22, 이름과 추가 금액 16/400 |
| 수량 줄 `.kit-qty` | 제목 + `quantity-stepper` 패턴 |

```tsx
import { ActionBar, PhotoFrame } from './ScreenKit'
import { CheckList, HeroHead, OptionSection, PickGroup } from './ScreenKitDetail'
import { QuantityStepper } from './QuantityStepper' // quantity-stepper 패턴

const MenuDetail = () => (
  <main className="kit-screen kit-app">
    <div className="kit-hero">
      <PhotoFrame src="/photos/janchi.webp" alt="잔치국수" loading="eager" />
      {/* .kit-hero 바로 앞에 둔다. 사이에 다른 요소가 끼면 사진 위에 뜨지 않는다 */}
      <HeroHead title="바지락칼국수" back={<a className="kit-hero-button" href="/menu" aria-label="뒤로"><Icon name="chevron-left" size={24} /></a>} />
    </div>
    <div className="kit-info">
      <h1 className="kit-info-name">잔치국수</h1>
      <p className="kit-info-price">7,000원</p>
      <p className="kit-info-desc">아침마다 멸치와 다시마로 우린 맑은 육수에 소면을 말았어요.</p>
    </div>
    <div className="kit-band" />
    <OptionSection title="면 양" hint="하나 선택" titleId="size">
      <PickGroup name="size" labelledBy="size" value={size} onChange={setSize} options={[{ value: 'regular', label: '보통' }, { value: 'large', label: '곱빼기', extra: '+1,500원' }]} />
    </OptionSection>
    <OptionSection title="추가" hint="여러 개 선택" titleId="extra">
      <CheckList labelledBy="extra" values={extras} onChange={setExtras} options={[{ value: 'egg', label: '달걀지단 더', price: '+1,000원' }]} />
    </OptionSection>
    <section className="kit-option kit-qty" aria-labelledby="qty">
      <h2 id="qty" className="kit-option-title">수량</h2>
      <QuantityStepper value={count} onChange={setCount} min={1} max={20} label="잔치국수 수량" />
    </section>
    <ActionBar count={count} label={`${won((basePrice + optionPrice) * count)} 담기`} align="center" onClick={addToCart} />
  </main>
)
```

선택지가 넷 이상이거나 설명이 붙으면 칸 대신 라디오 행(`checkbox-radio`)이다. 옵션 없이 바로 담는 메뉴는 수량을 가격과 한 줄에 둬도 된다.

상태:

- 사진이 없다 — 사진 머리를 두지 않고 상단 바(`TopBar`) 아래 바로 이름 묶음이다. 회색 머리는 비어 보인다.
- 하단 바가 마지막 옵션을 가린다 — 바를 화면의 맨 끝 요소로 두면(sticky) 끝까지 내렸을 때 제자리로 온다. 창에 고정했으면(`fixed`) 본문 끝에 `.kit-actionbar-space`를 둔다.
- 필수 옵션을 고르지 않았다 — 버튼을 잠그지 말고, 누르면 그 구역으로 옮겨 안내 한 줄을 보인다. 잠긴 버튼은 이유를 말하지 않는다.
- 옵션이 품절이다 — `disabled` + 옅은 글자 + 줄. "품절"은 이름에 글자로 붙인다.

## 주문 내역

위 표에 없는 앱 화면(주문 내역·알림·배송 조회)은 `screen-kit.css`와 `screen-kit-app.css`만으로 짓는다. 회색 바탕 → 앱 머리나 상단 바 → 칩 줄 → 주문 하나가 폭 가득한 흰 구역 하나다. 진행 중인 주문은 큰 상태 글자 + 진행 단계 막대, 지난 주문은 날짜·방식 + 상태 칩과 사진 줄이다. 진행 중인 일 하나만 여는 화면은 이 꼴이 아니라 [첫 덩어리](#앱-홈의-첫-덩어리)의 `status`다 — 언제 끝나는지가 가장 크다.

값: 큰 상태 글자 20/600, 그 아래 줄 15(시각만 600), 진행 막대 6(지금 단계까지 강조색)·단계 이름 13, 사진 줄 썸네일 56·이름 16/500·보조 14·금액 16/600. `ItemRow`에 `href`를 주면 줄 전체가 링크다.

```tsx
import { PhotoFrame } from './ScreenKit'
import { AppBar, ChipRow, ItemRow, StateChip, Steps } from './ScreenKitApp'

const Orders = () => (
  <main className="kit-screen kit-app kit-canvas">
    <AppBar title="주문 내역" />
    <ChipRow label="주문 거르기" value={filter} onChange={setFilter} options={FILTERS} />
    <section className="kit-card" aria-label="진행 중인 주문">
      <div className="kit-card-head"><span>포장 · 오늘 18:42 주문</span><a className="kit-card-link" href="/orders/1842">주문 상세</a></div>
      <p className="kit-state-title">조리 중이에요</p>
      <p className="kit-state-sub"><b>18:57</b>에 가져가실 수 있어요</p>
      <Steps label="주문 진행" steps={['주문 접수', '조리 중', '픽업 준비 완료']} current={1} />
      <ItemRow media={<PhotoFrame src="/photos/janchi.webp" alt="" />} name="잔치국수 2, 손만두 1" sub="메뉴 3개 · 카드 결제" value="21,500원" />
      <div className="kit-actions">
        <a className="kit-button kit-button-outline kit-button-small" href="tel:0200000000">가게에 전화</a>
        <a className="kit-button kit-button-outline kit-button-small" href="/map">길 안내</a>
      </div>
    </section>
    <article className="kit-card">
      <div className="kit-card-head"><span>11월 24일 · 포장</span><StateChip tone="danger">취소됨</StateChip></div>
      <ItemRow media={<PhotoFrame src="/photos/bibim.webp" alt="" />} name="비빔국수 1, 손만두 1" sub="가게 사정으로 취소돼 14,700원을 환불했어요" />
    </article>
  </main>
)
```

상태: 상태 칩은 2~5자 한 마디다. 긴 이유는 사진 줄의 보조 글자로 적는다. 지난 주문의 칩은 옅은 회색("픽업 완료")이고 취소·실패만 빨강 글자다. 사진이 없는 주문은 `media` 없이 글만 둔다.

## 설정

상단 바 → 프로필 줄 → 묶음(이름 + 행) → 글자 링크. 묶음은 띄운 카드가 아니라 폭 가득한 흰 구역이고, 행 사이에 선을 긋지 않는다. 이름이 여덟 줄 넘게 쌓이는 화면이라 행 이름은 400이다.

| 부품 | 값 |
|---|---|
| 프로필 줄 `ProfileRow` | 원 56(사진, 없으면 사람 선 아이콘), 이름 17/600, 보조 14, 오른쪽 윤곽선 버튼 36. 가게·단체는 `shape="square"`(모서리 있는 사진 48) |
| 묶음 `SettingsGroup` | 이름 14/500 회색, 안내(`note`) 13. 지금만 맞는 한마디("주문 받기를 켜면 바꿀 수 있어요")는 이름 옆 `aside` — 붙고 떨어져도 행이 움직이지 않는다 |
| 행 `SettingsRow` | 높이 56, 이름 16/400, 현재 값 15/400 회색 + 꺾쇠, 설명 13 |
| 스위치 행 | `switch` 패턴을 행 안에 넣는다. 켜짐은 강조색 |

```tsx
import { TopBar } from './ScreenKitApp'
import { ProfileRow, SettingsGroup, SettingsRow } from './ScreenKitSettings'
import { Switch } from './Switch' // switch 패턴

const Settings = () => (
  <main className="kit-screen kit-app kit-canvas">
    <TopBar title="설정" backHref="/my" />
    <ProfileRow name="김국수" sub="010-****-2817" action={<a className="kit-profile-action" href="/my/profile">내 정보 수정</a>} />
    <SettingsGroup label="알림" note="혜택 알림은 밤 9시부터 아침 8시까지 보내지 않아요">
      <li className="kit-row"><Switch className="kit-row-switch" label="주문 알림" checked={order} onChange={setOrder} /></li>
      <li className="kit-row"><Switch className="kit-row-switch" label="혜택 알림" checked={promo} onChange={setPromo} /></li>
    </SettingsGroup>
    <SettingsGroup label="앱 설정">
      <SettingsRow label="화면 테마" value="기기 설정" onClick={openThemeSheet} />
      <SettingsRow label="앱 버전" value="3.2.0 최신" />
    </SettingsGroup>
    <div className="kit-text-links"><button type="button" className="kit-text-link" onClick={logout}>로그아웃</button></div>
  </main>
)
```

- `SettingsRow`에 `href`·`onClick`이 없으면 꺾쇠 없는 읽기 전용 줄이다.
- 기존 앱의 설정이 띄운 묶음이면 `--kit-card-inline: 12px; --kit-rows-radius: 16px; --kit-card-gap: 12px`로 바꾼다.

상태: 큰 스위치 하나가 아래 묶음을 멈추면 아래 스위치에 `disabled`를 주고 `checked`는 그대로 둔다. 다시 켰을 때 무엇이 돌아오는지 보인다. 행 어디를 눌러도 스위치가 켜지고 꺼진다(`label`이 행 전체). 저장에 실패하면 되돌리는 일은 `switch` 패턴이 한다. 행이 적어 아래가 비어도 요청에 없는 행(고객센터·약관)을 더하지 않고 보고에 제안한다.

## 학습 홈·코스 상세

학습 홈은 앱 머리(오른쪽에 연속 기록) → 이어서 하기 → 오늘 목표 한 줄 → 지금 단원의 레슨 목록(`LessonList`) → 띠 → 내 코스 → 복습 → 최근 7일 막대다. 가장 큰 덩어리는 이어서 하기 하나다. 지금 레슨의 장면 사진을 받았으면 `photo`로 카드 오른쪽에 112로 넣는다. 사진을 화면 양 끝까지 깔지 않는다 — 음식 앱이나 커뮤니티의 홈과 같은 뼈대가 된다. 오늘 목표는 그 밑의 글자 한 줄(`.kit-learn-goal-line-text`)이다. 넓은 화면은 본문 | 360 두 열이고, 좁은 화면의 순서는 `data-order`가 정한다.

링(`TodayGoal`)과 요일 줄(`WeekRow`)은 이어서 할 레슨의 사진이 없거나 하루 목표가 서비스의 주인공일 때 쓴다. 이어서 하기 사진과 함께 세우지 않는다 — 큰 것이 둘이 된다.

| 부품 | 값 |
|---|---|
| 연속 기록 `StreakMark` | 불꽃 20(동 보상 색 두 톤) + 17/600 + "일" 14 |
| 오늘 목표 `TodayGoal` | 링 96(굵기 10), 안쪽 24/600, 남은 양 20/600, 마감 14 |
| 이어서 하기 `ContinueCard` | 강조색 채움, 모서리 16(틀 960 이상은 옆 카드와 같은 12), 안쪽 20. 레슨 이름 22/600(틀 960 이상 24), 버튼 48 폭 가득. `photo`는 오른쪽 112(넓은 틀 200), `zoom`으로 당겨 자른다. 칸 막대 6은 메타 줄이 "레슨 3/5"를 말하면 뺀다 |
| 요일 줄 `WeekRow` | 원 32, 오늘은 2px 고리 |
| 코스 행 `CourseList` | 표지 96×54(받은 것만), 이름 16/500, 보조 13, 진도 `ProgressLine` 14/600 + 막대 4 |
| 최근 7일 `GoalChart` · 복습 단어 `ReviewTerms` | 막대 위 점선 목표선(대시보드 CSS가 함께 필요하다) · 단어 칩 3~5개 + "외 4개" |
| 단원·레슨 `UnitGroup`·`LessonList` | 단원 머리 60·이름 16/600, 레슨 행 48·이름 15/400(지금 레슨 600), 상태 원 20. 지금 레슨에 `photo`를 주면 이름 아래에 사진이 선다(이름과 같은 선에서 시작, 2:1, `icons.play`를 주면 재생 원 44. 목록에 하나). 단원 머리 없이 레슨만 늘어놓으면 `LessonList` |

```tsx
import { AppBar } from './ScreenKitApp'
import { ContinueCard, CourseList, StreakMark, TodayGoal, curriculum, goalProgress, percentOf, streakOf } from './ScreenKitLearn'

const streak = streakOf({ today, doneDates }) // { current: 23, ifTodayDone: 24, … }
const goal = goalProgress({ done: 12, goal: 20 }) // { remaining: 8, reached: false, … }
const course = curriculum({ units: [4, 5, 4], doneCount: 6 }) // current: { unit: 1, lesson: 2 }

// 두 열 판(.kit-learn-board > .kit-learn-main·.kit-learn-side)의 뼈대는 screen-kit-learn.css 머리 주석에 있다
const head = <AppBar title="오늘의 수업" actions={<StreakMark days={streak.current} unit="일" label={(days) => `연속 학습 ${days}일, 이번 주 보기`} icon={<Icon name="flame" size={20} strokeWidth={1.5} filled />} onClick={openWeek} />} />
const today20 = <TodayGoal label="오늘 목표" done={12} goal={20} doneText="12분" goalText="/ 20분" ringLabel="오늘 목표 20분 중 12분" title={goal.reached ? '오늘 목표를 채웠어요' : `${goal.remaining}분 더 하면 오늘 목표 달성`} sub={<>오늘 <b>밤 12시</b>까지</>} />
const resumeCard = <ContinueCard label="이어서 하기" kicker="기초 코스 · 2단원 육수 내기" title="레슨 3 · 멸치 손질하고 볶기" count={5} current={course.current?.lesson ?? 0} segmentsLabel="레슨 5개 중 2개 끝냄, 3번째 진행 중" meta={<><b>레슨 3/5</b> · 약 8분</>} action={<><Icon name="play" size={18} />이어서 하기</>} onAction={resume} />
const courses = <CourseList items={[{ href: '/courses/1', name: '손칼국수 기초 코스', sub: '레슨 13개 중 6개 끝냄', percent: percentOf({ done: 6, total: 13 }) }]} />
```

코스 상세는 상단 바(제목 없이 뒤로만) → 코스 이름 24/600(`.kit-head`) → 진도 줄 → 띠 → 단원마다 `UnitGroup` → `ActionBar`다. 큰 제목이 코스 이름 자체라 상단 바에 같은 말을 쓰지 않는다.

- 단색 카드가 무거우면 `surface="soft"`(옅은 강조 바탕 + 강조색 버튼)를 쓴다. 채운 카드의 보조 줄도 흰색 그대로다(옅게 하면 `clean-product` 파랑에서 4.1:1이다). 같은 화면에 채운 주 버튼이 따로 있으면 카드를 흰 구역 + 윤곽선 버튼으로 낮춘다.
- 연속 학습 불꽃은 보상 그림이라 동 채움과 같은 계열 잉크를 쓴다. 이모지 불꽃을 쓰지 않는다.
- 링(하루)과 칸 막대(레슨)는 서로 다른 것을 센다. 숫자는 `learnProgress.ts`가 한 값에서 센다.
- 남은 목표는 하면 얻는 것으로 적는다("8분 더 하면 24일째"). "밤 12시까지 8분"처럼 양과 시각을 붙이면 8분 남았다는 말이 된다.
- 펼친 레슨의 사진은 이름 줄 아래다. 위에 두면 앞 레슨의 사진으로 읽힌다.

상태: 목표를 넘기면 링은 한 바퀴에서 멈추고 글을 "오늘 목표를 채웠어요"로 바꾼다. 0분이면 채움 원을 그리지 않는다. 오늘 아직 안 했으면 연속 기록은 어제까지로 세고 "오늘 목표를 채우면 24일"을 함께 쓴다. 표지가 없는 코스는 글 열이 폭을 다 쓴다. 잠긴 레슨은 링크가 아니라 자물쇠 + 회색 이름이고, 여는 조건을 단원 위에 한 줄로 적는다(차례 없이 듣는 코스면 `lockUnits: false`). 코스를 다 끝내면 `current`가 `null`이니 하단 바를 "처음부터 다시 보기"로 바꾼다.

## 커뮤니티

목록은 앱 머리 → 분류 탭 → 앞세운 글 하나(`LeadPost`) → 띠 → 글 행 → 떠 있는 글쓰기 버튼이다. 앞세우는 글은 지금 공감이 가장 많은 글이고 사진은 좌우 여백 안에 선다. 그 아래에 순위를 매긴 인기 글(`PopularList`) 셋을 붙인다. 사진이 있는 글이 없는 게시판(질문·공지)은 인기 글로 연다. 글 상세는 상단 바(뒤로·더 보기만) → 분류·제목 → 작성자 → 본문·사진 → 반응 막대 → 띠 → 댓글 → 입력 바다.

| 부품 | 값 |
|---|---|
| 앞세운 글 `LeadPost` | 사진 350×168(모서리 12), 제목 20/600, 본문 한 줄 14. 화면에 하나 |
| 인기 글 `PopularList` | 행 44, 순위 16/600, 제목 15/400, 반응 수 13. 상자 없이 |
| 글 행 `PostRow` | 분류 13 옅게 → 제목 16/500 두 줄 → 본문 첫 줄 14 → 작성자·시간 13. 사진 72(모서리 6) + "+2" |
| 글쓰기 `WriteButton` | 높이 52 알약, 강조색, 15/600. 내리면 지름 52 원으로 접히고 올리면 펼쳐진다(`foldNext`). 하단 탭 바가 있으면 `--kit-comm-write-bottom`을 탭 바 높이 + 16으로 |
| 글 제목·본문 | 제목 24/600, 본문 16(행간 1.6) |
| 글쓴이 `AuthorLine`·`Avatar` | 아바타 40(댓글 32·답글 24), 이름 15/500 |
| 사진 `PhotoStrip` | 1장 폭 가득, 2장 나란히, 3장부터 옆으로 넘기는 줄 + "1/3" |
| 반응 막대 `ReactionBar`·`LikeToggle` | 공감 36·14/500, 누르면 600 + 빨강 하트 |
| 댓글 `CommentThread` | 제목 18/600, 이름 14/500, 본문 15, 글자 버튼 13/500, 답글 들여쓰기 44 |
| 입력 바 `Composer` | 높이 64, 입력칸 44·16px |

```tsx
import { AuthorLine, Avatar, CommentThread, Composer, LikeToggle, PhotoStrip, PostRow, ReactionBar, ReactionCount, toggleLike } from './ScreenKitCommunity'

const feedRow = (
  <PostRow href="/posts/1" category="맛집" title="망원시장 칼국수집 다녀왔어요" excerpt="면이 넓고 국물이 맑아요." meta="망원2동 · 1시간 전" photo={{ src: '/photos/kalguksu.webp', count: 3 }}
    counts={<><ReactionCount icon={<Icon name="heart" size={16} />} value={31} label="공감" /><ReactionCount icon={<Icon name="message" size={16} />} value={14} label="댓글" /></>} />
)

const Post = () => {
  const reactions = useRef<HTMLDivElement>(null)
  return (
    <main className="kit-screen kit-app">
      <article>
        {/* 상단 바·제목·본문은 screen-kit-community.css 머리 주석의 마크업 그대로 */}
        <AuthorLine avatar={<Avatar icon={<Icon name="user" size={22} />} />} name="국수좋아" meta="망원2동 · 1시간 전" />
        <PhotoStrip label="사진 3장" photos={photos} />
        <ReactionBar ref={reactions} comments="댓글 14" like={<LikeToggle liked={like.liked} count={like.count} label="공감" icon={<Icon name="heart" size={18} />} onChange={() => setLike(toggleLike(like))} />} />
      </article>
      <div className="kit-band" />
      <section className="kit-comm-comments"><h2 className="kit-comm-comments-title">댓글 14</h2><CommentThread items={comments} /></section>
      <Composer label="댓글" placeholder="댓글을 남겨 보세요" sendLabel="등록" anchor={reactions} onSubmit={send} />
    </main>
  )
}
```

- 분류마다 색 꼬리표를 달지 않는다. 빨강은 내가 누른 공감에만 쓴다.
- 사진이 없는 글은 썸네일 자리가 없다. 글 열이 폭을 다 쓴다.

상태: 입력 바는 맨 끝에 두고 반응 막대를 `anchor`로 준다. 막대가 바 높이만큼 올라간 뒤에만 바가 붙어 공감 버튼을 가리지 않는다. 공감은 누르면 바로 바꾸고 서버가 실패하면 되돌린다. 사용자 사진이 없으면 회색 원 + 사람 선 아이콘이다.

## AI 채팅

왼쪽 지난 대화 264 | 대화다. 대화의 본문과 입력창은 빈 화면에서도 같은 열(720)이다. 좁은 폭에서는 `data-view`로 둘 중 하나만 보인다. 꼴을 고르는 기준은 `patterns/layout-principles/references/web-flows.md`의 "AI 채팅"이다. 사람끼리 주고받는 채팅방에는 쓰지 않는다.

| 부품 | 값 |
|---|---|
| 지난 대화 `ChatSide` | 행 56, 물건 그림 40(없으면 자리도 없다), 물은 말 14, 답의 결론 13. 지금 대화만 회색 면 |
| 첫 물음 `.kit-chat-ask` | 32/600, 넓으면 40. 고를 것과 왼쪽 선이 같다 |
| 고를 것 `ChatPicks` | 같은 축척의 그림 + 이름 17/600 + 한 줄 14. 그림은 둘에서 넷이고 넷이면 좁은 창에서 2 × 2다. 그림이 하나라도 없으면 글자 줄 48. 고른 것은 이름 색 + 표시 |
| 내 말 `ChatTurn` | 옅은 회색 덩어리 16, 최대 폭 80%, 오른쪽 |
| 답 `ChatAnswer` | 말풍선 없음. 결론 20/600 → 근거(사이 24), 본문 16(행간 1.6) |
| 짐작 고치기 `ChatGuess` | 칸 40, 고른 것은 강조색 테두리와 글자 |
| 막대 `ChatBar` | 높이 48, 짚는 조각 하나만 짙게. 글자가 들어가지 않는 조각은 막대 아래에 적고(`barLabels`), 셋부터 들어가지 않으면 조각마다 한 줄로 선다(`needsRows` → `data-rows`). 조각은 넷까지 |
| 값 줄 `ChatFacts` | 이름 왼쪽, 값 오른쪽, 사이 1px 선 |
| 이어서 할 말 `ChatNext` | 높이 44 윤곽선 알약 한둘. 마지막 답에만 |
| 기다림·멈춤·오류 `ChatState` | 답의 자리에 글자 한 줄 + 글자 버튼 |
| 입력창 `ChatComposer` | 상자 하나(모서리 최대 24), 16px, 여덟 줄쯤까지 자란다. 보내기 40 원이 화면에서 유일하게 채운 버튼 |

```tsx
import { ChatAnswer, ChatComposer, ChatFrame, ChatNext, ChatPicks, ChatScroll, ChatSide, ChatState, ChatTurn, chatBuckets } from './ScreenKitChat'

const last = turns.at(-1)
const composer = (
  <ChatComposer value={text} onChange={setText} onSend={send} onStop={stop} busy={busy} label="물어볼 말" placeholder="예: 소면으로 세 명이 먹어요"
    send={{ label: '보내기', icon: <Icon name="arrow-up" size={20} /> }} stopLabel="답 멈추기"
    tools={<button type="button" className="kit-chat-tool"><Icon name="camera" size={20} />영수증 올리기</button>} />
)

return (
  <main className="kit-screen">
    <ChatFrame view={view} side={
      <ChatSide label="지난 대화" brand="한 줌" newChat={<><Icon name="pencil" size={18} />새 대화</>} onNew={startNew} groups={chatBuckets({ chats, now: new Date() })}
        groupTitle={({ kind, month }) => (kind === 'today' ? '오늘' : kind === 'week' ? '지난 7일' : `${Number(month?.slice(5))}월`)} current={chatId} onOpen={open} empty="아직 나눈 대화가 없어요"
        close={<button type="button" className="kit-icon-button kit-chat-close" aria-label="대화로 돌아가기" onClick={() => setView('talk')}><Icon name="close" /></button>} />
    }>
      {/* 좁은 폭의 머리(.kit-chat-head)는 screen-kit-chat.css 머리 주석의 마크업 그대로 */}
      {turns.length === 0 ? (
        <div className="kit-chat-start"><h1 className="kit-chat-ask">국수, 몇 명이 드세요?</h1>{composer}<ChatPicks label="몇 명" picks={picks} picked={picked} onPick={pick} /></div>
      ) : (
        <ChatScroll label="나눈 대화" turnKey={`${chatId}-${last?.id}`} dock={composer} down={{ label: '맨 아래로', icon: <Icon name="chevron-down" size={20} /> }}>
          {turns.map((turn) => (
            <ChatTurn key={turn.id} mine={turn.mine} mineLabel="내가 한 말:">
              <ChatAnswer lead={turn.lead} writing={turn.writing}>
                {turn.body}
                {turn.waiting && <ChatState kind="busy">답을 준비하고 있어요</ChatState>}
                {turn === last && !turn.writing && <ChatNext label="이어서 할 말" says={turn.next} onSay={say} />}
              </ChatAnswer>
            </ChatTurn>
          ))}
        </ChatScroll>
      )}
    </ChatFrame>
  </main>
)
```

- 답마다 내용에 맞는 꼴이 다르다. 모든 답에 막대와 값 줄을 붙이지 않는다. 글로 충분하면 결론과 `.kit-chat-text` 한 문단이다.
- 견주는 그림은 `.kit-chat-compare`에 같은 축척으로 놓는다. 1cm를 몇 px로 그릴지 변수 하나로 정하면 둘이 어긋나지 않는다.
- 코드는 `.kit-chat-code`, 도구를 쓴 내역은 `<details class="kit-chat-trace">`, 붙인 파일은 `ChatChip`이다.
- `ChatScroll`의 `turnKey`가 바뀔 때만 마지막 질문을 창 위로 올린다. 답이 길어지는 동안에는 화면을 끌고 가지 않는다.

- 첫 말을 보내면 입력창이 빈 화면에서 바닥으로 옮겨 가고, 이어서 할 말과 다시 시도는 누르면 사라진다. 그때마다 `inputRef`로 입력창에 초점을 옮긴다. 폰(`pointer: coarse`)에서는 화면 자판이 올라오므로 옮기지 않는다.
- 대화마다 묶음을 따로 둔다. 답을 만드는 동안 다른 대화를 열어도 그 답은 이어진다. 적던 말도 대화마다 따로 둔다. 다른 대화를 열었을 때 따라가지 않는다.
- React 없이 만들면 CSS만으로는 움직이지 않는다. `ScreenKitChat.tsx`를 읽고 네 가지를 옮긴다: 마지막 질문을 창 위로 올리기(`questionOffset`), "맨 아래로"를 보이고 감추기(`atEnd`), 입력창이 자라는 높이, 보내기와 멈추기(`canStop`). 판정은 `chatLog.ts`를 그대로 쓴다.
- `kit-css.mjs`로 CSS를 뽑을 때는 `chatLog.ts`를 옮긴 파일도 함께 준다. `data-align`의 값이 거기에만 적혀 있어, 빼면 그 규칙이 빠진다.

상태: 한글을 조합하는 동안의 Enter로는 보내지 않는다. 폰에서 Enter는 줄을 바꾼다. 답을 만드는 동안 보내기는 멈추기가 되고, 멈춘 답은 거기까지 남긴다. 답을 받아 오는 일과 HTML 정화는 프로젝트가 한다. 모델이 준 HTML을 그대로 넣지 않는다.

## 로그인·요금제·결제

웹의 로그인과 가입, 양만 다른 요금제, 카드로 내는 구독 결제다. 세 화면이 한 물건과 한 색 면(`--kit-plane`)으로 이어진다. 무엇을 그릴지와 꼴을 고르는 기준은 `patterns/layout-principles/references/web-flows.md`다. 앱의 로그인에는 쓰지 않는다.

| 부품 | 값 |
|---|---|
| 틀 `Gate` | 폼 열 11 : 그림 면 14(폼 380). 그림 면은 창의 위·아래·바깥 끝까지. 좁으면 제목 위의 띠 176~224. 로그인과 가입이 같은 틀을 쓴다 |
| 약관 `AgreeList` | 모두 동의 16/600, 1px 선, 항목 줄 44·14, 오른쪽 "보기". 일부만 켜면 가로 막대. 선택 항목을 미리 켜지 않는다 |
| 요금제 줄 `TierRow` | 양 88, 값 40, 버튼이 한 밑선. 그림은 줄마다 같은 축척. 권하는 줄만 색 면이고 화면 양 끝까지 닿는다 |
| 결제 틀 `PayFrame` | 요약 면 11 : 입력 14. 결제 금액 60. 좁으면 요약이 한 줄로 접힌다(`fold.line`에 금액을 적는다. 펼친 내역에는 큰 금액이 없다). 넓으면 요약 면이 창에 붙어 남고, `art`의 그림이 남은 자리를 채운다 |
| 결제 주기 `PayPicks` | 떼어 둔 두 상자, 값은 오른쪽 끝. 고른 것은 2px 강조색 테두리 |
| 하단 결제 버튼 `.kit-pay-submit` | 좁으면 창 바닥에 붙는다. 폼 안 마지막 자리라 칸을 덮지 않는다 |

```tsx
import { FieldGroup } from './ScreenKit'
import { Gate, checkFields, payTotals } from './ScreenKitGate'

// 빈칸으로 눌러도 버튼이 잠겨 있지 않다. 오류를 적고 첫 칸으로 간다
const { errors, first } = checkFields({ values: { email, password }, rules: { email: emailRule, password: passwordRule } })

// 버튼·요약·내역의 금액은 이 셈 하나에서 나온다
const pay = payTotals({ monthly: 168000, annual: 151200, billing }) // { months, base, discount, total }

<main className="kit-screen">
  <Gate art={<img src="/loft.webp" alt="" />} logo={logo} other={<><span className="kit-gate-ask">처음이세요? </span><a className="kit-gate-link" href="/join">회원가입</a></>}>
    <form className="kit-gate-form" noValidate onSubmit={submit}>
      <h1 className="kit-gate-title">로그인</h1>
      <FieldGroup label="로그인">…</FieldGroup>
      <button type="submit" className="kit-button">로그인</button>
    </form>
  </Gate>
</main>
```

- 그림 면은 낭독하지 않는다. 그림에만 있는 정보를 두지 않는다.
- 로그인과 가입을 한 쪽 안에서 바꾸면 새 제목(`tabIndex={-1}`)으로 초점을 옮긴다. 로그인한 뒤에는 들어오려던 화면으로 보낸다. 요청에 그 화면이 없으면 제목 한 줄로 끝났음을 알린다.
- 요금제가 기능으로 갈리면 `TierRow`가 아니다. 아래의 이어진 열을 쓴다.
- `autoComplete`를 준다: 로그인 `email`(휴대폰 번호로 로그인하면 `username`에 `type="tel"`)·`current-password`, 가입 `organization`·`new-password`, 카드 `cc-number`·`cc-exp`.
- 카드 번호를 직접 받아 서버로 보내지 않는다. 실제 결제는 결제 대행사의 입력 창을 이 자리에 넣는다. 그 창을 쓰지 못할 때는 `DigitsField`에 `formatCard`·`formatExpiry`를 넣는다. 적는 대로 띄어 주면서 가운데를 고쳐도 커서가 제자리다.
- 결제를 누른 순간의 요금제와 금액을 붙잡아 둔다. 다른 탭이나 뒤 화면에서 주기를 바꿔도 영수증은 그대로다.
- 누르면 버튼 글자를 바꾸고 다시 누르는 것을 막는다. 끝나면 폼 자리에 `.kit-pay-done`과 다음 할 일 하나를 두고 초점을 옮긴다.
- 미리보기 틀처럼 창이 아닌 자리에서는 `--kit-gate-height`로 높이를 준다.

## 이어진 요금제 열

요금제마다 받는 것이 달라서 "무엇이 맞는지" 고르는 쪽이다. 띄운 카드 셋 대신, 그림 한 장 아래에 열이 붙는다. 요금제마다 갖는 것이 그 열 바로 위에 놓여 있어 표를 읽기 전에 차이가 보인다.

| 자리 | 값 |
|---|---|
| 그림 `scene` | 한 장을 열의 수만큼 똑같이 나눠 그린다(3열이면 2880×1040). 왼쪽 위는 제목이 설 빈 벽이고, 바닥은 열과 맞닿는 선이다. 창이 낮으면 위쪽부터 잘린다 |
| 제목 `head` | 768부터 그림의 벽 위. 그림의 벽 색을 `--kit-plans-wall`에, 그 위의 글자 색을 `--kit-plans-on-wall`에 준다 |
| 열 | 이름 18/600 → 한 줄 14 → 값 24~56/600 → 낼 돈 한 줄 14 → 버튼 → 견주는 줄. 열마다 같은 높이에 선다(`subgrid`) |
| 권하는 열 `pick` | 벽의 색(`--kit-plane`)을 이어받는다. 버튼도 이것만 채운다. 배지는 없고 `pickLabel`이 낭독된다 |
| 860 미만 | 이름과 값의 탭, 고른 열 하나. 768 미만에서는 그림이 고른 칸으로 미끄러진다 |

```tsx
import { PlanColumns } from './ScreenKitPlans'

<main className="kit-screen">
  <PlanColumns
    pick="own" pickLabel="추천" tabsLabel="이용권 고르기" noneText="없음"
    head={<><h1>{'면 뽑을 자리를\n달마다 빌려드려요'}</h1>{billingSwitch /* .kit-land-billing */}</>}
    scene={<img src="/bench.webp" width={2880} height={1034} alt="" />}
    plans={[{ id: 'own', name: '내 자리', fit: '팔 면을 연습하는 분', price: '240,000원', unit: '/ 달', note: '매년 내면 한 달 216,000원',
      action: <a className="kit-button" href="/pay?plan=own">내 자리 고르기</a>, lines: [{ label: '제면기', value: '달마다 20시간' }] }, /* … */]}
    foot="값에 부가세가 들어 있어요."
  />
</main>
```

- **그림과 표가 같은 말을 한다.** 건조대 막대가 2개라고 적었으면 그 열 위에 두 개가 걸려 있다. 맞출 그림이 없으면 `scene`을 뺀다. 열은 선으로만 나뉜다.
- `lines`에는 다른 점만 적는다. 한 요금제에만 있는 항목도 모든 열에 줄이 생기고, 없는 열에는 `noneText`가 들어간다. 모두에 들어 있는 것은 `foot`에 한 번 적는다.
- 월·연을 바꾸면 `note`가 바뀐다. 매달이면 매년 낼 때의 달 값, 매년이면 1년에 낼 돈이다.
- 바깥 머리는 그림 위에 얹는다(`position: absolute`). 오른쪽 위에 그림이 차 있으면 메뉴를 왼쪽 로고 옆에 둔다.
- 순수 HTML에서는 `--kit-plans-lines`에 견주는 줄의 수를 준다. 탭은 라디오와 `:has()`로 움직여 스크립트가 없다. 열은 다섯까지다.
- 미리보기 틀처럼 창이 아닌 자리에서는 `--kit-gate-height`로 높이를 준다.

## 폰 대시보드

가게 앱의 오늘 매출 같은 화면이다. 앱 머리 → 지금 할 일 한두 줄(`TodoRows`) → 라벨과 기간 글자 탭 → 큰 수치 → 비교 한 줄 → 막대 그래프 → 지표 줄 → 순위·표 구역. 지표 카드를 여러 장 띄우지 않는다.

| 부품 | 값 |
|---|---|
| 지금 할 일 `TodoRows` | 첫 줄 64·16/600, 둘째 줄 56·15/400. 바로 끝나는 일은 버튼 64×36, 이어지는 일은 행 전체가 링크. 넘긴 값(`late`)만 빨강 15/600 |
| 기간 `Periods` | 폰은 `look="line"`(라벨 줄 오른쪽 끝의 글자 탭 14, 고른 것 600 + 밑줄 2). 넓은 화면은 칩 |
| 답 머리 `AnswerHead` | 라벨 14, 수치 30/600(틀 768 이상 40), 비교 14 |
| 증감 `Trend` | ▲·▼ + 초록·빨강. 오르면 나쁜 지표는 `good={false}` |
| 목표 `Goal` | 줄 14, 값 15/600, 막대 8 |
| 지표 `Metrics` | 상자 모서리 12, 2열(틀 600 이상 한 줄). 라벨 13, 값 18~22/600, 보조 13 |
| 막대 그래프 `BarChart` | 높이 200, 막대 폭 28까지. 지금 막대만 강조색, 값 글자는 가장 높은 막대와 지금 막대에만 |
| 순위 `.kit-ranks` | 순위 15/600, 사진 48, 이름 15, 값 15/600 |
| 표 `.kit-table` | 머리 13/500, 이름·금액 500. 틀 600 미만은 두 줄 목록이고 금액만 600 |

```tsx
import { BarChart, Metrics, Periods, TodoRows, Trend } from './ScreenKitDashboard' // CSS도 함께 온다 — FirstAnswer의 aside 자리가 그 안에 있다
import { AppBar } from './ScreenKitApp'
import { FirstAnswer } from './ScreenKitAppFirst'

const Today = () => (
  <main className="kit-screen kit-app">
    <AppBar title="성수 국수집" size="sub" answer="오늘 1,284,000원" />
    <TodoRows label="지금 할 일" items={[
      { name: '잔치국수 2, 손만두 1', sub: '18:42 새 주문', action: <button type="button" className="kit-button kit-todo-action" onClick={accept}>받기</button> },
      { name: '들깨 칼국수 1, 손만두 1', sub: '픽업 대기, 뒤에 1건 더', late: '6분째 기다림', href: '/orders' },
    ]} />
    <FirstAnswer label="매출 · 18:42 기준" aside={<Periods label="기간" value={period} onChange={setPeriod} options={PERIODS} look="line" />} value="1,284,000원" sub={<>지난주 목요일 이 시각보다 <Trend dir="up" spoken="늘어남">96,000원</Trend></>}>
      <BarChart label="시간대별 매출 막대 그래프. 11시 9만, 12시 23만, 18시 35만(지금)" data={HOURS} emphasis={7} />
    </FirstAnswer>
    <Metrics layout="rows" items={[{ label: '주문', value: '148건', sub: <Trend dir="up" spoken="늘어남">9건</Trend> }, { label: '오늘 목표', value: '1,500,000원', sub: '216,000원 남음' }]} />
    <div className="kit-board">
      <section className="kit-board-full" aria-labelledby="orders">…표…</section>
    </div>
  </main>
)
```

폰의 답은 첫 덩어리 부품(`FirstAnswer`)이 맡아 매출을 화면에서 가장 크게 세우고, 그 아래 막대가 붙는다. 넓은 화면은 `AnswerHead`다. 기간과 상관없는 지금 할 일(새 주문·기다리는 주문)은 앱 머리 바로 아래에 둔다. 셋부터는 주문 화면의 몫이다. "받기"를 누르면 줄을 없애지 않고 버튼만 "받음"으로 잠근다. 줄이 사라지면 아래 화면이 손가락 밑에서 밀려 올라온다.

기간은 프리셋(오늘·이번 주·이번 달)이다. 날짜를 직접 고르는 일이 요청에 있으면 끝에 "직접 선택"을 더해 달력을 연다. 계열이 여럿이면 [웹 판매 현황](#웹-판매-현황)의 `CompareBars`를 쓴다.

상태:

- 아직 오지 않은 시간·쉬는 날 — 0이 아니라 `null`을 준다. 막대와 값 글자가 없고, 그래프 이름에 "없음"을 적는다.
- 큰 금액 — 지표 값이 칸 폭에 맞춰 18까지 줄고, 넘으면 칸 안에서 줄을 바꾼다.
- 좁은 폭의 표 — 행이 "이름 + 핵심 값 / 나머지 한 줄"이 된다. 열을 빼지 않는다. 표의 `display`를 바꾸면 표 의미를 버리는 브라우저가 있으니, 낭독이 중요하면 `role="table"`·`row`·`cell`을 함께 단다.
- 두 열의 길이가 다르다 — 요청에 없는 구역으로 채우지 않는다. 긴 구역(표)을 `.kit-board-full`로 두 열에 걸친다.

## 웹 판매 현황

관리 화면의 대시보드다. 옆 메뉴 틀 안에 제목 줄(비교 기준을 한 번만) → 지표 한 줄 → 비교 막대(앞 기간 + 이번 기간) → 최근 주문 표를, 옅은 회색 바탕 위 흰 칸 셋으로 둔다. 폰에서는 위 막대 + 폭 가득한 흰 구역 셋이 된다.

| 부품 | 값 |
|---|---|
| 제목 줄 `DashHead` | 제목 20/600, 비교 기준 13. 본문 최대 1120 |
| 흰 칸 `Panel` | 1px 옅은 선, 모서리 8, 사이 16. 제목 16/600, 보조 14 |
| 지표 한 줄 | `Metrics`를 제목 없는 `Panel`에 넣으면 칸 사이가 1px 세로 선이 된다 |
| 비교 막대 `CompareBars` | 높이 208. 이번 기간 폭 26(폰 18) 강조색, 앞 기간 폭 12(폰 8) 회색, 끝나지 않은 날은 옅은 강조색 |
| 범례 `CompareLegend` | 13px. 계열 이름은 `CompareBars`와 같은 `names`를 쓴다 |
| 표 | 행 44, 머리 13/500 옅은 바탕, 이름과 금액 500 |

```tsx
import { CompareBars, CompareLegend, DashHead, Metrics, Panel, Trend } from './ScreenKitDashboard'
import { DeskShell } from './ScreenKitDesk'

const names = { base: '지난주', now: '이번 주', partial: '오늘(14:30까지)' }

const Sales = () => (
  <div className="kit-screen kit-desk kit-canvas">
    <DeskShell brand="모아 국수" navLabel="관리 메뉴" menuLabel="메뉴 열기" nav={NAV}>
      <DashHead title="이번 주 판매 현황" basis="12월 14일 월요일 ~ 17일 목요일, 지난주 월~목요일과 비교" />
      <Panel>
        <Metrics items={[{ label: '매출', value: '8,300,000원', sub: <Trend dir="up" spoken="늘어남">5.3%</Trend> }, { label: '주문', value: '412건', sub: <Trend dir="down" spoken="줄어듦">1.2%</Trend> }]} />
      </Panel>
      <Panel title="요일별 매출" aside={<CompareLegend names={names} />} sub={<>오늘 지금까지 <b>1,504,000원</b></>}>
        <CompareBars label="요일별 매출 막대 그래프" data={DAYS} names={names} partial={4} format={won} axisFormat={(value) => `${value / 10000}만`}
          table={{ caption: '요일별 매출', head: '요일', none: '아직 없음' }} />
      </Panel>
      <Panel title="최근 주문" aside={<a className="kit-block-aside" href="/orders">전체 보기</a>}>
        <table className="kit-table">
          <thead><tr><th scope="col">메뉴</th><th scope="col">상태</th><th scope="col" className="kit-table-num">결제 금액</th></tr></thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="kit-table-name">{order.items}</td>
                <td><span className="kit-status" data-attention={order.canceled ? '' : undefined}>{order.status}</span></td>
                <td className="kit-table-key kit-table-num">{won(order.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </DeskShell>
  </div>
)
```

- **비교 기준은 화면에 한 번만 적는다.** 지표마다 "지난주보다"를 되풀이하지 않는다.
- **끝나지 않은 오늘을 지난주의 온 하루와 견주지 않는다.** 합계와 증감은 끝난 날끼리 세고, 오늘은 그래프에 옅게(`partial`) 보인다.
- 증감의 초록·빨강은 완료·오류 색이다. 시세의 등락 색(`--color-rise`·`--color-fall`)이 아니다.
- 표에서 상태는 글자이고, 손봐야 할 값(취소)만 칩이다.
- `CompareBars`는 칸마다 설명 상자가 뜨고, 탭으로 한 번 들어가 좌우 화살표로 옮기고, Esc로 설명을 닫는다. 같은 값의 표가 낭독용으로 들어 있다. 계열이 셋 이상이거나 선 그래프·확대가 필요하면 차트 라이브러리를 쓰고 색 기준(무채색 + 강조 하나)만 가져간다.

## 직원 표·고객 표

사람이나 항목을 행으로 관리하는 웹 화면이다. 화면 틀에 `.kit-desk`를 붙이면 버튼·탭·칩·검색칸이 데스크톱 밀도(조작 36, 행 안 28)로 줄어든다. 폰 앱 화면에는 붙이지 않는다.

옆 메뉴 224(틀 1024 미만은 위 막대 52) → 쪽 머리(제목 + 개수 + 주 버튼) → (탭·검색·거르기) → 표 → (쪽 넘김). 틀 600 미만에서 표는 폭 가득한 두 줄 행이 된다.

| 부품 | 값 |
|---|---|
| 옆 메뉴 `DeskShell` | 폭 224, 항목 36·14/500. 지금 쪽은 회색 면 + 주 글자색 |
| 쪽 머리 `DeskHead` | 제목 20/600, 개수 14/400, 주 버튼 하나 |
| 표 `.kit-desk-table` | 본문 최대 840, 바깥 1px 선·모서리 8, 머리 40·13/500, 행 48(이름 아래 줄이 있으면 56), 칸 14/400, 이름 500 |
| 칸 안에서 값 바꾸기 `CellSelect` | 글자 + 작은 꺾쇠, 테두리 없음(역할) |
| 행 메뉴 `RowMenu` | 점 셋 버튼, 메뉴 항목 36·14/400. 지우기만 빨강 글자 |
| 고르기 `DeskTableHead`·`DeskCheck` | 체크 상자 16(누르는 칸은 더 크다). 고르면 머리 줄이 같은 자리에서 "3명 선택 · 행동"으로 바뀐다 |
| 옆 패널 `DeskPanel` | 틀 1440 이상 400, 1024~1439는 320으로 표 옆 셋째 열에 붙는다. 1024 미만은 표 위를 덮는 400. 스크림 없이 표가 계속 눌린다 |
| 쪽 넘김 `Pager` | 32, 지금 쪽 회색 면 + 600. 폰은 "더 보기" |

직원 계정:

```tsx
import { CellSelect, DeskHead, DeskShell, RowMenu } from './ScreenKitDesk'

const Members = () => (
  <div className="kit-screen kit-desk">
    <DeskShell brand="모아 국수" navLabel="관리 메뉴" menuLabel="메뉴 열기" nav={NAV}>
      <DeskHead title="직원" count={`${members.length}명`} actions={<button type="button" className="kit-button" onClick={invite}><Icon name="plus" size={18} />직원 초대</button>} />
      <table className="kit-table kit-desk-table" data-narrow="menu">
        <colgroup><col style={{ '--kit-desk-col': '168px' } as CSSProperties} /><col /><col style={{ '--kit-desk-col': '128px' } as CSSProperties} /><col style={{ '--kit-desk-col': '136px' } as CSSProperties} /><col style={{ '--kit-desk-col': '56px' } as CSSProperties} /></colgroup>
        <thead><tr><th scope="col">이름</th><th scope="col">이메일</th><th scope="col">역할</th><th scope="col">마지막 접속</th><th scope="col" className="kit-desk-menucell"><span className="kit-sr">더 보기</span></th></tr></thead>
        <tbody>
          {members.map((member) => (
            <tr key={member.id}>
              <td className="kit-table-name">{member.name ? <span className="kit-desk-name">{member.name}</span> : <span className="kit-desk-pending">가입 전</span>}{member.me && <>{' '}<span className="kit-desk-you">나</span></>}</td>
              <td>{member.email.split('@')[0]}<wbr />@{member.email.split('@')[1]}</td>
              <td>{member.me ? <span className="kit-desk-cell-text">관리자</span> : <CellSelect label={`${member.name ?? member.email} 역할`} value={member.role} options={ROLES} onChange={(role) => setRole(member.id, role)} />}</td>
              <td>{member.name ? member.seen : <span className="kit-status" data-attention="accent">초대됨</span>}</td>
              <td className="kit-desk-menucell"><RowMenu label={`${member.name ?? member.email} 더 보기`} items={member.me ? [{ label: '내 정보', onSelect: openMe }] : [{ label: '계정 지우기', tone: 'danger', onSelect: () => remove(member.id) }]} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </DeskShell>
  </div>
)
```

고객 관리처럼 거르고 고르는 표는 위 틀에 도구 줄과 고르기를 더한다. 고르기·정렬·쪽은 `deskList.ts`가 센다.

```tsx
import { SearchField } from './ScreenKitApp'
import { ChoiceMenu, DeskCheck, DeskTableHead, Pager, SortHeader } from './ScreenKitDesk'
import { pageCheckState, pageRange, toggleId, togglePage } from './deskList'

const range = pageRange({ total: rows.length, page, perPage: 12 })
const pageRows = rows.slice(range.from - 1, range.to)
const pageIds = pageRows.map((row) => row.id)

const CustomerList = () => (
  <>
    <div className="kit-desk-tools">
      <SearchField label="고객 검색" placeholder="이름, 회사, 전화번호" value={query} onChange={setQuery} />
      <ChoiceMenu label="등급" value={grade} options={GRADES} onChange={setGrade} className="kit-button kit-button-outline" srLabel={false}>등급 <span className="kit-desk-filter-value">{gradeName}</span></ChoiceMenu>
      <div className="kit-desk-push"><ChoiceMenu label="정렬" value={order?.key ?? 'date'} options={SORTS} onChange={(key) => setOrder({ key, direction: 'descending' })} className="kit-desk-text-button" /></div>
    </div>
    <table className="kit-table kit-desk-table">
      <DeskTableHead checkState={pageCheckState({ selected, pageIds })} onToggleAll={() => setSelected(togglePage({ selected, pageIds }))} allLabel="이 쪽 모두 선택" checkLabel="선택"
        selectedCount={selected.length} selectedText={`${selected.length}명 선택`} span={3} clearLabel="선택 해제" onClear={() => setSelected([])}
        actions={<button type="button" className="kit-button kit-button-outline kit-button-small">등급 바꾸기</button>}>
        <th scope="col">이름 · 회사</th>
        <SortHeader label="최근 주문일" sortKey="date" sort={order} onSort={setOrder} />
        <SortHeader label="누적 금액" sortKey="amount" sort={order} onSort={setOrder} numeric />
      </DeskTableHead>
      <tbody>
        {pageRows.map((row) => (
          <tr key={row.id} data-selected={selected.includes(row.id) || undefined}>
            <td className="kit-desk-checkcell"><DeskCheck checked={selected.includes(row.id)} onChange={() => setSelected(toggleId({ selected, id: row.id }))} label={`${row.name} 선택`} /></td>
            <td className="kit-table-name"><button type="button" className="kit-desk-open" onClick={() => open(row.id)}>{row.name}</button><span className="kit-desk-sub">{row.company}</span></td>
            <td className="kit-table-sub">{row.lastOrder}</td>
            <td className="kit-table-key kit-table-num">{won(row.amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <Pager total={rows.length} page={range.page} perPage={12} onPage={setPage} rangeText={({ from, to, total }) => `${total}명 중 ${from}–${to}`}
      label="고객 목록 쪽" prevLabel="이전 쪽" nextLabel="다음 쪽" pageSuffix="쪽" moreLabel="더 보기" onMore={more} hasMore={range.to < rows.length} />
  </>
)
```

- **열은 폭을 정하고 하나만 남긴다.** `col`마다 `--kit-desk-col`을 주고, 남는 폭은 한 열(이메일이나 이름)이 갖는다. 열이 많으면 `--kit-desk-table-max`를 고정 폭의 합 + 이름 열 240~280으로 늘린다.
- **관리 표의 첫 쪽에 받은 견본이 보이게 한다.** 요청이 준 견본 행이 기본 정렬의 첫 쪽에 먼저 서게, 지어낸 행은 그 뒤로 가는 값으로 둔다.
- **내 계정 행에는 할 수 없는 일을 두지 않는다.** 역할은 글자로만 보이고 지우기가 없다.
- 정상 값은 글자다. 휴면은 회색 칩(`data-attention="quiet"`), 손봐야 할 값(탈퇴 요청)은 빨강 글자 칩(`data-attention`), 답을 기다리는 값(초대됨)은 옅은 강조 칩(`data-attention="accent"`)이다.

상태:

- 계정을 지웠다 — 표 아래 `.kit-desk-notice`(`role="status"`)에 "한지우 계정을 지웠어요 · 되돌리기"를 보이고 포커스를 되돌리기로 옮긴다.
- 쪽을 넘겼다 — 다른 쪽의 고름은 남고, 머리 체크는 지금 쪽만 본다. "3명 선택"은 모든 쪽의 고른 수다.
- "선택 해제"를 눌렀다 — 열 머리 줄로 돌아오고 포커스는 머리 체크로 간다(래퍼가 한다).
- 거르기로 총수가 줄었다 — 쪽이 마지막 쪽으로 맞춰진다(`pageRange`). 조건을 바꾸면 1쪽으로 옮긴다.
- 옆 패널이 열린 채 다른 행을 누른다 — 내용만 바뀌고, 닫으면 지금 열린 행으로 포커스가 돌아온다(`returnFocus`).
- 마지막 행의 메뉴 — 아래에 자리가 없으면 위로 연다.
- 결과가 없다 — 표 대신 한 줄로 무엇을 바꿔 볼지 적는다. 조건 칩과 "모두 지우기"는 남긴다.
- 틀 600 미만 — 정상 상태와 행 메뉴는 숨고(`data-narrow="menu"`면 메뉴를 남긴다), 체크는 "선택"을 눌러야 보인다.
- 틀 600 미만의 머리 줄 — 보이지 않고 열 이름만 낭독한다. 정렬 버튼과 머리 체크는 사라져 Tab이 서지 않는다. 그래서 정렬은 도구 줄의 메뉴로도 할 수 있게 둔다. 머리 칸에 버튼을 직접 넣으면 열 이름을 `.kit-table-head-name`으로 한 번 더 적는다(`SortHeader`가 한다).

## 작업 목록·채용 공고

같은 `.kit-desk` 틀이다. 작업은 마감 묶음(밀림·오늘·이번 주·나중)마다 행을 두고, 공고는 왼쪽 거르기 칸 + 마감 칸이 닻인 행이다.

| 부품 | 값 |
|---|---|
| 작업 묶음 `TaskGroup` | 제목 15/600 + 개수, 접기·더하기 버튼 |
| 작업 행 `.kit-desk-task` | 높이 44, 완료 원 18(`DoneCheck`), 이름 500, "3일 지남"만 빨강 500 |
| 상태 선택 `StatusSelect` | 윤곽선 28, 모서리 6, 13/500. 모든 상태가 같은 꼴 |
| 거르기 옆 칸 `FilterRail` | 폭 232, 선택지 32, 오른쪽에 개수. 틀 1024 미만은 "조건 2" 버튼으로 연다. 옆 칸이 있는 판(`.kit-work-board`)에서는 1280 미만까지 그렇게 접고, 열면 줄 위에 뜬다(Esc로 닫는다) |
| 공고 행 `.kit-desk-row` | 왼쪽 마감 칸 64(`DeadlineAnchor`, 16/600), 제목 16/600, 회사 14, 급여 열 176·15/500 |

```tsx
import { DeadlineAnchor, DoneCheck, StatusSelect } from './ScreenKitDesk'
import { overdueDays } from './deadline'

// 작업 행 — 칸마다 낭독 이름(.kit-sr)을 단다
const taskRow = (
  <li className="kit-desk-task" data-done={task.done || undefined}>
    <DoneCheck checked={task.done} onChange={toggleDone} label={`${task.name} 완료`} />
    <span className="kit-desk-task-name">{task.name}</span>
    <span className="kit-desk-task-meta"><span className="kit-desk-due"><span className="kit-sr">마감 </span>{task.dueText}<span className="kit-desk-late">{overdueDays({ due: task.due, today })}일 지남</span></span></span>
    <div><StatusSelect label={`${task.name} 상태`} value={task.status} options={STATUSES} onChange={setStatus} done={task.done} /></div>
  </li>
)
// 공고 행 — 왼쪽 닻은 마감 칸
const jobRow = (
  <li className="kit-desk-row">
    <DeadlineAnchor due={job.due} today={today} dateText={job.dueText} alwaysText="상시" label={job.dueSpoken} />
    <div><p className="kit-desk-row-org">{job.shop}</p><a className="kit-desk-row-title" href={job.href}>{job.title}</a></div>
    <p className="kit-desk-row-value">{job.pay}</p>
  </li>
)
```

- 우선순위는 글자만이다(긴급만 500). 로고가 없는 행의 닻은 지어낸 첫 글자 칸이 아니라 마감·날짜 같은 실제 값이다.
- 빨강은 화면마다 한 종류의 자리다. 작업은 "N일 지남", 공고는 D-3 이하다.
- 거르기 칸은 `FilterRail`, 고른 조건 칩은 `ChosenChips`, 정렬은 `SortChoice`다. 고른 조건의 상태는 `deskList.ts`의 `toggleFilter`·`matchesFilters`로 다루고, 조건 옆 개수는 `countOptions`가 같은 묶음의 조건을 빼고 센다. 전체 마크업은 `references/markup.md`의 "데스크톱 업무 도구" 절에 있다.

상태: 마감이 오늘이면 "D-day"(빨강), 지난 공고는 `closed`라 목록에서 빼는 것이 보통이고, 마감이 없으면 "상시"다(`deadlineOf`). 시간대에 밀리지 않게 날짜만 센다.

## 업무 도구의 판

접수·예약판·주방·재고·배차·상담·심사처럼 하루 종일 켜 두는 데스크톱 화면이다. 옆 메뉴 + 제목 + 표에 낱말만 바꿔 넣지 않는다. 가장 큰 면을 그 일의 축으로 세운다. 어느 꼴인지는 `patterns/layout-principles/references/desk-boards.md`에서 고르고, 파일·props·마크업·변수는 이 패턴의 `references/desk-board.md`를 본다.

| 묻는 것 | 꼴 `data-layout` | React | 셈(`deskBoard.ts`) |
|---|---|---|---|
| 누가·어디가 언제 비나 | `lanes` | `LanesBoard` | `openGaps`·`bestPlace`·`laneNow` |
| 어디서 막혔나 | `stages` | `StagesBoard` | `stageStats`·`orderByWait` |
| 지금 무엇을 만드나(서서 본다) | `tickets` | `TicketsBoard` | `packTickets`·`tallyLines` |
| 어느 자리에 앉히나 | `seats` | `SeatsBoard` | `suggestSeats`·`seatRuns` |
| 누구부터 답하나 | `queue` | `QueueBoard` | `groupByWait`·`nextAfter` |
| 닿기 전에 떨어지나 | `span` | `SpanBoard` | `supplySpan`·`dayMarks` |
| 어떤 차례로 도나 | `route` | `RouteBoard` | `bestInsert`·`routeProgress` |
| 이 한 건을 어떻게 정하나 | `case` | `CaseBoard` | — |

- **틀은 일의 조건으로 거르고 서비스 이름이 고른다**(`DeskFrame kind`). 진입 스킬의 `scripts/identity.mjs '이름' --menus 2 --side`가 틀 일곱 가운데 하나와 부속의 꼴(`data-suta-desk`)을 알려 준다. 메뉴가 적다고 늘 `top`을 쓰면 업종이 달라도 한 회사의 제품으로 보인다. 찾기·사람·설정의 자리는 틀이 정한다.
- **처리 하나를 끝까지 만든다.** 버튼과 단축키가 같은 `usePressGate`의 `press`를 쓰고, 되돌리기는 `useUndo`, 결과는 버튼 곁 한 줄(`result`)에 5초 남는다.
- **이름 함정:** `.kit-board`·`.kit-board-full`은 [웹 판매 현황](#웹-판매-현황)의 것이다. 업무 도구의 판은 `.kit-desk-board`다.
- CSS 순서가 바뀌면 버튼 높이와 찾기 칸 폭이 틀어진다: `screen-kit.css` → `-app.css` → `-desk.css` → `-desk-frame.css` → `-desk-work.css` → `-desk-work-look.css` → `-desk-board.css` → 쓰는 것만 `-desk-board-list.css`·`-desk-board-map.css`·`-desk-table.css`.

## 가게·브랜드 웹

손님이 넓은 창에서도 여는 웹사이트다. 머리와 바닥글이 화면 폭 전체를 쓰고, 사진이 화면을 이끈다. 폰 앱의 홈·상세(회색 바탕·앱 머리·하단 탭)와 꼴이 다르다. 구역의 순서와 배치를 고르는 기준은 `patterns/layout-principles/references/conventions-site.md`에 있다. 첫 화면 꼴은 같은 폴더의 `site-first-screens.md`, 아래쪽 구역은 `site-sections.md`에서 고른다.

홈: 머리 → 첫 화면(열한 꼴 가운데 하나) → 아래 구역 셋에서 여섯(이웃끼리 다른 꼴) → 닫는 장면 → 바닥글. 상품을 파는 가게면 분류 탭과 메뉴 격자가 그 사이에 든다. 상세: 머리(폰은 뒤로) → 사진 묶음 | 구매 열 → 라벨 값 표 → 사진과 글 → 바닥글. 먹고 쓰는 물건의 소개: 공지 띠 → 머리 → 첫 화면 → 사진 셋 → 구성표 → 폭 전체 사진 띠와 요일 줄 → 신청 칸 → 안내 → 질문 → 닫는 장면 → 바닥글. 요청에 없는 구역은 뺀다.

| 부품 | 값(웹 / 폰) |
|---|---|
| 머리 `SiteHeader` | 높이 76 / 56, 메뉴 글자 16/500(지금 쪽 600). 스크롤해도 위에 붙는다. 폰은 전체 메뉴 단추가 링크 목록을 펼친다. 이 쪽의 주 행동 하나를 머리 맨 끝에 둘 때는 `act`(아이콘 뒤) |
| 픽업 칩 `pickup` | 머리 안 회색 칩 / 머리 아래 한 줄 44. `options`를 주면 받을 시간 목록이 펼쳐지고, `onClick`을 주면 직접 띄우는 창을 연다. 둘 다 없으면 꺾쇠 없는 글자다. 폰에서 머리가 통째로 따라오면(`stick`) 내려가는 동안 이 줄을 접고, 올리면 다시 편다 |
| 담은 알림 `added`·`onAddedClose` | 장바구니 아래 폭 400 / 화면 폭. 사진·이름·담은 수·장바구니 링크. 4초 뒤 접히고, 올려 두거나 초점이 있으면 서 있다. 폰에 하단 바가 있으면 `SiteApplyBar`의 `added`로 넘긴다 — 바의 작은 줄이 "닭칼국수를 담았어요"를 1.5초 보이고, 머리 아래 알림은 뜨지 않는다 |
| 첫 화면 `SiteHero` | `photo` 제목 56/700, 폰은 글을 사진 아래로 내리고 26/600. `panel` 제목 64/700, 폰은 색 면을 걷고 38/600. 아래 아홉 꼴에 걸리지 않을 때 쓴다 |
| 첫 화면 아홉 꼴 `SiteHeroBooking`·`-Shelf`·`-Object`·`-Wordmark`·`-Column`·`-Card`·`-Statement`·`-Scene`·`-Frame` | `site-first-screens.md`의 순서로 고른다. 이름은 40 이하이거나 72 이상, `Wordmark`는 화면 폭을 채운다(처음에는 글자 수로 어림하고 화면이 뜬 뒤 재서 맞춘다). `Object`의 `copy="reach"`는 화면 끝에서 들어온 물건이 "3 \| 분" 같은 짧은 제목 사이를 지나간다. `front`(clip-path)로 글자 앞에 나올 자리를 정한다. `Scene`의 제목은 장소 이름이면 가늘게(기본 400), 손님이 얻는 답이면 `--kit-site-hero-weight: 700`. `action`은 넓은 화면의 머리 오른쪽 끝과 폰의 값 줄 아래에 선다 |
| 얹힌 머리와 붙는 머리 `SiteHeroHeader`·`SitePassBar` | 첫 화면 위에서는 투명하고, 지나가면 64 높이의 흰 줄(이름·메뉴·주 행동)이 붙는다. 픽업 칩과 장바구니를 끝까지 들고 가는 가게는 `stick` — 머리가 통째로 따라온다 |
| 문장·값 `SiteLead`·`SiteValue`·`SitePhoneLine`·`SiteRates` | 문장 34/500 / 24. 큰 값은 글자 수에 따라 190~345 / 29cqi. 값 표는 이름과 값 28/600 / 20·24 |
| 때 `SiteDates`·`SiteTimeline`·`SiteRack` | 날짜 148·110 / 20cqi. 날짜 대신 단계(0:00 → 3:00)면 `photo`로 폭 전체 사진 위에 세운다(폰은 사진 아래 줄). 사진 위 시간표의 시각 60. 선반의 큰 숫자 앞에 배경을 딴 물건 둘 |
| 메뉴판 `SiteBoard` | 분류가 견줄 수 있는 수일 때(삶는 시간·숙성 일수). 사진의 높이가 그 수에 비례한다. 묶음 둘에서 넷, 나머지 메뉴는 아래 72 행. 담기·행사 값은 `SiteMenu`와 같다. 품절은 값 자리에 까닭을 적는다("오늘은 다 팔렸어요"). 첫 메뉴의 `note`는 모든 묶음에 있을 때만 보인다 — 한 묶음만 있으면 아래 줄이 어긋난다 |
| 고르면 바뀌는 것 `SiteAnswer`·`SiteNames`(`SiteNameLinks`는 가는 곳) | 실제 라디오. 답은 낭독 영역이라 바뀌면 읽힌다. `SiteAnswer`는 `title`을 빼면 고르는 칸이 곧 첫 줄이다(이름은 `legend`가 낭독된다). 쉬는 날처럼 고른 칸에만 붙는 말은 `extra` |
| 사진 짝·지도 `SiteHalves`·`SitePlace` | 사진 둘이나 셋이 틈 없이 붙는다. 지도 717 / 380~480, 주소 74/600 / 12.6cqi |
| 닫는 장면·큰 이름 바닥글 `SiteClosing`·`SiteEndFooter` | `<main>`의 마지막 자식. 바로 뒤 바닥글이 틈 없이 같은 색으로 이어진다. 위가 빈 사진이면 `at="start"`(폰은 제목 위, 버튼 아래), 물건이 왼쪽 절반에 있으면 `at="side"`. 로고 글꼴이 따로 있으면 큰 이름도 같게 — `--kit-site-name-font` |
| 분류 탭과 격자 `SiteMenu` | 탭은 큰 글자 26/600 / 20. 격자 4열·사이 16 / 2열·사이 8. 큰 칸 하나가 2×2 / 폭 가득. 이름 400, 값 600 |
| 사진과 글 `SiteSplit` | 글 440(`copy="wide"`는 12칸 격자) / 사진 위, 글 아래. `flip` 좌우 바꿈, `bleed` 사진을 화면 끝까지, `space="far"` 이야기가 바뀌는 자리 |
| 사진 셋·사진 띠·요일 줄 `SiteTrio`·`SiteBand`·`SiteWeek` | 큰 사진 + 작은 둘 / 폭 전체 사진 580 + 44/700 두 줄 / 일곱 칸(폰은 마감과 도착만 2열) |
| 매장 정보·표 `SiteStore`·`SiteParts`·`SiteSpecs`·`SiteFacts` | 카드 없이 1px 선과 라벨·값 |
| 상세 `SiteProduct`·`SiteGallery`·`SiteBuy` | 이름 32/600, 값 26/600 / 24·22. 구매 열이 머리 아래에 붙어 따라온다. 창 높이 820 이하에서는 열이 쪽과 함께 넘어가고 담기 줄만 창 아래에 남는다. 폰 사진은 옆으로 넘기고 "1 / 3" |
| 고르는 칸 `SiteChoices`·`SiteExtras` | 실제 라디오와 체크박스. 고른 칸은 채우지 않고 2px 진한 테두리 + 600. 칸이 좁아 한 줄에 안 들면 보조 글이 통째로 다음 줄로 간다 |
| 신청 `SiteApply` | 고른 것의 사진 + 고르는 열. 버튼 58에 값. 보낸 뒤에는 `done`을 넘긴다 — 버튼 자리에 끝난 일·다음 일정·바꾸는 곳이 선다 |
| 폰 하단 바 `SitePhoneBar`·`SiteApplyBar` | 버튼 54, 넓은 화면에서는 없다. 신청 바는 첫 화면을 지나 신청 칸에 닿기 전까지만 나온다. 담은 것이 있으면 `added`가 비워질 때까지 서 있다 |
| 바닥글 `SiteFooter` | 옅은 회색 바탕, 링크 열 176 / 묶음 수만큼 나란히. 맨 아래 법적 줄 |

```tsx
import { useState } from 'react'
import { SiteFooter, SiteHeader, SiteHero, SiteMenu, SitePhoneBar, SiteStore, type SiteAddedItem, type SiteMenuEntry } from './ScreenKitSite'

const TIMES = ['12:40', '13:00', '13:20']

const Store = ({ items, cart, onAdd }: { items: SiteMenuEntry[]; cart: { count: number; total: number }; onAdd: (id: string) => void }) => {
  const [time, setTime] = useState(TIMES[0])
  const [added, setAdded] = useState<SiteAddedItem | null>(null) // 처음부터 null을 넘겨 둔다 — 낭독 영역이 먼저 있어야 읽힌다
  const add = (item: SiteMenuEntry) => {
    onAdd(item.id)
    setAdded({ key: cart.count + 1, name: item.name, detail: `1그릇 담았어요. 모두 ${cart.count + 1}개예요.`, photo: item.photo })
  }
  return (
    <div className="kit-screen" data-suta-tone="crisp-commerce">
      <SiteHeader brand="성수 국수집" links={[{ label: '메뉴', href: '/', current: true }, { label: '별실 예약', href: '/rooms' }, { label: '매장 안내', href: '#store' }]}
        pickup={{ place: '성수점', time: `오늘 ${time} 픽업`, value: time, onChange: setTime, options: TIMES.map((value) => ({ value, label: value })) }}
        cart={{ href: '/cart', count: cart.count }} added={added} onAddedClose={() => setAdded(null)} />
      <main>
        <SiteHero photo={{ src: '/photos/janchi-wide.webp', phoneSrc: '/photos/janchi.webp', alt: '김이 오르는 잔치국수 한 그릇' }}
          titleLight="찬바람 부는 날엔" title="뜨끈한 잔치국수" lead="멸치와 다시마로 아침마다 새로 끓인 육수예요."
          action={{ label: '잔치국수 담기', value: '8,000원', onClick: () => add(items[0]) }} />
        <SiteMenu title="메뉴" categories={[{ id: 'warm', label: '따뜻한 국수' }, { id: 'cold', label: '차가운 국수' }]} items={items} onAdd={add} />
        <SiteStore id="store" title="매장 안내" photo={{ src: '/photos/hall.webp', alt: '창가 쪽 식탁이 놓인 매장' }}
          facts={[{ label: '성수점', value: '서울 성동구 연무장길 48' }, { label: '영업 시간', value: '11:00–21:00', note: '일요일은 쉬어요' }]} link={{ label: '오시는 길', href: '/directions' }} />
      </main>
      <SiteFooter brand="성수 국수집" phone="02-000-4870" note="11:00–20:30에 받아요" columns={[{ title: '주문', links: [{ label: '메뉴', href: '/' }, { label: '주문 내역', href: '/orders' }] }]} legal="성수 국수집 · 대표 한지우" />
      <SitePhoneBar label="장바구니 보기" total={won(cart.total)} href="/cart" regionLabel="주문" />
    </div>
  )
}
```

첫 화면 꼴과 아래 구역으로 짠 홈이다. 가게에만 있는 사실 하나("삶는 데 육 분")가 첫 화면·가운데·닫는 장면에서 되풀이된다.

```tsx
import { SiteHeroHeader, SiteHeroObject, panelColors } from './ScreenKitSiteHeroes'
import { SiteClosing, SiteEndFooter, SitePlace, SiteRack, SiteValue } from './ScreenKitSiteSections'

const Home = ({ bowl, bowls, map }: { bowl: SitePhoto; bowls: SiteRackRow[]; map: ReactNode }) => (
  <div className="kit-screen" id="top" data-suta-tone="crisp-commerce" style={panelColors({ panel: '#84190f' })}>
    <SiteHeroHeader brand="성수 국수집" links={[{ label: '메뉴와 값', href: '/menu' }, { label: '오시는 길', href: '#visit' }]} />
    <main>
      <SiteHeroObject title={'매운 비빔\n국수'} lead="고추장은 석 달 묵혀요." object={bowl} cutout="top"
        strip={{ groups: [{ name: 'size', legend: '양', options: [{ value: 'one', label: '보통' }, { value: 'big', label: '곱빼기' }] }], price: '8,000원', submit: '담기', onSubmit: addToCart }} />
      <SiteValue title="주문을 받고 나서 면을 넣어요" value="6" unit="분" sums={[{ label: '비빔국수', value: '삼 분' }, { label: '칼국수', value: '육 분' }]} />
      <SiteRack title="하루에 두 번 밀어요" rows={bowls} />
      <SitePlace id="visit" title={'연무장길\n48'} map={map} mapLabel="성수역에서 가게까지의 지도" address="서울 성동구 연무장길 48"
        labels={[{ text: '성수 국수집', x: 62, y: 48, kind: 'here' }, { text: '성수역', x: 30, y: 40 }]} />
      <SiteClosing title={'육 분이면\n한 그릇이에요'} action={{ label: '포장 주문', href: '/order' }} />
    </main>
    <SiteEndFooter name="성수 국수집" links={[{ label: '메뉴와 값', href: '/menu' }]} legal="대표 한지우" />
  </div>
)
```

- **첫 화면 사진은 글자 자리가 빈 것을 고른다.** 어두운 막이나 그라데이션을 깔지 않는다. 글자 뒤의 대비 4.5:1을 폭마다 잰다. 900을 갓 넘는 폭에서는 사진이 잘려 피사체가 글자 뒤로 올 수 있다. 남길 자리는 `position`·`phonePosition`이고, 모자라면 `layout="panel"`로 바꾼다.
- **색 면의 색은 `--kit-site-panel` 한 곳이다.** 위 글자색 `--kit-site-on-panel`과 함께 정한다(React는 `panelColors`를 화면 틀에 준다). 첫 화면과 닫는 장면, 두 곳까지다. 색은 강조색이거나 받은 사진 속 색을 어둡게 누른 색이다(진입 스킬의 톤 문서 tones.md 6절). 버튼과 링크는 강조색 그대로다.
- **담거나 신청한 결과를 눈에 보이게 남긴다.** 담기는 `added`, 신청은 `done`이다. 버튼을 회색으로 잠그기만 하면 고장으로 보인다. 신청이 끝나면 폰 신청 바도 걷는다.
- 상세의 고르기와 합계는 `useSiteOrder`가 센다. 폰에서는 구매 열의 버튼 대신 `SitePhoneBar`(`form`에 `SiteBuy`의 `id`)가 같은 폼을 보낸다.

상태: 품절은 `soldOut`(사진 위 알약, 담기 버튼 없음), 사진이 없으면 회색 칸 + 선 아이콘, 분류를 고르면 큰 칸도 보통 칸이 되고, 보통 칸이 넷보다 적으면 큰 칸을 두지 않는다.

## 예약 웹

방·스튜디오·회의실·숙소처럼 한 곳을 날짜와 시간으로 빌리는 웹이다. 머리와 바닥글은 위 절의 `SiteHeader`·`SiteFooter`다.

예약: 머리 → 폭 전체 사진 묶음 → [방 탭 → 이름 → 사실 네 칸 → 날짜와 시간 → 이용 안내] | 따라오는 예약 패널 → 메뉴와 사진 → 다른 방 → 바닥글(폰은 하단 고정 바). 완료: 머리 → 날짜와 시간이 가장 큰 글자인 결과 | 사진 → 길 안내 → 바닥글.

| 부품 | 값(웹 / 폰) |
|---|---|
| 사진 묶음 `RoomPhotos`·`RoomAlbum` | 큰 하나 + 작은 둘 / 한 장씩 넘김 280. "사진 5장 모두 보기"는 모달에 `RoomAlbum`을 넣어 연다 |
| 방 탭·이름·사실 `RoomTabs`·`RoomIntro`·`RoomFacts` | 탭 48에 2px 밑줄, 이름 44/600 / 30, 사실 네 칸 / 2열 |
| 날짜 `RoomDays` | 한 달 달력, 날짜 원 40 / 날짜 띠 50×68 + "달력"을 누르면 같은 달력이 펼쳐진다. 찬 날은 줄 그은 숫자, 쉬는 날과 지난 날은 작은 숫자 |
| 시간 `RoomSlots` | 3열, 칸 48. 이어진 칸은 "18:00–20:00, 2시간" 한 덩어리로 보인다 |
| 인원 `RoomPeople` | 스테퍼. 끝에 닿은 버튼은 옅어진다 |
| 예약 패널 `RoomPanel` | 폭 392(좁은 웹 340). 고른 것을 되읽고, 합계는 고른 뒤에만 보인다 |
| 머리로 이어 가기·폰 하단 바 `RoomCarry`·`RoomBar` | 패널이 지나가면 머리 오른쪽에 값과 버튼 / 값 + 버튼 48 |
| 안내·메뉴·다른 방 `RoomGuide`·`RoomFood`·`RoomOthers` | 라벨 148 / 80과 값 두 열. 사진은 오른쪽 화면 끝까지 |
| 예약 완료 `RoomDone`·`RoomVisit` | 날짜와 시간 48/600 / 32. 사실 네 칸 / 2열. 지도 768 + 글 392 |

```tsx
import { useRef, useState } from 'react'
import { calendarDay, dayParts } from './monthGrid'
import { slotRangeTime, timeSlots, type SlotRange } from './slotRange'
import { RoomBar, RoomCarry, RoomDays, RoomIntro, RoomPanel, RoomPhotos, RoomSlots, RoomWhen, usePassed, type RoomPhoto } from './ScreenKitRoom'
import { SiteFooter, SiteHeader } from './ScreenKitSite'

const SLOTS = timeSlots({ from: '11:00', to: '20:00', stepMinutes: 60 })
const HOURLY = 10000

const Room = ({ photos, isFull, takenOn }: { photos: RoomPhoto[]; isFull: (day: { date: string }) => boolean; takenOn: (date: string) => ReadonlySet<number> }) => {
  const today = calendarDay({ at: new Date(), timeZone: 'Asia/Seoul' })
  const [date, setDate] = useState(today)
  const [range, setRange] = useState<SlotRange>(null)
  const panel = useRef<HTMLElement>(null)
  const passed = usePassed({ ref: panel })
  const time = slotRangeTime({ slots: SLOTS, range, stepMinutes: 60 })
  const span = time && `${time.from}–${time.to}`
  const total = time ? won((time.minutes / 60) * HOURLY) : undefined
  const { month, day } = dayParts(date)
  const dayName = `${month}월 ${day}일`
  const action = <button type="submit" form="book" className="kit-button" disabled={!time}>{time ? '예약하기' : '시간을 골라 주세요'}</button>
  return (
    <div className="kit-screen" data-suta-tone="crisp-commerce">
      <SiteHeader brand="성수 국수집" links={[{ label: '별실 예약', href: '/rooms', current: true }]} end={passed && <RoomCarry when={`창가방: ${dayName} ${span ?? ''}`} total={total} action={action} />} />
      <main>
        <form id="book" action="/bookings" method="post"><input type="hidden" name="date" value={date} /><input type="hidden" name="time" value={span ?? ''} /></form>
        <RoomPhotos label="창가방 사진" photos={photos} />
        <div className="kit-room">
          <div className="kit-room-about">
            <RoomIntro name="창가방" lead="골목이 내다보이는 네 명 방이에요." />
            <RoomWhen id="when" title="날짜와 시간" dayTitle={dayName}
              days={<RoomDays value={date} onChange={(next) => { setDate(next); setRange(null) }} today={today} min={today} isFull={isFull} hint="줄 그은 날은 예약이 찼어요." />}>
              <RoomSlots label="시간" slots={SLOTS} range={range} onChange={setRange} blocked={takenOn(date)} maxLength={4} stepMinutes={60} />
            </RoomWhen>
          </div>
          <RoomPanel ref={panel} label="예약 내용" name="창가방" rate={`1시간 ${won(HOURLY)}`} action={action}
            fields={[{ label: '날짜', value: dayName, href: '#when' }, { label: '시간', value: span, placeholder: '아직 고르지 않았어요', href: '#when' }]}
            total={total ? { label: '합계', value: total } : undefined} />
        </div>
      </main>
      <SiteFooter brand="성수 국수집" phone="02-000-4870" />
      <RoomBar total={total ?? `1시간 ${won(HOURLY)}`} note={span ? `${dayName} ${span}` : '시간을 골라 주세요'} action={action} />
    </div>
  )
}
```

- **못 고르는 날도 제자리에 남기고, 까닭이 다르면 모양도 다르게 한다.** 쉬는 날·지난 날·찬 날의 판정은 `monthGrid.ts`의 규칙(`min`·`max`·`isClosed`·`isFull`)이고, 낭독 이름에도 까닭이 붙는다. 달력 아래 한 줄(`hint`)이 줄의 뜻과 쉬는 요일을 말한다.
- **지난 시간도 막는다.** 오늘을 고르면 지금보다 이른 칸을 `blocked`에 넣고, 낭독 글자(`labels.taken`)를 "지났거나 예약됨"으로 바꾼다.
- **날짜를 바꾸면 고른 시간을 비운다.** 날마다 찬 시간이 달라 남의 예약과 겹칠 수 있다.
- **취소한 뒤에는 `RoomDone`의 `status`를 비우고 `title`에 "예약을 취소했어요"를 적는다.** 날짜가 그대로 크면 아직 예약된 화면으로 읽힌다. 언제였는지는 보조 글로 낮추고, 길 안내를 걷고, 다시 예약하는 버튼을 채운다.
- 지도(`map`)는 받은 그림이나 지도 위젯을 넣는다. 이 부품은 자리만 잡는다.

상태: 고르기 전에는 주 버튼이 잠기고 버튼 글자가 할 일을 말한다. 구간을 고른 뒤 다른 칸을 누르면 그 칸에서 새로 시작한다. 이미 찬 시간을 가로지르는 구간은 만들 수 없다.

## 랜딩

**첫 화면의 꼴부터 고른다.** 고르는 차례와 꼴마다의 값은 `patterns/layout-principles/references/landing-shapes.md`에 있다. "가운데 제목 + 버튼 둘 + 아래 화면 → 좌우 교차 → 요금 세 칸"은 소개 페이지 셋 중 하나가 쓰는 틀이라 이름만 바꾼 화면으로 보인다. 01·02·03 번호 카드나 색 원 아이콘 격자를 두지 않는다. 요청에 없는 구역은 뺀다.

| 자리 | 고르는 것 |
|---|---|
| 머리 | `LandingNav`. 첫 화면 위에 얹으려면 `className="kit-land-nav-over"`, 메뉴를 이름 옆에 붙이려면 `kit-land-nav-start` |
| 첫 화면 | `LandingHeroJoin`(물건과 폰의 줄이 맞물린다)·`Scale`(눈금 위의 물건을 끈다)·`Board`(시간표·좌석판)·`Answer`(값을 넣으면 답)·`Sheet`(제품 위의 종이)·`Outputs`(만든 것 셋)·`Bleed`(흘려 보낸 화면)·`Top`(작은 제목과 큰 화면)·`Phone`(가운데 선 폰)·`Words`(문장) |
| 아래 구역(서넛) | `LandingPieces`(조각 칸)·`Steps`(목차와 긴 열)·`Wide`(큰 화면 하나)·`Before`(안 되던 날)·`Line`(조작 한 줄)·`Wall`(결과물 벽)·`Records`(큰 숫자)·`Essay`(긴 글) |
| 요금(요청에 있을 때) | `LandingFeeTable`(한 값)·`FeeFaces`(두 값이 맞닿은 면)·`FeeSeats`(사람 수로 셈)·`LandingPricing`(세 단계) |
| 끝 | `LandingClosing`(첫 화면의 물건 + 신청 줄 `LandingSignRow`)이나 `LandingLowClosing`(낮은 띠) → `LandingEndFooter` |

- 제품 화면은 `LandingScreen`(큰 화면, `cut`으로 자른다)과 `LandingPhone`(폰 틀)에 **실제 크기로** 그린다. 줄여 넣지 않는다.
- 색 면은 화면 틀의 style에 `landPanel({ panel, ink })`로 준다. 첫 화면과 닫는 장면, 두 곳까지다.
- 여러 구역을 이을 때는 같은 꼴을 한 번만 쓰고, 큰 문장(`loud`)은 한 쪽에 두 번까지다. 확인한 차례: `Wide` → `Before` → `Records`(loud) → `Line`(회색 바탕) → `FeeTable` → `Closing` + 바닥글(같은 색).
- 닫는 장면에 넣는 물건은 제 글자색을 정한다. 정하지 않으면 색 면의 흰 글자를 물려받는다.
- 색 바닥에 얹힌 머리 밑으로 지나는 그림이 없으면 `--kit-land-nav-floor`에 바닥색을 적는다. 채운 버튼의 글자색(`--kit-land-button-ink`)을 고정색으로 주면 어두운 테마에서 검은 버튼 위 검은 글자가 되므로 따로 되돌린다.

기본 틀(`LandingHero`의 `center`·`split`, `LandingFeature`)은 화면 한 장으로 말할 수 있고 위의 꼴이 모두 맞지 않을 때만 쓴다. 그 값은 히어로 제목 30/600(틀 720 이상 40/700), 구역 제목 24/600(720 이상 30), 리드 16, 요금 30/600, 질문 16/500, 본문 최대 1120, 구역 위아래 48(720 이상 64)이다.

```tsx
import { LandingHeroAnswer, LandingAsk, landPanel } from './ScreenKitLandingHeroes'
import { LandingClosing, LandingEndFooter, LandingRecords, LandingSignRow, LandingWide } from './ScreenKitLandingSections'

const Dough = () => {
  const [bowls, setBowls] = useState('120')
  const flour = Math.round(Number(bowls) * 1.1) / 10
  return (
    <div className="kit-screen" style={landPanel({ panel: '#0270ef', ink: '#ffffff' })}>
      <LandingNav className="kit-land-nav-over" brand="반죽셈" links={[{ label: '요금', href: '#fee' }]} action={<a className="kit-button kit-button-small" href="#start">시작하기</a>} />
      <main>
        <LandingHeroAnswer title={'내일 반죽,\n몇 킬로예요?'} lead="팔 그릇만 적으면 밀가루와 소금, 물이 나와요." askLabel="반죽 셈"
          ask={<LandingAsk label="내일 팔 그릇" value={bowls} onChange={setBowls} unit="그릇" />}
          actions={<button type="submit" className="kit-button">매일 아침 받아 보기</button>}
          result={{ label: '밀가루', value: flour.toFixed(1), unit: 'kg', note: '한 그릇에 110g으로 셈했어요.' }} />
        <LandingWide title={'새벽에 저울 앞에서\n바로 봐요'} viewLabel="재료 다섯 가지의 무게가 적힌 화면" cut="bottom" view={<DoughScreen />} phoneView={<DoughScreenPhone />} />
        <LandingClosing title={'내일은 몇 그릇인가요?'} fine="성수 국수집은 가상의 가게예요.">
          <LandingSignRow action="받아 보기" fields={[{ name: 'phone', label: '전화번호', value: '', type: 'tel' }]} done={({ phone }) => `${phone}으로 보냈어요`} />
        </LandingClosing>
      </main>
      <LandingEndFooter brand="반죽셈" face="accent" help={['고객센터 02-000-0000']} policies={[{ label: '이용약관', href: '#terms' }, { label: '개인정보 처리방침', href: '#privacy', strong: true }]} />
    </div>
  )
}
```

기본 틀의 예:

```tsx
import { LandingCtaBand, LandingFaq, LandingFeature, LandingFooter, LandingHero, LandingNav, LandingPricing } from './ScreenKitLanding'

const wonText = (amount: number | null) => `${(amount ?? 0).toLocaleString()}원`

const Landing = () => (
  <div className="kit-screen">
    <LandingNav brand="성수 면공방" links={[{ label: '기능', href: '#features' }, { label: '요금제', href: '#pricing' }]} action={<a className="kit-button kit-button-small" href="#start">무료로 시작하기</a>} />
    <main>
      <LandingHero layout="center" title="동네 국수집 예약과 주문을 한 화면에서" lead="전화 응대와 종이 장부 대신 예약과 포장 주문을 한곳에 모았어요."
        actions={<><a className="kit-button" href="#start">무료로 시작하기</a><a className="kit-button kit-button-outline" href="#features">기능 보기</a></>}
        visual={<ProductScreen />} mobileVisual={<ProductScreenMobile />} visualLabel="오늘 예약 현황과 주문 목록 화면" />
      <LandingFeature eyebrow="실시간 예약" title="시간대별 좌석과 포장 주문을 한눈에" description="점심에도 겹치는 예약 없이 남은 좌석만 열어 둬요." points={['30분 단위 예약 칸 자동 마감']} visual={<SlotScreen />} visualLabel="점심시간 예약 칸 화면" />
      <LandingPricing title="매장 규모에 맞는 요금제" billingLabels={{ group: '결제 주기', monthly: '월간 결제', annual: '연간 결제' }}
        plans={[
          { id: 'free', name: '첫걸음', monthly: 0, annual: 0, formatPrice: wonText, unit: '/ 월', features: ['월 100건 주문'], action: <a className="kit-button kit-button-outline" href="#start">무료로 시작하기</a> },
          { id: 'pro', name: '바쁜 가게', featured: true, badge: '추천', monthly: 29000, annual: 23000, formatPrice: wonText, unit: '/ 월', savingsLabel: (percent) => `${percent}% 절약`, features: ['주문·예약 무제한'], action: <a className="kit-button" href="#start">바쁜 가게로 시작하기</a> },
        ]} />
      <LandingFaq title="자주 묻는 질문" items={[{ question: '쓰던 메뉴판을 옮길 수 있나요?', answer: '엑셀 파일을 올리면 메뉴와 가격이 그대로 들어와요.' }]} />
      <LandingCtaBand surface="soft" title="오늘 점심 장사부터 써 보세요" actions={<a className="kit-button" href="#start">무료로 시작하기</a>} />
    </main>
    <LandingFooter brand="성수 면공방" columns={[{ title: '서비스', links: [{ label: '기능', href: '#features' }] }]} footnote="서울 성동구" />
  </div>
)
```

- 시각물은 실제 제품 화면 조각이고 누를 수 없는 그림이다(`role="img"` + `visualLabel`). 틀 720 미만은 `mobileVisual`로 한 열 그림을 따로 준다.
- 절약률은 `resolvePlanPrice({ monthly, annual, billing })`(`landingPricing.ts`)가 센다. 후기·고객 수·수상은 받은 자료만 쓴다.

## 상태와 경계

여러 화면에 걸리는 상황이다. 화면 하나에만 생기는 상황은 그 화면 절 끝의 "상태"에 있다. "처리"가 `assets`면 이 패턴의 코드가 하고, `프로젝트`면 옮기는 쪽에서 챙긴다.

| 상황 | 어떻게 되어야 하나 | 처리 |
|---|---|---|
| 사진을 불러오는 중이다 | 틀이 비율대로 자리를 잡고 옅은 회색 바탕이 보인다. 글이 밀리지 않는다 | `assets` |
| 목록을 불러오는 중이다 | 같은 칸 모양의 자리를 `skeleton` 패턴으로 둔다. 가운데 도는 원 하나로 끝내지 않는다 | 프로젝트 |
| 보이는 글자가 있는 버튼·링크에 이름을 더한다 | `aria-label`로 덮지 않고 보이는 글자 뒤에 `.kit-sr` 낭독 글자를 덧붙인다. 보이는 글자로 시작해야 음성 명령으로 누를 수 있다(WCAG 2.5.3) | 프로젝트 |
| 아이콘 버튼에 개수 배지가 붙는다 | 배지 숫자를 이름 문장 안에 둔다 — `<span class="kit-sr">장바구니, 담은 메뉴 </span><span class="kit-count">2</span><span class="kit-sr">개</span>`. 배지에 `aria-hidden`을 달고 이름을 따로 쓰면 화면의 "2"와 어긋난다(axe `label-content-name-mismatch`) | `assets`(래퍼) · 프로젝트 |
| 칸·행 전체를 눌러 상세로 간다 | 이름 링크가 칸을 덮고, 담기 같은 버튼은 그 위에서 따로 눌린다. 칸을 통째로 `a`로 감싸지 않는다 | `assets` |
| 넓은 창에서 앱 화면을 연다 | 화면 안을 `.kit-column`으로 한 번 감싼다. 가운데 560 열이 되고 하단 바도 열 폭을 따른다 | `assets` · 프로젝트(감싸기) |
| 320px 폭 | 가로로 넘치지 않는다. 금액 줄은 칸 안에서 줄을 바꾸고 칩 줄·탭 줄은 옆으로 넘긴다 | `assets` |
| 하단 고정 바와 하단 탭 바 | 탭의 첫 화면(홈)에서만 함께 있다. 주문 바를 탭 바 바로 위에 붙인다. 하위 화면에는 탭 바가 없다 | 프로젝트 |
| 주 버튼을 누른 뒤 처리 중이다 | 버튼을 잠그고 두 번 보내지 않는다 — `loading-button` 패턴 | 프로젝트 |
| 동작 줄이기 | 버튼·담기의 누름 축소와 하트 튀기를 끈다. 정지 모양은 같다 | `assets` |
| 고대비(`forced-colors`) | 면으로만 나뉘던 칩·꼬리표·지표 칸에 테두리가 생기고, 고른 칩과 진행 막대는 `Highlight`다 | `assets` |
| 오른쪽에서 왼쪽으로 쓰는 글(`dir="rtl"`) | 논리 속성이라 담기·순위 표·패널 열이 거울처럼 놓인다 | `assets` |
| 사진 틀과 콘텐츠 그림(`.art`)을 같은 요소에 쓴다 | 그림이 깨지지 않는다 — 틀은 `.art`에 비율·모서리를 변수로만 넘긴다. 빈 상태·배너처럼 그림인 것이 분명한 자리에만 쓴다 | `assets` |

## 커스터마이즈

모두 공개 변수다. 화면 틀이나 조상에 선언한다. 색·글자 크기·간격은 프로젝트 토큰(`--color-*`·`--text-*`·`--space-*`·`--radius-*`)을 먼저 읽고, 토큰이 없으면 괄호 안 기본값이다. 모서리는 괄호 안에 적은 역할 토큰을 먼저 읽는다. 강조색은 `--color-accent` 하나로 정한다. 받은 브랜드색이 없으면 `tone-presets.css`의 프리셋 3종 중 하나를 루트에 붙인다.

| 대상 | 변수(기본값) |
|---|---|
| 여백·띠·열 | `--kit-inline`(`--page-inline`, 16)·`--kit-app-inline`(20)·`--kit-band`(8)·`--kit-column-width`(560)·`--kit-tracking`(-0.01em) |
| 제목·상단 바 | `--kit-title-size`(24)·`--kit-title-size-wide`(40)·`--kit-appbar-title-size`(24)·`--kit-topbar-height`(52) |
| 탭 | `--kit-tab-height`(46)·`--kit-tab-size`(15)·`--kit-tab-gap`(24)·`--kit-tab-current`(주 글자색)·`--kit-tab-current-weight`(600). 회색 통: `--kit-tabs-radius`(`--radius-button`)·`--kit-tabs-track`(`--color-canvas`)·`--kit-tabs-current-bg`(`--color-surface-elevated`) |
| 칩·검색 | `--kit-chip-height`(36)·`--kit-chip-padding`(16)·`--kit-chip-gap`(8)·`--kit-chip-bg`·`--kit-chip-on`(`--color-accent`)·`--kit-chip-on-text`·`--kit-search-height`(44)·`--kit-search-padding`(16)·`--kit-search-radius`(`--radius-button`, 8)·`--kit-search-bg`·`--kit-search-line`(없음) |
| 흰 구역·상태 | `--kit-card-inline`(0)·`--kit-card-gap`(8)·`--kit-card-padding`(20)·`--kit-card-radius`(0, 넓은 열 안 `--radius-card` 12)·`--kit-state-bg`·`--kit-steps-track`·`--kit-steps-fill`(`--color-accent`)·`--kit-item-thumb`(56)·`--kit-count-bg`(오류 빨강)·`--kit-count-color` |
| 버튼 | `--kit-button-height`(48)·`--kit-button-padding`(24)·`--kit-button-radius`(`--radius-button`, 8)·`--kit-button-size`(16)·`--kit-button-outline`(윤곽선 색 #e0e0e0)·`--kit-button-hover`·`--kit-button-active`·`--kit-button-small-height`(44)·`--kit-button-small-padding`(16)·`--kit-button-small-size`(14) |
| 하단 고정 바 | `--kit-actionbar-button-height`(54)·`--kit-actionbar-button-radius`(`--radius-cta`, 12)·`--kit-actionbar-height`(75, 창에 고정했을 때 비워 둘 자리) |
| 사진 틀 | `--kit-frame-ratio`(1)·`--kit-frame-radius`(`--radius-media`, 6. 96 이하 썸네일은 12까지) |
| 홈·목록 | `--kit-category-width`(66)·`--kit-category-size`(56)·`--kit-category-gap`(2)·`--kit-category-label-size`(13)·`--kit-category-icon`(26)·`--kit-category-ring`(`--color-accent`)·`--kit-grid-columns`(2)·`--kit-grid-columns-mid`(3)·`--kit-grid-columns-wide`(4)·`--kit-grid-row-gap`(24)·`--kit-grid-column-gap`(8)·`--kit-grid-row-gap-wide`(40)·`--kit-grid-column-gap-wide`(24)·`--kit-cell-ratio`(5 / 4)·`--kit-cell-rank-bg`·`--kit-cell-rank-color`·`--kit-cell-count-bg`(주 글자색)·`--kit-cell-count-color`·`--kit-cell-none-icon`(40)·`--kit-cell-none-color`·`--kit-list-thumb`(96)·`--kit-star`(#ffc233) |
| 장바구니 | `--kit-cart-stepper`(34)·`--kit-cart-stepper-value`(28) |
| 내 예약 | `--kit-booking-date-width`(56)·`--kit-booking-date-height`(64)·`--kit-booking-date-bg`(`--color-accent-soft`)·`--kit-booking-date-text`(`--color-accent-text`) |
| 가계부 | `--kit-ledger-line-size`(22, 답 문장)·`--kit-ledger-amount-size`(30)·`--kit-ledger-bar-height`(16)·`--kit-ledger-bar-radius`(4)·`--kit-ledger-track`·`--kit-ledger-fill`(`--color-accent`)·`--kit-ledger-stack-height`(14)·`--kit-ledger-mark-size`(40)·`--kit-ledger-row-height`(60)·`--kit-ledger-ink`(#fff) |
| 예약하기·폼 | `--kit-choice-columns`(2)·`--kit-choice-columns-wide`(3)·`--kit-choice-radius`(`--radius-media`, 6)·`--kit-day-count`(7)·`--kit-slot-columns`(4)·`--kit-slot-columns-wide`(6)·`--kit-slot-hover`·`--kit-accent-text`(`--color-accent-text`)·`--kit-fields-line`·`--kit-fields-radius`(`--radius-control`, 8) |
| 요약·두 열 | `--kit-aside-width`(340)·`--kit-split-gap`(72)·`--kit-sticky-top`(24)·`--kit-summary-padding`(24)·`--kit-summary-padding-wide`(32)·`--kit-summary-radius`(`--radius-card`, 12)·`--kit-summary-line`·`--kit-summary-button-height`(48) |
| 상세 | `--kit-hero-ratio`(1)·`--kit-info-name-size`(24)·`--kit-info-price-size`(20)·`--kit-pick-columns`(2)·`--kit-pick-radius`(`--radius-control`, 8)·`--kit-pick-on`(`--color-accent`)·`--kit-pick-on-text`·`--kit-pick-hover`·`--kit-check-line`(#858585) |
| 설정 | `--kit-row-height`(56)·`--kit-rows-radius`(0, 넓은 열 안 `--radius-card` 12)·`--kit-row-hover`·`--kit-chevron`(#767676) |
| 폰 대시보드 | `--kit-answer-size`(30)·`--kit-answer-size-wide`(40)·`--kit-trend-up`(완료 초록)·`--kit-trend-down`(오류 빨강)·`--kit-goal-track`·`--kit-goal-fill`(`--color-accent`)·`--kit-metrics-columns`(2)·`--kit-metric-bg`·`--kit-metric-radius`(`--radius-card`, 12)·`--kit-metric-padding`(16)·`--kit-metric-label-size`(13)·`--kit-metric-value-size`(18~22)·`--kit-metric-last-span`·`--kit-chart-height`(200)·`--kit-chart-bar-width`(28, 넓으면 40)·`--kit-chart-radius`(4)·`--kit-chart-bar`(회색)·`--kit-chart-emphasis`(`--color-accent`)·`--kit-attention`(오류 빨강)·`--kit-table-name-size`(16)·`--kit-board-aside`(320)·`--kit-board-gap`(72) |
| 웹 판매 현황 | `--kit-dash-max`(1120)·`--kit-compare-height`(208)·`--kit-compare-bar-width`(26, 폰 18)·`--kit-compare-base-width`(12, 폰 8)·`--kit-compare-base`·`--kit-compare-partial`·`--kit-panel-row`(44)·`--kit-panel-head-bg`·`--kit-panel-bleed`(16) |
| 업무 표·작업·공고 | `--kit-desk-nav-width`(224)·`--kit-desk-nav-bg`·`--kit-desk-nav-current`·`--kit-desk-table-max`(840)·`--kit-desk-table-line`(#e0e0e0)·`--kit-desk-table-head`·`--kit-desk-row`(48)·`--kit-desk-col`(`col`마다 폭)·`--kit-desk-row-hover`·`--kit-desk-row-selected`(`--color-accent-soft`)·`--kit-desk-panel`(400)·`--kit-desk-filters-width`(232)·`--kit-desk-task-columns`(작업 행 격자)·`--kit-desk-row-value`(176)·`--kit-desk-check-size`(16)·`--kit-desk-check-line`(#858585)·`--kit-desk-done-size`(18)·`--kit-desk-line-strong`(#e0e0e0)·`--kit-desk-icon`(#767676) |
| 학습 | `--kit-learn-flame`·`--kit-learn-flame-ink`(동 보상 색)·`--kit-learn-ring-size`(96)·`--kit-learn-ring-track`·`--kit-learn-ring-fill`(`--color-accent`)·`--kit-learn-title-size`(22)·`--kit-learn-photo`(112)·`--kit-learn-zoom`(1)·`--kit-learn-lesson-photo-ratio`(2)·`--kit-learn-continue-sub`·`--kit-learn-day-line`·`--kit-learn-bar-track`·`--kit-learn-bar-fill`(`--color-accent`)·`--kit-learn-chart-height`(168)·`--kit-learn-goal-line`(#767676)·`--kit-learn-mark-line`(#858585)·`--kit-learn-side`(360)·`--kit-learn-max`(1120) |
| 커뮤니티 | `--kit-comm-lead-ratio`·`--kit-comm-lead-radius`(`--radius-card`)·`--kit-comm-lead-size`(20)·`--kit-comm-thumb`(72)·`--kit-comm-photo-size`(240)·`--kit-comm-avatar-bg`·`--kit-comm-avatar-ink`(#767676)·`--kit-comm-like`(오류 빨강)·`--kit-comm-like-pop`(350ms)·`--kit-comm-composer-height`(64)·`--kit-comm-write-bottom`(16) |
| 가게·브랜드 웹 | `--kit-site-gutter`(20, 웹은 40 이상)·`--kit-site-max`(1360)·`--kit-site-head-height`(76)·`--kit-site-panel`(`--color-accent`)·`--kit-site-on-panel`·`--kit-site-on-photo`(#fff)·`--kit-site-photo-ink`(#181818, 밝은 사진 위 글자)·`--kit-site-brand-font`·`--kit-site-brand-size`(25)·`--kit-site-brand-size-phone`(22)·`--kit-site-brand-weight`(700)·`--kit-site-line`·`--kit-site-rule`(주 글자색)·`--kit-site-edge`·`--kit-site-foot-bg`·`--kit-site-foot-column`(176)·`--kit-site-photo-radius`(`--radius-media`, 6)·`--kit-site-picked`(`--color-accent`)·`--kit-site-choice-columns`(2)·`--kit-site-choice-padding`(14)·`--kit-site-copy`(440)·`--kit-site-grid-gap-phone`(8)·`--kit-site-trio-height`(736)·글자 크기 `--kit-site-hero-size`(56)·`--kit-site-hero-size-phone`(26)·`--kit-site-panel-size`(52~64)·`--kit-site-panel-size-phone`(38)·`--kit-site-story-size`(44)·`--kit-site-title-size`(28)·`--kit-site-cat-size`(26)·`--kit-site-name-size`(32)·`--kit-site-price-size`(26)·`--kit-site-price-size-phone`(22)·`--kit-site-tel-size`(30, 폰 24) |
| 가게·브랜드 웹의 첫 화면 꼴(`-phone`이 붙은 값이 따로 있으면 +) | `--kit-site-hero-size`+·`--kit-site-hero-weight`·`--kit-site-hero-track`·`--kit-site-hero-height`+·`--kit-site-wordmark-size`+·`--kit-site-lap`(0.27em, 물건이 이름을 가리는 깊이)·`--kit-site-display-font`·`--kit-site-hero-bg`·`--kit-site-object-half`·`--kit-site-object-bleed`+·`--kit-site-scene-at`(34%)·`--kit-site-frame-inset`+·`--kit-site-column`·`--kit-site-card`·`--kit-site-over-height`(72)·`--kit-site-pass-height`(64)·`--kit-site-focus`+(사진에서 남길 자리) |
| 가게·브랜드 웹의 아래 구역 | `--kit-site-space`+(구역 사이)·`--kit-site-big-size`+(60 / 38)·`--kit-site-opening-size`+(34 / 24)·`--kit-site-mid-size`+(26 / 20)·`--kit-site-value-size`+·`--kit-site-date-size`+·`--kit-site-answer-size`+·`--kit-site-way-size`+·`--kit-site-closing-size`+·`--kit-site-closing-height`+·`--kit-site-prop-size`+·`--kit-site-prop-at`+·`--kit-site-good-tall`+(0.5 / 0.62)·`--kit-site-map-land`·`--kit-site-map-water`·`--kit-site-map-road`·`--kit-site-map-park`·`--kit-site-map-zoom-phone`(1.5) |
| 예약 웹 | `--kit-room-side`(392, 좁은 웹 340)·`--kit-room-panel-top`·`--kit-room-panel-shadow`·`--kit-room-edge`·`--kit-room-line`·`--kit-room-day-off`(#767676, 못 고르는 날)·`--kit-room-turn-off`·글자 크기 `--kit-room-name-size`(44, 폰 30)·`--kit-room-done-size`(48, 폰 32)·`--kit-room-when-size`(28)·`--kit-room-food-size`(34, 폰 26)·`--kit-room-heading-size`(22, 폰 20)·`--kit-room-total-size`(22). 여백과 최대 폭은 `--kit-site-gutter`·`--kit-site-max`를 함께 쓴다 |
| 랜딩 | `--kit-land-max`(1120)·`--kit-land-inline`(16)·`--kit-land-head-max`(640)·`--kit-land-copy-max`(640)·`--kit-land-hero-size`(30, 틀 720 이상 40)·`--kit-land-hero-gap`(32)·`--kit-land-visual-radius`(`--radius-surface`, 16)·`--kit-land-section-py`(48, 720 이상 64)·`--kit-land-plan-bg`·`--kit-land-plan-border`·`--kit-land-plan-radius`(`--radius-surface`, 16)·`--kit-land-faq-max`(760)·`--kit-land-cta-bg`(`--color-accent-soft`)·`--kit-land-cta-fg`·`--kit-land-cta-radius`(`--radius-sheet`, 24)·`--kit-land-footer-bg` |

`.kit-desk`는 위 변수 가운데 버튼·탭·칩·검색칸의 높이와 여백을 데스크톱 값으로 바꾼다. 그 안에서 다시 바꾸려면 `.kit-desk`보다 안쪽에 선언한다.

## 글꼴 불러오기

글꼴 파일은 이 스킬에 넣지 않는다(Pretendard의 글자 묶음 파일은 모두 3.1MB). **서비스의 꼴을 정했으면** 명령 출력의 주석이 적은 꾸러미를 넣는다 — 다른 글꼴을 넣으면 화면에 쓰이지 않는다. 정하지 않았으면 `--font-sans`의 첫 이름이 `"Pretendard Variable"`이라, 아래 중 하나로 파일을 불러오면 부품 전체가 그 글꼴로 그려진다. 아래 세 길은 다른 글꼴도 꾸러미 이름과 CSS 경로만 바꿔 같다. Pretendard는 SIL Open Font License 1.1이다. 상업적으로 쓰고 프로그램에 넣어 배포할 수 있다. 글꼴만 따로 팔 수 없고, 고친 판에는 "Pretendard" 이름을 쓸 수 없다.

| 길 | 방법 | 쓸 때 |
|---|---|---|
| 꾸러미 | `npm i pretendard` + `import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'` | 번들러가 있는 프로젝트. 화면에 쓰인 글자 묶음만 받는다(화면 하나가 10~11개, 263~291KB) |
| 파일 복사 | 꾸러미의 `dist/web/variable/woff2-dynamic-subset/` 폴더와 CSS를 정적 폴더에 복사하고, 라이선스 전문(OFL)을 함께 둔다 | 번들러 없는 정적 사이트. 외부 의존 0 |
| CDN | `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">` — 버전을 고정한다 | 한 줄로 끝낼 때. 외부 파일을 막은 환경에서는 쓸 수 없다 |

외부 파일이 금지된 한 파일 산출물이면 파일 없이 `--font-sans` 목록만 쓴다. 그러면 기기마다 다르게 그려진다. 맥은 Apple SD Gothic Neo, 윈도는 맑은 고딕이 한글을 그린다. 글꼴 파일을 base64로 넣는 것은 굵기 하나가 259~273KB(base64로 약 1.33배)라 권하지 않는다.

## 함께 쓰는 패턴

- `layout-principles` — 토큰(`layout-tokens.css`·`tone-presets.css`), 선 아이콘(`icons.ts`·`Icon.tsx`), 화면 유형별 관례(`patterns/layout-principles/references/screen-conventions.md`).
- `quantity-stepper` — 장바구니와 상세(앱·가게 웹)의 수량. `switch` — 설정의 켜고 끄는 행. 이 패턴은 놓는 자리와 크기만 정한다.
- `bottom-nav` — 앱의 하단 탭 바(높이 52, 이름 12/500, 지금 탭 600). `data-suta-nav="pill"`이면 높이 64다.
- `bottom-sheet` — 정렬·필터·옵션 변경·테마를 고르는 시트. `modal-dialog` — 예약 취소·계정 지우기처럼 되돌릴 수 없는 일의 확인, 예약 웹의 사진 모두 보기(`RoomAlbum`).
- `checkbox-radio` — 선택지가 넷 이상이거나 설명이 붙는 하나 고르기.
- `skeleton`·`loading-button`·`toast-stack` — 불러오는 자리, 보내는 중, 일괄 처리 결과 알림.
- `carousel`·`zoom-lightbox` — 상세 사진을 넘기거나 키울 때. 사진 장수 표시(`.kit-hero-count`)는 모양만이다.
- `progress-ring`·`count-up` — 링이 차오르거나 숫자가 올라가는 움직임이 요청에 있을 때.
- `tab-indicator` — 탭 밑줄이 옆으로 따라가야 할 때. `accordion` — 단원 묶음의 높이까지 움직여야 할 때.
- `like-pop` — 더블탭 하트가 요청에 있을 때. `cart-fly` — 담기 애니메이션이 요청에 있을 때.
- `dropdown-menu`·`select` — 업무 도구의 메뉴에 하위 메뉴·검색·여러 고르기가 필요할 때. 이 패턴의 메뉴는 상태 선택과 행 메뉴에 필요한 최소(위아래·숫자 키·Esc·바깥 누름·포커스 되돌리기)다.

## 주의사항

- **배경을 딴 사진은 테두리까지 다듬는다.** 밝은 테가 1~2px 남으면 짙은 바탕에서 바로 보인다. 서 있는 물건은 바닥이 파일의 아래 끝에 닿게 자른다 — 여백이 남으면 공중에 뜬다. 이 사진들은 `width`·`height`를 함께 준다(물건의 크기를 이 비율로 정한다).
- **물건이 숫자를 가리면 소리 내어 읽어 본다.** 3·5·쌍점의 아래가 가려지면 몇 시인지 읽히지 않는다.
- **요청과 기존 체계가 먼저다.** 요청이 카드·그림자·색을 정했으면 그대로 따르고, 이 부품은 정하지 않은 부분에만 쓴다.
- **`.kit-screen`을 잊지 않는다.** 없으면 넓은 화면에서도 모바일 값 그대로다. `container-type: inline-size`라 이 요소의 폭은 내용이 아니라 부모가 정한다. 내용 폭에 맞춰 줄어드는 요소(인라인 블록·`width: auto`인 flex 항목)에 붙이지 않는다.
- **큰 제목은 화면에 하나다.** 구역마다 큰 제목을 되풀이하면 위계가 평평해진다. 구역 제목은 18/600이다.
- **채운 고름 줄은 하나다.** 사진 분류 줄의 고름은 고리 + 굵은 이름, 정렬은 글자 버튼이라 칩 줄과 다투지 않는다.
- **선택은 색만으로 알리지 않는다.** 날짜·시간·칩은 `aria-pressed`와 굵기, 사진 카드는 윤곽선 + "선택됨" 글자, 스위치는 손잡이 위치가 함께 바뀐다.
- **시간 칸에 테두리를 더하지 않는다.** 칸 수가 많아 선이 칸보다 많아진다. 고를 수 없는 칸에서 채움을 빼서 잠김을 나눈다.
- **입력칸의 `outline: none`은 칸 전체의 포커스 링(`:focus-within`)과 한 짝이다.** 링을 지우면 키보드 포커스가 보이지 않는다.
- **사진 틀에 모양을 직접 덮어쓰지 않는다.** `.kit-frame.art`에 `display`·`background`·`aspect-ratio`를 쓰면 그림이 깨진다. 비율·모서리는 변수로 바꾼다.
- **하단 바는 화면의 맨 끝 요소로 둔다.** 뒤에 다른 내용이 오면 그 내용 위에 붙는다.
- **`.kit-app`은 화면 높이를 채운다(`100dvh`).** 내용이 짧아도 하단 바가 화면 끝에 닿게 하려는 것이다. 미리보기 틀처럼 화면 전체가 아닌 자리에서는 `--kit-app-min: 0`으로 끈다. `body` 여백은 0이어야 한다.
- **포커스가 고정 바 뒤에 숨지 않게 문서에 `scroll-padding`을 준다.** 상단 바·사이트 머리(`.kit-site-head`)·하단 바·탭 바가 있으면 부품 CSS가 `html`에 준다. 화면 안에 따로 스크롤 칸을 만들었으면 그 칸에도 같은 값을 준다. `--kit-site-head-height`를 바꾸면 `:root`에도 준다.
- **바깥 요소의 가로 넘침은 `overflow-x: clip`으로 막는다.** `hidden`이면 그 요소가 스크롤 칸이 되어 붙어 있어야 할 머리·구매 열·예약 패널·폰 하단 바가 함께 흘러간다.
- **옆 패널 뒤에 스크림을 깔지 않는다.** 표는 계속 눌려야 한다.
- **검사가 잡는 것.** `status-dot`은 점 + 글자 상태를, `filled-status`는 강조색으로 채운 상태·등급 표시를, `nested-card`는 카드 안 카드를 알린다. 편집 뒤 진입 스킬의 `scripts/audit.mjs`로 확인한다.
