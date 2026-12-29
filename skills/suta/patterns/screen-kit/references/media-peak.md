# 절정이 있는 기사 — `layout="peak"`

`patterns/layout-principles/references/media-shapes.md`에서 이 꼴을 골랐을 때 읽는다. 한 값을 여러 번 재며 가다가 꺾이는 글이다.

## 고르기와 값

**고르는 때**
- 한 가지 값(키·높이·무게·깊이·남은 양)을 넷 이상 재며 가는 글이고, 그 값이 한 번 꺾이거나 뒤집힌다.
- 값이 높이가 아니면 막대로 세우지 않는다. 센 별의 수면 그 수만큼 점을 찍은 칸, 밝기면 칸과 지면의 바탕이 그 밝기다. `PeakHead`는 막대 전용이므로 그 칸은 직접 짜고 절정과 기록표만 이 부품을 쓴다.
- 첫 화면에서 값이 자라는 것과 마지막 칸이 빈 것이 보인다. 그 빈칸을 채우는 자리가 절정이다.
- 사진이 적어도 된다. 사진 없는 막대는 글자색으로 칠해진다.

**쓰지 않는 때**
- 값이 셋 이하이거나 끝까지 고르게 늘기만 하는 글. 절정이 없으므로 `path`·`items`로 간다.
- 사람의 말이 뼈대인 글은 `talk`. 다만 말 한마디가 절정인 글은 `PeakScene say="…"`으로 이 꼴의 절정만 빌릴 수 있다.
- 숫자를 견주는 것이 목적인 보고서·대시보드.

**지킬 것**
- 결말의 값은 첫 화면에 쓰지 않는다. 때만 두고 비운다. 제목과 앞글도 결말을 말하지 않는다.
- 절정 두 박자(`PeakScene` → `PeakStand`) 사이에는 글을 두지 않는다. 까닭은 그 뒤의 글이 말한다. 뒤집는 둘째 값이 없으면 `PeakStand`를 뺀다.
- 막대·구간·기록표의 숫자는 한 자료에서 나온다. 차이와 합은 손으로 적지 말고 셈한다.
- `PeakSteps`의 `max`에 머리의 가장 큰 값을 넘기면 두 곳의 막대가 같은 축척이 된다.
- 절정 사진은 글자 뒤의 가장 밝은 점도 흰 글자와 4.5 : 1이 되게 사진 자체를 어둡게 고친다. 옆이 잘리는 폭(768 안팎)에서도 잰다.
- 길이로 나눈 폰의 제목 줄이 뜻을 끊으면 제목에 `\n`을 넣는다.
- 새 사진으로 바꾸면 화면에 적은 이름과 사진이 맞는지 본다. 확실하지 않은 이름은 쓰지 않는다.

| | 1440 | 390 |
|---|---|---|
| 여백 | 56 | 20 |
| 제목 | 폭의 12.2%까지(176px), 한 줄, 길면 두 줄 | 폭의 21.5%까지(84px), 두 줄, 길면 세 줄 |
| 가장 높은 막대 | 480까지. 화면이 낮으면 줄어 첫 화면에 든다 | 240~344 |
| 막대 숫자 · 때 | 34까지 · 14 | 19까지 · 13(짧은 말만) |
| 본문 | 여백 열 360 + 폭 580, `columns={2}`면 두 단 | 한 열 |
| 장 제목 | 토큰 밖 큰 글자, 왼쪽 여백 선 | 40(320에서는 35) |
| 구간 숫자 | 48~168(1159 이하는 0.7배) | 0.77배(320은 0.6배) |
| 견준 막대 | 오른쪽 끝에 둘 | 숫자 오른쪽에 둘, 폭 70·사이 20. 자리가 모자라면 막대가 좁아진다 |
| 절정 숫자 | 폭의 33% | 폭의 56% |
| 기록표 | 첫 열 37%, 마지막 줄만 크게 | 첫 열 29%, 네 열 그대로. 320에서도 숫자가 꺾이지 않는다 |

