import type { CSSProperties, MouseEvent, ReactNode, Ref } from 'react'
import './screen-kit.css'
import './screen-kit-folio.css'

/* screen-kit 작업실·포트폴리오 웹의 얇은 React 래퍼 — 모양은 screen-kit-folio.css가 정한다 */

type FolioHeadProps = {
  brand: ReactNode
  navLabel: string
  nav: { label: string; href: string; current?: boolean; onClick?: (event: MouseEvent<HTMLAnchorElement>) => void }[]
  mail: string
  homeHref?: string
  onHome?: (event: MouseEvent<HTMLAnchorElement>) => void
}

export const FolioHead = ({ brand, navLabel, nav, mail, homeHref = '/', onHome }: FolioHeadProps) => (
  <header className="kit-folio-head">
    <a className="kit-folio-brand" href={homeHref} onClick={onHome}>
      {brand}
    </a>
    <nav className="kit-folio-nav" aria-label={navLabel}>
      {nav.map(({ label, href, current, onClick }) => (
        <a key={label} href={href} aria-current={current ? 'page' : undefined} onClick={onClick}>
          {label}
        </a>
      ))}
    </nav>
    <a className="kit-folio-mail" href={`mailto:${mail}`}>
      {mail}
    </a>
  </header>
)

export type FolioPicture = { src: string; width: number; height: number; alt: string }

export type FolioItem = {
  id: string
  name: string
  /** 그 일을 세는 법 — 곳과 해, 맡긴 곳, 재료와 크기 */
  note: string
  /** 상세가 있는 작품만. 없으면 눌리지 않는 칸이 된다 */
  href?: string
  picture: FolioPicture
  /** 그림 폭이 나타내는 실제 길이(단위는 벽의 모든 작품이 같다) */
  span: number
}

type FolioWallProps = {
  items: FolioItem[]
  /** 낭독 이름 */
  label: string
  /** 그림마다 물건 둘레에 둔 빈칸(같은 단위) — 물건의 왼쪽 끝을 이름과 맞춘다 */
  pad?: number
  onOpen?: (args: { id: string; event: MouseEvent<HTMLAnchorElement> }) => void
}

const Work = ({ name, note, picture }: Pick<FolioItem, 'name' | 'note' | 'picture'>) => (
  <>
    <img {...picture} />
    <strong>{name}</strong>
    <span>{note}</span>
  </>
)

/** 같은 축척의 벽 — 큰 일은 크게, 작은 일은 작게 선다. 1단위의 화면 폭은 --kit-folio-unit */
export const FolioWall = ({ items, label, pad = 0, onOpen }: FolioWallProps) => (
  <ul className="kit-folio-wall" aria-label={label}>
    {items.map(({ id, name, note, href, picture, span }) => (
      <li key={id} className="kit-folio-item" style={{ '--span': span, '--pad': pad } as CSSProperties}>
        {href ? (
          <a className="kit-folio-link" href={href} onClick={onOpen && ((event) => onOpen({ id, event }))}>
            <Work {...{ name, note, picture }} />
          </a>
        ) : (
          <div className="kit-folio-link">
            <Work {...{ name, note, picture }} />
          </div>
        )}
      </li>
    ))}
  </ul>
)

type FolioWorkProps = {
  title: string
  titleRef?: Ref<HTMLHeadingElement>
  facts: { term: string; value: ReactNode }[]
  /** 까닭과 사정을 적은 글(<p>) */
  children: ReactNode
  /** 첫 장이 전체, 다음이 다가감. 폰에서는 첫 장만 글보다 먼저 온다 */
  shots: (FolioPicture & { caption?: ReactNode })[]
}

export const FolioWork = ({ title, titleRef, facts, children, shots }: FolioWorkProps) => (
  <article className="kit-folio-work">
    <div className="kit-folio-side">
      <h1 ref={titleRef} tabIndex={titleRef ? -1 : undefined}>
        {title}
      </h1>
      <div className="kit-folio-text">
        <dl className="kit-folio-facts">
          {facts.map(({ term, value }) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {children}
      </div>
    </div>
    <div className="kit-folio-shots">
      {shots.map(({ caption, ...picture }) => (
        <figure key={picture.src}>
          <img {...picture} />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      ))}
    </div>
  </article>
)

/** 사진 없이 해·이름·사실만 — 웹은 네 칸, 폰은 해 옆에 쌓인다 */
export const FolioIndex = ({ rows, label }: { rows: { year: string; name: string; facts: string[] }[]; label: string }) => (
  <ul className="kit-folio-index" aria-label={label}>
    {rows.map(({ year, name, facts }) => (
      <li key={`${year}-${name}`}>
        <time dateTime={year}>{year}</time>
        <strong>{name}</strong>
        {facts.map((fact) => (
          <span key={fact}>{fact}</span>
        ))}
      </li>
    ))}
  </ul>
)
