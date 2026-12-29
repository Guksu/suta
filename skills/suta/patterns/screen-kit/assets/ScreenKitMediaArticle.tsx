import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { legMarks, linePath, linePoints, lineScale, readAmount, readShare, type MediaSeries } from './mediaLine'
import { MediaPic, type MediaPhoto, type MediaStory } from './ScreenKitMedia'
import './screen-kit-media-article.css'

/** 매체의 기사 — 글의 종류가 몸을 정한다.
 *  - 어딘가를 지나가는 긴 글은 path(ArticleBand + ArticleLeg + ArticleBeside), 여러 개를 하나씩은 items(ArticlePlace · ArticleGear · ArticleCook),
 *    묻고 답하면 talk(ArticleTalk), 그림이 말하면 plates(사진 폭을 번갈아)
 *  - 머리는 ArticleHead(half | column), 끝은 ArticleNext. 문단과 소제목은 <p>·<h2>를 그대로 쓴다
 *  꼴과 까닭은 screen-kit-media-article.css 머리 주석에 있다. */

type ArticleProps = {
  /** peak는 값이 자라다 꺾이는 글 — 안에 ScreenKitMediaPeak.tsx의 부품을 놓는다 */
  layout: 'path' | 'items' | 'talk' | 'plates' | 'peak'
  kind?: 'place' | 'gear' | 'step'
  children: ReactNode
}

/** 사진이 대부분 어두운 plates는 화면 틀(kit-screen)에 data-theme="dark"를 준다 — 머리와 바닥글까지 한 바탕이 된다 */
export const Article = ({ layout, kind, children }: ArticleProps) => (
  <article className="kit-article" data-layout={layout} data-kind={kind}>
    {children}
  </article>
)

/** 본문·사진·소제목을 순서대로 담는다. 길 글은 ArticleLeg가 이 자리를 맡는다 */
export const ArticleBody = ({ children }: { children: ReactNode }) => <div className="kit-article-body">{children}</div>

type ArticleHeadProps = {
  title: ReactNode
  say?: ReactNode
  /** 역할로 적는다 — "글 윤해솔, 사진 배도겸" */
  credits?: ReactNode
  photo?: MediaPhoto
  /** half는 세로 사진과 제목이 반씩, column은 제목이 본문 열에 */
  head?: 'half' | 'column'
  /** half에서 사진이 서는 쪽 */
  side?: 'start' | 'end'
  /** half에서 사진을 화면 위 끝까지 올린다 — 사진은 오른쪽(end)에 서고, 머리(SiteHeader)가 글 쪽 반에 앉는다. 폰에서는 제목이 먼저다 */
  top?: boolean
}

export const ArticleHead = ({ title, say, credits, photo, head = 'column', side = 'start', top }: ArticleHeadProps) => (
  <header className="kit-article-head" data-head={photo ? head : 'column'} data-side={top ? 'end' : side} data-top={photo && head === 'half' && top ? '' : undefined}>
    {photo && <MediaPic photo={photo} eager />}
    <div className="kit-article-head-copy">
      <h1 className="kit-article-title">{title}</h1>
      {say && <p className="kit-article-say">{say}</p>}
      {credits && <p className="kit-media-credits">{credits}</p>}
    </div>
  </header>
)

/* ---------------- 사진 ---------------- */

type MediaFigureProps = {
  photo: MediaPhoto
  width?: 'text' | 'wide' | 'full'
  /** 자를 비율 — "5 / 7". 없으면 사진 그대로다 */
  ratio?: string
  /** 폰에서만 자를 비율 — 옆으로 긴 전폭 사진(3 : 1)은 390에서 높이 130의 띠가 된다. "4 / 3"쯤으로 자른다 */
  phoneRatio?: string
  /** 크기가 뜻인 사진 — 본문 폭의 얼마를 쓰는지(0.25~1). 남은 자리 아래에 설명이 서고, 설명 안의 <b>는 그 비만큼 크다. width는 text여야 한다 */
  share?: number
  caption?: ReactNode
}