901~1159에서는 여백 열이 200으로 줄고 두 단은 한 단이 되며, 여백 사진은 글 아래로 내려간다.

## 쓰는 법

`Article` 안에서 구간마다 바탕을 칠하려고 구역 상자로 감싸면 인용·사진·절정의 앞 여백이 풀린다(바로 아래 자식만 잡는다). 감싼 상자에 `grid`나 여백을 직접 준다. 머리 칸을 직접 짤 때는 `.kit-peak-head`의 제목·앞글·`.kit-peak-line`의 때 줄은 그대로 쓰고 막대(`li`의 사진과 `--count`·`--under`·`--digit`)만 바꾼다. 화면을 채우는 장면 둘을 맞붙이려면 `PeakScene`을 사이 0으로 두 번 부른다.

부르는 순서: `screen-kit.css` → `screen-kit-site.css` → `screen-kit-media.css` → `screen-kit-media-article.css` → `screen-kit-media-peak.css`. 셈은 `mediaPeak.ts`(의존성 없음, `fitText.ts`·`mediaLine.ts`를 쓴다). 바깥은 `<Article layout="peak">`.

```tsx
<Article layout="peak">
  <PeakHead title={'밟지 않은\n두 줄'} say="앞글 두세 문장" credits={<>글 한지우 <span>읽는 데 8분</span></>}
    name="남긴 줄의 키" unit="cm"
    values={[{ value: 0, when: '10월', detail: '20일', dateTime: '2025-10-20' }, { value: 9, when: '11월', photo }, …, { when: '6월', detail: '11일' }]} />
  <PeakPart><PeakRow when="12월 28일" value={14} unit="cm"><p>첫 문단은 크게 선다</p></PeakRow></PeakPart>
  <PeakPart title="장 제목"><PeakRow when="오후 3시까지" columns={2}>…</PeakRow></PeakPart>
  <ArticleQuote who="정순호, 예순일곱">“한 사람의 말.”</ArticleQuote>
  <PeakSteps names={['남긴 줄', '손댄 줄']} max={104} steps={[{ when, dateTime, value: 31, rival: 26, photo, rivalPhoto, text }]} />
  <PeakScene photo={photo} value="31" unit="cm" when="6월 11일" note="남긴 두 줄의 키" />
  <PeakStand value="91" unit="cm" note="같은 날, 바로 옆" photo={wide} caption="…" />
  <PeakPart><PeakRow>까닭을 말하는 글</PeakRow></PeakPart>
  <PeakRecord title="기록" note="어떻게 쟀는지"><ArticleLegs … /><ArticleLegs … /></PeakRecord>
  <ArticleNext title="이번 호의 다른 글" before={…} after={…} />
</Article>
```

| 부품 | props |
|---|---|
| `PeakHead` | `title`(글 안의 `\n`은 폰의 줄바꿈이고 넓은 화면에서는 이어진다) · `say` · `credits` · `name`(무엇의 값인지) · `unit` · `values: PeakCell[]` · `blankLabel`(빈칸의 낭독 문구, 기본 "아직 비어 있음") |
| `PeakCell` | `value?`(없으면 빈칸 — 결말의 칸) · `when` · `detail?`(폰에서는 낭독으로만) · `dateTime?` · `photo?`(없으면 칠한 막대) |
| `PeakPart` | `title?` · `id?` · `children` |
| `PeakRow` | `when?` · `dateTime?` · `value?`(숫자는 천 단위 쉼표를 찍는다) · `unit?` · `columns?: 1 \| 2` · `aside?`(오른쪽 여백의 사진) · `children` |
| `PeakSteps` | `steps: PeakStepItem[]` · `names: [주인공] \| [주인공, 견주는 쪽]` · `max?`(머리와 같은 축척으로 세울 때 머리의 가장 큰 값) |
| `PeakStepItem` | `when` · `dateTime?` · `value` · `rival?`(없으면 막대 하나) · `photo?` · `rivalPhoto?` · `text` |
| `PeakScene` | `photo?`(없으면 막대 색의 면) · `value?`+`unit?` 또는 `say?`(한마디) · `when?` · `dateTime?` · `note?` · `place?: 'top-start' \| 'top-end' \| 'bottom-start' \| 'bottom-end'`(기본 `top-start`) · `ink?: 'light' \| 'dark'`(기본 `light`) |
| `PeakStand` | `value?`+`unit?` 또는 `say?` · `note?` · `photo?` · `caption?` · `phoneRatio?` |
| `PeakRecord` | `title` · `note?` · `children`(`ArticleLegs` 하나나 둘. 첫 표의 마지막 줄만 크게 선다) |

