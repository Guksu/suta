# screen-kit — 앱 화면·홈 상품 칸·표·순위·스위치 행·데스크톱 업무 도구·학습 홈·커뮤니티 마크업

React 래퍼 없이 클래스로 쓰는 부품의 마크업이다. 값과 규칙은 `../PATTERN.md`의 "부품과 값"에 있다.

## 앱 화면 — 머리·검색칸·분류 줄·칩 줄·카드·상태

`screen-kit.css`(개수 배지·꼬리표·하단 주문 바) + `screen-kit-app.css`(사진 분류 줄·상품 칸은 `screen-kit-list.css`도). 상태는 글자 앞 색 점이 아니라 상태 칩·큰 상태 글자·진행 단계다. 상태·등급 값은 강조색으로 채우지 않는다 — 채움은 주 행동·고른 것·순위·개수 표식에만이고, 관리 표·긴 목록은 정상 값은 글자, 예외 값만 칩이다(검사 규칙 `filled-status`). 사진 분류 줄은 요청에 분류가 있는 홈·목록에, 하단 탭 바(`bottom-nav`)는 요청이 탭이나 오갈 화면 여럿을 말할 때만 둔다.

```html
<main class="kit-screen kit-app kit-canvas">
  <header class="kit-appbar">
    <h1 class="kit-appbar-title">주문 내역</h1>
    <a class="kit-icon-button" href="/cart"><!-- cart 아이콘 aria-hidden --><span class="kit-sr">장바구니, 담은 메뉴 </span><span class="kit-count">2</span><span class="kit-sr">개</span></a>
  </header>

  <label class="kit-search">
    <!-- 돋보기 아이콘 20 -->
    <span class="kit-sr">메뉴 검색</span>
    <input class="kit-search-input" type="search" placeholder="메뉴를 찾아보세요" />
  </label>

  <!-- 사진 분류 줄(홈·목록) — 칸마다 그 분류 항목의 사진, 사진이 없는 칸만 회색 원 + 선 아이콘. 고른 칸은 고리 + 굵은 이름(채우지 않는다).
       받은 사진이 하나도 없거나 이름이 다섯 자를 넘거나 거르는 조건이면 이 줄 대신 칩 줄 + 정렬은 글자 버튼(categoryRowKind) -->
  <div class="kit-categories" role="group" aria-label="메뉴 분류">
    <button type="button" class="kit-category" aria-pressed="true">
      <span class="kit-category-media" aria-hidden="true"><!-- icons.ts category 26 --></span><span class="kit-category-label">전체</span>
    </button>
    <button type="button" class="kit-category" aria-pressed="false">
      <span class="kit-category-media" aria-hidden="true"><img src="/photos/janchi.webp" alt="" /></span><span class="kit-category-label">국수</span>
    </button>
    <button type="button" class="kit-category" aria-pressed="false">
      <span class="kit-category-media" aria-hidden="true"><!-- 사진이 없는 분류 — icons.ts coffee 26 --></span><span class="kit-category-label">음료</span>
    </button>
  </div>
  <script type="module">
    // 끝 칸이 반쯤 보이게 간격을 맞추고, 키보드로 걸친 칸에 가면 줄을 넘긴다.
    // categoryRow.ts를 목록 CSS와 함께 복사해 타입 표기만 벗긴 파일이다. 칸을 JS로 나중에 그려도 다시 잰다(JS가 없으면 CSS가 어림한다)
    import { fitCategoryRow } from './categoryRow.js'
    for (const row of document.querySelectorAll('.kit-categories')) fitCategoryRow(row)
  </script>

  <!-- 칩 줄 — 고른 칩은 검정 채움. 한 화면 위쪽에 채운 고름 줄은 하나 -->
  <div class="kit-chips" role="group" aria-label="주문 거르기">
    <button type="button" class="kit-chip" aria-pressed="true">전체</button>
    <button type="button" class="kit-chip" aria-pressed="false">진행 중 1</button>
  </div>

  <section class="kit-card" aria-label="진행 중인 주문">
    <div class="kit-card-head"><span>포장 · 오늘 18:42 주문</span><a class="kit-card-link" href="/orders/1842">주문 상세 ›</a></div>
    <p class="kit-state-title">조리 중이에요</p>
    <p class="kit-state-sub"><b>18:57</b>에 가져가실 수 있어요 · 약 12분</p>
    <ol class="kit-steps" aria-label="주문 진행">
      <li class="kit-step" data-state="done">주문 접수<span class="kit-sr"> 완료</span></li>
      <li class="kit-step" data-state="current" aria-current="step">조리 중</li>
      <li class="kit-step" data-state="todo">픽업 준비 완료</li>
    </ol>
    <div class="kit-item">
      <img class="kit-frame" src="/photos/janchi.webp" alt="" width="56" height="56" />
      <span class="kit-item-text"><span class="kit-item-name">잔치국수 2, 손만두 1</span><span class="kit-item-sub">메뉴 3개 · 카드 결제</span></span>
      <span class="kit-item-value">21,500원</span>
    </div>
    <div class="kit-actions">
      <a class="kit-button kit-button-outline kit-button-small" href="tel:…">가게에 전화</a>
      <a class="kit-button kit-button-outline kit-button-small" href="/map">길 안내</a>
    </div>
  </section>

  <article class="kit-card">
    <div class="kit-card-head"><span>11월 24일 (월) · 포장</span><span class="kit-state" data-tone="danger">취소됨</span></div>
    …
  </article>
</main>
```

진행 단계의 `data-state`는 지금 단계 앞이 `done`, 지금이 `current`, 뒤가 `todo`다(React는 `Steps`·`stepStates`가 단다).

## 홈·목록 — 상품 칸·담은 수·주문 바

`screen-kit.css` + `screen-kit-app.css` + `screen-kit-list.css`. 짧은 특징(멸치 육수·곱빼기 가능·다시 파는 날)은 꼬리표, 서둘러야 할 사실(얼마 안 남음·품절 사유)은 보조 줄 하나다. 품절은 사진 위 알약 하나로 적는다 — 보조 줄·꼬리표에 "품절"·"오늘 품절"을 다시 쓰지 않고, 알약에 없는 정보(다시 파는 때·품절 사유)만 둔다. 정렬·순위에 쓰라고 받은 숫자(주문 수·후기 수)를 칸마다 "주문 412 · 후기 186" 줄로 더하지 않는다 — 보이라고 한 항목만 칸에 둔다.

