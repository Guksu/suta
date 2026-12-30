# 매체의 홈과 기사 — 쓰는 법

어느 꼴을 세울지는 `patterns/layout-principles/references/media-shapes.md`에서 먼저 고른다. 거기서 적은 네 문장(제호를 무엇으로 쓰는가 · 이름이 차례를 어떻게 가르는가 · 글마다 무엇이 보이는가 · 제목이 어떤 목소리인가)이 부품보다 먼저다. 제목 글꼴은 `--kit-media-title-font`로 준다. 비우면 화면의 고딕이 그대로 제목이 된다. 부품이 그 그림을 담지 못하면 그 자리는 직접 짜고, 글자 줄·차례 행·본문·기록표에만 부품을 쓴다. 이 문서는 고른 꼴의 파일·props·마크업·변수다(홈 여덟 꼴 · 기사 네 꼴). 잰 값이 꺾이는 기사의 머리와 절정(`layout="peak"`)은 `media-peak.md`에 있다.

파일은 이 패턴의 `assets/`: `screen-kit-media.css`(홈·공용) · `screen-kit-media-cover.css`(제호가 표지인 홈과 글마다 다른 지면) · `screen-kit-media-article.css`(기사) · `ScreenKitMedia.tsx` · `ScreenKitMediaCover.tsx`(`useFitName.ts`·`fitText.ts` 필요) · `ScreenKitMediaArticle.tsx` · `mediaLine.ts`(선과 자리의 셈).

## 부르는 순서와 조립
CSS는 layout-tokens.css → screen-kit.css → screen-kit-site.css → screen-kit-media.css → screen-kit-media-cover.css(표지·지면만) → screen-kit-media-article.css(기사만). React는 래퍼가 스스로 부른다. 폭 900까지가 폰, 901부터 웹(901~1159는 좁은 웹). 폭은 창이 아니라 `.kit-screen`(컨테이너)이 정한다.

```tsx
<div className="kit-screen" data-media-head="center" style={{ '--kit-media-title-font': "'Song Myung', serif", '--kit-media-title-weight': '400', '--kit-media-name-weight': '400' }}>
  <SiteHeader brand={<>솥<span className="kit-media-date">2026년 12월</span></>} links={[{ label: '이달의 차례', href: '/' }, …]} line={false} />
  <main>
    <IssueContents …/>                       {/* 첫 덩어리 — 여덟 꼴 중 하나. h1이 이 안에 있다 */}
    <IssueSection title="…" more={…}>…</IssueSection>  {/* 첫 덩어리와 다른 꼴의 목록 */}
    <IssueComing …/>                         {/* 나오는 날이 정해진 매체만 */}
  </main>
  <SiteFooter brand="솥" note="…" columns={[{ title, links }]} legal="…" />
</div>
```
기사 쪽은 `<main><Article …>…</Article></main>`. `SiteHeader`·`SiteFooter`는 ScreenKitSite.tsx의 것 그대로다. `.kit-issue`나 `.kit-article`이 화면에 있으면 바깥 여백이 56(폰 20)이 되고 바닥글이 흰 바탕 + 위의 진한 1px 선이 된다(기사 뒤에는 위 여백 112, 폰 64).

머리의 꼴(`.kit-screen`에 준다, 웹에서만): 없으면 차림이 오른쪽 끝 · `data-media-head="start"` 차림이 로고 곁이고 `end`로 준 것이 오른쪽 끝 · `"center"` 이름이 가운데 36, 차림이 왼쪽, 로고 옆 날짜가 오른쪽 끝. `ArticleHead top`인 기사에서는 저절로 풀린다. 폰은 셋 다 이름 + 날짜 + 메뉴 단추다.

## 공통 타입
- `MediaPhoto` = SitePhoto `{ src; alt; phoneSrc?; width?; height?; position?; phonePosition? }`. **width·height를 꼭 준다** — 세로 사진 가르기, 짝의 폭, 표지의 자리를 이 비율로 잰다. phoneSrc는 화면 폭 600 이하.
- `MediaStory` `{ href; title; onClick?; lead?; by?; note?; mark?; photo? }` — 꼴마다 쓰는 칸만 그린다. mark는 날짜·조리 시간·쪽(세지 않는 글에 01·02를 매기지 않는다), by는 역할로("글 윤해솔").
- `MediaSeries` `{ values: number[]; at?: number[] }` — at은 값마다의 자리(시각·km). 없으면 고르게. `LineScale` `{ low; high; end }`.
- `SiteAction` `{ label; href?; onClick? }` · `SiteLink` `{ label; href; current?; onClick? }`.

