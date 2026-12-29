import { useId, type CSSProperties, type ReactNode } from 'react'
import { mastheadFit, mastheadLines, mastheadSizes, textEm } from './fitText'
import { MediaPic, type MediaPhoto, type MediaStory } from './ScreenKitMedia'
import type { SiteLink } from './ScreenKitSite'
import { useFitName } from './useFitName'
import './screen-kit-media-cover.css'

/** 제호가 표지인 홈과, 그 아래 글마다 다른 지면 — 마크업과 접근성 연결, 제호의 폭 맞추기만 한다.
 *  - IssueCover: 매체 이름이 화면 폭을 채우고 사진 속 사람이나 물건이 글자 앞에 선다. 머리(호 이름·차림)가 표지 안에 있어 SiteHeader를 따로 두지 않는다
 *  - IssuePages: 글 네댓 편이 저마다 재료에 맞는 지면(photo·set·quote·figure·list)으로 이어진다
 *  꼴과 까닭, 앞 사진을 만드는 법은 screen-kit-media-cover.css 머리 주석에 있다. */

export type CoverInk = 'light' | 'dark'

type IssueCoverProps = {
  /** 매체의 이름 — 쪽의 h1이다 */
  name: string
  /** 폰에서 제호의 줄 수. 비우면 긴 이름만 두 줄이다. 네 글자 안팎의 짧은 이름은 2가 훨씬 세다. 아랫줄이 앞 사진에 깊이 가리면 1을 준다 */
  phoneLines?: 1 | 2
  /** 호의 이름이나 날짜 — "2027년 1월호" */
  issue: ReactNode
  photo: MediaPhoto
  /** 같은 사진에서 글자 앞에 설 것만 남긴 투명한 그림. photo와 폭·높이가 같아야 겹친다 */
  front?: { src: string; phoneSrc?: string }
  /** 제호와 머리의 글자색 — 사진의 위쪽을 직접 보고 준다 */
  ink?: CoverInk
  /** 아래쪽 글의 글자색. 사진의 위와 아래 밝기가 다르면 따로 준다 */
  footInk?: CoverInk
  /** 사진 아래 끝의 색 — 폰에서 글이 사진 밑으로 이어지는 바탕이다. 사진에서 딴다 */
  ground: string
  links?: SiteLink[]
  linksLabel?: string
  lead: MediaStory
  leadMore?: ReactNode
  /** 나머지 글 — 제목만 쓴다. 같은 쪽의 지면이면 href는 "#id" */
  stories?: MediaStory[]
  storiesLabel?: string
}