```html
<ul class="kit-grid">
  <li class="kit-cell">
    <div class="kit-cell-media">
      <img class="kit-frame" src="/photos/janchi.webp" alt="" width="400" height="320" />
      <span class="kit-cell-rank"><span aria-hidden="true">1</span><span class="kit-sr">주문 많은 순 1위</span></span>
      <!-- 담은 수 배지 — 보이는 "1"이 버튼 이름 안에 낱말로 든다. aria-label을 쓰지 않는다 -->
      <button type="button" class="kit-cell-add"><!-- + 아이콘 aria-hidden --><span class="kit-sr">잔치국수 담기, 담은 수 </span><span class="kit-count">1</span><span class="kit-sr">개</span></button>
    </div>
    <p class="kit-cell-name"><a class="kit-cell-link" href="/menu/janchi">잔치국수</a></p>
    <p class="kit-cell-price"><span>7,000원</span></p>
    <ul class="kit-tags"><li class="kit-tag">멸치 육수</li><li class="kit-tag">곱빼기 가능</li></ul>
  </li>
  <li class="kit-cell">
    <div class="kit-cell-media">
      <img class="kit-frame" src="/photos/deulkkae.webp" alt="" width="400" height="320" />
      <button type="button" class="kit-cell-add"><!-- + 아이콘 --><span class="kit-sr">들깨 칼국수 담기</span></button>
    </div>
    <p class="kit-cell-name"><a class="kit-cell-link" href="/menu/deulkkae">들깨 칼국수</a></p>
    <p class="kit-cell-price"><span>9,500원</span></p>
    <p class="kit-cell-note" data-tone="danger">오늘 3그릇 남았어요</p>
    <ul class="kit-tags"><li class="kit-tag">국산 들깨</li></ul>
  </li>
  <!-- 품절 — 사진 위 알약 하나. 담기 버튼은 두지 않고, 보조 줄·꼬리표에 "오늘 품절"을 다시 쓰지 않는다 -->
  <li class="kit-cell kit-cell-soldout">
    <div class="kit-cell-media">
      <img class="kit-frame" src="/photos/mandu.webp" alt="" width="400" height="320" />
      <span class="kit-cell-flag">품절</span>
    </div>
    <p class="kit-cell-name"><a class="kit-cell-link" href="/menu/mandu">손만두</a></p>
    <p class="kit-cell-price"><span>6,000원</span></p>
    <ul class="kit-tags"><li class="kit-tag">내일 11시에 다시 빚어요</li></ul>
  </li>
</ul>

<!-- 담은 것이 있을 때만, 화면의 맨 끝 요소로 — 하단 탭 바가 있으면 그 바로 위 -->
<div class="kit-actionbar" data-align="center">
  <button type="button" class="kit-button">2개 · 14,500원 주문하기</button>
</div>
```

**사진 없는 상품·메뉴.** 그 항목의 실제 사진만 쓰고, 다른 항목의 사진·그림으로 채우지 않는다. `productList.ts`의 `listKind({ total, withPhoto })`가 가게(목록) 전체 항목으로 한 번 정한다 — 분류·정렬·검색으로 거른 뒤에도 그 꼴을 유지한다.

- 사진 없는 항목이 4개 중 1개 이하(`grid`) — 격자 그대로, 그 칸만 같은 틀의 회색 칸 + 뜻이 가장 가까운 선 아이콘(없으면 음식 `utensils`·물건 `package`):

```html
<li class="kit-cell">
  <div class="kit-cell-media">
    <div class="kit-frame kit-cell-none" aria-hidden="true"><!-- icons.ts utensils 40, 선 1.5 --></div>
  </div>
  <p class="kit-cell-name"><a class="kit-cell-link" href="/menu/kimchi">김치만두</a></p>
  <p class="kit-cell-price"><span>7,500원</span></p>
</li>
```

- 그보다 많으면(`rows`) — 목록 전체를 `ul.kit-list` 행 목록으로. 글자 열(`.kit-cell-text`) + 오른쪽 썸네일 96, 사진이 없는 행은 썸네일 자리 없음, 순위 칩은 이름 앞, 순서는 그대로. 사진이 없는 행의 품절은 꼬리표 줄 맨 앞 `<li class="kit-tag" data-tone="strong">품절</li>`(채우지 않는다). 마크업 한 벌은 `screen-kit-list.css`의 "행 목록" 주석에 있다.
- 사진이 하나도 없으면 썸네일 없는 행 목록이다.
- 상세에 사진이 없으면 `.kit-hero`를 두지 않고 `.kit-topbar` 아래 바로 `.kit-info`(이름 묶음)다.

보이는 글자가 있는 버튼·링크의 이름은 그 글자로 시작한다 — `aria-label`로 덮지 말고 보이는 글자 뒤에 `.kit-sr` 낭독 글자를 덧붙인다. 아이콘과 숫자 배지만 있는 버튼(장바구니·담기·알림)은 배지 숫자를 낭독 글자 문장 안에 둔다. `aria-hidden` 배지 + `aria-label="잔치국수 담기, 1개 담음"`은 맞지 않는다: axe는 화면에 보이는 글자("1")로 견주고 한글 "1개"를 한 낱말로 읽어 `label-content-name-mismatch`가 된다(WCAG 2.5.3 — 음성 명령은 보이는 글자로 누른다).

## 표·순위·스위치 행


표는 이름 칸에 `kit-table-name`, 핵심 값(금액) 칸에 `kit-table-key`를 단다. 상태 열은 정상 값(조리 완료)은 그냥 글자, 손봐야 할 예외 값만 `kit-status[data-attention]` 칩이다 — 모든 행에 칩을 달지 않는다. 화면 틀이 600px보다 좁으면 행이 "이름 + 핵심 값 / 나머지 칸 한 줄"로 바뀐다. 나머지 칸은 DOM 순서대로 가운뎃점으로 이어진다.

```html
<table class="kit-table">
  <thead><tr><th scope="col">시각</th><th scope="col">메뉴</th><th scope="col">상태</th><th scope="col" class="kit-table-num">금액</th></tr></thead>
  <tbody>
    <tr>
      <td class="kit-table-sub">18:42</td>
      <td class="kit-table-name">잔치국수 2, 손만두 1</td>
      <td><span class="kit-status" data-attention>새 주문 · 확인 필요</span></td>
      <td class="kit-table-key kit-table-num">21,500원</td>
    </tr>
  </tbody>
</table>

<ol class="kit-ranks">
  <li class="kit-rank">
    <span class="kit-rank-number">1</span>
    <img class="kit-frame" src="/photos/janchi.webp" alt="" width="48" height="48" />
    <span class="kit-rank-text"><span class="kit-rank-name">잔치국수</span><span class="kit-rank-sub">38그릇</span></span>
    <span class="kit-rank-value">266,000원</span>
  </li>
</ol>

<!-- 스위치 행 — switch.css + 이 패턴의 설정 CSS -->
<li class="kit-row">
  <label class="switch kit-row-switch">
    <input type="checkbox" role="switch" class="switch-input" checked />
    <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
    <span class="switch-label">주문 알림</span>
  </label>
</li>
```

