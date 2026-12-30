import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { crowdedTags, frontSpots, outlinePoints, pressShifts, rowWidth, settleTags, shapeUnit, sortRows, type SortOrder, type SpreadBox } from './catalogTable'
import { textEm } from './fitText'
import './screen-kit.css'
import './screen-kit-catalog-table.css'

/** 가진 물건을 한자리에 다 꺼내 놓는 목록 — 수십 점이라 전부 보일 수 있는 가게(그릇·조명·만년필·손공구).
 *  Spread(첫 장면 + 쓰임으로 고르는 줄) → SceneRow(한 갈래를 같은 축척으로 한 줄에) → SceneTags(쓰는 장면과 이름표) → SizeTable(옆모습이 선 치수 표) → SideList(보내는 법)
 *  셈은 catalogTable.ts, 언제 고르는지와 마크업은 screen-kit-catalog-table.css 머리 주석에 있다. */

type TableStyle = CSSProperties & Partial<Record<`--${string}`, string | number>>

/** 화면보다 먼저 자리를 잡아야 이름표가 튀지 않는다. 서버에서는 돌지 않는다 */
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** 요소를 재서 자리를 정한다 — 처음 한 번, 글꼴이 온 뒤, 크기가 바뀔 때마다. 재는 함수는 모듈에 두어 바뀌지 않는다 */
const useSettled = <T extends HTMLElement>(settle: (root: T) => void, keys = '') => {
  const ref = useRef<T>(null)
  useBrowserLayoutEffect(
    function 자리잡기() {
      const root = ref.current
      if (!root) return
      const run = () => {
        if (root.offsetWidth > 0) settle(root)
      }
      run()
      let stopped = false
      void document.fonts?.ready.then(() => !stopped && run())
      const watch = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(run)
      watch?.observe(root)
      return () => {
        stopped = true
        watch?.disconnect()
      }
    },
    [settle, keys],
  )
  return ref
}

/** 그림 위의 이름표가 서로와 화면 끝을 피한다 */
const settleNames = (root: HTMLElement) => {
  const { width: inline, height: block, top } = root.getBoundingClientRect()
  const marks = [...root.children] as HTMLElement[]
  const measure = () =>
    marks.map((mark) => {
      const [x, y] = [Number(mark.dataset.x), Number(mark.dataset.y)]
      const { offsetWidth: width, offsetHeight: height } = mark
      const look = mark.dataset.look
      const stem = look === 'mark' ? 14 : 9
      return { x: x * inline, y: y * block + (look === 'in' ? height / 2 : look === 'down' ? height + 6 : -stem), width, height }
    })
  root.removeAttribute('data-tight')
  let tags = measure()
  // 처음부터 적어 둔 이름만 값을 뗀다 — 고르거나 가리킨 것의 값은 알고 싶어서 누른 것이다
  if (marks.every((mark) => mark.dataset.look !== 'mark') && crowdedTags({ tags, inline })) {
    root.setAttribute('data-tight', '')
    tags = measure()
  }
  const moves = settleTags({
    inline,
    top: (root.closest('.kit-spread-stage')?.getBoundingClientRect().top ?? top) - top, // 장면을 자르는 칸의 위 끝
    tags,
  })
  marks.forEach((mark, index) => {
    mark.style.setProperty('--dx', `${moves[index].dx}px`)
    mark.style.setProperty('--up', `${moves[index].up}px`)
  })
}

/** 고르는 말이 한 줄에 서지 못하면 안내를 물음 옆으로 올려 줄을 통째로 비운다 — 두 낱말만 다음 줄로 떨어지지 않게 */
const settleAsk = (root: HTMLElement) => {
  root.removeAttribute('data-long')
  const list = root.querySelector('ul')
  const [first, last] = [list?.firstElementChild, list?.lastElementChild] as (HTMLElement | null | undefined)[]
  if (first && last && last.offsetTop > first.offsetTop) root.setAttribute('data-long', '')
}

/** 줄어든 장면에서 붙어 있는 작은 물건의 누르는 자리를 서로 떼어 놓는다 */
const partPresses = (root: HTMLElement) => {
  const spots = [...root.children] as HTMLElement[]
  const { left: from, width: inline } = root.getBoundingClientRect()
  const moves = pressShifts({
    inline,
    boxes: spots.map((spot) => {
      const { left, top, width, height } = spot.getBoundingClientRect()
      return { x: left - from + width / 2, y: top + height / 2, width, height }
    }),
  })
  spots.forEach((spot, index) => {
    spot.style.setProperty('--press-x', `${moves[index].dx}px`)
    spot.style.setProperty('--press-y', `${moves[index].dy}px`)
  })
}

