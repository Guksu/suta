# screen-kit — 앱 화면·표·순위·스위치 행 마크업

React 래퍼 없이 클래스로 쓰는 부품의 마크업이다. 값과 규칙은 `../PATTERN.md`의 "부품과 값"에 있다.

## 앱 화면 — 머리·검색칸·분류 줄·칩 줄·카드·상태

`screen-kit.css` + `screen-kit-app.css`(분류 줄·상품 칸은 `screen-kit-list.css`도). 상태는 글자 앞 색 점이 아니라 상태 칩·큰 상태 글자·진행 단계다. 분류 줄은 요청에 분류가 있을 때, 하단 탭 바(`bottom-nav`)는 요청이 탭이나 오갈 화면 여럿을 말할 때만 둔다.

```html
<main class="kit-screen kit-app kit-canvas">
  <header class="kit-appbar">
    <h1 class="kit-appbar-title">주문 내역</h1>
    <a class="kit-icon-button" href="/cart" aria-label="장바구니, 2개"><!-- cart 아이콘 --><span class="kit-count" aria-hidden="true">2</span></a>
  </header>

  <label class="kit-search">
    <!-- 돋보기 아이콘 20 -->
    <span class="kit-sr">메뉴 검색</span>
    <input class="kit-search-input" type="search" placeholder="메뉴를 찾아보세요" />
  </label>

  <!-- 그림 분류 줄 — 고른 분류는 이름 굵기만. 맞는 그림이 하나라도 없으면 이 줄 대신 칩 줄 -->
  <div class="kit-categories" role="group" aria-label="메뉴 분류">
    <button type="button" class="kit-category" aria-pressed="true"><span class="kit-category-art" aria-hidden="true"><!-- illustrations.ts 36 --></span>전체</button>
  </div>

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

## 표·순위·스위치 행


표는 이름 칸에 `kit-table-name`, 핵심 값(금액) 칸에 `kit-table-key`를 단다. 화면 틀이 600px보다 좁으면 행이 "이름 + 핵심 값 / 나머지 칸 한 줄"로 바뀐다. 나머지 칸은 DOM 순서대로 가운뎃점으로 이어진다.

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

막대 줄을 React 없이 쓰면 칸마다 `style="--kit-chart-value: 0.42"`(가장 큰 값에 대한 비율)를 직접 적는다. 값 글자는 가장 높은 막대와 강조한 막대에만 넣고 나머지 칸의 `.kit-chart-value`는 비워 둔다(막대 바닥이 같은 선에 서게 빈 줄은 남긴다). 표의 `.kit-status[data-attention]`는 빨강 글자의 채운 작은 칩이다(점이 아니다). 값이 없는 칸(아직 오지 않은 시간·쉬는 날)은 `data-empty`를 달고 값 글자를 뺀다.

막대 줄은 값을 말하는 그림 하나(`role="img"` + `aria-label`)다. 요청에 "막대를 누르면"이 없으면 막대를 버튼으로 만들지 않는다. 버튼으로 만들 때는 이름이 보이는 글자로 시작한다 — `<button class="kit-chart-col">12시<span class="kit-sr"> 매출 218,000원</span></button>`처럼 낭독 글자를 덧붙이고, 보이는 글자와 다른 `aria-label`로 덮지 않는다(음성 명령으로 누를 수 없다, axe `label-content-name-mismatch`).