## 홈 — 첫 덩어리 (ScreenKitMedia.tsx)
1. `IssueProfile` — title, lineLabel: string(낭독 문장, 필수), series, shots, href?, lead?, more?: SiteAction, note?, scale?: LineScale, marks?. 값(높이·온도·시각)이 기사 자리에 있을 때. shots `{ at; photo; href; caption; lead?; onClick? }[]`는 셋이 알맞고 하나~넷까지 선다. caption은 사진 **위** 한 줄 — `<>저녁 6시 24분 <b>0.7m</b></>`. marks `{ from; to; label }[]`는 선 위에 굵게 긋는 구간. 좌표는 모두 issueCover가 낸다. 폰은 선이 왼쪽에서 아래로 흐르고 사진이 오른쪽에 화면 끝까지.
2. `IssueContents` — title, lead?, cover?: MediaPhoto, picks?: MediaStory[](셋까지, 사진), entries?: MediaStory[](사진 없음. 넷부터 두 단, 앞 칸 mark는 96·폰 64).
3. `IssueRead` — title, href, children(본문의 첫 세 문단 `<p>` — 요약이 아니라 글 그대로), by?, photo?, more?='이어서 읽기'.
4. `IssueWall` — title, picks?: SiteLink[](고르는 글자 줄, 고른 것에 current), picksLabel?='고르기', ratio?='square' | 'poster' | 'work' | 'mixed', columns?(웹의 열. 비우면 3·5·6·6), items?: WallItem[], groups?: `{ name; items }[]`(서른을 넘으면 해·호로). WallItem `{ href; name; by?; value?; photo?; art?: ReactNode; onClick? }` — photo도 art도 없으면 이름이 선 빈 칸이 저절로 된다. 폰은 정사각 1열, 나머지 2열.
5. `IssueLead` — story: MediaStory, aside: MediaStory[](넷~여섯. 앞 절반이 왼쪽 열), shape?='wide' | 'tall'(세로 사진이 왼쪽 끝에 붙는다), over?: 'light' | 'dark'(사진 아래쪽이 비었을 때만 제목을 사진에. 글자색이다 — 어두운 사진이면 light).
6. `IssueSpread` — title: string(낭독용 h1), stories: MediaStory[], limit?=6(넘는 글은 날짜 행이 된다). 면의 짜임(box·side·flip·text)은 차례와 사진 비율이 정한다.
7. `IssueShares` — title: string(낭독용 h1), shares: IssueShare[]. 글이 값 두셋으로 갈리고 **그 값의 크기가 뜻일 때**(읽는 시간 8분·6분·3분). IssueShare `{ amount: number; name: ReactNode; note?: ReactNode; stories: MediaStory[] }` — 큰 값부터 적는다. 웹에서 단의 폭·사진의 폭·숫자의 크기가 amount의 비가 되고(8 : 6 : 3), 폰에서는 한 열에 쌓이며 사진의 폭과 숫자가 그 비를 지킨다. 가장 큰 값의 단에는 lead·by까지, 가운데는 lead, 가장 작은 값에는 제목만 주면 글의 양도 비를 따른다. 값이 비슷하면(10·9·8) 쓰지 않는다 — 차이가 보이지 않는다.

