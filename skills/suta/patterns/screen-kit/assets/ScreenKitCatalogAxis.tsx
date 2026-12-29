import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { axisPlaces, laidUnit, shareColumns, valueWeight, type AxisBand, type GradedLine } from './catalogAxis'
import type { WareItem } from './ScreenKitCatalog'
import type { SitePhoto } from './ScreenKitSite'
import './screen-kit.css'
import './screen-kit-catalog-axis.css'

/** 값 하나로 줄을 서는 가게의 목록 — 굵기·지름·심·분쇄도처럼 "작은 것부터 큰 것까지"가 고르는 기준일 때.
 *  AxisRack(화면 폭이 축) · GradedRow(크기를 따르는 띠) · ShareStrip(폭이 개수를 따르는 사진 줄)
 *  셈은 catalogAxis.ts(자리·구간·줄 나누기·획의 굵기), 모양과 까닭은 screen-kit-catalog-axis.css 머리 주석에 있다. */

export type AxisStyle = CSSProperties & Partial<Record<`--${string}`, string | number>>

export type AxisItem = Omit<WareItem, 'hover' | 'fit' | 'onClick'> & {
  /** 줄을 세우는 값 — 물건은 이 값이 작은 것부터 넘긴다 */
  value: number
  /** 화면에 적는 값과 단위 — "1.2" · "mm" */
  mark: string
  unit?: string
  /** 첫 장면에 실제 비율로 서는 모습. 폭이 값인 칸을 꽉 채운다 — AxisCut이나 배경을 딴 <img> */
  art?: ReactNode
  /** 폰에서 뉘어 놓는 모습. 없으면 art를 돌려서 쓴다 — 갓이나 병처럼 눕히면 이상한 물건은 선 그림을 한 번 더 넘긴다 */
  artLaid?: ReactNode
  /** 품절일 때의 사진 — 잘린 밑동. 물건이 위에서 내려와 아래에서 끝나는 가로 사진. 없으면 photo가 옅어진다 */
  photoEnd?: SitePhoto
  /** 바로 담기. 품절이면 버튼이 없다 */
  onAdd?: () => void
}

export type AxisWords = {
  add: string
  /** 담는 버튼의 낭독 이름 — 화면의 글자(add)가 들어 있어야 한다 */
  addName: (name: string) => string
}
const WORDS: AxisWords = { add: '담기', addName: (name) => `${name} 담기` }

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')
const sizeOf = ({ mark, unit = '' }: Pick<AxisItem, 'mark' | 'unit'>) => `${mark}${unit}`

/** 숫자의 획 — 큰 글자는 900까지, 작은 글자는 700까지 */
const strokes = ({ value, min, max }: { value: number; min: number; max: number }) => ({ '--wt': valueWeight({ value, min, max }), '--wt-small': valueWeight({ value, min, max, to: 700 }) }) as CSSProperties

const Add = ({ item, words }: { item: AxisItem; words: AxisWords }) =>
  item.onAdd && !item.soldOut ? (
    <button type="button" className="kit-axis-add" aria-label={words.addName(item.name)} onClick={item.onAdd}>
      {words.add}
    </button>
  ) : null

/* ================ 첫 장면 — 화면 폭이 축 ================ */

/** 재지 못하는 동안(서버·첫 그림)의 폭 */
const NOMINAL = 1120
/** 마우스가 이만큼 머물러야 고른다(ms) — 고른 것의 담기로 비스듬히 내려가다 옆 물건으로 바뀌지 않게 */
const HOVER_MS = 120
/** 구간의 설명과 옆 구간 사이(px) */
const CAPTION_GAP = 12
/** 폰의 "12~30"에서 사이 글자의 폭, 숫자 칸과 뉜 물건 사이(px) */
const LAID_BETWEEN = 22
const LAID_GAP = 10
/** 물건 하나는 화면 폭의 이만큼을 넘지 않는다 */
const MOST = 0.2

type Room = { inline: number; gutter: number; /** 구간마다 숫자와 설명의 폭 */ spans: number[]; /** 끝값과 그 이름의 폭 */ end: number; /** 폰에서 숫자 칸에 드는 폭 */ laid: number }

