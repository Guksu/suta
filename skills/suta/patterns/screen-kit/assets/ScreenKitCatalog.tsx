import { Fragment, useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { chosenWords, facetCounts, type Chosen, type FacetGroup, type Faceted } from './catalogBuy'
import { captionLines, lineupPhone, lineupUnit, rowStarts, rulerStep, rulerTicks, wallUnit, type Sized } from './catalogScale'
import type { SiteLink, SitePhoto } from './ScreenKitSite'
import './screen-kit.css'
import './screen-kit-site.css'
import './screen-kit-catalog.css'
import './screen-kit-catalog-scale.css'

/** 상품이 많은 가게의 목록 — 사는 사람이 무엇을 견주는지로 꼴 하나를 고른다.
 *  크기 ScaleWall · 크기 조금 Lineup · 무늬 Swatchboard · 색 WareGrid + WareChips · 규격 SpecFamily · 조건 FacetPanel + WareGrid · 갈래 Shelf
 *  모두 Catalog 안에 둔다. 상세는 ScreenKitCatalogBuy.tsx, 셈은 catalogScale.ts·catalogBuy.ts, 모양과 까닭은 screen-kit-catalog.css 머리 주석에 있다.
 *  이 파일은 마크업과 접근성 연결만 한다. 문구는 모두 prop이고 기본은 한국어다. */

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

export type CatalogStyle = CSSProperties & Partial<Record<`--${string}`, string | number>>
export type CatalogLayout = 'scale' | 'lineup' | 'swatchboard' | 'swatches' | 'specs' | 'facets' | 'shelves'

const Line = ({ d, size = 16 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={d} />
  </svg>
)
const DOWN = 'm6 9 6 6 6-6'
const LENS = 'm21 21-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z'
const CLOSE = 'M18 6 6 18M6 6l12 12'

/* ================ 쪽 위 ================ */

type CatalogProps = {
  layout: CatalogLayout
  /** scale에서만 — 바닥에 선 물건(floor)과 천장에 매단 물건(top) */
  align?: 'floor' | 'top'
  /** 화면 틀 안에 목록이 둘이면 이름을 준다 */
  label?: string
  children: ReactNode
  className?: string
  style?: CatalogStyle
}

export const Catalog = ({ layout, align, label, children, className, style }: CatalogProps) => (
  <section className={cx('kit-catalog', className)} data-layout={layout} data-align={align} aria-label={label} style={style}>
    {children}
  </section>
)

type CatalogHeadProps = {
  /** 갈래 길 — 지금 쪽은 넣지 않는다. 바로 아래 제목이 지금 쪽이다 */
  path?: SiteLink[]
  pathLabel?: string
  title?: ReactNode
  lead?: ReactNode
}

export const CatalogHead = ({ path = [], pathLabel = '갈래 길', title, lead }: CatalogHeadProps) => (
  <header className="kit-catalog-head">
    {path.length > 0 && (
      <nav className="kit-catalog-path" aria-label={pathLabel}>
        <ol>
          {path.map((link, index) => (
            <li key={index}>
              <a href={link.href} onClick={link.onClick}>
                {link.label}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    )}
    {title && <h1 className="kit-catalog-title">{title}</h1>}
    {lead && <p className="kit-catalog-lead">{lead}</p>}
  </header>
)

export type CatalogKind = {
  label: ReactNode
  href: string
  current?: boolean
  onClick?: () => void
  /** 그 갈래의 개수 — 더하면 전체와 맞아야 한다 */
  count?: ReactNode
  /** photos — 갈래 사진. 이름이 옆에 있으므로 alt는 비운다 */
  photo?: SitePhoto
  /** bands — 그 물건의 말("창에서 1m"·"식탁 위") */
  say?: ReactNode
  /** bands — 바탕의 짙기 0~100. 갈래의 뜻(어둡기·두께)에 묶는다. 48~62는 어느 글자색도 또렷하지 않으니 쓰지 않는다 */
  tone?: number
}

type CatalogKindsProps = {
  kinds: CatalogKind[]
  look?: 'words' | 'titles' | 'photos' | 'bands'
  label?: string
}

/** 이 짙기부터 글자가 흰색이다 */
const DARK_FROM = 55

/** 갈래 띠 — titles는 지금 갈래의 이름이 쪽 제목(h1)을 겸한다. 그때는 CatalogHead에 title을 주지 않는다 */
export const CatalogKinds = ({ kinds, look = 'words', label = '갈래' }: CatalogKindsProps) => {
  const link = (kind: CatalogKind) => (
    <a href={kind.href} aria-current={kind.current ? 'page' : undefined} onClick={kind.onClick}>
      {look === 'photos' && <span>{kind.photo && <img src={kind.photo.src} alt="" loading="lazy" style={{ objectPosition: kind.photo.position }} />}</span>}
      {look === 'bands' ? (
        <>
          {kind.say && <p>{kind.say}</p>}
          <b>{kind.label}</b>
        </>
      ) : (
        <span>{kind.label}</span>
      )}
      {kind.count !== undefined && <> <small>{kind.count}</small></>}
    </a>
  )
  return (
    <nav className="kit-catalog-kinds" data-look={look} aria-label={label}>
      <ul>
        {kinds.map((kind, index) => (
          <li key={index} data-dark={look === 'bands' && !kind.current && (kind.tone ?? 0) >= DARK_FROM ? '' : undefined} style={kind.tone === undefined ? undefined : ({ '--tone': kind.tone } as CSSProperties)}>
            {look === 'titles' && kind.current ? <h1>{link(kind)}</h1> : link(kind)}
          </li>
        ))}
      </ul>
    </nav>
  )
}

type CatalogBarProps = {
  /** "펜던트 14개" — 걸러지면 남은 수. 낭독 영역이라 바뀔 때마다 읽힌다 */
  count: ReactNode
  /** 셋째 자리가 무엇인지 한 줄 — "치수는 갓의 지름과 높이예요" */
  legend?: ReactNode
  /** 글자 거르개·고른 조건·정렬 */
  children?: ReactNode
}

export const CatalogBar = ({ count, legend, children }: CatalogBarProps) => (
  <div className="kit-catalog-bar">
    <p className="kit-catalog-count" role="status">
      {count}
    </p>
    {legend && <p className="kit-catalog-legend">{legend}</p>}
    {children}
  </div>
)

type CatalogSortProps = {
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  label?: string
}

/** 정렬 — 그 물건의 축을 첫 값으로("작은 것부터"·"가는 것부터"). 기기의 고르기 창을 그대로 쓴다 */
export const CatalogSort = ({ options, value, onChange, label = '정렬' }: CatalogSortProps) => (
  <label className="kit-catalog-sort">
    <span className="kit-sr">{label}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
    <Line d={DOWN} />
  </label>
)

type CatalogPickProps = {
  options: { value: string; label: ReactNode; count?: ReactNode }[]
  value: string
  onChange: (value: string) => void
  /** 무엇으로 거르는지 — "물 주는 날" */
  label: string
}

/** 글자 거르개 — 조건 하나. 다섯 가지를 넘게 거르면 FacetPanel을 쓴다 */
export const CatalogPick = ({ options, value, onChange, label }: CatalogPickProps) => (
  <div className="kit-catalog-pick" role="group" aria-label={label}>
    {options.map((option) => (
      <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
        {option.label}
        {option.count !== undefined && <> <small>{option.count}</small></>}
      </button>
    ))}
  </div>
)

type CatalogSearchProps = {
  placeholder: string
  label?: string
  /** 폰의 자리 — 머리 바로 아래 한 줄. 넓은 화면에서는 숨는다. 넓은 화면의 것은 SiteHeader의 tools·end에 넣고 폰에서 숨는다 */
  row?: boolean
  look?: 'fill' | 'line'
  name?: string
  action?: string
  onSearch?: (words: string) => void
}

export const CatalogSearch = ({ placeholder, label = '상품 찾기', row, look = 'fill', name = 'q', action, onSearch }: CatalogSearchProps) => {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    if (!onSearch) return
    event.preventDefault()
    onSearch(String(new FormData(event.currentTarget).get(name) ?? ''))
  }
  return (
    <form className="kit-catalog-search" role="search" aria-label={label} data-row={row ? '' : undefined} data-look={look === 'line' ? 'line' : undefined} action={action} onSubmit={submit}>
      <Line d={LENS} size={18} />
      <input type="search" name={name} aria-label={label} placeholder={placeholder} enterKeyHint="search" />
    </form>
  )
}

/* ================ 상품 칸 ================ */

export type WareItem = {
  id: string
  name: string
  href: string
  onClick?: () => void
  /** 받은 사진이 없으면 비운다 — 회색 칸 + 선 아이콘이 선다 */
  photo?: SitePhoto
  /** 올리면 바뀌는 쓰는 사진 */
  hover?: SitePhoto
  /** cover는 칸에 채운다. inside는 배경을 딴 사진이나 비율이 섞인 사진을 자르지 않고 앉힌다 */
  fit?: 'cover' | 'inside'
  /** 셋째 자리 — 규격·용량·쓰는 값 가운데 갈래마다 정한 하나. 모든 칸에 있거나 모든 칸에 없다 */
  fact?: ReactNode
  /** 형식을 맞춘 값 — "39,000원" */
  price: ReactNode
  originalPrice?: ReactNode
  /** "25%" — salePercent로 셈한다 */
  discount?: ReactNode
  /** 품절이면 언제 들어오는지 — "품절, 3월 17일에 들어와요" */
  soldOut?: ReactNode
  /** 값 아래 한 줄 — 새로 들어온 날처럼 서둘러야 할 사실 */
  note?: ReactNode
}

const Price = ({ item }: { item: Pick<WareItem, 'price' | 'originalPrice' | 'discount'> }) => (
  <p className="kit-ware-price">
    {item.discount && (
      <>
        <em>{item.discount}</em>{' '}
      </>
    )}
    <span>{item.price}</span>
    {item.originalPrice && (
      <>
        {' '}
        <s>{item.originalPrice}</s>
      </>
    )}
  </p>
)

/** 이름 · 셋째 자리 · 값 · 품절 — 어느 꼴에서나 같은 차례다 */
const WareWords = ({ item, heading: Heading = 'h2' }: { item: WareItem; heading?: 'h2' | 'h3' }) => (
  <>
    <Heading className="kit-ware-title">
      <a className="kit-ware-name" href={item.href} onClick={item.onClick}>
        {item.name}
      </a>
    </Heading>
    {item.fact && <p className="kit-ware-fact">{item.fact}</p>}
    <Price item={item} />
    {(item.soldOut || item.note) && <p className="kit-ware-note">{item.soldOut ?? item.note}</p>}
  </>
)

type WareProps = {
  item: WareItem
  /** 사진 바로 아래의 견본(WareChips) */
  chips?: ReactNode
  /** 사진이 없을 때 가운데에 설 선 아이콘 */
  blankIcon?: ReactNode
  /** 두 칸 자리 — 넓은 화면만 */
  wide?: boolean
  /** 갈래 선반처럼 위에 h2가 있으면 h3 */
  heading?: 'h2' | 'h3'
  /** 목록의 첫 줄이면 바로 부른다 */
  eager?: boolean
}

export const Ware = ({ item, chips, blankIcon, wide, heading, eager }: WareProps) => (
  <li className="kit-ware" data-soldout={item.soldOut ? '' : undefined} data-wide={wide ? '' : undefined}>
    <div className="kit-ware-photo" data-fit={item.fit === 'inside' ? 'inside' : undefined} data-blank={item.photo ? undefined : ''}>
      {item.photo ? (
        <img src={item.photo.src} alt={item.photo.alt} width={item.photo.width} height={item.photo.height} loading={eager ? 'eager' : 'lazy'} style={{ objectPosition: item.photo.position }} />
      ) : (
        blankIcon
      )}
      {item.photo && item.hover && <img src={item.hover.src} alt="" loading="lazy" />}
    </div>
    {chips}
    <div className="kit-ware-text">
      <WareWords item={item} heading={heading} />
    </div>
  </li>
)

export const WareGrid = ({ children, style, label }: { children: ReactNode; style?: CatalogStyle; label?: string }) => (
  <ul className="kit-ware-grid" aria-label={label} style={style}>
    {children}
  </ul>
)

/** 쓰는 장면 — 열두 칸마다 한 번. 사진 속 물건이 옆 칸에 있는 상품이고, 글자는 그 상품의 이름이다 */
export const CatalogScene = ({ photo, link, board, span }: { photo: SitePhoto; link?: SiteLink; /** 칸선 표본판 안이면 */ board?: boolean; span?: number }) => (
  <li className={board ? 'kit-swatchboard-scene' : 'kit-catalog-scene'} style={span ? ({ '--kit-scene-span': span } as CSSProperties) : undefined}>
    <img src={photo.src} alt={photo.alt} loading="lazy" style={{ objectPosition: photo.position }} />
    {link && (
      <a href={link.href} onClick={link.onClick}>
        {link.label}
      </a>
    )}
  </li>
)

/* ================ 색 ================ */

export type WareColor = {
  id: string
  /** 색 이름 — 낭독과 셋째 자리에 쓴다 */
  label: string
  /** CSS 색이나 url(…) — 천·가죽은 사진 견본 */
  fill: string
}

type WareChipsProps = {
  colors: WareColor[]
  value: string
  onChange: (id: string) => void
  /** strip 띠(화장품·실) · square(천·가죽) · dot(마감·플라스틱) */
  look?: 'strip' | 'square' | 'dot'
  /** "로즈밤 틴트 색" */
  label: string
  /** 여기까지만 보이고 나머지는 "+4" */
  most?: number
  moreLabel?: (left: number) => ReactNode
}

/** 견본 줄 — 고르면 사진과 색 이름이 바뀐다. 색이 하나뿐인 칸도 colors 하나로 자리를 지킨다 */
export const WareChips = ({ colors, value, onChange, look = 'strip', label, most = 8, moreLabel = (left) => `+${left}` }: WareChipsProps) => {
  const name = useId()
  const shown = colors.slice(0, most)
  return (
    <fieldset className="kit-ware-chips" data-look={look}>
      <legend className="kit-sr">{label}</legend>
      {shown.map((color) => (
        <label key={color.id} className="kit-ware-chip" title={color.label}>
          <input type="radio" name={name} value={color.id} aria-label={color.label} checked={color.id === value} onChange={() => onChange(color.id)} />
          {/* 색을 변수로 넘기지 않는다 — 변수 속 url(…)은 CSS 파일의 자리에서 풀려 사진을 못 찾는다 */}
          <i aria-hidden="true" style={{ background: `${color.fill} center / cover` }} />
        </label>
      ))}
      {colors.length > shown.length && <span className="kit-ware-more">{moreLabel(colors.length - shown.length)}</span>}
    </fieldset>
  )
}

/* ================ 크기 — 한 눈금의 벽 ================ */

export type ScaleItem = WareItem & {
  /** 실제 치수. 단위는 목록 안에서 하나다 */
  width: number
  height: number
  /** 물건 끝에 붙는 숫자 — 고르는 축. 비우면 height(바닥에 선 것)나 width(매단 것) */
  size?: ReactNode
  /** 바닥에 닿는 폭과 그 가운데 — 사진 폭의 비율 0~1. 갓이 넓고 받침이 좁은 등처럼 끝과 바닥의 폭이 다를 때 */
  base?: { width: number; center?: number }
  /** 가장 높은 곳(매단 것은 줄이 닿는 곳)의 가로 자리 0~1 */
  tip?: number
  /** 배율을 알려 주려고 앞 구역에서 빌려 온 물건 — 옅은 그림자로 선다. 링크와 값이 없다 */
  ghost?: boolean
}

type ScaleWallProps = {
  items: ScaleItem[]
  align?: 'floor' | 'top'
  /** "cm"·"mm" */
  unitLabel?: string
  /** 배율을 직접 줄 때(목록이 둘로 나뉘어도 한 배율이어야 한다). 비우면 치수에서 셈한다 */
  unit?: number
  phoneUnit?: number
  /** 가장 큰 물건의 높이(px) — 넓은 화면·폰 */
  block?: number
  phoneBlock?: number
  /** 몇 배로 키운 구역인가 — 키웠으면 바로 위 제목에 적는다(ScaleZoom) */
  zoom?: number
  /** 바로 위에 구역 제목(h2)이 있으면 h3 */
  heading?: 'h2' | 'h3'
  label?: string
  style?: CatalogStyle
}

const share = (value: number) => `${Math.round(value * 1000) / 10}%`

/** 폰에서 한 줄에 드는 폭(여백 20씩 뺀 350)과 칸의 최소 폭 */
const PHONE = { inline: 350, min: 150, gap: 16, perRow: 2 }

export const ScaleWall = ({ items, align = 'floor', unitLabel = 'cm', unit, phoneUnit, block = align === 'top' ? 260 : 456, phoneBlock = align === 'top' ? 130 : 264, zoom = 1, heading, label, style }: ScaleWallProps) => {
  const listRef = useRef<HTMLOListElement>(null)
  // 서버와 첫 그림에서는 첫 칸만 — 줄이 어떻게 나뉘는지는 그려진 뒤에야 안다
  const [starts, setStarts] = useState<boolean[]>([true])
  const sized: Sized[] = items.filter((item) => !item.ghost)
  const wide = (unit ?? wallUnit({ items: sized, inline: 1360, block })) * zoom
  const phone = (phoneUnit ?? wallUnit({ items: sized, block: phoneBlock, ...PHONE })) * zoom
  const step = rulerStep({ unit: wide })
  const phoneStep = rulerStep({ unit: phone, least: 40 })
  const tallest = Math.max(0, ...items.map((item) => item.height))
  const ticks = [...new Set([...rulerTicks({ height: tallest, step }), ...rulerTicks({ height: tallest, step: phoneStep })])]

  useEffect(
    function 줄의첫칸찾기() {
      const list = listRef.current
      if (!list) return
      const read = () => setStarts(rowStarts([...list.children].map((child) => (child as HTMLElement).offsetTop)))
      read()
      if (typeof ResizeObserver === 'undefined') return
      const watch = new ResizeObserver(read)
      watch.observe(list)
      return () => watch.disconnect()
    },
    [items.length],
  )

  return (
    <ol
      ref={listRef}
      className="kit-scale"
      data-align={align}
      aria-label={label}
      style={
        {
          '--kit-scale-unit': wide,
          '--kit-scale-unit-phone': phone,
          '--kit-scale-step': step,
          '--kit-scale-step-phone': phoneStep,
          '--kit-catalog-name-lines': captionLines({ items, unit: wide }),
          '--kit-catalog-name-lines-phone': captionLines({ items, unit: phone, min: 150 }),
          ...style,
        } as CSSProperties
      }
    >
      {items.map((item, index) => (
        <li
          key={item.id}
          className="kit-scale-item"
          data-start={starts[index] ? '' : undefined}
          data-soldout={item.soldOut ? '' : undefined}
          data-ghost={item.ghost ? '' : undefined}
          aria-hidden={item.ghost ? true : undefined}
          style={
            {
              '--w': item.width,
              '--h': item.height,
              ...(item.base && { '--base': share(item.base.width), '--base-x': share(item.base.center ?? 0.5) }),
              ...(item.tip !== undefined && { '--tip': share(item.tip) }),
            } as CSSProperties
          }
        >
          {starts[index] && (
            <div className="kit-scale-ruler" aria-hidden="true">
              {ticks.map((at) => (
                <span key={at} className="kit-scale-tick" data-only={at % phoneStep !== 0 ? 'wide' : at % step !== 0 ? 'phone' : undefined} style={{ '--at': at } as CSSProperties}>
                  {at}
                </span>
              ))}
            </div>
          )}
          <div className="kit-scale-wall">
            <div className="kit-scale-thing" data-blank={item.photo ? undefined : ''}>
              {item.photo && <img src={item.photo.src} alt={item.photo.alt} width={item.photo.width} height={item.photo.height} loading={index < 6 ? 'eager' : 'lazy'} />}
              <p className="kit-scale-size">
                {item.size ?? (align === 'top' ? item.width : item.height)}
                <small>{unitLabel}</small>
              </p>
            </div>
          </div>
          <div className="kit-scale-text">{item.ghost ? <p>{item.name}</p> : <WareWords item={item} heading={heading} />}</div>
        </li>
      ))}
    </ol>
  )
}

/** 벽 안의 작은 제목. 작은 것만 모아 키운 구역이면 몇 배인지 note에 적는다(배율은 splitSmall이 낸다). 상세 아래의 "같은 식탁에 걸리는 다른 갓"처럼 쪽 제목이 따로 있을 때도 쓴다 */
export const ScaleZoom = ({ title, note }: { title: ReactNode; note?: ReactNode }) => (
  <div className="kit-scale-zoom">
    <h2>{title}</h2>
    {note && <p>{note}</p>}
  </div>
)

/* ================ 크기 조금 — 같은 축척으로 세운 진열 ================ */

export type LineupItem = WareItem & {
  width: number
  height: number
  /** 사진이 없을 때 치수만 한 면에 앉힐 글 — 비우면 이름. 책이면 제목과 지은이 */
  blank?: ReactNode
  /** 두 칸 자리의 주인공 — 넓은 화면만. 옆에 한 문단이 붙는다 */
  more?: ReactNode
}

type LineupProps = {
  items: LineupItem[]
  columns?: number
  /** 가장 큰 물건의 높이(px) — 넓은 화면·폰. 줄마다의 높이는 그 줄에서 가장 큰 물건이 정한다 */
  block?: number
  phoneBlock?: number
  /** 바로 위에 구역 제목(h2)이 있으면 h3 */
  heading?: 'h2' | 'h3'
  label?: string
  style?: CatalogStyle
}

export const Lineup = ({ items, columns = 4, block = 400, phoneBlock = 264, heading, label, style }: LineupProps) => {
  const cell = (1360 - 24 * (columns - 1)) / columns
  const { unit } = lineupUnit({ items, cell, block })
  const { unit: phone, broad } = lineupPhone({ items, cell: 169, gap: 12, block: phoneBlock })
  return (
    <ol
      className="kit-lineup"
      aria-label={label}
      style={{ '--kit-lineup-unit': unit, '--kit-lineup-unit-phone': phone, '--kit-lineup-columns': columns, ...style } as CSSProperties}
    >
      {items.map((item, index) => (
        <li key={item.id} className="kit-lineup-item" data-wide={item.more ? '' : undefined} data-broad={broad.includes(item.id) ? '' : undefined} data-soldout={item.soldOut ? '' : undefined} style={{ '--w': item.width, '--h': item.height } as CSSProperties}>
          <div className="kit-lineup-stage">
            <div className="kit-lineup-thing" data-blank={item.photo ? undefined : ''} aria-hidden={item.photo ? undefined : true}>
              {item.photo ? <img src={item.photo.src} alt={item.photo.alt} width={item.photo.width} height={item.photo.height} loading={index < columns ? 'eager' : 'lazy'} /> : (item.blank ?? item.name)}
            </div>
            {item.more && <div className="kit-lineup-more">{item.more}</div>}
          </div>
          <div className="kit-lineup-text">
            <WareWords item={item} heading={heading} />
          </div>
        </li>
      ))}
    </ol>
  )
}

/* ================ 무늬 — 칸선 표본판 ================ */

type SwatchboardProps = {
  /** 제목 칸 — CatalogHead·CatalogKinds·CatalogBar를 넣는다. 넓은 화면에서 칸 둘을 차지한다 */
  title: ReactNode
  /** cover는 무늬가 칸을 채우고, inside는 물건(타일·손잡이)이 칸 안에 앉는다 */
  media?: 'cover' | 'inside'
  /** Ware와 CatalogScene(board) */
  children: ReactNode
  style?: CatalogStyle
}

export const Swatchboard = ({ title, media = 'cover', children, style }: SwatchboardProps) => (
  <ul className="kit-swatchboard" data-media={media === 'inside' ? 'inside' : undefined} style={style}>
    <li className="kit-swatchboard-title">{title}</li>
    {children}
  </ul>
)

/* ================ 규격 — 규격이 이름인 목록 ================ */

export type SpecRow = {
  id: string
  /** 규격이 곧 이름 — "M4 × 20" */
  spec: ReactNode
  href?: string
  onClick?: () => void
  /** columns와 같은 차례 */
  facts: ReactNode[]
  /** 폰의 둘째 줄 — 열 이름이 없는 자리라 홀로 읽히게 적는다("합판 9mm, 100개, 한 개 24원"). 비우면 facts를 쉼표로 잇는다 */
  line?: ReactNode
  price: ReactNode
  soldOut?: ReactNode
  /** 담은 수 — 있으면 버튼이 "2 담음"으로 바뀐다 */
  added?: number
}

type SpecFamilyProps = {
  name: string
  about?: ReactNode
  photo?: SitePhoto
  /** 규격 열의 이름, 가운데 열들, 값 열 — 모두 여섯까지 */
  columns: { spec: string; facts: string[]; price: string }
  rows: SpecRow[]
  onAdd?: (row: SpecRow) => void
  /** 더 있는 규격 — "나머지 18가지 보기" */
  more?: SiteLink
  labels?: { add: string; added: (count: number) => string; act: string }
}

const SPEC_LABELS = { add: '담기', added: (count: number) => `${count} 담음`, act: '장바구니' }

export const SpecFamily = ({ name, about, photo, columns, rows, onAdd, more, labels = SPEC_LABELS }: SpecFamilyProps) => {
  const id = useId()
  return (
    <section className="kit-spec-family" aria-labelledby={id}>
      <div className="kit-spec-about">
        {photo && (
          <div className="kit-spec-photo">
            <img src={photo.src} alt={photo.alt} loading="lazy" style={{ objectPosition: photo.position }} />
          </div>
        )}
        <h2 id={id}>{name}</h2>
        {about && <p>{about}</p>}
      </div>
      <table className="kit-spec-table" aria-labelledby={id}>
        <thead>
          <tr>
            <th scope="col">{columns.spec}</th>
            {columns.facts.map((fact) => (
              <th key={fact} scope="col">
                {fact}
              </th>
            ))}
            <th scope="col" data-price="">
              {columns.price}
            </th>
            <th scope="col" data-act="">
              <span className="kit-sr">{labels.act}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} data-soldout={row.soldOut ? '' : undefined}>
              <th scope="row">
                {row.href ? (
                  <a href={row.href} onClick={row.onClick}>
                    {row.spec}
                  </a>
                ) : (
                  row.spec
                )}
                {/* 폰의 둘째 줄 — 넓은 화면에서는 열이 같은 말을 하므로 숨는다 */}
                <span className="kit-spec-line">
                  {row.line ??
                    row.facts.map((fact, index) => (
                      <Fragment key={index}>
                        {index > 0 && ', '}
                        {fact}
                      </Fragment>
                    ))}
                </span>
              </th>
              {row.facts.map((fact, index) => (
                <td key={index} data-fact="">
                  {fact}
                </td>
              ))}
              <td data-price="">{row.price}</td>
              <td data-act="">
                {row.soldOut ? (
                  <span className="kit-ware-note">{row.soldOut}</span>
                ) : (
                  <button type="button" className="kit-spec-add" data-added={row.added ? '' : undefined} onClick={() => onAdd?.(row)}>
                    <span className="kit-sr">
                      {name} {row.spec}{' '}
                    </span>
                    {row.added ? labels.added(row.added) : labels.add}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {more && (
        <a className="kit-spec-more" href={more.href} onClick={more.onClick}>
          {more.label}
        </a>
      )}
    </section>
  )
}

/* ================ 조건 — 조건 기둥 ================ */

export type FacetLook = 'list' | 'grid' | 'colors'

type FacetPanelProps = {
  groups: (FacetGroup & { look?: FacetLook; closed?: boolean; /** colors의 견본 — 값 → CSS 색 */ fills?: Record<string, string> })[]
  /** 거르기 전의 모든 상품 — "이것을 고르면 남는 수"를 센다 */
  items: Faceted[]
  chosen: Chosen
  onToggle: (change: { group: string; value: string }) => void
  /** 폰에서 펼쳤는가 — FacetTabs와 같은 값을 쓴다 */
  open?: boolean
  onDone?: () => void
  id?: string
  labels?: { panel: string; done: (left: number) => string }
  /** 거른 뒤의 수 — 폰의 닫는 버튼에 적는다 */
  left: number
}

const FACET_LABELS = { panel: '거르기', done: (left: number) => `${left}개 보기` }

export const FacetPanel = ({ groups, items, chosen, onToggle, open, onDone, id, labels = FACET_LABELS, left }: FacetPanelProps) => {
  const counts = facetCounts({ items, groups, chosen })
  return (
    <div className="kit-facets" id={id} data-open={open ? '' : undefined} role="group" aria-label={labels.panel}>
      {groups.map((group) => (
        <details key={group.id} className="kit-facet" data-look={group.look === 'list' ? undefined : group.look} open={!group.closed}>
          <summary>
            {group.label}
            <Line d={DOWN} />
          </summary>
          <ul>
            {group.options.map((option) => {
              const checked = chosen[group.id]?.includes(option.value) ?? false
              const count = counts[group.id]?.[option.value] ?? 0
              return (
                <li key={option.value}>
                  <label>
                    <input type="checkbox" checked={checked} disabled={!checked && count === 0} onChange={() => onToggle({ group: group.id, value: option.value })} />
                    {group.look === 'colors' && <i aria-hidden="true" style={{ background: group.fills?.[option.value] && `${group.fills[option.value]} center / cover` }} />}
                    <span>{option.label}</span> <small>{count}</small>
                  </label>
                </li>
              )
            })}
          </ul>
        </details>
      ))}
      <div className="kit-facets-done">
        <button type="button" className="kit-button" onClick={onDone}>
          {labels.done(left)}
        </button>
      </div>
    </div>
  )
}

/** 폰에만 서는 두 칸 — 거르기 | 정렬. 목록 바로 위, 머리 아래에 붙는다 */
export const FacetTabs = ({ open, onToggle, controls, count = 0, sort, label = '거르기' }: { open: boolean; onToggle: () => void; controls: string; /** 고른 조건의 수 */ count?: number; sort: ReactNode; label?: string }) => (
  <div className="kit-facets-tabs">
    <button type="button" aria-expanded={open} aria-controls={controls} onClick={onToggle}>
      {label}
      {count > 0 && ` ${count}`}
    </button>
    {sort}
  </div>
)

type CatalogAppliedProps = {
  groups: FacetGroup[]
  chosen: Chosen
  onToggle: (change: { group: string; value: string }) => void
  onClear: () => void
  labels?: { clear: string; remove: (label: string) => string }
}

/** 고른 조건 — 하나씩 지우고, 둘부터 모두 지울 수 있다. 아무것도 고르지 않았으면 그리지 않는다 */
export const CatalogApplied = ({ groups, chosen, onToggle, onClear, labels = { clear: '모두 지우기', remove: (label) => `${label} 조건 지우기` } }: CatalogAppliedProps) => {
  const words = chosenWords({ groups, chosen })
  if (words.length === 0) return null
  return (
    <div className="kit-catalog-applied">
      {words.map((word) => (
        <button key={`${word.group}-${word.value}`} type="button" onClick={() => onToggle({ group: word.group, value: word.value })}>
          <span aria-hidden="true">{word.label}</span>
          <span className="kit-sr">{labels.remove(word.label)}</span>
          <Line d={CLOSE} size={14} />
        </button>
      ))}
      {words.length > 1 && (
        <button type="button" data-clear="" onClick={onClear}>
          {labels.clear}
        </button>
      )}
    </div>
  )
}

/* ================ 갈래 — 갈래 선반 ================ */

type ShelfProps = {
  title: ReactNode
  /** 제목 옆 — "26가지" */
  note?: ReactNode
  /** 덩어리마다 바꾼다: 4(네 칸) → lead(큰 사진 1 + 세 칸) → 6(작은 여섯 칸) */
  columns?: '4' | 'lead' | '6'
  /** 이름이 줄마다 되풀이되므로 "틴트 모두 보기"처럼 갈래까지 적는다 */
  more?: SiteLink
  /** lead에서 큰 사진 — 그 안의 상품 하나 */
  lead?: WareItem
  /** Ware 여러 개(heading="h3") */
  children: ReactNode
}

export const Shelf = ({ title, note, columns = '4', more, lead, children }: ShelfProps) => {
  const id = useId()
  return (
    <section className="kit-shelf" data-columns={columns} aria-labelledby={id}>
      <div className="kit-shelf-head">
        <h2 id={id}>{title}</h2>
        {note && <p>{note}</p>}
        {more && (
          <a href={more.href} onClick={more.onClick}>
            {more.label}
          </a>
        )}
      </div>
      <ul className="kit-ware-grid">
        {columns === 'lead' && lead && (
          <li className="kit-ware kit-shelf-lead">
            <figure>{lead.photo && <img src={lead.photo.src} alt={lead.photo.alt} loading="lazy" style={{ objectPosition: lead.photo.position }} />}</figure>
            <div className="kit-ware-text">
              <WareWords item={lead} heading="h3" />
            </div>
          </li>
        )}
        {children}
      </ul>
    </section>
  )
}

/** "더 보기" — 서른 개까지는 한 번에 낸다. 그 위로는 몇 개가 남았는지 적은 버튼 하나 */
export const CatalogMore = ({ label, onClick }: { label: ReactNode; onClick: () => void }) => (
  <div className="kit-catalog-more">
    <button type="button" className="kit-button kit-button-outline" onClick={onClick}>
      {label}
    </button>
  </div>
)