## 제호가 표지인 홈과 지면 (ScreenKitMediaCover.tsx)
- `IssueCover` — name: string(h1. 폭은 저절로 맞는다), issue(호 이름), photo: MediaPhoto(첫 화면 전체. phoneSrc는 폰 구도로 다시 자른 사진), front?: `{ src; phoneSrc? }`(같은 사진에서 글자 앞에 설 것만 남긴 투명 webp. **photo와 폭·높이가 같아야 겹친다**), ground: string(사진 아래 끝에서 딴 색), ink?·footInk?='light' | 'dark'(위와 아래의 글자색), phoneLines?: 1 | 2(폰의 줄 수. 비우면 긴 이름만 두 줄. 네 글자 안팎이면 2가 훨씬 세다 — 띄어쓰기가 없으면 가운데에서 나눈다), links?: SiteLink[], linksLabel?, lead: MediaStory, leadMore?, stories?: MediaStory[](제목만. 같은 쪽의 지면이면 href는 "#id"), storiesLabel?.
- `IssuePages` — pages: IssuePage[]. 공통 `{ id?; href; title; by?; onClick? }`에 kind마다: `photo` `{ photo; body?: ReactNode[] }` · `set` `{ items: { photo; name; note? }[]; body? }`(서넛) · `quote` `{ photo; quote; who }` · `figure` `{ value: string; facts: { name; text }[] }` · `list` `{ items; photo; ground; ink?; over? }`(over면 사진이 면 전체에 깔린다 — 목록이 설 쪽이 빈 사진만). 사진 지면은 좌우가 저절로 번갈고 `side`로 못박는다. 이웃한 두 지면은 kind가 다르다. **이름의 뜻이 호를 둘로 가르면** 묶음마다 한 번씩 부른다: `<IssuePages title="불을 켜기 전에" pages={…} /><IssuePages title="물이 끓으면" ground="#1d2222" ink="light" pages={…} />` — title은 두 줄까지(72~104로 선다), 첫 지면이 오른쪽 사진이면 그 글과 한 단에 선다. 다섯 kind에 맞지 않는 글은 억지로 넣지 말고 `.kit-pages` 안에 직접 짠 지면을 둔다.
- React 없이 쓸 때: 제호의 크기는 `calc((100cqi - 2 * 여백) / 글자 폭 em)`이다(여백 56, 폰 20. 글자 폭은 화면에서 잰 폭 ÷ 글자 크기). 첫 획이 여백 선에 닿게 `--kit-cover-pull`을 준다.
- 가운데 선 사람에게 글이 걸리면 `--kit-cover-lead-width: 20em`·`--kit-cover-lines-width: 22cqi`로 좁힌다.
- 앞 사진을 만드는 법, 마크업, 변수(`--kit-cover-*`·`--kit-page-*`)는 CSS 머리 주석에 있다. 폰에서 사진 아래가 비면 `--kit-cover-lap-phone`(52px 안팎)으로 글을 끌어올린다.

## 홈 — 둘째 구역
- `IssueSection` — children, title?, more?: SiteAction, line?=true(위의 선. 첫 덩어리 바로 뒤나 바탕이 바뀔 때 false), side?=false(웹에서 제목이 왼쪽 단, 목록이 오른쪽 단. 단의 폭은 `--kit-issue-side`), id?.
- `IssueRows` — stories: (MediaStory & { month? })[] — 날짜 행. 달이 바뀌는 줄에만 month. 사진은 그리지 않는다. size?='large'(선 없이 제목 22~28·폰 22 — 여섯 줄 안팎이고 side와 함께).
- `IssueStrip` — stories: MediaStory[] — 선으로 나눈 칸 줄. 한 줄에 다섯(좁은 웹 넷, 폰 사진이 있으면 2열).
- `IssueBacks` — issues: BackIssue[], scale? — 지난 호. BackIssue `{ href; title; series; mark?; photo?; place?; value?; onClick? }`. 표지가 IssueProfile이면 `const scale = lineScale([이번 호, ...지난 호의 series])`를 **둘 다에** 준다.
- `IssueComing` — photo, title, when, wide?=false(웹에서도 사진이 화면 끝까지, 높이 46cqi. 원본 폭 1200 이상) — 홈을 닫는 큰 사진과 나오는 날.
- `MediaMore` — SiteAction — 밑줄 글자 링크. `MediaPic` — photo, bleed?, eager?, className?, style?.