막대 줄을 React 없이 쓰면 칸마다 `style="--kit-chart-value: 0.42"`(가장 큰 값에 대한 비율)를 직접 적는다. 값 글자는 가장 높은 막대와 강조한 막대에만 넣고 나머지 칸의 `.kit-chart-value`는 비워 둔다(막대 바닥이 같은 선에 서게 빈 줄은 남긴다). 표의 `.kit-status[data-attention]`는 옅은 회색 바탕 + 빨강 글자의 작은 칩이다(점이 아니다, 강조색으로 채우지 않는다). 값이 없는 칸(아직 오지 않은 시간·쉬는 날)은 `data-empty`를 달고 값 글자를 뺀다.

막대 줄은 값을 말하는 그림 하나(`role="img"` + `aria-label`)다. 요청에 "막대를 누르면"이 없으면 막대를 버튼으로 만들지 않는다. 버튼으로 만들 때는 이름이 보이는 글자로 시작한다 — `<button class="kit-chart-col">12시<span class="kit-sr"> 매출 218,000원</span></button>`처럼 낭독 글자를 덧붙이고, 보이는 글자와 다른 `aria-label`로 덮지 않는다(음성 명령으로 누를 수 없다, axe `label-content-name-mismatch`).

## 데스크톱 업무 도구 — 바깥 틀·표·일괄 처리·옆 패널·작업 행·공고 행

`screen-kit.css` + `screen-kit-app.css`(칩·검색칸) + `screen-kit-dashboard.css`(상자 없는 표·상태·지표 칸) + `screen-kit-desk.css`. 순수 JS는 `deskList.ts`·`deadline.ts`의 타입 표기만 벗겨 붙인다. 정상 값은 글자, 예외 값만 표시하고, 글자 앞 표식·이름 첫 글자 원·지어낸 로고 칸을 두지 않는다.

```html
<div class="kit-screen kit-desk">
  <div class="kit-desk-shell"><!-- 메뉴를 열면 data-nav-open -->
    <div class="kit-desk-bar"><!-- 1024 미만에서만 보인다 -->
      <button type="button" class="kit-icon-button" aria-label="메뉴 열기" aria-expanded="false" aria-controls="nav"><!-- 메뉴 아이콘 --></button>
      <span class="kit-desk-bar-title">성수 국수집 관리자</span>
    </div>
    <nav id="nav" class="kit-desk-nav" aria-label="관리 메뉴">
      <p class="kit-desk-brand">성수 국수집 관리자</p>
      <ul class="kit-desk-nav-list">
        <li><a class="kit-desk-nav-item" href="/orders"><!-- 아이콘 18 -->주문<span class="kit-desk-nav-count">12</span></a></li>
        <li><a class="kit-desk-nav-item" href="/customers" aria-current="page"><!-- 아이콘 18 -->고객</a></li>
      </ul>
    </nav>
    <main class="kit-desk-main">
      <div class="kit-desk-head">
        <div><h1 class="kit-head-title">고객 <span class="kit-desk-count">30명</span></h1></div>
        <div class="kit-desk-actions"><button type="button" class="kit-button kit-button-outline">내보내기</button><button type="button" class="kit-button">고객 추가</button></div>
      </div>
      <div class="kit-tabs" role="tablist" aria-label="고객 상태">
        <button type="button" role="tab" class="kit-tab" aria-selected="true">전체<span class="kit-tab-count">30</span></button>
        <button type="button" role="tab" class="kit-tab" aria-selected="false">휴면<span class="kit-tab-count">6</span></button>
      </div>
      <div class="kit-desk-tools">
        <label class="kit-search"><!-- 돋보기 --><span class="kit-sr">고객 검색</span><input class="kit-search-input" type="search" placeholder="이름, 회사, 전화번호" /></label>
        <div class="kit-desk-menu-wrap"><button type="button" class="kit-button kit-button-outline" aria-haspopup="menu" aria-expanded="false">등급 <span class="kit-desk-filter-value">전체</span></button></div>
        <div class="kit-desk-push"><button type="button" class="kit-desk-text-button">최근 주문순</button></div>
      </div>

      <table class="kit-table kit-desk-table">
        <colgroup><col /><col /><col style="--kit-desk-col: 96px" /><col style="--kit-desk-col: 128px" /><col style="--kit-desk-col: 144px" /><col style="--kit-desk-col: 120px" /><col style="--kit-desk-col: 56px" /></colgroup>
        <thead>
          <!-- 고른 행이 없을 때 -->
          <tr>
            <th class="kit-desk-checkcell" scope="col"><span class="kit-desk-check"><input type="checkbox" class="kit-desk-check-input" aria-label="이 쪽 모두 선택" /><span class="kit-desk-check-box" aria-hidden="true"></span></span></th>
            <th scope="col">이름 · 회사</th>
            <th scope="col">등급</th>
            <th scope="col" aria-sort="descending"><button type="button" class="kit-desk-sort">최근 주문일<!-- 꺾쇠 아래 --></button></th>
            <th scope="col" class="kit-table-num" aria-sort="none"><button type="button" class="kit-desk-sort">누적 금액<!-- 꺾쇠 --></button></th>
            <th scope="col">상태</th>
            <th scope="col" class="kit-desk-menucell"><span class="kit-sr">더 보기</span></th>
          </tr>
          <!-- 고른 행이 생기면 같은 자리를 이 줄로(머리 체크는 indeterminate) — "선택 해제" 뒤에는 포커스를 머리 체크로
          <tr class="kit-desk-bulk">
            <th class="kit-desk-checkcell" scope="col">(같은 체크)</th>
            <th colspan="6" scope="colgroup"><div class="kit-desk-bulk-inner">
              <span class="kit-desk-bulk-count" role="status">3명 선택</span>
              <button type="button" class="kit-button kit-button-outline kit-button-small">등급 바꾸기</button>
              <button type="button" class="kit-desk-text-button kit-desk-push">선택 해제</button>
            </div></th>
          </tr> -->
        </thead>
        <tbody>
          <tr data-selected data-open>
            <td class="kit-desk-checkcell"><span class="kit-desk-check"><input type="checkbox" class="kit-desk-check-input" aria-label="박지아 선택" checked /><span class="kit-desk-check-box" aria-hidden="true"></span></span></td>
            <td class="kit-table-name"><button type="button" class="kit-desk-open">박지아</button><span class="kit-desk-sub">한빛웨딩홀</span></td>
            <td class="kit-desk-em">VIP</td>
            <td class="kit-table-sub">2026.11.21</td>
            <td class="kit-table-key kit-table-num">9,350,000원</td>
            <td><span class="kit-status">활성</span></td><!-- 휴면: data-attention="quiet" · 탈퇴 요청: data-attention -->
            <td class="kit-desk-menucell"><div class="kit-desk-menu-wrap"><button type="button" class="kit-desk-icon" aria-label="박지아 더 보기" aria-haspopup="menu" aria-expanded="false"><!-- 점 셋 --></button></div></td>
          </tr>
        </tbody>
      </table>

      <div class="kit-desk-pager">
        <span class="kit-desk-range">30명 중 1–12</span>
        <nav aria-label="고객 목록 쪽"><ul class="kit-desk-pages">
          <li><button type="button" class="kit-desk-icon" aria-label="이전 쪽" disabled><!-- 꺾쇠 --></button></li>
          <li><button type="button" class="kit-desk-page" aria-current="page">1<span class="kit-sr">쪽</span></button></li>
          <li class="kit-desk-gap" aria-hidden="true">…</li>
          <li><button type="button" class="kit-desk-icon" aria-label="다음 쪽"><!-- 꺾쇠 --></button></li>
        </ul></nav>
      </div>
    </main>
    <!-- 옆 패널 — 열려 있을 때만. 열면 본문(tabindex -1)으로 포커스, Esc·닫기로 닫으면 연 행의 이름 버튼으로 -->
    <div class="kit-desk-panel" role="dialog" aria-modal="false" aria-labelledby="panel-title">
      <div class="kit-desk-panel-inner">
        <div class="kit-desk-panel-bar">
          <h2 id="panel-title" class="kit-desk-panel-title">고객 정보</h2>
          <button type="button" class="kit-desk-icon" aria-label="이전 고객"></button>
          <button type="button" class="kit-desk-icon" aria-label="다음 고객"></button>
          <button type="button" class="kit-desk-icon" aria-label="닫기"></button>
        </div>
        <div class="kit-desk-panel-body" tabindex="-1">
          <p class="kit-desk-panel-name">박지아</p>
          <p class="kit-desk-panel-sub">한빛웨딩홀 · VIP · 2023년 가입</p>
          <dl class="kit-desk-facts"><dt>전화</dt><dd>010-2548-5078</dd></dl>
          <dl class="kit-metrics"><div class="kit-metric"><dt>누적 금액</dt><dd class="kit-metric-value">935만 원</dd></div></dl>
          <section class="kit-desk-section" aria-labelledby="recent">
            <div class="kit-desk-section-head"><h3 id="recent" class="kit-desk-section-title">최근 주문</h3></div>
            <ul class="kit-desk-lines"><li><span class="kit-desk-line-date">11.21</span><span class="kit-desk-line-name"><span>잔치국수 40인분</span></span><span class="kit-desk-line-value">280,000원</span></li></ul>
          </section>
        </div>
      </div>
    </div>
  </div>
</div>
```

