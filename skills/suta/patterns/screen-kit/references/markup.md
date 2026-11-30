# screen-kit — 앱 화면·홈 상품 칸·표·순위·스위치 행 마크업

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

**사진 없는 상품·메뉴.** 그 항목의 실제 사진만 쓰고, 다른 항목의 사진·그림으로 채우지 않는다. `productList.ts`의 `listKind({ total, withPhoto })`가 화면에 보이는 목록마다 정한다.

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