## 기사 (ScreenKitMediaArticle.tsx)
- `Article` — layout: 'path' | 'items' | 'talk' | 'plates', kind?: 'place' | 'gear' | 'step'(items에만), children.
- `ArticleHead` — title, say?, credits?("글 윤해솔, 사진 배도겸"), photo?, head?='column' | 'half'(세로 사진과 반씩), side?='start' | 'end', top?(half에서 사진이 화면 위 끝까지 오른쪽에 서고 SiteHeader가 글 쪽 반에 앉는다. 폰은 제목 → 사진).
- `ArticleBody` — children: `<p>`·`<h2>`·사진·인용을 순서대로. path의 구간은 ArticleLeg가 대신한다.
- `MediaFigure` — photo, width?='text' | 'wide' | 'full', ratio?("5 / 7", 자를 비율), phoneRatio?(폰에서만 자를 비율 — 3 : 1 전폭 사진은 폰에서 얇은 띠가 되니 "4 / 3"), share?: number(0~1, 본문 폭의 얼마를 쓰는지 — 크기가 뜻인 사진. width는 text여야 하고, 설명 안의 `<b>`가 그 비만큼 커진다. 반을 넘으면 폰에서 설명이 사진 아래로 내려간다), caption?. `MediaPair` — photos: [MediaPhoto, MediaPhoto], caption? — 자르지 않고 높이를 맞춘다. 폰은 세로 두 장만 나란히(화면 끝까지), 나머지는 위아래.
- `ArticleQuote` — children(그 글에 실제로 있는 말만).
- path: `ArticleBand` — legs: `{ id; name; amount }[]`, format: (amount) => string, series?(있으면 선, 없으면 구간 이름), lineLabel?, readingLine?=0.4. `ArticleLeg` — id(legs의 id와 같게), title, note?, children. `ArticleBeside` — aside, bleed?, children. `ArticleLegs` — caption: string(낭독), head: ReactNode[], rows: ReactNode[][], total?: ReactNode[]. 숫자가 없는 열은 저절로 왼쪽에 맞는다(HTML은 그 칸에 `data-text`).
- items: ArticleThing `{ id; name; text; photo?; art?; fact? }`. `ArticleIndex` — things(넷을 넘을 때 맨 위 사진 색인). `ArticlePlace` — thing, no?(순서가 있는 글에만). `ArticleGear` — title, criteria, points?: ReactNode[], things. `ArticleCook` — amounts: `{ label; value }[]`(셋까지), needs: `{ group?; items: { name; amount }[] }[]`, steps: `{ text; photo? }[]`(시간은 `<b>`), needsTitle?='재료'.
- talk: `ArticleTalk`(ArticleBody 안에) — turns: `{ ask; answer: ReactNode[]; who?(첫 답과 둘이 이어 말할 때만); after?(MediaFigure·MediaPair) }[]`.
- plates: ArticleBody 안에서 MediaFigure의 width를 text·wide·full과 MediaPair로 번갈아. 대부분 어두운 사진이면 `.kit-screen`에 `data-theme="dark"`.
- `ArticleNext` — before?, after?: `{ href; title; mark?; photo?; note?; onClick? }`, label?='앞뒤 글', beforeLabel?='앞 글', afterLabel?='다음 글'. 둘 다 사진이 있으면 폭이 다른 두 칸(비는 `--kit-article-next-columns`), 아니면 두 행. plates에서는 본문의 넓은 사진 폭(1030)에 맞춰 가운데 선다.

제호가 표지면 `SiteHeader` 없이 `<main><IssueCover …/><IssuePages …/></main><SiteFooter …/>`다. 호 이름과 차림이 표지 안에 있다.

놓는 순서: path = ArticleHead → ArticleBand → ArticleLeg들(사이에 MediaFigure width="full") → ArticleNext. place = ArticleHead → ArticleIndex → ArticlePlace들 → ArticleNext. gear = ArticleHead → ArticleGear. step = ArticleHead → ArticleCook. talk·plates = ArticleHead → ArticleBody → ArticleNext.

## 순수 함수 (mediaLine.ts)
`lineScale(series[]) → LineScale` · `linePoints({ values, at?, width, height, scale? }) → {x,y}[]` · `linePath(points, { down? }) → d` · `lineYAt({ points, x })` · `lineSlice({ points, from, to, steps? })` · `crestIn({ points, from, to })` · `issueCover({ series, scale?, shots, marks?, title? = { width: 440, height: 290 } }) → { width, height, line, marks, labels, shots, drop, side, phone: { width: 390, height, line, marks, labels, shots } }` · `splitFaces(items, limit = 6) → { faces, rows }` · `faceKind({ index, photo? })` · `legMarks(legs) → { from, to }[]` · `readAmount({ marks, tops, bottom, at })` · `readShare({ amount, end })` · 상수 `COVER`(1328 × 778, 바닥 744)·`COVER_PHONE`(390).