좁은 폭(600 미만)의 고르기 모드는 표에 `data-picking`, 목록 머리와 아래 행동 줄을 더한다.

```html
<div class="kit-desk-pick-head"><strong>2명 선택</strong><button type="button" class="kit-desk-text-button">완료</button></div>
<!-- 표 … -->
<div class="kit-desk-bulkbar">
  <button type="button" class="kit-button kit-button-outline">등급 바꾸기</button>
  <button type="button" class="kit-button kit-button-outline">메시지</button>
</div>
```

작업 묶음과 작업 행 — 열 이름 줄은 보이기만 하고(`aria-hidden`), 칸마다 낭독 이름을 단다. 우선순위는 글자만이다.

```html
<div class="kit-desk-columns" aria-hidden="true"><span></span><span>작업</span><span>프로젝트</span><span>함께하는 사람</span><span>우선순위</span><span>마감</span><span>상태</span></div>
<section class="kit-desk-group" aria-labelledby="g-overdue">
  <div class="kit-desk-group-head">
    <button type="button" class="kit-desk-icon kit-desk-fold" aria-label="밀린 작업 접기" aria-expanded="true" aria-controls="g-overdue-list"><!-- 꺾쇠 --></button>
    <h2 id="g-overdue" class="kit-desk-group-title">밀린 작업 <span class="kit-desk-group-count">3</span></h2>
    <button type="button" class="kit-desk-icon" aria-label="밀린 작업에 작업 추가"><!-- 더하기 --></button>
  </div>
  <ul id="g-overdue-list" class="kit-desk-tasks">
    <li class="kit-desk-task">
      <span class="kit-desk-done"><input type="checkbox" class="kit-desk-done-input" aria-label="콩국수 시식 피드백 반영 완료" /><span class="kit-desk-done-mark" aria-hidden="true"></span></span>
      <span class="kit-desk-task-name">콩국수 시식 피드백 반영</span>
      <span class="kit-desk-task-meta">
        <span class="kit-desk-project"><span class="kit-sr">프로젝트 </span>여름 메뉴</span>
        <span class="kit-desk-people"><span class="kit-sr">함께하는 사람 </span>한지우</span>
        <span class="kit-desk-priority" data-level="urgent"><span class="kit-sr">우선순위 </span>긴급</span>
        <span class="kit-desk-due"><span class="kit-sr">마감 </span><span class="kit-desk-due-date">11월 27일</span><span class="kit-desk-late">3일 지남</span></span>
      </span>
      <div><div class="kit-desk-menu-wrap"><button type="button" class="kit-desk-select" aria-haspopup="menu" aria-expanded="false"><span><span class="kit-sr">콩국수 시식 피드백 반영 상태 </span>진행 중</span><!-- 꺾쇠 --></button></div></div>
    </li>
  </ul>
</section>
```

열린 메뉴(상태 선택) — 고른 값에 체크, 나머지에 숫자 키. `menuKeyAction`이 키를 정한다.

```html
<ul class="kit-desk-menu" role="menu" aria-label="콩국수 시식 피드백 반영 상태">
  <li role="none"><button type="button" role="menuitemradio" aria-checked="false" class="kit-desk-menu-item" tabindex="-1">할 일<span class="kit-desk-menu-end" aria-hidden="true">1</span></button></li>
  <li role="none"><button type="button" role="menuitemradio" aria-checked="true" class="kit-desk-menu-item" tabindex="0">진행 중<span class="kit-desk-menu-end" aria-hidden="true"><!-- 체크 --></span></button></li>
</ul>
```

거르기 옆 칸과 마감 칸이 닻인 공고 행 — 개수는 `countOptions`, 마감은 `deadlineOf`.