덧붙인 것(`ScreenKitMediaArticle.tsx`): `Article`의 `layout`에 `'peak'`, `ArticleQuote`의 `who?`(말한 사람, `<footer>`)와 여는 따옴표를 여백으로 내는 `data-hang`(자동), `ArticleNext`의 `title?`(화면에 보이는 `<h2>`).

순수 JS 마크업(값은 `mediaPeak.ts`가 낸다)

```html
<article class="kit-article" data-layout="peak">
  <header class="kit-peak-head" data-copy="start" data-lines="2" style="--count: 9; --under: .1442; --size: 12.2cqi; --size-phone: 21.5cqi; --digit: 4.9cqi">
    <h1 class="kit-peak-title">폭을 채우는 제목 <br data-for="phone">폰의 둘째 줄</h1>
    <div class="kit-peak-copy"><p class="kit-peak-say">앞글</p><p class="kit-media-credits">글 윤해솔</p></div>
    <figure class="kit-peak-line"><figcaption class="kit-peak-name">남긴 줄의 키 <span>cm</span></figcaption>
      <ol>
        <li style="--share: .0865"><b>9</b><picture class="kit-media-pic kit-peak-bar"><img alt=""></picture><time datetime="2025-11-28"><b>11월</b> <span>28일</span></time></li>
        <li style="--share: .2"><b>21</b><span class="kit-peak-bar"></span><time><b>12월</b></time></li>
        <li data-blank><span class="kit-sr">아직 비어 있음</span><time><b>6월</b> <span>11일</span></time></li>
      </ol></figure>
  </header>
  <section class="kit-peak-part"><h2>장 제목</h2>
    <div class="kit-peak-row" data-columns="2" data-aside>
      <p class="kit-peak-note"><time>12월 28일</time> <b>14<small>cm</small></b></p>
      <div class="kit-peak-text"><p>…</p></div><div class="kit-peak-aside"><!-- 사진 --></div></div></section>
  <div class="kit-peak-steps"><section class="kit-peak-step" style="--count: 2">
    <p class="kit-peak-note"><time>3월 28일</time> <b style="--size: 69px">31</b> <span class="kit-peak-rival">손댄 줄 <i>26</i></span></p>
    <div class="kit-peak-text"><p>…</p></div>
    <ul class="kit-peak-pair" data-named aria-hidden="true"><li style="--share: .3"><span class="kit-peak-bar"></span><span class="kit-peak-pair-name">남긴 줄</span></li></ul></section></div>
  <section class="kit-peak-scene" data-place="top-start" data-ink="light"><!-- 사진 data-bleed -->
    <div class="kit-peak-scene-copy"><p class="kit-peak-figure" style="--size: 33cqi; --size-phone: 56cqi"><b>31<small>cm</small></b></p>
      <p class="kit-peak-when"><time>6월 11일</time> 남긴 두 줄의 키</p></div></section>
  <section class="kit-peak-stand"><div class="kit-peak-stand-copy"><!-- .kit-peak-figure 나 .kit-peak-words --><p class="kit-peak-when">같은 날, 바로 옆</p></div><!-- 넓은 사진 --></section>
  <section class="kit-peak-record" aria-labelledby="rec"><div class="kit-peak-record-head"><h2 id="rec">기록</h2><p class="kit-peak-record-note">어떻게 쟀는지</p></div>
    <div class="kit-peak-record-tables"><!-- .kit-article-legs 하나나 둘 --></div></section>
</article>
```