/** 장면 위의 이름이 화면 오른쪽 끝에서 잘리지 않게 당긴다 — 폰은 장면을 키워 옆을 잘라 보인다 */
const pullInside = (view: HTMLElement) => {
  const from = view.getBoundingClientRect().left
  const end = view.parentElement?.getBoundingClientRect().right ?? Infinity
  for (const name of view.querySelectorAll<HTMLElement>(':scope > a')) {
    name.style.setProperty('--dx', `${Math.min(0, end - 12 - from - name.offsetLeft - name.offsetWidth)}px`)
  }
}

export type ScenePhoto = { src: string; width: number; height: number; alt?: string }

/* ================ 다 꺼내 놓은 첫 장면 ================ */

export type SpreadItem = {
  id: string
  name: string
  /** 형식을 맞춘 값 — "58,000원" */
  price: string
  href: string
  /** 이 물건이 맞는 쓰임 — uses의 id */
  uses: string[]
}

/** 물건 하나가 놓인 자리 — x·y·w·h는 장면의 비율(0~1) */
export type SpreadSpot = SpreadBox & {
  id: string
  /** SpreadItem의 id — 같은 물건이 여러 점이면 자리도 여럿이다 */
  item: string
  /** 같은 이름의 몇 번째 점인가 */
  no?: number
  /** 낱개로 오린 사진. 장면 전체가 한 장이면(view.photo) 비운다 */
  photo?: ScenePhoto
}

export type SpreadView = {
  /** 장면의 폭과 높이 — 비율로만 쓴다 */
  width: number
  height: number
  /** 한 장으로 찍은 장면. 없으면 자리마다의 사진이 선다 */
  photo?: ScenePhoto
  spots: SpreadSpot[]
  /** 처음부터 적어 둘 이름 — 빈 바닥이 있는 쪽을 고른다(up 위 · in 물건 위에 바로 · down 아래) */
  names?: { spot: string; at?: 'up' | 'in' | 'down' }[]
}

export type SpreadLabels = {
  /** 고르는 줄의 제목 */
  ask: string
  /** 고르기 전의 안내 */
  hint: string
  count: (count: number) => string
  /** 그림 위의 이름 — "흰 갓 2번" */
  numbered: (spot: { name: string; no: number }) => string
  skip: string
}

const SPREAD_LABELS: SpreadLabels = {
  ask: '어디에 쓰세요?',
  hint: '고르면 맞는 것만 남아요',
  count: (count) => `${count}점이 맞아요`,
  numbered: ({ name, no }) => `${name} ${no}번`,
  skip: '그림 건너뛰고 고르기',
}

type SpreadProps = {
  title: ReactNode
  lead?: ReactNode
  /** 넓은 화면의 장면과 폰의 장면 — 폰에서 옆으로 긴 장면을 줄이면 물건이 손톱만 해진다 */
  wide: SpreadView
  phone?: SpreadView
  items: SpreadItem[]
  uses: { id: string; label: string }[]
  onUse?: (use: string | null) => void
  labels?: Partial<SpreadLabels>
  style?: TableStyle
}

type Tag = { key: string; spot: SpreadSpot; name: string; price: string; look: 'mark' | 'up' | 'in' | 'down' }

type ViewProps = { view: SpreadView; look: 'wide' | 'phone' | 'both'; items: Map<string, SpreadItem>; fits: string[] | null; text: SpreadLabels }