export const IssueCover = ({ name, phoneLines, issue, photo, front, ink = 'light', footInk = ink, ground, links = [], linksLabel = '주 메뉴', lead, leadMore, stories = [], storiesLabel = '이번 호의 다른 글' }: IssueCoverProps) => {
  const id = useId()
  const lines = mastheadLines(name, phoneLines)
  const { wide, phone, spread } = mastheadSizes(name, phoneLines)
  const fit = useFitName({ lines, guess: { wide, phone }, fit: mastheadFit(lines), tracking: spread, phoneTracking: 0, root: '.kit-issue', pullName: '--kit-cover-pull' })
  return (
    <section
      className="kit-issue"
      data-layout="cover"
      data-ink={ink}
      data-foot={footInk}
      aria-labelledby={id}
      style={{ '--kit-cover-ground': ground, '--kit-cover-size': `${fit.wide}cqi`, '--kit-cover-size-phone': `${fit.phone}cqi`, '--kit-cover-spread': `${spread}em`, '--kit-cover-pull': fit.pull } as CSSProperties}
    >
      <div className="kit-cover-head">
        <p className="kit-cover-issue">{issue}</p>
        {links.length > 0 && (
          <nav aria-label={linksLabel}>
            <ul className="kit-cover-links">
              {links.map(({ label, href, current, onClick }) => (
                <li key={href}>
                  <a href={href} onClick={onClick} aria-current={current ? 'page' : undefined}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      <h1 ref={fit.nameRef} id={id} className="kit-cover-name">
        {lines.map((line, index) => [index > 0 && /\s/.test(name.trim()) && ' ', <span key={line}>{line}</span>])}
      </h1>
      <MediaPic className="kit-cover-scene" photo={photo} bleed eager />
      {front && (
        <picture className="kit-cover-front" aria-hidden="true">
          {front.phoneSrc && <source media="(max-width: 600px)" srcSet={front.phoneSrc} />}
          <img src={front.src} alt="" width={photo.width} height={photo.height} />
        </picture>
      )}
      <div className="kit-cover-foot">
        <a className="kit-cover-lead" href={lead.href} onClick={lead.onClick}>
          <h2 className="kit-cover-title">{lead.title}</h2>
          {lead.lead && <p className="kit-cover-say">{lead.lead}</p>}
          {leadMore && <span className="kit-media-more">{leadMore}</span>}
        </a>
        {stories.length > 0 && (
          <ul className="kit-cover-lines" aria-label={storiesLabel}>
            {stories.map(({ href, onClick, title }) => (
              <li key={href}>
                <a href={href} onClick={onClick}>
                  {title}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

/* ---------------- 글마다 다른 지면 ---------------- */

type PageBase = {
  /** 표지의 차례가 "#id"로 데려올 자리 */
  id?: string
  href: string
  onClick?: () => void
  title: ReactNode
  /** 만든 사람 — "글 윤해솔" */
  by?: ReactNode
}
type PageSide = { /** 사진이 서는 쪽. 비우면 앞 지면과 번갈아 앉는다 */ side?: 'start' | 'end' }

export type IssuePage = PageBase &
  (
    | ({ kind: 'photo'; photo: MediaPhoto; /** 글의 첫 문단 한둘 — 요약이 아니라 글 그대로 */ body?: ReactNode[] } & PageSide)
    | { kind: 'set'; /** 같은 종류 셋이나 넷 */ items: { photo: MediaPhoto; name: ReactNode; note?: ReactNode }[]; body?: ReactNode[] }
    | ({ kind: 'quote'; photo: MediaPhoto; /** 그 글에 실제로 있는 말 */ quote: ReactNode; who: ReactNode } & PageSide)
    | { kind: 'figure'; /** 글이 세는 값 하나 — "1 : 10" */ value: string; facts: { name: ReactNode; text: ReactNode }[] }
    | ({ kind: 'list'; photo: MediaPhoto; items: ReactNode[]; /** 사진과 이어지는 면의 색 */ ground: string; ink?: CoverInk; /** 사진을 면 전체에 깐다 — 목록이 설 쪽이 비어 있는 사진만 */ over?: boolean } & PageSide)
  )

const paragraphs = (body: ReactNode[] = []) => body.map((line, index) => <p key={index}>{line}</p>)

const PageBody = ({ page, Heading }: { page: IssuePage; Heading: 'h2' | 'h3' }) => {
  const title = (
    <Heading className="kit-page-title">
      <a href={page.href} onClick={page.onClick}>
        {page.title}
      </a>
    </Heading>
  )
  const by = page.by && <p className="kit-page-by">{page.by}</p>
  switch (page.kind) {
    case 'photo':
      return (
        <>
          <MediaPic photo={page.photo} bleed />
          <div className="kit-page-copy">
            {title}
            {paragraphs(page.body)}
            {by}
          </div>
        </>
      )
    case 'set':
      return (
        <>
          <div className="kit-page-copy">
            {title}
            {paragraphs(page.body)}
            {by}
          </div>
          <ul className="kit-page-set">
            {page.items.map(({ photo, name, note }, index) => (
              <li key={index} style={{ '--pic': photo.width && photo.height ? photo.width / photo.height : 1 } as CSSProperties}>
                <MediaPic photo={photo} />
                <b>{name}</b> {note && <span>{note}</span>}
              </li>
            ))}
          </ul>
        </>
      )
    case 'quote':
      return (
        <>
          <MediaPic photo={page.photo} />
          <div className="kit-page-copy">
            {title}
            <blockquote className="kit-page-quote">
              <p>{page.quote}</p>
            </blockquote>
            <p className="kit-page-who">{page.who}</p>
            {by}
          </div>
        </>
      )
    case 'figure':
      return (
        <>
          <p className="kit-page-value" style={{ '--value': textEm({ text: page.value }) } as CSSProperties}>
            {page.value}
          </p>
          <div className="kit-page-copy">
            {title}
            <dl className="kit-page-facts">
              {page.facts.map(({ name, text }, index) => (
                <div key={index}>
                  <dt>{name}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
            {by}
          </div>
        </>
      )
    case 'list':
      return (
        <>
          <MediaPic photo={page.photo} bleed />
          <div className="kit-page-copy">
            {title}
            <ul className="kit-page-list">
              {page.items.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
            {by}
          </div>
        </>
      )
  }
}

/** 사진이 서는 쪽 — 정하지 않은 지면은 바로 앞 사진 지면의 반대쪽에 앉는다 */
const sidesOf = (pages: IssuePage[]) => {
  let last: 'start' | 'end' = 'start'
  return pages.map((page) => {
    if (page.kind === 'set' || page.kind === 'figure') return undefined
    last = page.side ?? (last === 'end' ? 'start' : 'end')
    return last
  })
}

type IssuePagesProps = {
  pages: IssuePage[]
  /** 묶음의 이름 — 매체 이름의 뜻이 호를 둘로 가를 때("불을 켜기 전에" / "물이 끓으면") 묶음마다 하나씩 부른다 */
  title?: ReactNode
  /** 묶음의 바탕. 이름이 가른 두 묶음은 바탕도 다르다 */
  ground?: string
  ink?: CoverInk
}

export const IssuePages = ({ pages, title, ground, ink }: IssuePagesProps) => {
  const id = useId()
  const sides = sidesOf(pages)
  const Part = title ? 'section' : 'div'
  return (
    <Part className="kit-pages" data-ink={ink} aria-labelledby={title ? id : undefined} style={ground ? ({ '--kit-pages-ground': ground } as CSSProperties) : undefined}>
      {title && (
        <h2 className="kit-pages-title" id={id}>
          {title}
        </h2>
      )}
      {pages.map((page, index) => (
        <article
          key={page.href}
          id={page.id}
          className="kit-page"
          data-page={page.kind}
          data-side={sides[index]}
          data-over={page.kind === 'list' && page.over ? '' : undefined}
          data-ink={page.kind === 'list' ? (page.ink ?? 'light') : undefined}
          style={page.kind === 'list' ? ({ '--kit-page-ground': page.ground } as CSSProperties) : undefined}
        >
          <PageBody page={page} Heading={title ? 'h3' : 'h2'} />
        </article>
      ))}
    </Part>
  )
}