- `data-lines`는 넓은 화면의 제목이 두 줄 이상일 때만 단다.
- 제목과 한마디는 화면에 뜬 뒤 실제 글자 폭을 재서 크기를 맞춘다. 서버에서 그린 첫 모습은 어림값이다. React 없이 쓰면 `--size`를 어림값으로 두고 한 줄에 드는지 눈으로 본다.
- 나머지 표시(`data-skip`·`data-bare`·`--first`·`--pull`·`--tail`)는 `screen-kit-media-peak.css`의 머리 주석에 있다.
- 한마디의 절정은 `.kit-peak-figure` 대신 `<p class="kit-peak-words" style="--size; --size-phone">`.

`mediaPeak.ts`

| 함수 | 하는 일 |
|---|---|
| `peakMax(values)` · `peakShare({ value, max })` · `peakText({ value, places? })` | 가장 큰 값 · 막대의 비 · 천 단위 쉼표와 자릿수 |
| `peakPlaces(values)` · `peakTail(…)` · `peakMarks(…)` · `peakNameLines(…)` | 한 줄의 소수 자리 · 단위 꼬리의 폭 · 폰에서 이름을 보일 칸 · 막대 이름의 줄 수 |
| `peakCopy(values)` → `{ side, under }` | 막대가 낮은 쪽에 앞글을 둔다(`start`·`end`, 양쪽이 다 높으면 `above`) |
| `peakTitle(title)` · `peakWords(say)` | 넓은 화면·폰의 줄과 크기(cqi) |
| `peakFigure({ value, unit })` · `peakSizes({ values, room })` · `peakDigits({ values, columns })` | 절정 숫자 · 구간 숫자 48~168px · 머리 숫자의 크기 |

공개 CSS 변수

| 변수 | 기본값 |
|---|---|
| `--kit-peak-tall` | 가장 큰 값의 막대 높이. 머리와 구간이 함께 쓴다 |
| `--kit-peak-side` · `--kit-peak-measure` | 왼쪽 여백 열 360 · 본문 폭 580 |
| `--kit-peak-figure-font` · `--kit-peak-figure-weight` | 숫자·앞글의 글꼴(제목 글꼴) · 400. 제목이 굵은 고딕이면 숫자도 그 굵기로 올린다 |
| `--kit-peak-track` | 제목·장 제목·인용·절정의 말의 자간 -0.045em. 로마자 세리프는 -0.02em 안팎 |
| `--kit-peak-copy-start-phone` | 폰에서 절정의 글이 사진 위 끝에서 떨어진 거리 36px. 숫자가 사진 속 물건과 겹치면 늘린다 |
| `--kit-peak-note-size` · `-phone` | `PeakRow`의 여백 숫자 60 · 44. 저절로 커지는 것은 `PeakSteps`의 숫자뿐이다. 행의 값이 7에서 41로 뛰면 행마다 이 값을 준다 |
| `--kit-peak-stand-gap` | `PeakStand`의 값과 사진 사이. 기본 0(값이 사진을 딛고 선다). 단위가 받침 있는 한글(`송이`·`명`)이면 24px |
| `--kit-peak-foot` | 숫자가 밑선에서 떠 있는 만큼(em). 대개 0. 양수를 주면 숫자가 **내려간다** |
| `--kit-peak-bar` · `--kit-peak-bar-rival` | 사진 없는 막대의 색 — `--color-text` · `--color-line-strong` |
| `--kit-media-title-font` · `--kit-media-title-weight` · `--kit-media-body-font` · `-size` · `-leading` · `-track` | 매체 공통 |

사진: 절정 사진은 화면 폭이 좁아 옆이 잘릴 때 글자가 선 쪽(`place`)을 남긴다. 막대 사진은 폭 440 안팎의 세로 사진이고 아래쪽이 남는다.