```html
<div class="kit-desk-browse"><!-- 1024 미만에서 "조건"을 누르면 data-filters-open -->
  <aside id="rail" class="kit-desk-filters" aria-labelledby="rail-title">
    <div class="kit-desk-filters-head"><h2 id="rail-title" class="kit-desk-filters-title">조건</h2><button type="button" class="kit-desk-text-button">초기화</button></div>
    <div class="kit-desk-filter-group">
      <h3 class="kit-desk-filter-group-title"><button type="button" class="kit-desk-filter-group-head" aria-expanded="true" aria-controls="g-area">지역<!-- 꺾쇠 --></button></h3>
      <ul id="g-area" class="kit-desk-options">
        <li><label class="kit-desk-option"><span class="kit-desk-check"><input type="checkbox" class="kit-desk-check-input" checked /><span class="kit-desk-check-box" aria-hidden="true"></span></span>성동구<span class="kit-desk-option-count">6<span class="kit-sr">개</span></span></label></li>
      </ul>
    </div>
  </aside>
  <section aria-labelledby="jobs-title">
    <div class="kit-desk-list-head"><h1 id="jobs-title" class="kit-head-title">채용 공고 <span class="kit-desk-count">10개</span></h1><!-- .kit-desk-sorts(라디오) + .kit-desk-sort-select --></div>
    <div class="kit-chips" role="group" aria-label="고른 조건">
      <button type="button" class="kit-button kit-button-outline kit-desk-filter-toggle" aria-expanded="false" aria-controls="rail">조건<span class="kit-desk-badge" aria-hidden="true">2</span><span class="kit-sr">2개 고름</span></button>
      <button type="button" class="kit-chip">성동구<span class="kit-sr"> 조건 빼기</span><!-- × --></button>
      <button type="button" class="kit-desk-text-button">모두 지우기</button>
    </div>
    <ul class="kit-desk-rows">
      <li class="kit-desk-row">
        <div class="kit-desk-anchor" data-tone="soon"><span class="kit-sr">마감 2일 전, 12월 2일</span><span class="kit-desk-anchor-value" aria-hidden="true">D-2</span><span class="kit-desk-anchor-sub" aria-hidden="true">12.2</span></div>
        <div>
          <p class="kit-desk-row-org">성수 본점</p>
          <a class="kit-desk-row-title" href="/jobs/1">주방 보조 (오전)</a>
          <ul class="kit-tags"><li class="kit-tag">신입</li><li class="kit-tag">서울 성동구</li><li class="kit-tag">아르바이트</li></ul>
        </div>
        <p class="kit-desk-row-value">시급 12,000원</p>
        <p class="kit-desk-row-due" data-tone="soon">12월 2일 마감<b>D-2</b></p>
        <button type="button" class="kit-desk-toggle" aria-pressed="true" aria-label="성수 본점 주방 보조 (오전) 스크랩"><!-- 북마크 --></button>
      </li>
    </ul>
  </section>
</div>
```

## 학습 홈·코스 상세 — 연속 기록·오늘 목표·이어서 하기·요일 줄·진도 행·복습 칩·목표선·단원 묶음

`screen-kit.css` + `screen-kit-app.css`(머리·흰 카드·구역 머리) + `screen-kit-dashboard.css`(막대 줄) + `screen-kit-learn.css`. 숫자는 `learnProgress.ts`가 한 값에서 센다 — 링 `goalProgress`·`ringStroke`, 칸 막대 `lessonSegments`, 요일 `weekRow`, 연속 일수 `streakOf`, % `percentOf`, 레슨 상태 `curriculum`, 목표선 `goalLineShare`. 이어서 하기 카드는 화면에 하나(강조색 채움 — 주 행동 버튼의 확장)다. 표지는 받은 것만 둔다.

```html
<main class="kit-screen kit-app kit-canvas">
  <div class="kit-learn">
    <header class="kit-appbar">
      <h1 class="kit-appbar-title">오늘의 수업</h1>
      <button type="button" class="kit-learn-streak"><!-- flame 20 채움, aria-hidden --><span class="kit-sr">연속 학습 23일, 달력 보기</span><span class="kit-learn-streak-days" aria-hidden="true">23</span><span class="kit-learn-streak-unit" aria-hidden="true">일</span></button>
    </header>
    <div class="kit-learn-board">
      <!-- 본문 열 — 좁으면 data-order대로 옆 열 덩어리와 섞여 한 열 -->
      <div class="kit-learn-main">
        <section class="kit-learn-continue" data-order="2" aria-label="이어서 하기">
          <div class="kit-learn-continue-top">
            <!-- 받은 표지만: <img class="kit-learn-cover" src="/covers/kalguksu.webp" alt="" width="64" height="64"> -->
            <div class="kit-learn-continue-text">
              <p class="kit-learn-kicker">손칼국수 기초 코스 · 2단원 멸치 육수 내기</p>
              <h2 class="kit-learn-lesson-title">레슨 3 · 멸치 내장 손질하고 볶기</h2>
            </div>
          </div>
          <div class="kit-learn-continue-row">
            <div>
              <div class="kit-learn-segments" role="img" aria-label="레슨 5개 중 2개 끝냄, 3번째 진행 중">
                <span class="kit-learn-segment" data-state="done"></span><span class="kit-learn-segment" data-state="done"></span><span class="kit-learn-segment" data-state="now"></span><span class="kit-learn-segment" data-state="todo"></span><span class="kit-learn-segment" data-state="todo"></span>
              </div>
              <p class="kit-learn-continue-meta"><b>레슨 3/5</b> · 약 8분</p>
            </div>
            <button type="button" class="kit-button kit-learn-go"><!-- play 18 --> 이어서 하기</button>
          </div>
        </section>
        <section class="kit-card" data-order="4" aria-label="수강 중인 코스">
          <div class="kit-block-head"><h2 class="kit-block-title">내 코스</h2><a class="kit-block-aside" href="/courses">전체 보기</a></div>
          <ul class="kit-learn-courses">
            <li><a class="kit-learn-course" href="/courses/kalguksu">
              <!-- 받은 표지만: <img class="kit-learn-course-cover" src="…" alt="" width="96" height="54"> -->
              <div class="kit-learn-course-text">
                <p class="kit-learn-course-name">손칼국수 기초 코스</p>
                <p class="kit-learn-course-sub">성수 면공방 · 3단원 중 2단원</p>
                <div class="kit-learn-progress"><b class="kit-learn-progress-value">46%</b><span class="kit-learn-bar" aria-hidden="true" style="--kit-learn-value: 0.46"></span></div>
              </div>
            </a></li>
            <li><a class="kit-learn-course" href="/courses/mandu"><div class="kit-learn-course-text"><p class="kit-learn-course-name">손만두 빚기</p><p class="kit-learn-course-sub">성수 면공방 · 4단원</p><p class="kit-learn-complete"><!-- check 16 -->수강 완료</p></div></a></li>
          </ul>
        </section>
        <section class="kit-card" data-order="5" aria-label="복습">
          <div class="kit-block-head"><h2 class="kit-block-title">복습할 요점 9</h2><p class="kit-block-aside">5분이면 끝나요</p></div>
          <ul class="kit-learn-terms">
            <li class="kit-learn-term">가수율<span class="kit-learn-term-meaning">밀가루 대비 물</span></li>
            <li class="kit-learn-term-more">외 4개</li>
          </ul>
          <button type="button" class="kit-button kit-button-outline kit-learn-review-action">복습 시작하기</button>
        </section>
      </div>
      <!-- 옆 열 — 누르는 것이 없는 덩어리만(좁은 화면에서 Tab 순서가 보이는 순서와 같게) -->
      <div class="kit-learn-side">
        <section class="kit-card" data-order="1" aria-label="오늘 목표">
          <div class="kit-learn-goal">
            <div class="kit-learn-ring" role="progressbar" aria-label="오늘 목표 20분 중 12분" aria-valuemin="0" aria-valuemax="20" aria-valuenow="12">
              <svg viewBox="0 0 96 96" aria-hidden="true"><circle class="kit-learn-ring-track" cx="48" cy="48" r="43" fill="none" stroke-width="10" /><circle class="kit-learn-ring-value" cx="48" cy="48" r="43" fill="none" stroke-width="10" stroke-linecap="round" stroke-dasharray="270.18" stroke-dashoffset="108.07" /></svg>
              <span class="kit-learn-ring-label" aria-hidden="true"><span class="kit-learn-ring-done">12분</span><span class="kit-learn-ring-goal">/ 20분</span></span>
            </div>
            <div class="kit-learn-goal-text"><p class="kit-learn-goal-title">8분 더 하면 오늘 목표 달성</p><p class="kit-learn-goal-sub">오늘 <b>밤 12시</b>까지 하면 연속 기록이 이어져요</p></div>
          </div>
        </section>
        <section class="kit-card" data-order="3" aria-label="이번 주 기록">
          <div class="kit-block-head"><h2 class="kit-block-title">연속 23일째</h2></div>
          <ol class="kit-learn-week" aria-label="이번 주">
            <li class="kit-learn-day" data-state="done"><span>수</span><span class="kit-learn-day-mark" aria-hidden="true"><!-- check 18 --></span><span class="kit-sr">학습함</span></li>
            <li class="kit-learn-day" data-state="today" data-today aria-current="date"><span>오늘</span><span class="kit-learn-day-mark" aria-hidden="true"></span><span class="kit-sr">아직 목표 전</span></li>
            <!-- 놓친 날 data-state="missed", 앞으로의 날 data-state="future" -->
          </ol>
          <p class="kit-learn-week-note">최장 <b>41일</b> · 오늘 목표를 채우면 24일</p>
        </section>
        <section class="kit-card" data-order="6" aria-label="최근 7일">
          <div class="kit-block-head"><h2 class="kit-block-title">최근 7일 153분</h2><p class="kit-block-aside">하루 평균 22분</p></div>
          <div class="kit-learn-chart" style="--kit-learn-goal: 0.625">
            <div class="kit-chart" role="img" aria-label="최근 7일 학습 시간. 일요일 32분이 가장 많고 오늘 12분, 하루 목표 20분"><!-- .kit-chart-col × 7, 오늘 칸에 data-emphasis --></div>
            <span class="kit-learn-goal-line" aria-hidden="true"></span>
          </div>
          <p class="kit-learn-legend" aria-hidden="true">하루 목표 20분</p>
        </section>
      </div>
    </div>
  </div>
</main>
```