export const MediaFigure = ({ photo, width = 'text', ratio, phoneRatio, share, caption }: MediaFigureProps) => (
  <figure
    className="kit-media-photo"
    data-width={width}
    data-share={share === undefined ? undefined : share >= 1 ? 'whole' : share > 0.5 ? 'most' : 'part'}
    style={ratio || phoneRatio || share !== undefined ? ({ ...(ratio && { '--crop': ratio }), ...(phoneRatio && { '--crop-phone': phoneRatio }), ...(share !== undefined && { '--share': share }) } as CSSProperties) : undefined}
  >
    <MediaPic photo={photo} bleed={width === 'full'} />
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
)

const ratioOf = (photo: MediaPhoto) => (photo.width && photo.height ? photo.width / photo.height : 1)

/** 두 장을 나란히 — 비율이 달라도 높이가 맞게 폭을 비율대로 나눈다. 자르지 않는다. 폰에서는 세로 두 장만 나란히 서고 나머지는 위아래다 */
export const MediaPair = ({ photos, caption }: { photos: [MediaPhoto, MediaPhoto]; caption?: ReactNode }) => (
  <figure
    className="kit-media-photo"
    data-width="pair"
    data-tall={photos.every((photo) => ratioOf(photo) <= 1) ? '' : undefined}
    style={{ '--pair': photos.map((photo) => `minmax(0, ${ratioOf(photo).toFixed(4)}fr)`).join(' ') } as CSSProperties}
  >
    {photos.map((photo) => (
      <MediaPic key={photo.src} photo={photo} />
    ))}
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
)