React 없이 쓸 때: issueCover의 shots·labels는 px이다. 판(cover.width × cover.height)으로 나눈 비율을 `--x --y --w --h`(폰은 `--px --py --pw --ph`)에 넣고, 구역에 `--drop: drop ÷ width`, 판에 `--plate: 1328 / 778`과 `--tall: phone.height`를 준다. 띠는 스크롤마다 `legMarks → readAmount → readShare`를 구해 `.kit-article-band`의 `--read`(0~1)와 `.kit-article-band-now`의 글자를 바꾼다. 스크립트가 없으면 가는 선과 전체 양이 남는다.

## 클래스와 data 속성
사진 `<picture class="kit-media-pic" data-bleed><source media="(max-width: 600px)" srcset><img alt width height></picture>`. 글 하나 `a.kit-issue-story` > (사진) + `span.kit-issue-copy` > `.kit-issue-name` · `.kit-issue-lead` · `.kit-issue-by` · `.kit-issue-value`. 밑줄 글자 `a.kit-media-more`. 날짜 `.kit-media-date`. 만든 사람 `.kit-media-credits`. 낭독 전용 `.kit-sr`.

홈 — `section.kit-issue[data-layout=profile|contents|read|wall|lead|spread|shares][aria-labelledby]`, 큰 제목 `h1.kit-issue-title`, 앞글 `p.kit-issue-say`
- profile: `.kit-issue-front[data-side=start|end|top]`(제목·앞글·`p.kit-issue-go`) + `.kit-issue-plate[style="--plate --tall"]` > `svg.kit-issue-line[data-for=web|phone][preserveAspectRatio=none]`(path + `path.kit-issue-line-mark`) · `span.kit-issue-line-name[data-for][data-before]` · `a.kit-issue-shot[data-bleed]` > `span.kit-issue-shot-name` + 사진
- contents: `.kit-issue-cover` > 사진 + `.kit-issue-cover-copy` · `ul.kit-issue-trio[data-count]` · `ol.kit-issue-toc[data-count][data-marks=none][style="--rows"]` > li > `a.kit-issue-entry` > `.kit-issue-mark` + `.kit-issue-copy`
- read: `article.kit-issue-read` > `.kit-issue-read-title` · `.kit-issue-read-photo` · `.kit-issue-opening`(p 셋 + 밑줄 글자)
- wall: `.kit-issue-wall-head`(h1 + nav > `ul.kit-issue-picks` > li > `a.kit-issue-pick[aria-current=true]`) · `ul.kit-issue-wall[data-ratio]` > li(mixed는 `--pic: 비율`) > `a.kit-issue-story.kit-issue-item` > 사진 | `span.kit-issue-art` | `span.kit-issue-art.kit-issue-blank` · 묶음 이름 `li.kit-issue-wall-year`
- lead: `section[data-lead=wide|tall]` > `.kit-issue-lead-in` > `a.kit-issue-main[data-over=light|dark]` + `.kit-issue-aside` > ul 둘
- spread: `article.kit-issue-face[data-face=box|side|flip|text][data-tall]` > 사진[data-bleed] + `.kit-issue-face-copy` > `h2.kit-issue-face-title > a` · `.kit-issue-face-say` · `.kit-issue-face-note`
- shares: `h1.kit-sr` + `.kit-issue-shares[style="--shares: minmax(0, 8fr) minmax(0, 6fr) minmax(0, 3fr)"]` > `section.kit-issue-share[data-size=large|middle|small][style="--share: 1"]`(large는 비 0.9 이상, middle은 0.5 초과) > `h2.kit-issue-share-head`(`<b>8분</b> 손만두가 나올 때까지`) + ul > li > `a.kit-issue-story`(사진에 `--pic: 비율`)
- 구역: `section.kit-issue-section[data-line=none][data-side]` > `.kit-issue-section-head`(`h2.kit-issue-section-title` + 밑줄 글자). 날짜 행 `ol.kit-issue-rows[data-marks=none][data-size=large]` > `li.kit-issue-month > p` | li > `a.kit-issue-row` > `.kit-issue-mark` `.kit-issue-name` `.kit-issue-by`. 칸 줄 `ul.kit-issue-strip[style="--count"]` > li > `a.kit-issue-cell`. 지난 호 `ol.kit-issue-backs[data-marks=none][data-photos=none]` > li > `a.kit-issue-back` > `.kit-issue-mark` · 사진 · `.kit-issue-copy`(`.kit-issue-place` …) · `svg.kit-issue-back-line[viewBox="0 0 640 88"]`(`path.kit-issue-back-base` + path). 닫는 장면 `section.kit-issue-coming[data-wide]` > 사진 + div > `h2.kit-issue-coming-title` + p