코스 상세 — 단원 머리는 제목 안의 버튼(`aria-expanded`), 잠긴 레슨은 링크가 아니다.

```html
<section class="kit-learn-unit">
  <h2 class="kit-learn-unit-title">
    <button type="button" class="kit-learn-unit-head" aria-expanded="true" aria-controls="unit-2">
      <span class="kit-learn-unit-no" aria-hidden="true">2</span>
      <span class="kit-learn-unit-text"><span class="kit-learn-unit-name">멸치 육수 내기</span><span class="kit-learn-unit-meta">레슨 5개 · 38분</span></span>
      <span class="kit-learn-unit-chevron" aria-hidden="true"><!-- chevron-down 20 --></span>
    </button>
  </h2>
  <div id="unit-2">
    <ol class="kit-learn-lessons">
      <li><a class="kit-learn-lesson" data-state="done" href="/lessons/1"><span class="kit-learn-state" aria-hidden="true"><!-- check 12 --></span><span class="kit-learn-lesson-name"><span class="kit-learn-lesson-no">01</span>멸치와 다시마 고르기<span class="kit-sr">, 완료</span></span><span class="kit-learn-lesson-time">6분</span></a></li>
      <li><a class="kit-learn-lesson" data-state="now" href="/lessons/3" aria-current="step"><span class="kit-learn-state" aria-hidden="true"></span><span class="kit-learn-lesson-name"><span class="kit-learn-lesson-no">03</span>멸치 내장 손질하고 볶기<span class="kit-sr">, 지금 레슨</span></span><span class="kit-learn-lesson-time">8분</span></a></li>
    </ol>
  </div>
</section>
<section class="kit-learn-unit">
  <!-- 잠긴 단원: 머리 아래 <p class="kit-learn-unit-note">2단원을 끝내면 열려요</p>, 레슨은 <div class="kit-learn-lesson" data-state="locked">(자물쇠 16) -->
</section>
<div class="kit-actionbar" data-align="center"><button type="button" class="kit-button"><span class="kit-learn-resume"><!-- play 18 채움 -->레슨 3 이어서 하기</span></button></div>
```

## 커뮤니티 목록·글 상세 — 인기 글·글 행·글쓰기·작성자 줄·사진 줄·반응 막대·댓글·입력 바

`screen-kit.css` + `screen-kit-app.css`(머리·칩 줄) + `screen-kit-community.css`. 분류는 글자, 반응 수는 회색, 빨강은 내가 누른 공감에만이다. 사진이 없는 글은 썸네일 자리가 없다. 아바타는 받은 사진, 없으면 옅은 회색 원 + 사람 선 아이콘 — 이름 첫 글자를 넣지 않는다. 숫자·꼴은 `communityFeed.ts`(`thumbCount`·`photoLayout`·`photoPill`·`photoKey`·`toggleLike`·`composerDock`)다.

```html
<section class="kit-comm-popular" aria-labelledby="popular">
  <div class="kit-block-head"><h2 id="popular" class="kit-block-title">이번 주 인기 글</h2><p class="kit-block-aside">공감 많은 순</p></div>
  <ol class="kit-comm-popular-list">
    <li><a class="kit-comm-popular-row" href="/posts/cat"><span class="kit-comm-rank" aria-hidden="true">1</span><span class="kit-comm-popular-title">회색 고양이 찾아요</span><span class="kit-comm-count"><!-- heart 16 --><span class="kit-sr">공감 </span>52</span></a></li>
  </ol>
</section>
<div class="kit-band"></div>
<ul class="kit-comm-feed" aria-label="글 목록">
  <li><a class="kit-comm-post" href="/posts/parking">
    <div class="kit-comm-post-text">
      <p class="kit-comm-category">동네 질문</p>
      <p class="kit-comm-post-title">망원시장 근처 주차 어디가 편해요?</p>
      <p class="kit-comm-excerpt">주말에 부모님이 차로 오시는데 시장 근처에 세울 곳이 있을까요</p>
      <div class="kit-comm-post-foot"><span class="kit-comm-meta">망원1동 · 12분 전</span><span class="kit-comm-counts"><span class="kit-comm-count"><!-- message 16 --><span class="kit-sr">댓글 </span>9</span><span class="kit-comm-count"><!-- heart 16 --><span class="kit-sr">공감 </span>4</span></span></div>
    </div>
    <!-- 받은 사진이 있는 글만: <div class="kit-comm-thumb"><img src="…" alt="" width="72" height="72"><span class="kit-comm-photo-count"><span class="kit-sr">사진 </span>+2</span></div> -->
  </a></li>
</ul>
<a class="kit-comm-write" href="/write"><!-- pencil 18 -->글쓰기</a>
```

