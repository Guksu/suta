import { Fragment, useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-landing.css'
import './screen-kit-landing-heroes.css'
import './screen-kit-landing-scale-board.css'

import { longestEm } from './fitText'
import { clearOf, dragTo, keepInside, keyTo, roomFor, settle, snapTo, tickPath } from './trackValue'

/* screen-kit 소프트웨어·앱 소개 페이지 — 첫 화면 열 가지의 얇은 React 래퍼.
 * 마크업과 접근성 연결, 제목 크기의 어림, 고른 줄·칸·값의 상태만 맡는다. 모양과 "언제 이 꼴인가"는 screen-kit-landing-heroes.css(scale·board는 screen-kit-landing-scale-board.css)의 머리 주석에 있다.
 *
 * 화면 틀(.kit-screen)에 색 한 쌍을 주고 그 안에 머리와 첫 화면을 둔다. 머리는 LandingNav에 kit-land-nav-over를 더한 것이다.
 *   <div className="kit-screen" style={landPanel({ panel: '#1f4fd8', ink: '#ffffff' })}><LandingNav className="kit-land-nav-over" … /><main><LandingHeroJoin … />…</main></div>
 * 쪽의 h1은 여기 하나다. 화면(screen)과 물건(object)은 넣는 자리이고, 화면 속 글자는 실제 크기(13px 이상, 폰의 보조 글자 12px)로 그린다. */

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

/** 크기 변수는 style로 넘긴다 — style={{ '--kit-land-row': '56px' }} */
type HeroStyle = CSSProperties & Partial<Record<`--${string}`, string | number>>

/** 색 바닥과 그 위 글자색 한 쌍. 화면 틀(.kit-screen)에 준다 — 머리도 같은 값을 읽는다. 글자 대비 4.5:1을 지키는 짝으로 고른다 */
export const landPanel = ({ panel, ink = '#ffffff' }: { panel: string; ink?: string }): HeroStyle => ({
  '--kit-land-panel': panel,
  '--kit-land-on-panel': ink,
})

type HeroBase = {
  id?: string
  className?: string
  style?: HeroStyle
  /** 바닥 — panel은 landPanel로 준 색 면, soft는 옅은 회색, plain은 흰 면. join·phone은 주지 않으면 panel이다 */
  floor?: 'panel' | 'soft' | 'plain'
}

type HeroSay = {
  /** 제목. \n에서 줄을 바꾼다 */
  title: string
  /** 폰에서 줄을 다르게 끊을 때 — 낱말은 제목과 같게 둔다. 낱말이 다르면 폰에서 이 글로 바뀐다 */
  titlePhone?: string
  lead?: ReactNode
  /** 버튼 — .kit-button을 쓴 링크나 버튼 하나(둘째는 .kit-button-outline) */
  actions?: ReactNode
  /** 버튼 옆 한 줄(값·조건) */
  note?: ReactNode
}

const TITLE_TRACKING = -0.05

const wordsOf = (text: string) => text.split(/\s+/).filter(Boolean)

/** 줄이 끝나는 낱말의 차례 — "가 나\n다"면 [1] */
const breaksOf = (text: string) => {
  let count = -1
  return text.split('\n').map((line) => (count += wordsOf(line).length))
}

/** 낱말이 같으면 글은 한 벌만 두고 줄바꿈만 폭마다 켠다 — 낭독이 두 번 되지 않는다 */
const titleNodes = ({ title, phone }: { title: string; phone?: string }): ReactNode => {
  const words = wordsOf(title)
  if (phone && wordsOf(phone).join(' ') !== words.join(' ')) {
    return (
      <>
        <span className="kit-land-wide">{titleNodes({ title })}</span>
        <span className="kit-land-narrow">{titleNodes({ title: phone })}</span>
      </>
    )
  }
  const wide = breaksOf(title)
  const narrow = phone ? breaksOf(phone) : wide
  return words.map((word, index) => {
    const last = index === words.length - 1
    const breaks = [wide.includes(index), narrow.includes(index)]
    return (
      <Fragment key={index}>
        {word}
        {!last && ' '}
        {!last && breaks.some(Boolean) && <br className={breaks.every(Boolean) ? undefined : breaks[0] ? 'kit-land-wide' : 'kit-land-narrow'} />}
      </Fragment>
    )
  })
}

/** 가장 긴 줄이 글자 크기의 몇 배인가 — 제목이 자리에 들어가는 크기를 CSS가 이 값으로 셈한다 */
const titleSize = ({ title, titlePhone = title }: Pick<HeroSay, 'title' | 'titlePhone'>): HeroStyle => {
  const [wide, phone] = [title, titlePhone].map((text) => text.split('\n'))
  return {
    '--kit-land-hero-em': longestEm({ lines: wide, tracking: TITLE_TRACKING }).toFixed(2),
    '--kit-land-hero-em-phone': longestEm({ lines: phone, tracking: TITLE_TRACKING }).toFixed(2),
    '--kit-land-hero-lines': wide.length,
    '--kit-land-hero-lines-phone': phone.length,
  }
}

const HeroTitle = ({ id, title, titlePhone, rest }: Pick<HeroSay, 'title' | 'titlePhone'> & { id: string; rest?: ReactNode }) => (
  <h1 id={id} className="kit-land-hero-title">
    {titleNodes({ title, phone: titlePhone })}
    {rest && <span className="kit-land-hero-rest"> {rest}</span>}
  </h1>
)

const HeroActions = ({ actions, note }: Pick<HeroSay, 'actions' | 'note'>) =>
  actions || note ? (
    <div className="kit-land-hero-actions">
      {actions}
      {note && <p className="kit-land-hero-note">{note}</p>}
    </div>
  ) : null

const HeroCopy = ({ titleId, title, titlePhone, lead, actions, note, rest, children }: HeroSay & { titleId: string; rest?: ReactNode; children?: ReactNode }) => (
  <div className="kit-land-hero-copy">
    <HeroTitle id={titleId} title={title} titlePhone={titlePhone} rest={rest} />
    {lead && <p className="kit-land-hero-lead">{lead}</p>}
    {children}
    <HeroActions actions={actions} note={note} />
  </div>
)

const Hero = ({ id, className, style, floor, layout, titleId, say, size, children }: HeroBase & { layout: string; titleId: string; say: Pick<HeroSay, 'title' | 'titlePhone'>; size?: string; children: ReactNode }) => (
  <section id={id} className={cx('kit-land-hero', className)} data-layout={layout} data-floor={floor} data-size={size} aria-labelledby={titleId} style={{ ...titleSize(say), ...style }}>
    {children}
  </section>
)

/* ================ 제품 화면 틀 ================ */

type LandingScreenProps = {
  /** 실제 크기로 그린 화면. 13px보다 작은 글자를 두지 않는다 */
  children: ReactNode
  /** 폰에서 다르게 그린 것. 없으면 왼쪽 위부터 실제 크기로 잘린다 */
  narrow?: ReactNode
  /** 보이는 것 한 문장. 주면 그림으로 읽히므로 안에 버튼을 넣지 않는다. 정말 눌리는 화면이면 비운다 */
  label?: string
  /** 화면을 내보내는 쪽 — end(오른쪽과 아래), bottom(아래). 주지 않으면 네 모서리를 다 그린다 */
  cut?: 'end' | 'bottom'
  /** 틀 — line(1px 선, 기본)이나 plate(한 단계 어두운 단색 판) */
  edge?: 'line' | 'plate'
  /** 폰에서 자를 화면의 실제 폭(px) */
  width?: number
  /** 폰에서 건너뛸 왼쪽(px) — 왼쪽 메뉴의 폭을 준다 */
  skip?: number
  className?: string
  style?: HeroStyle
}

/** 제품 화면 틀 — 왼쪽 위 모서리만 온전하고 오른쪽·아래로 나간다 */
export const LandingScreen = ({ children, narrow, label, cut, edge = 'line', width, skip, className, style }: LandingScreenProps) => (
  <div
    className={cx('kit-land-screen', className)}
    data-cut={cut}
    data-edge={edge === 'plate' ? edge : undefined}
    role={label ? 'img' : undefined}
    aria-label={label}
    style={{ ...(width && { '--kit-land-screen-width': `${width}px` }), ...(skip && { '--kit-land-screen-skip': `${skip}px` }), ...style }}
  >
    <div className="kit-land-screen-in">{children}</div>
    {narrow && <div className="kit-land-narrow">{narrow}</div>}
  </div>
)

const PhoneStatus = ({ time }: { time: string }) => (
  <div className="kit-land-phone-status" aria-hidden="true">
    <span>{time}</span>
    <svg viewBox="0 0 68 14" fill="currentColor">
      <path d="M0 10h3v4H0zM5 7h3v7H5zM10 4h3v10h-3zM15 1h3v13h-3z" />
      <path d="M32 3.2c2.5 0 4.8 1 6.5 2.6l1.5-1.6A11.5 11.5 0 0 0 32 1a11.5 11.5 0 0 0-8 3.2l1.5 1.6A9.4 9.4 0 0 1 32 3.2Zm0 4.3c1.4 0 2.6.5 3.5 1.4L37 7.3a7.2 7.2 0 0 0-10 0l1.5 1.6c.9-.9 2.1-1.4 3.5-1.4Zm0 3.7c-.7 0-1.3.3-1.8.7L32 14l1.8-2.1c-.5-.4-1.1-.7-1.8-.7Z" />
      <path d="M48.5 1h14A2.5 2.5 0 0 1 65 3.5v7a2.5 2.5 0 0 1-2.5 2.5h-14a2.5 2.5 0 0 1-2.5-2.5v-7A2.5 2.5 0 0 1 48.5 1Zm0 1.2c-.7 0-1.3.6-1.3 1.3v7c0 .7.6 1.3 1.3 1.3h14c.7 0 1.3-.6 1.3-1.3v-7c0-.7-.6-1.3-1.3-1.3zM48.6 3.6h11v6.8h-11zM66 5c.9.3 1.5 1.1 1.5 2S66.9 8.7 66 9z" fillRule="evenodd" />
    </svg>
  </div>
)

type LandingPhoneProps = {
  children: ReactNode
  /** 상태 줄의 시각. false면 상태 줄을 그리지 않는다 */
  time?: string | false
  /** 보이는 것 한 문장. 주면 그림으로 읽힌다 */
  label?: string
  /** 아래로 잘리는 판. 주지 않으면 네 변을 다 그린다 */
  cut?: 'bottom'
  /** none은 테두리 없이 면만 — 색 바닥 위에 화면이 바로 앉는다 */
  frame?: 'none'
  /** 폰의 폭(px) */
  width?: number
  className?: string
  style?: HeroStyle
}

/** 폰 틀 — 테두리와 모서리는 폭에서 셈한다 */
export const LandingPhone = ({ children, time = '9:41', label, cut, frame, width, className, style }: LandingPhoneProps) => (
  <div className={cx('kit-land-phone', className)} data-cut={cut} data-frame={frame} role={label ? 'img' : undefined} aria-label={label} style={{ ...(width && { '--kit-land-phone-width': `${width}px` }), ...style }}>
    {time !== false && <PhoneStatus time={time} />}
    {children}
  </div>
)

/* ================ join — 물건과 화면이 맞물린다 ================ */

export type LandingJoinRow = {
  id: string
  /** 물건(종이)의 한 줄 */
  object: ReactNode
  /** 제품의 한 줄 — 물건의 값과 하나도 다르면 안 된다 */
  screen: ReactNode
}

type LandingHeroJoinProps = HeroBase &
  HeroSay & {
    /** 물건의 머리 — 높이는 폰의 머리와 달라도 된다 */
    objectHead?: ReactNode
    /** 폰의 머리(합계·고른 줄의 자세한 값). 고른 줄을 받는 함수면 줄을 고를 때 함께 바뀐다 */
    phoneHead?: ReactNode | ((row: LandingJoinRow) => ReactNode)
    /** 열 개 안팎 — 첫 화면 바닥에서 잘린다 */
    rows: LandingJoinRow[]
    /** 처음 켜 둘 줄. 없으면 첫 줄 */
    defaultRow?: string
    onRow?: (id: string) => void
    /** 폰 화면의 낭독 이름 */
    phoneLabel?: string
    time?: string | false
  }

/** 물건의 줄과 폰의 줄이 같은 높이로 맞물리고, 고른 줄이 양쪽에서 함께 켜진다 */
export const LandingHeroJoin = ({ objectHead, phoneHead, rows, defaultRow, onRow, phoneLabel = '앱 화면', time = '9:41', id, className, style, floor = 'panel', ...say }: LandingHeroJoinProps) => {
  const titleId = useId()
  const listRef = useRef<HTMLOListElement>(null)
  const [picked, setPicked] = useState(defaultRow ?? rows[0]?.id)
  const current = rows.find((row) => row.id === picked) ?? rows[0]

  const pick = (next: string) => {
    setPicked(next)
    onRow?.(next)
  }

  // 첫 화면 바닥에서 잘린 줄은 눌 수도 볼 수도 없다 — Tab이 보이지 않는 줄로 들어가지 않게 뺀다
  useEffect(
    function skipRowsBelowTheCut() {
      const list = listRef.current
      const hero = list?.closest('.kit-land-hero')
      if (!list || !hero || typeof ResizeObserver === 'undefined') return undefined
      const observer = new ResizeObserver(() => {
        const floorLine = hero.getBoundingClientRect().bottom
        for (const item of list.children) (item as HTMLElement).inert = item.getBoundingClientRect().top + 24 > floorLine
      })
      observer.observe(hero)
      return () => observer.disconnect()
    },
    [rows.length],
  )

  return (
    <Hero id={id} className={className} style={style} floor={floor} layout="join" titleId={titleId} say={say}>
      <HeroCopy titleId={titleId} {...say} />
      <div className="kit-land-object" aria-hidden="true">
        <div className="kit-land-object-head">{objectHead}</div>
        <ol className="kit-land-rows">
          {rows.map((row) => (
            <li key={row.id} className="kit-land-row" data-on={row.id === current?.id || undefined} onClick={() => pick(row.id)}>
              {row.object}
            </li>
          ))}
        </ol>
      </div>
      <div className="kit-land-phone" data-cut="bottom" role="group" aria-label={phoneLabel}>
        <div className="kit-land-phone-head">
          {time !== false && <PhoneStatus time={time} />}
          {typeof phoneHead === 'function' ? current && phoneHead(current) : phoneHead}
        </div>
        <ol ref={listRef} className="kit-land-rows">
          {rows.map((row) => (
            <li key={row.id}>
              <button type="button" className="kit-land-row" aria-pressed={row.id === current?.id} onClick={() => pick(row.id)}>
                {row.screen}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </Hero>
  )
}

/* ================ scale — 눈금 위에 선다 ================ */

export type LandingScaleItem = {
  id: string
  /** 낭독 이름 — "비빔국수, 가게에서의 거리" */
  name: string
  /** 처음 서는 값 */
  at: number
  /** 물건 — 배경을 딴 사진. 바닥이 파일의 아래 끝에 닿게 자른다 */
  object: ReactNode
  /** 넓은 웹(1180부터)에서만 세울 물건 — 폰과 좁은 창에서는 둘만 남겨야 끌 자리가 생긴다 */
  wideOnly?: boolean
  /** 물건의 높이(무대의 몇 배) */
  tall?: number
  tallPhone?: number
  /** 끌 수 있는 범위. 제목·폰·옆 물건 앞에서는 스스로 멈춘다 */
  min?: number
  max?: number
  /** 그 값에서의 결과 — 물건 머리 위의 큰 글자와 그 아래 작은 글자 */
  result: (at: number) => { value: string; label?: string }
}

type LandingHeroScaleProps = HeroBase &
  HeroSay & {
    items: LandingScaleItem[]
    from?: number
    to: number
    /** 폰에서 보이는 끝 — 눈금의 범위를 줄여 물건을 그대로 세운다 */
    toPhone?: number
    step: number
    /** 작은 눈금과 큰 눈금(숫자가 붙는 곳)의 간격 */
    minor: number
    major: number
    /** 손잡이와 눈금의 글자 — 1.5를 "1.5km"로 */
    format: (at: number) => string
    /** 낭독할 값. 없으면 format을 쓴다 */
    speak?: (at: number) => string
    /** 눈금 왼쪽 끝에 붙는 이름("가게 문") */
    startLabel?: ReactNode
    /** 눈금 오른쪽 끝의 안내("그릇을 끌어 보세요") — 웹에서만 보이고, 그 자리의 눈금 이름은 숨는다 */
    hint?: ReactNode
    /** 바탕을 값에 따라 몇 겹으로 짙게 나누는 폭. 0이면 나누지 않는다 */
    band?: number
    /** 옆 물건과 띄울 값. 없으면 두 물건의 폭에서 셈한다 */
    gap?: number
    /** 눈금 위에 선 폰 — 값을 받는 함수면 물건을 끌 때 함께 바뀐다 */
    phone?: ReactNode | ((values: Record<string, number>) => ReactNode)
    phoneLabel?: string
    time?: string | false
    onChange?: (values: Record<string, number>) => void
  }

/** 화면에서 잰 자리(값의 단위) — 눈금의 끝, 물건마다 갈 수 있는 왼쪽·오른쪽 끝, 머리 위 결과 글자의 폭.
 * 옆 물건과의 거리는 결과 글자가 지킨다. 물건의 폭으로 막으면 큰 물건 셋이 서로 끼어 한 걸음도 움직이지 못한다 */
type ScaleRoom = { until: number; hidden: boolean[]; widths: number[]; starts: number[]; ends: number[] }

/** 글자가 실제로 그려진 줄과 버튼의 자리. 묶음 전체의 상자로 재면 짧은 줄 옆의 빈자리까지 막는다 */
const linesOf = (copy: Element) => {
  const texts = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT)
  const words = document.createRange()
  const lines = [...copy.querySelectorAll('a, button')].map((node) => node.getBoundingClientRect())
  while (texts.nextNode()) {
    words.selectNodeContents(texts.currentNode)
    lines.push(...words.getClientRects())
  }
  return lines.filter((line) => line.width > 0)
}

/** 자리가 곧 값인 첫 화면 — 물건을 끌거나 화살표 키로 옮기면 머리 위의 결과와 폰이 함께 바뀐다 */
export const LandingHeroScale = ({ items, from = 0, to, toPhone, step, minor, major, format, speak = format, startLabel, hint, band = 0, gap, phone, phoneLabel, time, onChange, id, className, style, floor, ...say }: LandingHeroScaleProps) => {
  const titleId = useId()
  const stageRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ index: number; x: number; start: number } | null>(null)
  const [values, setValues] = useState(() => items.map((item) => item.at))
  const [dragging, setDragging] = useState<number | null>(null)
  const [room, setRoom] = useState<ScaleRoom>({ until: to, hidden: items.map(() => false), widths: items.map(() => 0), starts: items.map(() => from), ends: items.map(() => to) })

  // 좁은 화면에서 폰과 옆 물건을 덮지 않게 물린 자리. 받은 값은 그대로 두어 화면이 넓어지면 돌아간다
  const live = items.map((_, index) => index).filter((index) => !room.hidden[index]) // 폰에서 빠진 물건은 자리도 차지하지 않는다
  const standing = live.map((index) => values[index])
  const furthest = live[standing.indexOf(Math.max(...standing))] ?? 0
  const placed = settle({ values: standing, sizes: live.map((index) => room.widths[index]), from, step, min: live.map((index) => room.starts[index]), max: room.ends[furthest] })
  const shown = values.map((value, index) => placed[live.indexOf(index)] ?? value)
  const byId = Object.fromEntries(items.map((item, index) => [item.id, shown[index]]))

  const rangeOf = (index: number) => {
    if (room.hidden[index]) return { min: from, max: room.until }
    const { min, max } = roomFor({
      index: live.indexOf(index),
      values: placed,
      min: Math.max(items[index].min ?? from, room.starts[index]),
      max: Math.min(items[index].max ?? room.until, room.ends[index]),
      gap: (other) => gap ?? (room.widths[index] + room.widths[live[other]]) / 2,
    })
    // 지금 자리가 범위 밖이면(좁은 화면) 범위를 지금 자리까지 넓힌다 — 낭독 값이 최솟값보다 작아지지 않게
    const inside = { step, base: from, min: Math.min(min, shown[index]), max: Math.max(max, shown[index]) }
    return { min: snapTo({ value: inside.min, ...inside }), max: snapTo({ value: inside.max, ...inside }) }
  }

  const move = ({ index, next }: { index: number; next: number }) => {
    if (next === shown[index]) return
    const moved = shown.map((value, at) => (at === index ? next : value))
    setValues(moved)
    onChange?.(Object.fromEntries(items.map((item, at) => [item.id, moved[at]])))
  }

  // 화면 폭에 따라 눈금의 끝, 제목과 폰이 막는 자리, 물건의 폭이 달라진다 — 화면에서 재야 안다. 사진이 늦게 떠도 다시 잰다
  useEffect(
    function measureRoom() {
      const stage = stageRef.current
      if (!stage || typeof ResizeObserver === 'undefined') return undefined
      const nodes = [...stage.querySelectorAll<HTMLElement>('.kit-land-scale-item')]
      const copy = stage.querySelector('.kit-land-hero-copy')
      const measure = () => {
        const box = stage.getBoundingClientRect()
        if (!box.width) return
        const until = Number(getComputedStyle(stage).getPropertyValue('--_until')) || to
        const perPixel = (until - from) / box.width
        const blocks = copy ? linesOf(copy) : []
        const device = stage.parentElement?.querySelector(':scope > .kit-land-phone')?.getBoundingClientRect()
        const wall = device && device.top < box.bottom - 80 ? device.left - 12 : box.right - 8
        const halves = nodes.map((node) => (node.offsetWidth / 2) * perPixel)
        const labels = nodes.map((node) => node.querySelector<HTMLElement>('.kit-land-scale-result'))
        // 머리 위 글자와 물건은 높이도 폭도 다르다 — 따로 견줘야 물건이 글 바로 옆까지 간다
        const clear = nodes.map((node, index) => {
          const { top } = node.getBoundingClientRect()
          const parts = [
            { top, half: (labels[index]?.offsetWidth ?? 0) / 2 },
            { top: top + (labels[index]?.offsetHeight ?? 0), half: node.offsetWidth / 2 },
          ]
          return clearOf({ blocks, parts, pad: 14 }) - box.left
        })
        setRoom({
          until,
          hidden: nodes.map((node) => node.offsetWidth === 0),
          widths: labels.map((label) => ((label?.offsetWidth ?? 0) + 14) * perPixel),
          starts: halves.map((half, index) => from + Math.max(8 * perPixel + half, clear[index] * perPixel)),
          ends: halves.map((half) => from + (wall - box.left) * perPixel - half),
        })
      }
      const observer = new ResizeObserver(measure)
      for (const node of [stage, copy, ...nodes]) if (node) observer.observe(node)
      return () => observer.disconnect()
    },
    [from, items.length, to],
  )

  // 화면 끝에 선 물건의 결과 글자가 잘리지 않게 안쪽으로 민다
  useEffect(function keepResultsInside() {
    const stage = stageRef.current
    if (!stage) return
    for (const node of stage.querySelectorAll<HTMLElement>('.kit-land-scale-item')) {
      const label = node.querySelector<HTMLElement>('.kit-land-scale-result')
      if (label) node.style.setProperty('--kit-land-shift', `${keepInside({ center: node.offsetLeft, size: label.offsetWidth, room: stage.clientWidth, pad: 16 })}px`)
    }
  })

  const onPointerDown = ({ index, event }: { index: number; event: PointerEvent<HTMLElement> }) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { index, x: event.clientX, start: shown[index] }
    setDragging(index)
  }

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const held = drag.current
    if (!held) return
    move({ index: held.index, next: dragTo({ start: held.start, delta: event.clientX - held.x, width: stageRef.current?.clientWidth ?? 0, from, to: room.until, step, ...rangeOf(held.index) }) })
  }

  const release = () => {
    drag.current = null
    setDragging(null)
  }

  const onKeyDown = ({ index, event }: { index: number; event: KeyboardEvent<HTMLElement> }) => {
    const next = keyTo({ key: event.key, value: shown[index], from, step, ...rangeOf(index) })
    if (next === null) return
    event.preventDefault()
    move({ index, next })
  }

  const marks = Array.from({ length: Math.floor((to - from) / major + 1e-9) + 1 }, (_, index) => snapTo({ value: from + index * major, step: major, min: from, max: to }))

  return (
    <Hero
      id={id}
      className={className}
      floor={floor}
      layout="scale"
      titleId={titleId}
      say={say}
      style={{ '--kit-land-from': from, '--kit-land-to': to, ...(toPhone !== undefined && { '--kit-land-to-phone': toPhone }), ...(band > 0 && { '--kit-land-bands': band }), ...(typeof hint === 'string' && { '--kit-land-hint': `${Math.ceil(longestEm({ lines: [hint] }) * 14)}px` }), ...style }}
    >
      <div ref={stageRef} className="kit-land-scale">
        {band > 0 && (
          <div className="kit-land-bands" aria-hidden="true">
            {Array.from({ length: Math.min(4, Math.ceil((to - from) / band)) }, (_, index) => (
              <i key={index} />
            ))}
          </div>
        )}
        <HeroCopy titleId={titleId} {...say} />
        {items.map((item, index) => {
          const at = shown[index]
          const { value, label } = item.result(at)
          const { min, max } = rangeOf(index)
          return (
            <div
              key={item.id}
              className="kit-land-scale-item"
              data-drag={dragging === index || undefined}
              data-wide={item.wideOnly || undefined}
              style={{ '--kit-land-at': at, ...(item.tall && { '--kit-land-tall': item.tall }), ...(item.tallPhone && { '--kit-land-tall-phone': item.tallPhone }) } as HeroStyle}
              onPointerDown={(event) => onPointerDown({ index, event })}
              onPointerMove={onPointerMove}
              onPointerUp={release}
              onPointerCancel={release}
            >
              <p className="kit-land-scale-result" aria-hidden="true">
                <b>{value}</b>
                {label && <span>{label}</span>}
              </p>
              {item.object}
              <span
                className="kit-land-handle"
                role="slider"
                tabIndex={0}
                aria-label={item.name}
                aria-valuemin={min}
                aria-valuemax={max}
                aria-valuenow={at}
                aria-valuetext={[speak(at), label, value].filter(Boolean).join(', ')}
                onKeyDown={(event) => onKeyDown({ index, event })}
              >
                {format(at)}
              </span>
            </div>
          )
        })}
        <div className="kit-land-rule" aria-hidden="true">
          <svg viewBox={`0 0 ${to - from} 22`} preserveAspectRatio="none">
            <path d={tickPath({ from, to, minor, major, short: 9, long: 22 })} />
          </svg>
          {startLabel && <span data-at="start">{startLabel}</span>}
          {marks.map((mark) =>
            startLabel && mark === from ? null : (
              <span key={mark} style={{ '--kit-land-at': mark } as HeroStyle}>
                {format(mark)}
              </span>
            ),
          )}
          {hint && <span data-at="end">{hint}</span>}
        </div>
      </div>
      {phone && (
        <LandingPhone label={phoneLabel} time={time}>
          {typeof phone === 'function' ? phone(byId) : phone}
        </LandingPhone>
      )}
    </Hero>
  )
}