const View = ({ view, look, items, fits, text }: ViewProps) => {
  const [over, setOver] = useState<string | null>(null)
  const nameOf = ({ item, no }: SpreadSpot) => {
    const name = items.get(item)?.name ?? item
    return no === undefined ? name : text.numbered({ name, no })
  }
  const tagOf = ({ spot, name, look: kind }: { spot: SpreadSpot; name: string; look: Tag['look'] }): Tag => ({ key: `${spot.id}-${kind}`, spot, name, price: items.get(spot.item)?.price ?? '', look: kind })
  const plainName = (spot: SpreadSpot) => items.get(spot.item)?.name ?? spot.item
  const pointed = view.spots.find(({ id }) => id === over)
  const tags = pointed
    ? [tagOf({ spot: pointed, name: nameOf(pointed), look: 'mark' })]
    : fits
      ? frontSpots({ spots: view.spots, items: fits }).map((spot) => tagOf({ spot, name: plainName(spot), look: 'mark' }))
      : (view.names ?? []).flatMap(({ spot: id, at = 'up' }) => {
          const spot = view.spots.find((one) => one.id === id)
          return spot ? [tagOf({ spot, name: plainName(spot), look: at })] : []
        })
  const ref = useSettled<HTMLDivElement>(settleNames, tags.map(({ key }) => key).join())
  const spotsRef = useSettled<HTMLUListElement>(partPresses)

  return (
    <div className="kit-spread-view" data-for={look} data-loose={view.photo ? undefined : ''} style={{ '--kit-spread-ratio': `${view.width} / ${view.height}` } as CSSProperties}>
      {/* 보이지 않는 쪽의 장면까지 받지 않게 lazy다 — 화면에 있는 것은 자리를 잡는 대로 온다 */}
      {view.photo && <img className="kit-spread-photo" src={view.photo.src} alt={view.photo.alt ?? ''} width={view.photo.width} height={view.photo.height} loading="lazy" />}
      <ul ref={spotsRef} className="kit-spread-spots">
        {view.spots.map((spot) => {
          const item = items.get(spot.item)
          if (!item) return null
          return (
            <li key={spot.id} data-away={fits && !fits.includes(spot.item) ? '' : undefined} inert={fits !== null && !fits.includes(spot.item)} style={{ '--x': spot.x, '--y': spot.y, '--w': spot.w, '--h': spot.h } as CSSProperties}>
              <a href={item.href} onPointerEnter={() => setOver(spot.id)} onPointerLeave={() => setOver(null)} onFocus={() => setOver(spot.id)} onBlur={() => setOver(null)}>
                {spot.photo ? (
                  <img src={spot.photo.src} alt="" width={spot.photo.width} height={spot.photo.height} loading="lazy" />
                ) : (
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                    <polygon points={outlinePoints(spot)} />
                  </svg>
                )}
                <span className="kit-sr">
                  {nameOf(spot)}, {item.price}
                </span>
              </a>
            </li>
          )
        })}
      </ul>
      <div ref={ref} className="kit-spread-tags" aria-hidden="true">
        {tags.map(({ key, spot, name, price, look: kind }) => {
          const x = spot.x + spot.w / 2
          const y = kind === 'in' ? spot.y + spot.h / 2 : kind === 'down' ? spot.y + spot.h : spot.y
          return (
            <span key={key} data-look={kind} data-x={x} data-y={y} style={{ '--x': x, '--y': y, '--w': spot.w } as CSSProperties}>
              <b>{name}</b> <span>{price}</span>
            </span>
          )
        })}
      </div>
    </div>
  )
}

export const Spread = ({ title, lead, wide, phone, items, uses, onUse, labels, style }: SpreadProps) => {
  const text = { ...SPREAD_LABELS, ...labels }
  const titleId = useId()
  const askId = useId()
  const askRef = useSettled<HTMLDivElement>(settleAsk, uses.map(({ label }) => label).join())
  const [use, setUse] = useState<string | null>(null)
  const byId = new Map(items.map((item) => [item.id, item]))
  const fits = use === null ? null : items.filter((item) => item.uses.includes(use)).map(({ id }) => id)
  const count = fits ? wide.spots.filter(({ item }) => fits.includes(item)).length : 0

  const pick = (id: string) => {
    const next = use === id ? null : id
    setUse(next)
    onUse?.(next)
  }
  const skip = (event: MouseEvent) => {
    event.preventDefault()
    askRef.current?.focus()
  }

  return (
    <section className="kit-spread" aria-labelledby={titleId} style={style}>
      <div className="kit-spread-say">
        <h1 id={titleId}>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      <a className="kit-spread-skip" href={`#${askId}`} onClick={skip}>
        {text.skip}
      </a>
      <div className="kit-spread-stage" data-only={phone ? undefined : ''}>
        <View view={wide} look={phone ? 'wide' : 'both'} items={byId} fits={fits} text={text} />
        {phone && <View view={phone} look="phone" items={byId} fits={fits} text={text} />}
      </div>
      <div ref={askRef} id={askId} className="kit-spread-ask" role="group" aria-labelledby={`${askId}-title`} tabIndex={-1}>
        <h2 id={`${askId}-title`}>{text.ask}</h2>
        <ul>
          {uses.map(({ id, label }) => (
            <li key={id}>
              <button type="button" aria-pressed={use === id} onClick={() => pick(id)}>
                {label}
              </button>
            </li>
          ))}
        </ul>
        <p role="status">{fits ? text.count(count) : text.hint}</p>
      </div>
    </section>
  )
}