글 상세 — 입력 바는 화면의 맨 끝. 스크립트가 반응 막대의 아래 끝이 바 높이만큼 올라갔을 때만 `data-docked`를 단다(`composerDock`).

```html
<header class="kit-comm-head"><p class="kit-comm-category">맛집</p><h1 class="kit-comm-title">성미산 쪽 새로 생긴 칼국수집 후기</h1></header>
<div class="kit-comm-author">
  <span class="kit-comm-avatar" aria-hidden="true"><!-- 받은 사진 <img src="…" alt="">, 없으면 user 22 --></span>
  <div class="kit-comm-who"><p class="kit-comm-name">국수좋아</p><p class="kit-comm-who-meta">망원2동 · 1시간 전</p></div>
  <button type="button" class="kit-icon-button" aria-label="글 메뉴"><!-- more --></button>
</div>
<div class="kit-comm-article"><p>…</p><p>…</p></div>
<div class="kit-comm-photos" data-layout="strip" role="region" aria-label="사진 3장" tabindex="0">
  <figure class="kit-comm-photo"><img src="…" alt="바지락칼국수"><span class="kit-comm-photo-pill" aria-hidden="true">1/3</span></figure>
  <!-- 1장 data-layout="single"(4:3), 2장 "pair"(1:1) — tabindex·알약 없음 -->
</div>
<div class="kit-comm-reactions">
  <button type="button" class="kit-comm-like" aria-pressed="true"><!-- heart 18 -->공감 32</button>
  <span class="kit-comm-reaction-text">댓글 14</span>
  <span class="kit-comm-reaction-end"><button type="button" class="kit-icon-button" aria-label="저장"><!-- bookmark 22 --></button><button type="button" class="kit-icon-button" aria-label="공유"><!-- share 22 --></button></span>
</div>
<div class="kit-band"></div>
<section class="kit-comm-comments" aria-labelledby="comments">
  <h2 id="comments" class="kit-comm-comments-title">댓글 14</h2>
  <ul class="kit-comm-thread">
    <li>
      <div class="kit-comm-comment">
        <span class="kit-comm-avatar" data-size="comment" aria-hidden="true"><!-- user 18 --></span>
        <div class="kit-comm-comment-main">
          <p class="kit-comm-comment-head"><span class="kit-comm-comment-name">성산동산책</span></p>
          <p class="kit-comm-comment-meta">망원2동 · 38분 전</p>
          <p class="kit-comm-comment-body">혹시 주차할 데 있나요?</p>
          <div class="kit-comm-comment-actions"><button type="button" class="kit-comm-text-button" aria-pressed="false">공감 1</button><button type="button" class="kit-comm-text-button">답글 달기</button></div>
        </div>
      </div>
      <ul class="kit-comm-replies">
        <li class="kit-comm-comment"><span class="kit-comm-avatar" data-size="reply" aria-hidden="true"><!-- user 14 --></span><div class="kit-comm-comment-main"><p class="kit-comm-comment-head"><span class="kit-comm-comment-name">국수좋아</span><span class="kit-comm-writer">글쓴이</span></p>…</div></li>
      </ul>
    </li>
  </ul>
  <button type="button" class="kit-comm-more">댓글 10개 더 보기</button>
</section>
<form class="kit-comm-composer">
  <input class="kit-comm-composer-input" type="text" aria-label="댓글" placeholder="댓글을 남겨 보세요" />
  <button type="submit" class="kit-comm-send" disabled>등록</button>
</form>
```

## 랜딩·서비스 소개

`screen-kit.css` + `screen-kit-landing.css`. 히어로와 기능 구역의 제품 화면 시각물은 바깥 하나에 `role="img"`와 `aria-label`을 두고, 안쪽은 버튼·입력칸 태그 대신 `span`·`div`로 모양만 그린다. 720px 미만에서 가로가 좁아지는 그림은 `.kit-land-visual-desktop`과 `.kit-land-visual-mobile`로 나눈다. 요금제의 월간/연간 전환 금액과 절약률은 `landingPricing.ts`의 타입 표기만 벗긴 `resolvePlanPrice`로 계산한다.