기사 — `article.kit-article[data-layout][data-kind]`
- `header.kit-article-head[data-head=half|column][data-side][data-top]` > 사진 + `.kit-article-head-copy` > `h1.kit-article-title` · `p.kit-article-say` · `p.kit-media-credits`
- `.kit-article-body` · `figure.kit-media-photo[data-width=text|wide|full|pair][data-tall][data-share=part|most|whole][style="--crop | --crop-phone | --pair | --share"]` · `blockquote.kit-article-quote > p`
- `.kit-article-band`(`svg.kit-article-band-line` > path + `path.kit-article-band-done` | nav > `ol.kit-article-band-legs`, `p.kit-article-band-now`) · `section.kit-article-leg#id` > h2 + `p.kit-article-leg-note` · `.kit-article-beside` > div + `aside[data-bleed]` · `table.kit-article-legs`
- `ol.kit-article-index[style="--count"]` · `section.kit-article-place#id` > `.kit-article-place-head`(`.kit-article-no`, `h2.kit-article-thing-name`) + div(`p.kit-article-fact`) · `.kit-article-gear` > `.kit-article-criteria` + `ol.kit-article-things > li.kit-article-thing#id` · `.kit-article-cook` > `.kit-article-needs`(`dl.kit-article-amounts`, `h3.kit-article-need-group`, `ul.kit-article-need-list`) + `ol.kit-article-steps` > li > 사진 + p > `span.kit-article-step-no` + span
- `h2.kit-article-ask` · `b.kit-article-who` · `nav.kit-article-next[data-photos]` > a > 사진 · `.kit-article-next-mark` · `.kit-article-next-name` · `.kit-issue-by`

## CSS 변수 (`.kit-screen`에)
| 변수 | 기본 |
|---|---|
| `--kit-media-title-font` · `--kit-media-body-font` | 화면 글꼴 |
| `--kit-media-title-weight` · `--kit-media-name-weight` | 홈의 큰 제목 700, 기사와 면의 제목 600 · 목록과 소제목 600. 굵기가 하나뿐인 글꼴이면 **둘 다** 400 |
| `--kit-media-title-track` | 홈 −0.03em, 기사 −0.025em |
| `--kit-issue-title-size` · `-phone` | 40~56 · 34 (IssueLead wide 34~46 · 28, IssueRead 40, IssueWall 24) |
| `--kit-article-title-size` · `-phone` | 38~46(half 40~56) · 30 |
| `--kit-media-body-size` · `-phone` · `--kit-media-body-leading` | 17~18 · 17 · 1.8~1.85 |
| `--kit-media-measure` | 본문 폭 640. path 620, talk 700, plates 680 |
| `--kit-media-date-size` | 14. 날마다 내는 매체는 24 |
| `--kit-media-line-color` · `--kit-media-line-weight` | 강조색 · 1.5px(굵은 구간은 네 배) |
| `--kit-media-rule` | 옅은 선 `--color-line` |
| `--kit-media-radius` · `--kit-media-wall-radius` | `--radius-media`(6) · 0(음반·책은 각지다) |
| `--kit-media-on-photo` | over의 글자색 |
| `--kit-issue-wall-columns` · `--kit-issue-lead-photo` · `--kit-issue-face-ratio` · `--kit-article-head-ratio` | 3/5/6 · 1.72fr(tall 1.05fr) · 1440 / 744 · 720 / 800 |
| `--kit-issue-side` | 53%. IssueSection side의 목록 폭이자 IssueComing wide의 둘째 단. 첫 덩어리의 단 시작에 맞추면 세로선이 하나 줄어든다(8 : 6 : 3이면 `calc(52.941% - 2.35px)`) |
| `--kit-article-next-columns` | `minmax(0, 830fr) minmax(0, 450fr)` |
| `--kit-article-band-top` | 0px. 붙는 머리가 있으면 그 높이 |
| `--kit-site-gutter` · `--kit-site-brand-font` · `-size` · `-weight` | 56(폰 20) · 머리와 바닥글이 함께 바뀐다 |