/* ================ 담는 단추 ================ */

export type PutLabels = {
  add: string
  added: string
  /** 담은 것을 다시 누르면 — 낭독에만 덧붙는다 */
  remove: string
}
const PUT_LABELS: PutLabels = { add: '담기', added: '담음', remove: '누르면 빼요' }

const Put = ({ name, added, onClick, text, className }: { name: string; added?: boolean; onClick: () => void; text: PutLabels; className: string }) => (
  <button type="button" className={className} data-added={added ? '' : undefined} onClick={onClick}>
    <span className="kit-sr">{name} </span>
    {added ? text.added : text.add}
    {added && <span className="kit-sr">, {text.remove}</span>}
  </button>
)

/* ================ 한 갈래를 한 줄에 ================ */

export type SceneRowItem = SpreadBox & {
  id: string
  name: string
  href: string
  price: string
  /** 셋째 줄 — "지름 19.0cm · 3점 남음" */
  note?: string
  added?: boolean
}

type SceneRowProps = {
  id?: string
  title: ReactNode
  lead?: ReactNode
  /** 물건을 한 빛 아래 한 줄로 찍은 사진. 낱개로 오린 사진이면 ScreenKitCatalog의 Lineup */
  photo: ScenePhoto
  /** 왼쪽부터. x·y·w·h는 사진 속 물건의 자리(비율) */
  items: SceneRowItem[]
  /** full은 줄이 폭을 채우고 제목이 위에 선다. side는 짧은 줄 옆에 글이 선다 */
  layout?: 'full' | 'side'
  onAdd?: (id: string) => void
  labels?: Partial<PutLabels>
  style?: TableStyle
}

/** 물건 아래 글이 서로 닿지 않는 줄 폭을 실제 글자로 잰다 — 글꼴마다 폭이 달라 어림한 값(--kit-along-least)으로는 이름끼리 붙는다 */
const settleLine = (root: HTMLElement) => {
  const things = [...root.querySelectorAll<HTMLElement>('li')]
  const small = Number.parseFloat(getComputedStyle(things[0]?.querySelector('h3') ?? root).fontSize) <= 16 // 1100 아래에서 한 단계 준 글
  const items = things.map((thing) => ({ x: Number(thing.style.getPropertyValue('--x')), w: Number(thing.style.getPropertyValue('--w')), text: thing.offsetWidth, end: 'end' in thing.dataset }))
  root.style.setProperty('--_least', `${rowWidth({ items, gap: small ? 10 : 16 })}px`)
}

/** 긴 이름이 두 줄로 꺾이는 폭(em) — CSS의 .kit-along-line h3와 같다 */
const NAME_EM = 10