/* ================ board — 화면 전체가 그 판 ================ */

export type LandingBoardCell = {
  id: string
  /** 1부터 센 열과 줄 */
  col: number
  row: number
  cols?: number
  rows?: number
  /** fill은 강조색, soft는 옅은 강조. 없으면 빈칸 위의 글자다 */
  state?: 'fill' | 'soft'
  value?: ReactNode
  note?: ReactNode
  /** 주면 눌리는 칸이 된다. 켜짐·꺼짐은 pressed로 */
  onClick?: () => void
  pressed?: boolean
  /** 화면의 글자만으로 모자랄 때의 낭독 이름 */
  label?: string
}

type LandingHeroBoardProps = HeroBase &
  Omit<HeroSay, 'note'> & {
    /** 판의 이름 — "이번 주 반죽" */
    label: string
    /** 열의 머리 — 요일·날짜 */
    head: ReactNode[]
    /** 왼쪽 줄 이름 — 시각. 비우면 그리지 않는다. 줄마다 하나씩, 건너뛸 줄은 null */
    side?: ReactNode[]
    rows: number
    cells: LandingBoardCell[]
    /** 제목이 앉는 빈칸 — 왼쪽 위에서부터 */
    titleCols?: number
    titleRows?: number
    /** 아래 줄 — 지금 상태를 답하는 한 문장과 무엇을 하면 바뀌는지 */
    answer?: ReactNode
    how?: ReactNode
  }