## 함정
- `ArticleHead head="half" top`은 웹 901~1359에서 로고 옆 날짜를 감춘다 — 머리가 화면의 반쪽에 앉아 날짜와 차림이 붙었다.
- `IssueShares`의 note가 길면 가장 좁은 단에서 두 줄이 된다. 사진의 윗변은 나란하게 남지만(subgrid) 열 글자 안팎이 알맞다.
- 제호의 글꼴 파일이 늦게 오면 폭을 다시 잰다. 글꼴을 바꾸면 폭이 달라지니 1440과 390에서 이름의 좌우 끝이 여백 선에 닿는지 본다. 김처럼 비치는 앞 사진이 글자를 덮으면 두 배로 옅게 한다.
- 화면 끝에 붙는 사진(모서리 0)이 있는 매체에서 `identity.mjs`가 둥근 벌을 주면 한 쪽에 두 모서리가 섞인다. `--kit-media-radius: 0`으로 사진만 각지게 맞춘다. 버튼과 칩은 벌을 따른다.
- 제호를 재료로 쓴 그림으로 세우면 `IssueCover` 대신 `<h1><picture><source media="(max-width: 900px)" srcset="폰용 두 줄"><img src alt="매체 이름"></picture></h1>`로 직접 짠다. 넓은 화면에서도 두 줄로 쌓을 수 있다. `.kit-issue`가 없는 홈은 바깥 여백과 바닥글이 기사와 달라지니 `.kit-screen`에 `--kit-site-gutter: 56px`(폰 20)와 `--kit-site-foot-bg: transparent`를 준다.
- 검사의 `font-size-variety`·`font-weight-variety`·`spacing-off-scale`은 큰 제목과 폭을 따르는 값 때문에 매체 화면에서 자주 뜬다. 본문·차례·안내 글자의 크기가 토큰이면 두어도 된다. error와 `[사용 문제]`는 고친다.
- 화면 전체의 `h2`에 제목 글꼴을 주면 바닥글 제목까지 바뀐다. `.kit-issue`·`.kit-article`이나 자기 구역 안으로 좁힌다.
- 폰의 메뉴 단추는 React 래퍼가 연다. HTML로 옮기면 여닫는 코드를 함께 쓰거나, 차림이 셋 이하면 펼쳐 둔다.
- 한 화면에 첫 덩어리는 하나다. h1이 그 안에 있으므로 따로 넣지 않는다. 둘째 구역은 첫 덩어리와 다른 꼴로 고른다.
- IssueProfile의 at은 series.at과 **같은 단위**다. series.at을 비웠으면 값의 차례(0부터)다. 표지의 숫자, 본문의 숫자, series가 서로 맞아야 한다.
- 제목이 세 줄을 넘거나 앞글이 네 줄이면 표지의 제목 칸(440 × 290)을 넘는다. 제목은 `<br />`로 두 줄, 앞글은 세 줄 안에서.
- shots가 넷부터는 제목이 판 위로 올라가 표지가 길어진다. 첫 화면에 다 보이게 하려면 셋까지. 제목은 앞에 사진이 있으면 왼쪽 위, lead가 맨 앞이면 오른쪽 위에 앉는다.
- 기사 안에서 클래스 없는 `<p>`는 본문 규칙을 받는다. 다른 꼴의 문단에는 클래스를 준다.
- ArticleBand의 legs id와 ArticleLeg의 id가 하나라도 다르면 띠가 움직이지 않는다. 띠는 `<Article>`의 바로 아래에 둔다(다른 상자에 넣으면 그 상자가 끝날 때 떨어진다).
- 홈에서 크게 쓴 사진과 제목을 기사 머리에서 그대로 되풀이하지 않는다.
- 링크 이름이 글자로 붙는 사진(IssueProfile의 shots, picks, IssueWall, IssueLead, IssueStrip, IssueBacks, ArticleIndex, ArticleNext)은 alt를 저절로 비운다. IssueContents의 cover, IssueRead, IssueSpread, IssueComing과 기사 사진의 alt는 직접 쓴다. IssueShares도 저절로 비운다.
- 요청하지 않은 추천 글·댓글·구독 칸을 더하지 않는다.