export const SceneRow = ({ id, title, lead, photo, items, layout = 'full', onAdd, labels, style }: SceneRowProps) => {
  const text = { ...PUT_LABELS, ...labels }
  const titleId = useId()
  const low = Math.max(0, ...items.map(({ y, h }) => y + h))
  const ratio = photo.height / photo.width
  const putEm = onAdd ? textEm({ text: text.add }) : 0
  // 끝에 놓인 작은 물건의 글은 오른쪽 끝을 물건에 맞춘다 — 왼쪽에 맞추면 화면 밖으로 나간다
  const last = items.at(-1)
  const end = layout === 'full' && last !== undefined && last.x + last.w > 0.94 && last.w < 0.1
  // 화면이 뜨기 전의 어림 — 이름 18 · 값 17 · 담기 15(앞 여백 8) · 설명 14
  const least = rowWidth({
    items: items.map(({ x, w, name, price, note = '' }, index) => ({
      x,
      w,
      text: Math.max(Math.min(textEm({ text: name }), NAME_EM) * 18, textEm({ text: price }) * 17 + (putEm > 0 ? putEm * 15 + 8 : 0), textEm({ text: note }) * 14),
      end: end && index === items.length - 1,
    })),
  })
  const scrollRef = useSettled<HTMLDivElement>(settleLine, items.map(({ name, price, note, added }) => `${name}${price}${note}${added}`).join())

  return (
    <section id={id} className="kit-along" data-layout={layout} aria-labelledby={titleId} style={{ '--kit-along-least': `${least}px`, '--kit-along-from': items[0]?.x ?? 0, ...style } as CSSProperties}>
      <div className="kit-along-head">
        <h2 id={titleId}>{title}</h2>
        {lead && <p>{lead}</p>}
      </div>
      <div ref={scrollRef} className="kit-along-scroll">
        <div className="kit-along-line">
          <img src={photo.src} alt={photo.alt ?? ''} width={photo.width} height={photo.height} loading="lazy" />
          <ul style={{ '--under': (1 - low) * ratio } as CSSProperties}>
            {items.map((item, index) => (
              <li key={item.id} data-end={end && index === items.length - 1 ? '' : undefined} style={{ '--x': item.x, '--w': item.w, '--tall': (low - item.y) * ratio } as CSSProperties}>
                <h3>
                  <a href={item.href}>{item.name}</a>
                </h3>
                <p className="kit-along-price">
                  {item.price} {onAdd && <Put className="kit-along-add" name={item.name} added={item.added} onClick={() => onAdd(item.id)} text={text} />}
                </p>
                {item.note && <p className="kit-along-note">{item.note}</p>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/* ================ 쓰는 장면과 이름표 ================ */

/** x·y는 이름표의 왼쪽 위가 서는 자리(비율) — 물건 바로 아래의 빈 바닥 */
export type SceneTag = { id: string; name: string; note?: string; href: string; x: number; y: number }

/** 파는 물건을 쓰는 장면. 이름표는 보이는 글자가 곧 링크다 — 점이나 더하기 표시를 눌러야 이름이 나오면 무엇을 파는지 모른다 */
export const SceneTags = ({ title, photo, tags, style }: { title?: ReactNode; photo: ScenePhoto; tags: SceneTag[]; style?: TableStyle }) => {
  const titleId = useId()
  const ref = useSettled<HTMLDivElement>(pullInside, tags.map(({ name }) => name).join())
  const scene = (
    <div ref={ref} className="kit-scene-view">
      <img src={photo.src} alt={photo.alt ?? ''} width={photo.width} height={photo.height} loading="lazy" />
      {tags.map(({ id, name, note, href, x, y }) => (
        <a key={id} href={href} style={{ '--x': x, '--y': y } as CSSProperties}>
          <b>{name}</b> {note && <span>{note}</span>}
        </a>
      ))}
    </div>
  )
  if (!title) return <div className="kit-scene" style={style}>{scene}</div>
  return (
    <section className="kit-scene" aria-labelledby={titleId} style={style}>
      <h2 id={titleId} className="kit-scene-title">
        {title}
      </h2>
      {scene}
    </section>
  )
}

/* ================ 치수로 고르는 표 ================ */

/** 옆모습 — 치수(cm든 mm든 하나)와 그림. path는 view 안에 꼭 맞게, src는 여백 없이 자른 오린 사진(검은 그림자로 그린다) */
export type SizeShape = { width: number; height: number } & ({ path: string; view: [number, number]; src?: undefined } | { src: string; path?: undefined })

export type SizeColumn = {
  id: string
  label: string
  /** 폰에서도 늘 서는 칸 — 값 하나만 */
  keep?: boolean
}

export type SizeRow = {
  id: string
  name: string
  href: string
  note?: ReactNode
  shape: SizeShape
  /** by는 차례를 정하는 수. 견줄 수 없으면(접시의 용량) 비우고 text에 "—" */
  cells: Record<string, { text: string; by?: number }>
  added?: boolean
}

export type SizeLabels = PutLabels & {
  name: string
  shape: string
  /** 폰에서 차례를 고르는 칸 */
  order: string
  desc: string
  asc: string
}
const SIZE_LABELS: SizeLabels = { ...PUT_LABELS, name: '이름', shape: '옆모습', order: '차례', desc: '큰 것부터', asc: '작은 것부터' }

type SizeTableProps = {
  id?: string
  title: ReactNode
  columns: SizeColumn[]
  rows: SizeRow[]
  /** 처음 차례 — 비우면 첫 열이 큰 것부터 */
  initial?: { by: string; order?: SortOrder }
  onAdd?: (id: string) => void
  labels?: Partial<SizeLabels>
  style?: TableStyle
}

const Shape = ({ shape }: { shape: SizeShape }) => {
  const size = { '--w': shape.width, '--h': shape.height } as CSSProperties
  if (shape.src !== undefined) return <img className="kit-size-shape" src={shape.src} alt="" loading="lazy" style={size} />
  return (
    <svg className="kit-size-shape" viewBox={`0 0 ${shape.view.join(' ')}`} preserveAspectRatio="none" aria-hidden="true" focusable="false" style={size}>
      <path d={shape.path} />
    </svg>
  )
}

export const SizeTable = ({ id, title, columns, rows, initial, onAdd, labels, style }: SizeTableProps) => {
  const text = { ...SIZE_LABELS, ...labels }
  const titleId = useId()
  const [sort, setSort] = useState<{ by: string; order: SortOrder }>({ by: initial?.by ?? columns[0]?.id ?? '', order: initial?.order ?? 'desc' })
  const shapes = rows.map(({ shape }) => shape)
  // 폰의 이름 아래에는 지금 차례를 정한 값이 선다. 늘 서는 칸(값)으로 줄을 세우면 첫 열의 값
  const now = columns.find(({ id: column, keep }) => column === sort.by && !keep) ?? columns[0]
  const flip = (order: SortOrder): SortOrder => (order === 'desc' ? 'asc' : 'desc')

  return (
    <section id={id} className="kit-size" aria-labelledby={titleId} style={{ '--kit-size-auto': shapeUnit({ shapes, inline: 176, block: 63 }), '--kit-size-auto-phone': shapeUnit({ shapes, inline: 82, block: 42 }), '--widest': Math.max(0, ...shapes.map(({ width }) => width)), ...style } as CSSProperties}>
      <h2 id={titleId} className="kit-size-title">
        {title}
      </h2>
      <div className="kit-size-order">
        <label>
          <span className="kit-sr">{text.order}</span>
          <select value={sort.by} onChange={(event) => setSort({ ...sort, by: event.target.value })}>
            {columns.map((column) => (
              <option key={column.id} value={column.id}>
                {column.label}
              </option>
            ))}
          </select>
          <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="m1 1.5 5 5 5-5" />
          </svg>
        </label>
        <button type="button" onClick={() => setSort({ ...sort, order: flip(sort.order) })}>
          {sort.order === 'desc' ? text.desc : text.asc}
        </button>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">{text.name}</th>
            <th scope="col">{text.shape}</th>
            {columns.map((column) => {
              const on = sort.by === column.id
              return (
                <th key={column.id} scope="col" data-keep={column.keep ? '' : undefined} aria-sort={on ? (sort.order === 'desc' ? 'descending' : 'ascending') : undefined}>
                  <button type="button" onClick={() => setSort({ by: column.id, order: on ? flip(sort.order) : 'desc' })}>
                    {column.label}
                  </button>
                  <span className="kit-size-head">{column.label}</span>
                </th>
              )
            })}
            {onAdd && (
              <th scope="col">
                <span className="kit-sr">{text.add}</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {sortRows({ rows, by: sort.by, order: sort.order }).map((row) => (
            <tr key={row.id}>
              <th scope="row">
                <a href={row.href}>{row.name}</a>
                {row.note && <span className="kit-size-note">{row.note}</span>}
                {now && (
                  <span className="kit-size-now">
                    <span className="kit-sr">{now.label} </span>
                    {row.cells[now.id]?.text}
                  </span>
                )}
              </th>
              <td>
                <Shape shape={row.shape} />
              </td>
              {columns.map((column) => (
                <td key={column.id} data-keep={column.keep ? '' : undefined}>
                  {row.cells[column.id]?.text}
                </td>
              ))}
              {onAdd && (
                <td>
                  <Put className="kit-size-add" name={row.name} added={row.added} onClick={() => onAdd(row.id)} text={text} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

/* ================ 보내는 법 ================ */

/** 왼쪽에 두 줄 말, 오른쪽에 이름과 답 — 배송·바꾸기·쓰는 법. 선이나 상자 없이 글자로만 선다 */
export const SideList = ({ id, title, items, style }: { id?: string; title: ReactNode; items: { label: ReactNode; value: ReactNode }[]; style?: TableStyle }) => {
  const titleId = useId()
  return (
    <section id={id} className="kit-answers" aria-labelledby={titleId} style={style}>
      <h2 id={titleId}>{title}</h2>
      <dl>
        {items.map(({ label, value }, index) => (
          <div key={index}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