```html
<div class="kit-screen">
  <header class="kit-land-nav">
    <div class="kit-land-nav-inner">
      <a class="kit-land-brand" href="/">성수 면공방</a>
      <nav class="kit-land-nav-menu" aria-label="주요 메뉴">
        <ul class="kit-land-nav-links">
          <li><a class="kit-land-nav-link" href="#features" aria-current="page">기능</a></li>
          <li><a class="kit-land-nav-link" href="#pricing">요금제</a></li>
          <li><a class="kit-land-nav-link" href="#faq">자주 묻는 질문</a></li>
        </ul>
      </nav>
      <div class="kit-land-nav-cta">
        <a class="kit-button kit-button-small" href="#start">무료로 시작하기</a>
      </div>
    </div>
  </header>

  <main>
    <!-- data-layout="center"(기본) 또는 "split"(960 이상 좌우 배치) -->
    <section class="kit-land-hero" data-layout="center" aria-labelledby="hero-title">
      <div class="kit-land-hero-inner">
        <div class="kit-land-hero-copy">
          <h1 id="hero-title" class="kit-land-hero-title">동네 국수집 예약과 주문을 한 화면에서</h1>
          <p class="kit-land-hero-lead">전화 응대와 종이 장부 대신 손님 예약·포장 주문을 한곳에 모았어요.</p>
          <div class="kit-land-hero-actions">
            <a class="kit-button" href="#start">14일 무료 체험</a>
            <a class="kit-button kit-button-outline" href="#features">기능 보기</a>
          </div>
          <p class="kit-land-hero-note">카드 등록 없이 바로 체험 · 1분 만에 매장 열기</p>
        </div>
        <!-- 제품 화면 시각물은 role="img" + aria-label, 안쪽 요소는 비상호작용 span/div -->
        <div class="kit-land-hero-visual" role="img" aria-label="성수 면공방 오늘 예약 현황과 주문 목록 화면">
          <div class="kit-land-visual-desktop">
            <!-- 데스크톱 2열·표 화면 조각 -->
          </div>
          <div class="kit-land-visual-mobile">
            <!-- 720 미만 모바일 한 열 화면 조각 -->
          </div>
        </div>
      </div>
    </section>

    <!-- data-flip="true"를 주면 720 이상에서 시각물이 왼쪽으로 교차 배치된다 -->
    <section id="features" class="kit-land-feature" aria-labelledby="feat-1">
      <div class="kit-land-feature-inner">
        <div class="kit-land-feature-copy">
          <p class="kit-land-eyebrow">실시간 예약</p>
          <h2 id="feat-1" class="kit-land-section-title">시간대별 좌석과 포장 주문을 한눈에</h2>
          <p class="kit-land-section-desc">점심 피크 시간에도 중복 예약 없이 남은 좌석만 열어 둡니다.</p>
          <ul class="kit-land-points">
            <li class="kit-land-point"><span class="kit-land-point-icon" aria-hidden="true"><!-- check 16 --></span><span>30분 단위 예약 칸 자동 마감</span></li>
            <li class="kit-land-point"><span class="kit-land-point-icon" aria-hidden="true"><!-- check 16 --></span><span>포장 픽업 시각 알림 자동 발송</span></li>
          </ul>
        </div>
        <div class="kit-land-feature-visual" role="img" aria-label="점심시간 예약 칸과 픽업 알림 미리보기">
          <!-- 기능 화면 조각 -->
        </div>
      </div>
    </section>

    <section id="pricing" class="kit-land-pricing" aria-labelledby="pricing-title">
      <div class="kit-land-pricing-inner">
        <div class="kit-land-pricing-top">
          <div class="kit-land-section-head">
            <h2 id="pricing-title" class="kit-land-section-title">매장 규모에 맞는 요금제</h2>
            <p class="kit-land-section-desc">필요한 시점에 언제든 요금제를 바꿀 수 있어요.</p>
          </div>
          <div class="kit-land-billing" role="group" aria-label="결제 주기">
            <button type="button" class="kit-land-billing-btn" aria-pressed="false">월간 결제</button>
            <button type="button" class="kit-land-billing-btn" aria-pressed="true">연간 결제</button>
          </div>
        </div>
        <div class="kit-land-plans">
          <article class="kit-land-plan">
            <div class="kit-land-plan-head">
              <div class="kit-land-plan-title-row"><h3 class="kit-land-plan-name">동네 첫걸음</h3></div>
              <p class="kit-land-plan-desc">작은 매장이나 팝업 운영에 맞춘 시작 요금제</p>
            </div>
            <div class="kit-land-plan-price-row">
              <p class="kit-land-plan-price">0원</p><span class="kit-land-plan-unit">/ 월</span>
            </div>
            <ul class="kit-land-plan-features">
              <li class="kit-land-plan-feature"><span class="kit-land-point-icon" aria-hidden="true"><!-- check 16 --></span><span>월 100건 주문</span></li>
              <li class="kit-land-plan-feature"><span class="kit-land-point-icon" aria-hidden="true"><!-- check 16 --></span><span>메뉴판 링크 1개</span></li>
            </ul>
            <div class="kit-land-plan-action"><a class="kit-button kit-button-outline" href="#start">무료로 시작</a></div>
          </article>
          <!-- 추천 플랜 하나만 data-featured="true" -->
          <article class="kit-land-plan" data-featured="true">
            <div class="kit-land-plan-head">
              <div class="kit-land-plan-title-row"><h3 class="kit-land-plan-name">바쁜 가게</h3><span class="kit-land-plan-badge">추천</span></div>
              <p class="kit-land-plan-desc">홀 예약과 포장을 함께 받는 매장용</p>
            </div>
            <div class="kit-land-plan-price-row">
              <p class="kit-land-plan-price">23,000원</p><span class="kit-land-plan-unit">/ 월</span><span class="kit-land-plan-saving">21% 절약</span>
            </div>
            <ul class="kit-land-plan-features">
              <li class="kit-land-plan-feature"><span class="kit-land-point-icon" aria-hidden="true"><!-- check 16 --></span><span>무제한 주문·예약</span></li>
              <li class="kit-land-plan-feature"><span class="kit-land-point-icon" aria-hidden="true"><!-- check 16 --></span><span>카카오 알림톡 연동</span></li>
            </ul>
            <div class="kit-land-plan-action"><a class="kit-button" href="#start">14일 무료 체험</a></div>
          </article>
        </div>
      </div>
    </section>

    <section id="faq" class="kit-land-faq" aria-labelledby="faq-title">
      <div class="kit-land-faq-inner">
        <div class="kit-land-section-head">
          <h2 id="faq-title" class="kit-land-section-title">자주 묻는 질문</h2>
        </div>
        <div class="kit-land-faq-list">
          <details class="kit-land-faq-item" open>
            <summary class="kit-land-faq-q"><span>무료 체험이 끝나면 자동으로 결제되나요?</span><span class="kit-land-faq-chevron" aria-hidden="true"><!-- chevron-down 20 --></span></summary>
            <div class="kit-land-faq-a">아니요. 카드를 미리 받지 않으며, 원할 때만 유료 요금제로 전환합니다.</div>
          </details>
          <details class="kit-land-faq-item">
            <summary class="kit-land-faq-q"><span>기존 메뉴 데이터를 옮길 수 있나요?</span><span class="kit-land-faq-chevron" aria-hidden="true"><!-- chevron-down 20 --></span></summary>
            <div class="kit-land-faq-a">엑셀이나 기존 메뉴판 사진을 올리면 바로 등록해 드립니다.</div>
          </details>
        </div>
      </div>
    </section>

    <!-- data-surface="soft"(기본: 연한 강조 바탕) 또는 "solid"(강조색 채움 + on-accent 글자·버튼 반전) -->
    <section class="kit-land-cta-band" data-surface="solid" aria-labelledby="cta-title">
      <div class="kit-land-cta-inner">
        <div class="kit-land-cta-copy">
          <h2 id="cta-title" class="kit-land-cta-title">오늘 점심 장사부터 바로 써 보세요</h2>
          <p class="kit-land-cta-desc">설치 없이 웹에서 1분 만에 매장 페이지를 열 수 있어요.</p>
        </div>
        <div class="kit-land-cta-actions"><a class="kit-button" href="#start">무료로 시작하기</a></div>
      </div>
    </section>
  </main>

  <footer class="kit-land-footer">
    <div class="kit-land-footer-inner">
      <div class="kit-land-footer-top">
        <div class="kit-land-footer-brand">
          <div class="kit-land-footer-logo">성수 면공방</div>
          <p class="kit-land-footer-desc">동네 식당을 위한 주문·예약 도구</p>
        </div>
        <nav class="kit-land-footer-cols" aria-label="하단 안내 링크">
          <div>
            <h2 class="kit-land-footer-heading">서비스</h2>
            <ul class="kit-land-footer-list">
              <li><a class="kit-land-footer-link" href="#features">기능 소개</a></li>
              <li><a class="kit-land-footer-link" href="#pricing">요금 안내</a></li>
            </ul>
          </div>
        </nav>
      </div>
      <p class="kit-land-footer-footnote">© 성수 면공방 · 서울특별시 성동구</p>
    </div>
  </footer>
</div>
```