/** 그 글에 실제로 있는 말만 크게 쓴다. who는 말한 사람 — 앞뒤 글에서 누구의 말인지 보이면 비운다 */
export const ArticleQuote = ({ who, children }: { who?: ReactNode; children: ReactNode }) => (
  <blockquote className="kit-article-quote" data-hang={/^[“‘"「『]/.test(String(Array.isArray(children) ? children[0] : children)) ? '' : undefined}>
    <p>{children}</p>
    {who && <footer>{who}</footer>}
  </blockquote>
)

/* ---------------- 길 글 ---------------- */

export type ArticleLegInfo = {
  id: string
  name: ReactNode
  /** 이 구간의 양 — 거리·시간·계단 가운데 띠가 세는 하나 */
  amount: number
}

type ArticleBandProps = {
  legs: ArticleLegInfo[]
  /** 지나는 동안의 값(높이·온도). at의 단위는 amount와 같다. 없으면 구간 이름이 띠에 선다 */
  series?: MediaSeries
  /** 선이 무엇인지 낭독할 문장 */
  lineLabel?: string
  /** 지금까지의 양을 적는 법 — (amount) => `${amount.toFixed(1)}km` */
  format: (amount: number) => string
  /** 읽는 줄이 화면의 어디인지, 0~1 */
  readingLine?: number
}

/** 위에 붙어 따라오는 띠. 읽는 줄이 구간의 어디인지로 지나온 만큼을 센다.
 * 스크립트가 없으면 가는 선과 전체 양이 그대로 남는다 */
export const ArticleBand = ({ legs, series, lineLabel, format, readingLine = 0.4 }: ArticleBandProps) => {
  const bandRef = useRef<HTMLDivElement>(null)
  const nowRef = useRef<HTMLParagraphElement>(null)
  const marks = legMarks(legs)
  const total = marks.at(-1)?.to ?? 0
  const formatRef = useRef(format)
  useEffect(function keepFormat() {
    formatRef.current = format
  })
  const key = JSON.stringify(legs.map(({ id, amount }) => [id, amount]))

  useEffect(
    function followReading() {
      const band = bandRef.current
      if (!band) return
      const legList = JSON.parse(key) as [string, number][]
      const legSpans = legMarks(legList.map(([, amount]) => ({ amount })))
      const end = legSpans.at(-1)?.to ?? 0
      const sections = legList.map(([id]) => document.getElementById(id)).filter((element) => element !== null)
      if (sections.length !== legList.length || sections.length === 0) return
      const links = [...band.querySelectorAll('a')]
      let frame = 0
      const measure = () => {
        frame = 0
        const boxes = sections.map((section) => section.getBoundingClientRect())
        const amount = readAmount({
          marks: legSpans,
          tops: boxes.map((box) => box.top),
          bottom: boxes[boxes.length - 1].bottom,
          at: window.innerHeight * readingLine,
        })
        band.style.setProperty('--read', String(readShare({ amount, end })))
        if (nowRef.current) nowRef.current.textContent = formatRef.current(amount)
        const now = legSpans.filter((span) => amount >= span.from).length - 1
        links.forEach((link, index) => {
          if (index === now) link.setAttribute('aria-current', 'step')
          else link.removeAttribute('aria-current')
        })
      }
      const ask = () => {
        if (!frame) frame = requestAnimationFrame(measure)
      }
      measure()
      window.addEventListener('scroll', ask, { passive: true })
      window.addEventListener('resize', ask)
      return () => {
        cancelAnimationFrame(frame)
        window.removeEventListener('scroll', ask)
        window.removeEventListener('resize', ask)
      }
    },
    [key, readingLine],
  )

  const path = series && linePath(linePoints({ ...series, scale: { ...lineScale([series]), end: total || lineScale([series]).end }, width: 1000, height: 48 }))
  return (
    <div className="kit-article-band" ref={bandRef}>
      {path ? (
        <svg className="kit-article-band-line" viewBox="0 0 1000 48" preserveAspectRatio="none" role="img" aria-label={lineLabel}>
          <path d={path} />
          <path className="kit-article-band-done" d={path} />
        </svg>
      ) : (
        <nav aria-label={lineLabel ?? '구간'}>
          <ol className="kit-article-band-legs">
            {legs.map((leg) => (
              <li key={leg.id}>
                <a href={`#${leg.id}`}>{leg.name}</a>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <p className="kit-article-band-now" ref={nowRef}>
        {format(total)}
      </p>
    </div>
  )
}

type ArticleLegProps = { id: string; title: ReactNode; /** "0.6km, 18분, 계단 87칸" */ note?: ReactNode; children: ReactNode }

export const ArticleLeg = ({ id, title, note, children }: ArticleLegProps) => (
  <section className="kit-article-leg" id={id}>
    <h2>{title}</h2>
    {note && <p className="kit-article-leg-note">{note}</p>}
    {children}
  </section>
)

/** 문단 옆 여백에 사진이나 곁글을 둔다. 폰에서는 문단 아래로 온다 */
export const ArticleBeside = ({ aside, bleed, children }: { aside: ReactNode; /** 곁 사진이 화면 오른쪽 끝까지 간다 */ bleed?: boolean; children: ReactNode }) => (
  <div className="kit-article-beside">
    <div>{children}</div>
    <aside data-bleed={bleed ? '' : undefined}>{aside}</aside>
  </div>
)

type ArticleLegsProps = { caption: string; head: ReactNode[]; rows: ReactNode[][]; total?: ReactNode[] }

/** 글 끝의 구간 셈 — 띠와 구간 머리의 숫자와 같은 자료에서 뽑는다 */
export const ArticleLegs = ({ caption, head, rows, total }: ArticleLegsProps) => {
  // 숫자가 든 열은 오른쪽에, 글자뿐인 열은 왼쪽에 맞춘다. 수로 넣은 칸은 본문과 같은 쉼표를 붙이고, 첫 칸(해·때)은 그대로 둔다
  const text = (column: number) => (rows.every((row) => typeof row[column] === 'string' && !/\d/.test(row[column] as string)) ? '' : undefined)
  return (
  <table className="kit-article-legs">
    <caption className="kit-sr">{caption}</caption>
    <thead>
      <tr>
        {head.map((cell, index) => (
          <th key={index} scope="col" data-text={text(index)}>
            {cell}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((row, index) => (
        <tr key={index}>
          {row.map((cell, column) =>
            column === 0 ? (
              <th key={column} scope="row">
                {cell}
              </th>
            ) : (
              <td key={column} data-text={text(column)}>{typeof cell === 'number' ? cell.toLocaleString('en-US') : cell}</td>
            ),
          )}
        </tr>
      ))}
    </tbody>
    {total && (
      <tfoot>
        <tr>{total.map((cell, index) => (index === 0 ? <th key={index} scope="row">{cell}</th> : <td key={index}>{cell}</td>))}</tr>
      </tfoot>
    )}
  </table>
  )
}

/* ---------------- 여러 개를 하나씩 ---------------- */

export type ArticleThing = {
  id: string
  name: ReactNode
  photo?: MediaPhoto
  /** 사진 대신 자료에서 그린 그림(gear) */
  art?: ReactNode
  /** 주소·무게처럼 확인되는 사실 한 줄 */
  fact?: ReactNode
  /** 글 — 문단 하나나 여럿 */
  text: ReactNode
}

/** 다섯까지는 한 줄, 여섯은 셋씩 두 줄. 그보다 많으면 넷씩이다 */
const indexColumns = (count: number) => (count <= 5 ? count : count % 3 === 0 && count <= 9 ? 3 : 4)

/** 사진 색인 — 넷을 넘을 때 맨 위에. 누르면 그 자리로 간다 */
export const ArticleIndex = ({ things }: { things: ArticleThing[] }) => (
  <ol className="kit-article-index" style={{ '--count': indexColumns(things.length) } as CSSProperties}>
    {things.map((thing) => (
      <li key={thing.id}>
        <a href={`#${thing.id}`}>
          {thing.photo && <MediaPic photo={{ ...thing.photo, alt: '' }} />}
          {thing.name}
        </a>
      </li>
    ))}
  </ol>
)

const paragraphs = (text: ReactNode) => (typeof text === 'string' ? <p>{text}</p> : text)

/** 장소 하나 — 왼쪽에 이름, 오른쪽에 사진과 글. 순서가 있는 글에만 no를 준다 */
export const ArticlePlace = ({ thing, no }: { thing: ArticleThing; no?: number }) => (
  <section className="kit-article-place" id={thing.id}>
    <div className="kit-article-place-head">
      {no !== undefined && <span className="kit-article-no">{no}</span>} <h2 className="kit-article-thing-name">{thing.name}</h2>
    </div>
    <div>
      {thing.photo && <MediaPic photo={thing.photo} />}
      {paragraphs(thing.text)}
      {thing.fact && <p className="kit-article-fact">{thing.fact}</p>}
    </div>
  </section>
)

type ArticleGearProps = {
  /** 무엇을 보고 골랐는지 — 넓은 화면에서 따라온다 */
  title: ReactNode
  criteria: ReactNode
  points?: ReactNode[]
  things: ArticleThing[]
}

export const ArticleGear = ({ title, criteria, points, things }: ArticleGearProps) => (
  <div className="kit-article-gear">
    <div className="kit-article-criteria">
      <h2>{title}</h2>
      {paragraphs(criteria)}
      {points && (
        <ul>
          {points.map((point, index) => (
            <li key={index}>{point}</li>
          ))}
        </ul>
      )}
    </div>
    <ol className="kit-article-things">
      {things.map((thing) => (
        <li key={thing.id} id={thing.id} className="kit-article-thing">
          {thing.photo ? (
            <MediaPic photo={thing.photo} />
          ) : (
            thing.art && (
              <span className="kit-issue-art" aria-hidden="true">
                {thing.art}
              </span>
            )
          )}
          <div>
            <h3 className="kit-article-thing-name">{thing.name}</h3>
            {paragraphs(thing.text)}
            {thing.fact && <p className="kit-article-fact">{thing.fact}</p>}
          </div>
        </li>
      ))}
    </ol>
  </div>
)

type ArticleCookProps = {
  /** 인분·준비·조리 — 셋까지 */
  amounts: { label: string; value: ReactNode }[]
  needsTitle?: string
  /** 재료. 이름이 있는 묶음(국물·반죽)이 여럿이면 group을 준다 */
  needs: { group?: string; items: { name: ReactNode; amount: ReactNode }[] }[]
  /** 단계 — 글 안의 시간은 <b>로 */
  steps: { text: ReactNode; photo?: MediaPhoto }[]
}

export const ArticleCook = ({ amounts, needsTitle = '재료', needs, steps }: ArticleCookProps) => (
  <div className="kit-article-cook">
    <div className="kit-article-needs">
      <dl className="kit-article-amounts">
        {amounts.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h2>{needsTitle}</h2>
      {needs.map(({ group, items }, index) => (
        <Fragment key={index}>
          {group && <h3 className="kit-article-need-group">{group}</h3>}
          <ul className="kit-article-need-list">
            {items.map((item, at) => (
              <li key={at}>
                <span>{item.name}</span> <span>{item.amount}</span>
              </li>
            ))}
          </ul>
        </Fragment>
      ))}
    </div>
    <ol className="kit-article-steps">
      {steps.map((step, index) => (
        <li key={index}>
          {step.photo && <MediaPic photo={step.photo} />}
          <p>
            <span className="kit-article-step-no" aria-hidden="true">
              {index + 1}
            </span>
            <span>{step.text}</span>
          </p>
        </li>
      ))}
    </ol>
  </div>
)

/* ---------------- 문답 ---------------- */

export type TalkTurn = {
  ask: ReactNode
  /** 말한 사람 — 첫 답과, 둘이 이어 말할 때만 */
  who?: string
  answer: ReactNode[]
  /** 이 답 뒤의 사진(MediaFigure·MediaPair). 질문 서너 개마다 */
  after?: ReactNode
}

/** ArticleBody 안에 둔다 */
export const ArticleTalk = ({ turns }: { turns: TalkTurn[] }) => (
  <>
    {turns.map((turn, index) => (
      <Fragment key={index}>
        <h2 className="kit-article-ask">{turn.ask}</h2>
        {turn.answer.map((text, at) => (
          <p key={at}>
            {at === 0 && turn.who && <b className="kit-article-who">{turn.who}</b>}
            {text}
          </p>
        ))}
        {turn.after}
      </Fragment>
    ))}
  </>
)

/* ---------------- 끝 ---------------- */

/** 앞뒤 글 하나. mark를 주면 "앞 글" 대신 그 말이 선다 — "지난달 버들내" */
export type NextStory = Pick<MediaStory, 'href' | 'title' | 'onClick' | 'mark' | 'photo' | 'note'>

type ArticleNextProps = { before?: NextStory; after?: NextStory; /** 화면에 보이는 묶음 이름 — "12월호의 다른 글" */ title?: ReactNode; label?: string; beforeLabel?: string; afterLabel?: string }

/** 같은 묶음의 앞뒤 글. 사진 없이는 두 행, 두 편 다 사진이 있으면 폭이 다른 두 칸이다. 요청하지 않은 추천 카드 줄을 만들지 않는다 */
export const ArticleNext = ({ before, after, title, label = '앞뒤 글', beforeLabel = '앞 글', afterLabel = '다음 글' }: ArticleNextProps) => {
  const stories = [before && { mark: beforeLabel, ...before }, after && { mark: afterLabel, ...after }].filter((story) => story !== undefined)
  const photos = stories.every((story) => story.photo)
  return (
    <nav className="kit-article-next" aria-label={label} data-photos={photos ? '' : undefined}>
      {title && <h2 className="kit-article-next-title">{title}</h2>}
      {stories.map((story) => (
        <a key={story.href} href={story.href} onClick={story.onClick}>
          {photos && story.photo && <MediaPic photo={{ ...story.photo, alt: '' }} />}
          <span className="kit-article-next-mark">{story.mark}</span> <span className="kit-article-next-name">{story.title}</span>{' '}
          {photos && story.note && <span className="kit-issue-by">{story.note}</span>}
        </a>
      ))}
    </nav>
  )
}