/** 그 일의 판이 첫 화면이고 제목이 정말 비어 있는 칸에 앉는다 */
export const LandingHeroBoard = ({ label, head, side, rows, cells, titleCols = 3, titleRows = 3, answer, how, actions, id, className, style, floor, ...say }: LandingHeroBoardProps) => {
  const titleId = useId()
  return (
    <Hero
      id={id}
      className={className}
      floor={floor}
      layout="board"
      titleId={titleId}
      say={say}
      style={{ '--kit-land-cols': head.length, '--kit-land-rows': rows, '--kit-land-title-cols': titleCols, '--kit-land-title-rows': titleRows, ...style }}
    >
      <ol className="kit-land-board-head">
        {head.map((name, index) => (
          <li key={index}>{name}</li>
        ))}
      </ol>
      <div className="kit-land-board" role="group" aria-label={label}>
        {side && (
          <ol className="kit-land-board-side" aria-hidden="true">
            {side.map((name, index) => (
              <li key={index}>{name}</li>
            ))}
          </ol>
        )}
        <HeroCopy titleId={titleId} {...say} />
        {cells.map(({ id: key, col, row, cols: wide = 1, rows: tall = 1, state, value, note, onClick, pressed, label: name }) => {
          const inside = (
            <>
              {value !== undefined && <b>{value}</b>}
              {value !== undefined && note && ' '}
              {note && <small>{note}</small>}
            </>
          )
          const area = { gridArea: `${row} / ${col} / span ${tall} / span ${wide}` }
          return onClick ? (
            <button key={key} type="button" className="kit-land-cell" data-state={state} aria-pressed={pressed} aria-label={name} style={area} onClick={onClick}>
              {inside}
            </button>
          ) : (
            <div key={key} className="kit-land-cell" data-state={state} style={area}>
              {inside}
            </div>
          )
        })}
      </div>
      {(answer || actions) && (
        <div className="kit-land-board-bar">
          <p className="kit-land-board-answer" aria-live="polite">
            <b>{answer}</b>
            {how && <span>{how}</span>}
          </p>
          {actions}
        </div>
      )}
    </Hero>
  )
}