type AxisRackProps = {
  /** 값이 작은 것부터 */
  items: AxisItem[]
  /** bandsOf로 만든 구간 + 숫자 아래 한 줄 "0.6~1mm, 5가지" */
  bands: (AxisBand & { label: ReactNode })[]
  /** 지금 고른 구간의 차례. 없으면 null */
  band: number | null
  onBand: (band: number | null) => void
  /** 다른 조건까지 걸러 남은 것들의 id. 주지 않으면 모두 남는다 */
  shown?: string[]
  /** 이름과 값이 붙는 하나 */
  pick: string
  onPick: (id: string) => void
  /** 구역의 이름 — "굵기로 고르기" */
  label: string
  words?: AxisWords
  style?: AxisStyle
}

/** 파는 것 전부를 실제 비율로 화면 폭에 늘어놓는다. 숫자를 누르면 그 구간만 남고, 물건을 고르면 그 자리에 이름·값·담기가 붙는다 */
export const AxisRack = ({ items, bands, band, onBand, shown, pick, onPick, label, words = WORDS, style }: AxisRackProps) => {
  const ref = useRef<HTMLElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const group = useId()
  const [{ inline, gutter, spans, end, laid }, setRoom] = useState<Room>({ inline: NOMINAL, gutter: 40, spans: [], end: 0, laid: 0 })

  // 글의 폭은 언어와 글꼴에 달렸다. 재서 넘기지 않으면 물건이 하나뿐인 구간의 설명이 옆 구간을 덮는다
  useLayoutEffect(
    function 놓을폭재기() {
      const rack = ref.current
      if (!rack) return
      const picks = [...rack.querySelectorAll<HTMLElement>('.kit-axis-pick')]
      const wide = (box: Element | null) => (box as HTMLElement | null)?.offsetWidth ?? 0
      const read = () => {
        const gutter = parseFloat(getComputedStyle(rack).scrollPaddingInlineStart) || 40
        const spans = picks.map((pick) => Math.max(wide(pick.querySelector('.kit-axis-mark')), wide(pick.querySelector('.kit-axis-caption'))))
        const end = Math.max(0, ...[...rack.querySelectorAll('.kit-axis-end > *')].map(wide))
        const range = wide(rack.querySelector('.kit-axis-band:last-child .kit-axis-mark')) + (end && end + LAID_BETWEEN)
        const next: Room = { inline: rack.clientWidth || NOMINAL, gutter, spans, end, laid: gutter + Math.max(range, ...spans) + LAID_GAP }
        setRoom((now) => (Object.values(now).join() === Object.values(next).join() ? now : next))
      }
      read()
      if (typeof ResizeObserver === 'undefined') return
      const watch = new ResizeObserver(read)
      ;[rack, ...rack.querySelectorAll('.kit-axis-caption')].forEach((box) => watch.observe(box))
      return () => watch.disconnect()
    },
    [bands.length],
  )
  useEffect(() => () => clearTimeout(timer.current), [])

  const values = items.map(({ value }) => value)
  const range = { min: Math.min(...values), max: Math.max(...values) }
  const { places } = axisPlaces({ values, bands, inline, gutter, most: inline * MOST, spans: spans.map((span, at) => (span ? span + (at < bands.length - 1 ? CAPTION_GAP : 0) : 0)) })
  const left = (id: string) => !shown || shown.includes(id)
  const picked = items.find(({ id }) => id === pick && left(id)) ?? items.find(({ id }) => left(id))

  const hover = (id: string) => (event: PointerEvent) => {
    clearTimeout(timer.current)
    // 키보드로 담기에 가 있는데 마우스가 스쳐 물건이 바뀌면 초점이 사라진다
    if (event.pointerType !== 'mouse' || !left(id) || ref.current?.querySelector('.kit-axis-tag :focus-visible')) return
    timer.current = setTimeout(() => onPick(id), HOVER_MS)
  }

  // 스쳐 지나간 물건이 뒤늦게 골라지지 않게
  const rest = () => clearTimeout(timer.current)

  return (
    <section ref={ref} className="kit-axis" aria-label={label} style={{ '--unit': laidUnit({ values }), '--laid': laid, ...style } as CSSProperties}>
      <div className="kit-axis-row">
        {bands.map(({ at, count, label: caption }, index) => {
          const first = places[at]
          const before = at > 0 ? places[at - 1].slotLeft + places[at - 1].slot : 0
          const last = items[at + count - 1]
          const lastPlace = places[at + count - 1]
          // 마지막 구간에는 축의 끝값도 적는다. 넓은 화면에서는 그 물건 아래에 서고, 물건이 이름보다 좁으면 화면 안으로 물러난다. 첫 설명과 닿으면 숨긴다
          const endAt = Math.min(lastPlace.left, Math.max(lastPlace.left + lastPlace.size, inline - gutter) - end) - first.left
          const closes = index === bands.length - 1 && count > 1
          return (
            <div key={at} className="kit-axis-band" data-on={band === index ? '' : undefined} style={{ '--gap': first.slotLeft - before, '--span': lastPlace.slotLeft + lastPlace.slot - first.slotLeft, '--hang': first.left - first.slotLeft, '--end': endAt } as CSSProperties}>
              <button type="button" className="kit-axis-pick" aria-pressed={band === index} onClick={() => onBand(band === index ? null : index)}>
                <span className="kit-axis-mark" style={strokes({ value: items[at].value, ...range })}>
                  {items[at].mark}
                </span>
                {closes && (
                  <span className="kit-axis-end" data-far={endAt > Math.max(spans[index] ?? 0, 118) + CAPTION_GAP ? '' : undefined} aria-hidden="true">
                    <span className="kit-axis-mark" style={strokes({ value: last.value, ...range })}>
                      {last.mark}
                    </span>
                    <small>{last.name}</small>
                  </span>
                )}
                <span className="kit-axis-caption">{caption}</span>
              </button>
              <div className="kit-axis-things">
                {items.slice(at, at + count).map((item, order) => {
                  const { size, slot } = places[at + order]
                  const on = picked?.id === item.id
                  return [
                    <label key={item.id} className="kit-axis-thing" data-off={left(item.id) ? undefined : ''} style={{ '--v': item.value, '--size': size, '--slot': slot } as CSSProperties} onPointerEnter={hover(item.id)} onPointerLeave={rest}>
                      <input type="radio" name={group} checked={on} disabled={!left(item.id)} onChange={() => onPick(item.id)} />
                      <span className="kit-sr">{`${item.name} ${sizeOf(item)}`}</span>
                      <span className="kit-axis-art" data-laid={item.artLaid ? '' : undefined}>
                        <span>{item.art}</span>
                        {item.artLaid && <span>{item.artLaid}</span>}
                      </span>
                    </label>,
                    on && (
                      <div key="tag" className="kit-axis-tag" style={{ '--x': places[at + order].left } as CSSProperties}>
                        <p>
                          <a href={item.href}>
                            {item.name} {sizeOf(item)}
                          </a>{' '}
                          <span className="kit-axis-cost">
                            {item.soldOut ?? item.price} <Add item={item} words={words} />
                          </span>
                        </p>
                      </div>
                    ),
                  ]
                })}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

type AxisCutProps = {
  /** 물건을 한 줄로 늘어놓은 그림 한 장 */
  src: string
  /** 그림 전체의 길이와 이 조각의 시작·길이 — 셋의 단위만 같으면 된다 */
  total: number
  at: number
  size: number
  /** 조각 양옆에 남긴 그림자 자리 — 물건의 폭에는 들지 않는다 */
  bleed?: number
  /** 물건이 옆으로 늘어섰으면 x, 아래로 쌓였으면 y */
  axis?: 'x' | 'y'
}

/** 여럿을 한 장에 그린 그림에서 하나만 보인다 — 서른 장을 따로 받지 않는다 */
export const AxisCut = ({ src, total, at, size, bleed = 0, axis = 'x' }: AxisCutProps) => {
  const over = `${(-100 * bleed) / (size - bleed * 2)}%`
  const zoom = `${(100 * total) / size}%`
  const from = `${(100 * at) / (total - size)}%`
  const place: CSSProperties = axis === 'x' ? { insetInline: over, insetBlock: 0, backgroundSize: `${zoom} 100%`, backgroundPosition: `${from} 0` } : { insetBlock: over, insetInline: 0, backgroundSize: `100% ${zoom}`, backgroundPosition: `0 ${from}` }
  return <i className="kit-axis-cut" style={{ ...place, backgroundImage: `url("${src}")` }} />
}

/* ================ 목록 — 크기를 따르는 띠 ================ */

const ratioOf = (photo?: SitePhoto) => (photo?.width && photo.height ? Math.round((1000 * photo.height) / photo.width) / 1000 : undefined)

type GradedRowProps = {
  /** gradedRows가 나눈 한 줄 */
  line: GradedLine<AxisItem>
  /** 가게 전체의 가장 작은 값과 큰 값 — 거른 목록에서도 같은 물건의 숫자는 같은 굵기다 */
  range: { min: number; max: number }
  /** 첫 줄이면 사진을 바로 부른다 */
  eager?: boolean
  heading?: 'h2' | 'h3'
  /** 사진이 없는 칸의 가운데에 설 선 아이콘. 한 줄에 사진이 하나도 없으면 사진 자리를 두지 않는다 */
  blankIcon?: ReactNode
  words?: AxisWords
  label?: string
}

/** 사이 없이 붙은 한 줄 — 칸의 폭이 값을 따르고, 사진은 모두 같은 거리다 */
export const GradedRow = ({ line: { items, height, even }, range, eager, heading: Heading = 'h2', blankIcon, words = WORDS, label }: GradedRowProps) => (
  <ul className="kit-graded-row" data-even={even ? '' : undefined} data-bare={items.some(({ photo }) => photo) ? undefined : ''} aria-label={label} style={{ '--columns': shareColumns({ shares: items.map(({ value }) => (even ? 1 : value)) }), '--tall': height } as CSSProperties}>
    {items.map((item) => (
      // 폰의 행 높이도 값을 따른다 — 큰 쪽은 더 높아지지 않는다(한 화면에 두 개만 보이게 된다)
      <li key={item.id} className="kit-graded" data-soldout={item.soldOut ? '' : undefined} data-end={item.soldOut && item.photoEnd ? '' : undefined} style={{ '--tall-phone': Math.round(96 + 58 * Math.min(1, item.value / (range.max * 0.6))), '--ratio': ratioOf(item.photoEnd) } as CSSProperties}>
        <div className="kit-graded-photo" data-blank={item.photo ? undefined : ''}>
          {!item.photo && blankIcon}
          {[item.soldOut && item.photoEnd ? item.photoEnd : item.photo].map((photo) => photo && <img key="photo" src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading={eager ? 'eager' : 'lazy'} />)}
        </div>
        <div className="kit-graded-say">
          <Heading className="kit-graded-title">
            <a href={item.href}>
              <span className="kit-graded-mark" style={strokes({ value: item.value, ...range })}>
                {item.mark}
                {item.unit && <small>{item.unit}</small>}
              </span>{' '}
              {item.name}
            </a>
            {item.fact && <span className="kit-graded-fact"> {item.fact}</span>}
          </Heading>
          <p className="kit-graded-price">
            {item.price} <Add item={item} words={words} />
          </p>
          {item.soldOut ? (
            <p className="kit-graded-note">{item.soldOut}</p>
          ) : (
            (item.discount || item.note) && (
              <p className="kit-graded-note">
                {item.discount && <em>{item.discount}</em>} {item.originalPrice && <s>{item.originalPrice}</s>} {item.note}
              </p>
            )
          )}
        </div>
      </li>
    ))}
  </ul>
)

/* ================ 띠와 띠 사이 — 폭이 개수를 따르는 사진 줄 ================ */

type ShareStripProps = {
  title: ReactNode
  /** share — 폭의 몫. 거기에 드는 물건의 수를 준다 */
  items: { id: string; name: ReactNode; note?: ReactNode; share: number; photo: SitePhoto; onClick: () => void }[]
  className?: string
}

/** 쓰는 법으로 고르기 — 사진 다섯 장 안팎이 사이 없이 붙고, 물건이 많은 쪽이 넓다. 누르면 그 갈래만 남긴다 */
export const ShareStrip = ({ title, items, className }: ShareStripProps) => {
  const titleId = useId()
  return (
    <section className={cx('kit-share', className)} aria-labelledby={titleId}>
      <h2 id={titleId} className="kit-share-title">
        {title}
      </h2>
      <ul className="kit-share-row" style={{ '--columns': items.map(({ share }) => `minmax(min(132px, ${Math.round(700 / items.length) / 10}cqi), ${share}fr)`).join(' ') } as CSSProperties}>
        {items.map((item) => (
          <li key={item.id}>
            <button type="button" onClick={item.onClick}>
              <img src={item.photo.src} alt={item.photo.alt} width={item.photo.width} height={item.photo.height} loading="lazy" style={{ objectPosition: item.photo.position }} />
              <span className="kit-share-say">
                <b>{item.name}</b> {item.note && <small>{item.note}</small>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