/* ================ answer — 첫 화면에서 답이 나온다 ================ */

type LandingAskProps = {
  label: ReactNode
  value: string
  onChange: (value: string) => void
  unit?: ReactNode
  inputMode?: 'numeric' | 'decimal' | 'text'
  maxLength?: number
}

/** 값 하나를 적는 줄 */
export const LandingAsk = ({ label, value, onChange, unit, inputMode = 'numeric', maxLength = 6 }: LandingAskProps) => (
  <label className="kit-land-ask-row">
    <span>{label}</span>
    <span className="kit-land-ask-value">
      <input value={value} inputMode={inputMode} maxLength={maxLength} autoComplete="off" onChange={(event) => onChange(event.target.value)} />
      {unit}
    </span>
  </label>
)

type LandingAskOptionsProps = {
  legend: ReactNode
  options: { id: string; label: ReactNode }[]
  value: string
  onChange: (id: string) => void
}

/** 서너 가지 중 하나를 고르는 줄 */
export const LandingAskOptions = ({ legend, options, value, onChange }: LandingAskOptionsProps) => {
  const name = useId()
  return (
    <fieldset className="kit-land-ask-row">
      <legend>{legend}</legend>
      <div className="kit-land-ask-options">
        {options.map((option) => (
          <label key={option.id}>
            <input type="radio" name={name} checked={option.id === value} onChange={() => onChange(option.id)} />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

type LandingHeroAnswerProps = HeroBase &
  HeroSay & {
    /** 조작 칸 — LandingAsk·LandingAskOptions 둘이나 셋. 처음부터 값이 들어 있어야 한다 */
    ask: ReactNode
    askLabel: string
    onSubmit?: () => void
    /** 답 하나. how는 그 답이 나온 셈 두세 줄(넣은 값 × 정한 값) — 색 면의 위쪽에 놓인다 */
    result: { label?: ReactNode; value: string; unit?: string; note?: ReactNode; how?: { label: ReactNode; value: ReactNode }[] }
  }

/** 답이 글자 크기의 몇 배인가 — 숫자가 넓은 글꼴에서도 면을 넘지 않게 1할 넉넉히 */
const answerEm = ({ value, unit }: { value: string; unit?: string }) =>
  (1.1 * (longestEm({ lines: [value], tracking: -0.055 }) + (unit ? 0.42 * longestEm({ lines: [unit] }) + 0.06 : 0))).toFixed(2)

/** 값을 바꾸면 색 면의 큰 답이 바로 바뀐다 */
export const LandingHeroAnswer = ({ ask, askLabel, onSubmit, result, actions, note, id, className, style, floor, ...say }: LandingHeroAnswerProps) => {
  const titleId = useId()
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit?.()
  }
  return (
    <Hero id={id} className={className} style={style} floor={floor} layout="answer" titleId={titleId} say={say}>
      <HeroCopy titleId={titleId} {...say} />
      <form className="kit-land-ask" aria-label={askLabel} onSubmit={submit}>
        {ask}
        <HeroActions actions={actions} note={note} />
      </form>
      <output className="kit-land-result" style={{ '--kit-land-result-em': answerEm(result) } as HeroStyle}>
        {result.label && <span>{result.label}</span>}{' '}
        <b>
          {result.value}
          {result.unit && <small>{result.unit}</small>}
        </b>{' '}
        {result.note && <span>{result.note}</span>}
      </output>
      {result.how && (
        <dl className="kit-land-result-how">
          {result.how.map((step, index) => (
            <div key={index}>
              <dt>{step.label}</dt>
              <dd>{step.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </Hero>
  )
}

/* ================ sheet — 페이지가 곧 그 제품 ================ */

export type LandingAppLink = { label: ReactNode; href: string; icon?: ReactNode; current?: boolean }

type LandingHeroSheetProps = HeroBase &
  HeroSay & {
    /** 제품의 도구 줄 — 이름과 시작 버튼 */
    bar: ReactNode
    /** 제품의 왼쪽 메뉴 — 진짜 링크. 폰에서는 도구 줄 아래 한 줄이 된다 */
    links: LandingAppLink[]
    linksLabel?: string
    /** 제품의 목록 열(웹에서만 보인다) */
    list?: ReactNode
    /** 종이 위, 소개 아래에 이어지는 것 — 제품으로 쓴 내용 */
    children?: ReactNode
  }

/** 바닥이 제품이고 소개가 그 위의 종이 한 장이다. 상단 바를 따로 두지 않는다 */
export const LandingHeroSheet = ({ bar, links, linksLabel = '메뉴', list, children, id, className, style, floor, ...say }: LandingHeroSheetProps) => {
  const titleId = useId()
  return (
    <Hero id={id} className={className} style={style} floor={floor} layout="sheet" titleId={titleId} say={say}>
      <div className="kit-land-app">
        <header className="kit-land-app-bar">{bar}</header>
        <nav className="kit-land-app-side" aria-label={linksLabel}>
          {links.map((link, index) => (
            <a key={index} className="kit-land-app-item" href={link.href} aria-current={link.current ? 'page' : undefined}>
              {link.icon}
              {link.label}
            </a>
          ))}
        </nav>
        {list && <div className="kit-land-app-list">{list}</div>}
      </div>
      <div className="kit-land-sheet">
        <HeroCopy titleId={titleId} {...say} />
        {children}
      </div>
    </Hero>
  )
}

/* ================ outputs — 만든 것이 먼저 ================ */

type LandingHeroOutputsProps = HeroBase &
  HeroSay & {
    /** 서로 다른 일 셋 — 왼쪽·가운데·오른쪽 차례. label은 보이는 것 한 문장 */
    outputs: { id: string; view: ReactNode; label: string }[]
    outputsLabel?: string
  }

/** 만든 것 셋을 서로 다른 높이로, 좌우는 화면 밖으로 */
export const LandingHeroOutputs = ({ outputs, outputsLabel = '만든 것', id, className, style, floor, ...say }: LandingHeroOutputsProps) => {
  const titleId = useId()
  const listRef = useRef<HTMLUListElement>(null)
  const [scrolls, setScrolls] = useState(false)

  // 폰에서만 옆으로 넘긴다. 가운데 것부터 보이고, 넘길 수 있을 때만 키보드로 들어간다
  useEffect(function startFromTheMiddle() {
    const list = listRef.current
    if (!list || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(() => {
      const wide = getComputedStyle(list).overflowX === 'auto' && list.scrollWidth > list.clientWidth
      setScrolls(wide)
      const middle = list.children[1] as HTMLElement | undefined
      if (wide && middle && list.scrollLeft === 0) list.scrollLeft = middle.offsetLeft - (list.clientWidth - middle.offsetWidth) / 2
    })
    observer.observe(list)
    return () => observer.disconnect()
  }, [])

  return (
    <Hero id={id} className={className} style={style} floor={floor} layout="outputs" titleId={titleId} say={say}>
      <HeroCopy titleId={titleId} {...say} />
      <ul ref={listRef} className="kit-land-outputs" aria-label={outputsLabel} tabIndex={scrolls ? 0 : undefined}>
        {outputs.map((output) => (
          <li key={output.id}>
            <div role="img" aria-label={output.label}>
              {output.view}
            </div>
          </li>
        ))}
      </ul>
    </Hero>
  )
}

/* ================ bleed — 옆으로 흘려 보낸 큰 화면 ================ */

export type LandingPick = {
  id: string
  label: ReactNode
  /** 오른쪽 끝의 값 — 웹에서만 보인다 */
  detail?: ReactNode
  screen: ReactNode
  /** 폰에서 다르게 그린 것 */
  narrow?: ReactNode
  /** 그 화면에 보이는 것 한 문장 */
  screenLabel?: string
}

type LandingHeroBleedProps = HeroBase &
  HeroSay & {
    /** 고르면 오른쪽이 바뀐다. 하나면 고르는 줄을 그리지 않는다 */
    picks: LandingPick[]
    picksLabel?: string
    defaultPick?: string
    onPick?: (id: string) => void
    /** 화면 틀의 값 — edge·width·skip */
    screen?: Pick<LandingScreenProps, 'edge' | 'width' | 'skip' | 'style'>
  }

/** 왼쪽에서 고르면 오른쪽으로 흘려 보낸 큰 화면이 바뀐다 */
export const LandingHeroBleed = ({ picks, picksLabel = '보기', defaultPick, onPick, screen, id, className, style, floor, ...say }: LandingHeroBleedProps) => {
  const titleId = useId()
  const name = useId()
  const [picked, setPicked] = useState(defaultPick ?? picks[0]?.id)
  const current = picks.find((pick) => pick.id === picked) ?? picks[0]
  return (
    <Hero id={id} className={className} style={style} floor={floor} layout="bleed" titleId={titleId} say={say}>
      <HeroCopy titleId={titleId} {...say} />
      {picks.length > 1 && (
        <fieldset className="kit-land-picks">
          <legend>{picksLabel}</legend>
          {picks.map((pick) => (
            <label key={pick.id}>
              <input
                type="radio"
                name={name}
                checked={pick.id === current?.id}
                onChange={() => {
                  setPicked(pick.id)
                  onPick?.(pick.id)
                }}
              />
              <span>{pick.label}</span>
              {pick.detail && <small>{pick.detail}</small>}
            </label>
          ))}
        </fieldset>
      )}
      <LandingScreen {...screen} cut="end" label={current?.screenLabel} narrow={current?.narrow}>
        {current?.screen}
      </LandingScreen>
    </Hero>
  )
}

/* ================ top — 왼쪽 위 작은 제목, 나머지는 화면 ================ */

type LandingHeroTopProps = HeroBase &
  HeroSay & {
    /** 제목에 이어지는 회색 문장 */
    rest?: ReactNode
    /** 글 오른쪽 끝의 링크 하나 */
    aside?: { label: ReactNode; href: string }
    /** LandingScreen — cut="bottom" */
    children: ReactNode
  }

/** 제목은 작게, 나머지는 여백에서 여백까지 가는 화면 */
export const LandingHeroTop = ({ rest, aside, children, id, className, style, floor, ...say }: LandingHeroTopProps) => {
  const titleId = useId()
  return (
    <Hero id={id} className={className} style={style} floor={floor} layout="top" titleId={titleId} say={say}>
      <HeroCopy titleId={titleId} {...say} rest={rest}>
        {aside && (
          <a className="kit-land-hero-aside" href={aside.href}>
            {aside.label}
          </a>
        )}
      </HeroCopy>
      {children}
    </Hero>
  )
}

/* ================ phone — 가운데 선 폰, 글은 양쪽 ================ */

type LandingHeroPhoneProps = HeroBase &
  HeroSay & {
    /** 폰 화면 — 큰 숫자(34)와 라벨(16)이 모인 화면 하나 */
    children: ReactNode
    phoneLabel: string
    time?: string | false
    frame?: LandingPhoneProps['frame']
  }

/** 폰 하나가 가운데 서고 제목은 왼쪽 끝, 설명과 버튼은 오른쪽 끝 */
export const LandingHeroPhone = ({ title, titlePhone, lead, actions, note, children, phoneLabel, time, frame = 'none', floor = 'panel', ...base }: LandingHeroPhoneProps) => {
  const titleId = useId()
  return (
    <Hero {...base} floor={floor} layout="phone" titleId={titleId} say={{ title, titlePhone }}>
      <HeroTitle id={titleId} title={title} titlePhone={titlePhone} />
      <div className="kit-land-hero-side">
        {lead && <p className="kit-land-hero-lead">{lead}</p>}
        <HeroActions actions={actions} note={note} />
      </div>
      <LandingPhone label={phoneLabel} time={time} frame={frame} cut="bottom">
        {children}
      </LandingPhone>
    </Hero>
  )
}

/* ================ words — 문장 하나 ================ */

type LandingHeroWordsProps = HeroBase &
  HeroSay & {
    /** paragraph는 제목과 이어지는 회색 문장이 한 문단(48~52), declare는 두 줄 선언(120 안팎) */
    size?: 'paragraph' | 'declare'
    /** paragraph에서 제목에 이어지는 문장들 */
    rest?: ReactNode
  }

/** 하는 일의 낱말이 든 문장 하나로 선다 */
export const LandingHeroWords = ({ size = 'declare', rest, id, className, style, floor, ...say }: LandingHeroWordsProps) => {
  const titleId = useId()
  return (
    <Hero id={id} className={className} style={style} floor={floor} layout="words" size={size} titleId={titleId} say={say}>
      <HeroCopy titleId={titleId} {...say} rest={rest} />
    </Hero>
  )
}
