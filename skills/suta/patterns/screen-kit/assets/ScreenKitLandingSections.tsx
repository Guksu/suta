import { Fragment, useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-landing-sections.css'

import { textEm } from './fitText'

/* screen-kit 소프트웨어 소개 페이지 — 아래 구역 여덟 가지와 닫는 장면의 얇은 React 래퍼.
 * 마크업과 접근성 연결, 지금 보는 항목·낼 돈·신청 칸의 셈만 맡는다. 모양과 "언제 이 꼴인가"는 screen-kit-landing-sections.css의 머리 주석에 있다.
 *
 * 화면과 물건은 모두 넣는 자리(view)다. viewLabel을 주면 누를 수 없는 그림(role="img")이고 그 한 문장만 낭독된다.
 * 주지 않으면 진짜로 눌리는 화면이다 — 안에 진짜 버튼과 입력칸을 쓴다. 폰에서 다르게 그릴 것은 phoneView로 따로 넣는다(줄이지 말고 바꾼다).
 * 요금 세 단계 비교는 LandingPricing, 질문은 LandingFaq, 링크 열이 있는 바닥글은 LandingFooter(ScreenKitLanding.tsx)를 쓴다.
 *
 * 조립 — 닫는 장면은 <main>의 마지막 자식, 바닥글은 바로 뒤에 둔다. 둘의 face를 같게 주면 한 색으로 이어진다.
 *   <div className="kit-screen">머리<main>첫 화면 <LandingWide … /><LandingPieces … /><LandingFeeTable … /><LandingClosing … /></main><LandingEndFooter face="accent" … /></div>
 * 제목은 모두 h2다. 쪽의 h1은 첫 화면이 갖는다. */

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

/** 크기 변수는 style로 넘긴다 — style={{ '--kit-land-view-height': '560px' }} */
type SectionStyle = CSSProperties & Partial<Record<`--${string}`, string | number>>

type SectionBase = {
  id?: string
  className?: string
  style?: SectionStyle
  /** 구역의 바탕 — plain(흰 면, 기본) · canvas(옅은 회색) · ink(거의 검정). 흰 구역이 셋 이어지면 하나는 바꾼다 */
  face?: 'plain' | 'canvas' | 'ink'
}

type SayProps = {
  /** 진한 첫 문장 */
  title: ReactNode
  /** 이어지는 회색 문장 — 같은 줄에서 같은 크기로 이어져 한 문단이 된다 */
  rest?: ReactNode
}

type SectionSay = SayProps & {
  /** 42~46의 큰 문장. 30 크기로 시작하는 구역이 셋 이어지면 하나를 이것으로 바꾼다. 한 페이지에 두 번까지 */
  loud?: boolean
}

/** 화면이나 물건이 들어가는 자리 */
type ViewSlot = {
  view: ReactNode
  /** 폰에서 다르게 그린 것. 없으면 view가 양쪽에 쓰인다 */
  phoneView?: ReactNode
  /** 보이는 것 한 문장. 주면 그림으로 읽히므로 안에 버튼을 넣지 않는다. 진짜로 눌리는 화면이면 비운다 */
  viewLabel?: string
}

export type LandingAction = {
  label: ReactNode
  /** 주소가 있으면 링크, 없으면 버튼 */
  href?: string
  onClick?: () => void
}

/* ================ 순수 로직 ================ */

/** 지금 보는 항목 — 기준선(line)을 지나 올라간 것 가운데 마지막. 아직 아무것도 지나지 않았으면 첫 항목이다 */
export const stepAt = ({ tops, line }: { tops: number[]; line: number }) =>
  tops.reduce((current, top, index) => (top <= line ? index : current), 0)

const clamp = ({ value, min, max }: { value: number; min: number; max: number }) => Math.min(Math.max(value, min), max)

type SeatFeeInput = {
  seats: number
  /** 한 사람 값 */
  each: number
  /** 무료로 쓰는 사람 수 */
  free?: number
  min?: number
  max?: number
}

/** 사람 수에 따라 낼 돈. 범위를 넘은 수와 셀 수 없는 수는 범위 안으로 묶는다 — 화면에 음수나 NaN이 새지 않게 */
export const seatFee = ({ seats, each, free = 0, min = 1, max = 999 }: SeatFeeInput) => {
  const count = clamp({ value: Number.isFinite(seats) ? Math.round(seats) : min, min, max })
  const paid = Math.max(count - free, 0)
  return { seats: count, paid, total: paid * each }
}

/** 직접 적은 글에서 사람 수를 읽는다 — "12명" → 12. 읽을 숫자가 없으면 null이라 적는 동안 값을 뺏지 않는다 */
export const seatsFromText = ({ text, min, max }: { text: string; min: number; max: number }) => {
  const digits = text.replace(/\D/g, '')
  return digits ? clamp({ value: Number(digits), min, max }) : null
}

/** 벽에 나눠 거는 차례 — 가운데 열부터 왼쪽, 오른쪽으로 하나씩. 첫 결과물이 화면 밖으로 나가는 끝 열에 걸리지 않게 한다.
 * 돌려주는 열은 왼쪽부터이고, 결과물이 열보다 적으면 빈 열을 만들지 않는다 */
export const wallColumns = ({ count, columns }: { count: number; columns: number }) => {
  const width = Math.min(count, columns)
  const middle = Math.floor(width / 2)
  return Array.from({ length: width }, (_, column) => {
    const away = column - middle
    const turn = away === 0 ? 0 : away < 0 ? -away * 2 - 1 : away * 2
    return Array.from({ length: Math.ceil((count - turn) / width) }, (__, row) => turn + row * width)
  })
}

export type LandingSignField = {
  name: string
  label: string
  /** 처음부터 채워 두는 값 — 견본의 이름이나 앞에서 고른 값 */
  value: string
  type?: 'text' | 'tel' | 'email'
  autoComplete?: string
  placeholder?: string
  /** 잘못됐으면 고치는 방법 한 문장, 맞으면 undefined */
  check?: (text: string) => string | undefined
}

/** 앞 칸부터 보아 처음 걸린 것 하나 — 까닭을 여럿 한꺼번에 말하지 않는다 */
export const firstProblem = ({ fields, values }: { fields: LandingSignField[]; values: Record<string, string> }) => {
  for (const field of fields) {
    const message = field.check?.(values[field.name] ?? '')
    if (message) return { name: field.name, message }
  }
  return undefined
}

const PRICE_TRACKING = -0.06
const MARK_TRACKING = -0.055
/** 단위 글자의 크기 — CSS의 small과 같다 */
const UNIT_SCALE = 0.46

/** 글자열의 폭(em). 글자가 아닌 것은 잴 수 없어 0이다 */
const widthEm = ({ text, tracking }: { text: ReactNode; tracking: number }) =>
  typeof text === 'string' || typeof text === 'number' ? textEm({ text: String(text), tracking }) : 0

/** 여유 0.1을 두고 올려서 끊는다 — CSS가 이 수로 나눠 칸을 넘지 않는 크기를 정한다 */
const roomy = (em: number) => Math.ceil((em + 0.1) * 10) / 10

/** 큰 값의 폭(em). 짧은 값도 3.6으로 보아 혼자 커지지 않게 한다 */
const priceEm = ({ value, unit }: { value: ReactNode; unit?: ReactNode }) =>
  Math.max(roomy(widthEm({ text: value, tracking: PRICE_TRACKING }) + widthEm({ text: unit, tracking: PRICE_TRACKING }) * UNIT_SCALE), 3.6)

const priceStyle = (values: { value: ReactNode; unit?: ReactNode }[]): SectionStyle => ({ '--kit-land-price-em': Math.max(...values.map(priceEm)) })

/* ================ 공통 조각 ================ */

/** 글자열의 줄바꿈(\n)을 줄로 — 큰 제목은 폰에서도 그대로 끊는다 */
const lined = (text: ReactNode): ReactNode =>
  typeof text === 'string' && text.includes('\n')
    ? text.split('\n').map((line, index) => (
        <Fragment key={index}>
          {index > 0 && <br />}
          {line}
        </Fragment>
      ))
    : text

/** 앞 낱말 셋은 줄을 바꾸지 않는다 — 첫 낱말만 앞 문장 끝에 매달리지 않게. 문장째 다음 줄로 가거나 몇 낱말이 함께 이어진다.
 * 줄바꿈 없는 공백으로 묶지 않는 것은 글 자체가 달라져 복사하거나 찾을 때 어긋나기 때문이다 */
const tied = (text: ReactNode): ReactNode => {
  if (typeof text !== 'string') return text
  const words = text.split(' ')
  const lead = [2, 3].filter((count) => count <= words.length && textEm({ text: words.slice(0, count).join(' ') }) <= 8).at(-1)
  if (!lead) return text
  return (
    <>
      <span style={{ whiteSpace: 'nowrap' }}>{words.slice(0, lead).join(' ')}</span> {words.slice(lead).join(' ')}
    </>
  )
}

type SayLevel = 'h2' | 'h3' | 'p'

type LandingSayProps = SectionSay & {
  as?: SayLevel
  id?: string
}

/** 두 톤 문장 — 첫 문장은 진하게, 이어지는 문장은 회색. 크기와 굵기는 같다 */
export const LandingSay = ({ title, rest, as: Tag = 'p', id, loud }: LandingSayProps) => (
  <Tag id={id} className="kit-land-say" data-size={loud ? 'loud' : undefined}>
    {title}
    {rest && <> <span>{tied(rest)}</span></>}
  </Tag>
)

const Slot = ({ view, phoneView }: Pick<ViewSlot, 'view' | 'phoneView'>) =>
  phoneView ? (
    <>
      <div className="kit-land-wide">{view}</div>
      <div className="kit-land-narrow">{phoneView}</div>
    </>
  ) : (
    view
  )

/** 그림이면 이름을 달고, 진짜 화면이면 아무 역할도 주지 않는다 */
const picture = (label?: string) => (label ? { role: 'img', 'aria-label': label } : {})

export type LandingViewProps = ViewSlot & {
  /** line — 1px 선과 흰 면, plate — 한 단계 짙은 판 위에 화면이 왼쪽 위로 들어앉는다. 없으면 틀 없이 */
  frame?: 'line' | 'plate'
  /** 화면을 내보내는 쪽 — end(페이지 오른쪽 끝), bottom(아래), both */
  cut?: 'end' | 'bottom' | 'both'
}

/** 제품 화면 한 장 — 왼쪽 위를 남기고 오른쪽이나 아래로 내보낸다 */
export const LandingView = ({ view, phoneView, viewLabel, frame, cut }: LandingViewProps) => (
  <div className="kit-land-view" data-frame={frame} data-cut={cut} {...picture(viewLabel)}>
    <Slot view={view} phoneView={phoneView} />
  </div>
)

type SectionProps = SectionBase & {
  layout: 'pieces' | 'steps' | 'wide' | 'before' | 'line' | 'wall' | 'records' | 'essay' | 'fee'
  kind?: 'table' | 'faces' | 'seats'
  titleId: string
  children: ReactNode
}

const Section = ({ id, className, style, face, layout, kind, titleId, children }: SectionProps) => (
  <section id={id} className={cx('kit-land-section', className)} data-layout={layout} data-kind={kind} data-face={face === 'plain' ? undefined : face} aria-labelledby={titleId} style={style}>
    {children}
  </section>
)

/** 주소가 있으면 링크, 없으면 버튼 */
const Act = ({ action, className }: { action: LandingAction; className: string }) =>
  action.href ? (
    <a className={className} href={action.href} onClick={action.onClick}>
      {action.label}
    </a>
  ) : (
    <button type="button" className={className} onClick={action.onClick}>
      {action.label}
    </button>
  )

/* ================ 선으로 나눈 조각 칸 ================ */

export type LandingPiece = ViewSlot & {
  /** 굵은 이름 — "배합표." */
  name: ReactNode
  /** 이어지는 회색 한 문장 */
  text: ReactNode
  /** 조각을 미는 길이 — "-24px"이면 왼쪽이 잘린다. 칸마다 잘리는 쪽이 다르면 한 화면을 셋으로 나눈 것처럼 보이지 않는다 */
  start?: string
  top?: string
}

type LandingPiecesProps = SectionBase & SectionSay & { /** 둘이나 셋 */ items: LandingPiece[] }

export const LandingPieces = ({ title, rest, loud, items, ...base }: LandingPiecesProps) => {
  const titleId = useId()
  return (
    <Section {...base} layout="pieces" titleId={titleId}>
      <LandingSay as="h2" id={titleId} title={title} rest={rest} loud={loud} />
      <ul className="kit-land-pieces">
        {items.map((item, index) => {
          const shift: SectionStyle = { ...(item.start && { '--kit-land-piece-start': item.start }), ...(item.top && { '--kit-land-piece-top': item.top }) }
          return (
            <li key={index} className="kit-land-piece">
              <div className="kit-land-piece-view" style={shift} {...picture(item.viewLabel)}>
                <Slot view={item.view} phoneView={item.phoneView} />
              </div>
              <p className="kit-land-piece-copy">
                <b>{item.name}</b> {item.text}
              </p>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

/* ================ 붙어 있는 목차와 긴 열 ================ */

export type LandingStep = LandingViewProps &
  SayProps & {
    /** 목차가 가리키는 자리. 쪽 안에서 하나뿐인 이름 */
    id: string
    /** 목차의 짧은 이름 — "그릇 세기". 번호를 붙이지 않는다 */
    name: string
  }

type LandingStepsProps = SectionBase &
  SayProps & {
    /** 넷에서 여섯. 셋째에서 frame이나 cut을 바꿔 같은 폭이 이어지지 않게 한다 */
    items: LandingStep[]
    /** 목차의 이름(낭독). 기본은 title이 글자열이면 그 문장 */
    tocLabel?: string
  }

/** 화면 위에서 이만큼 내려온 자리를 지난 항목이 "지금"이다 */
const READING_LINE = 0.42

const wantsStill = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const LandingSteps = ({ title, rest, items, tocLabel, ...base }: LandingStepsProps) => {
  const titleId = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(0)
  // 누른 항목은 화면이 다 갈 때까지 붙든다 — 지나치는 이름이 차례로 켜지거나, 쪽의 끝이라 못 올라온 마지막 항목이 앞 항목으로 읽히지 않게
  const held = useRef<'going' | 'there' | null>(null)

  useEffect(function 지금항목따라가기() {
    let frame = 0
    const read = () => {
      frame = 0
      if (held.current === 'going') return
      held.current = null
      const boxes = [...(listRef.current?.children ?? [])].map((step) => step.getBoundingClientRect())
      // 숨은 화면이나 그려지지 않은 환경에서는 모두 0이라 마지막 항목으로 튄다
      if (!boxes.some((box) => box.height > 0)) return
      setCurrent(stepAt({ tops: boxes.map((box) => box.top), line: window.innerHeight * READING_LINE }))
    }
    const wait = () => {
      if (!frame) frame = requestAnimationFrame(read)
    }
    const arrive = () => {
      if (held.current === 'going') held.current = 'there'
    }
    const release = () => {
      held.current = null
    }
    read()
    // capture라야 창이 아니라 안쪽 칸이 스크롤되는 미리보기 틀에서도 들린다
    document.addEventListener('scroll', wait, { capture: true, passive: true })
    document.addEventListener('scrollend', arrive, { capture: true })
    // scrollend를 모르는 브라우저에서도 사람이 직접 움직이면 바로 풀린다
    const hands = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const
    hands.forEach((hand) => window.addEventListener(hand, release, { passive: true }))
    window.addEventListener('resize', wait)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('scroll', wait, { capture: true })
      document.removeEventListener('scrollend', arrive, { capture: true })
      hands.forEach((hand) => window.removeEventListener(hand, release))
      window.removeEventListener('resize', wait)
    }
  }, [])

  // 주소의 #을 바꾸지 않고 옮긴다 — 해시로 화면을 바꾸는 앱에서 다른 화면으로 넘어가지 않게. 새 탭으로 여는 누름은 그대로 둔다
  const go = ({ event, index }: { event: MouseEvent<HTMLAnchorElement>; index: number }) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const step = listRef.current?.children[index]
    if (!step) return
    event.preventDefault()
    held.current = 'going'
    setCurrent(index)
    step.scrollIntoView({ behavior: wantsStill() ? 'auto' : 'smooth', block: 'start' })
    step.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true })
  }

  return (
    <Section {...base} layout="steps" titleId={titleId}>
      <div className="kit-land-steps-side">
        <LandingSay as="h2" id={titleId} title={title} rest={rest} />
        <nav className="kit-land-toc" aria-label={tocLabel} aria-labelledby={tocLabel ? undefined : titleId}>
          <ol>
            {items.map((item, index) => (
              <li key={item.id}>
                <a className="kit-land-toc-link" href={`#${item.id}`} aria-current={index === current ? 'step' : undefined} onClick={(event) => go({ event, index })}>
                  {item.name}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      <div ref={listRef} className="kit-land-steps">
        {items.map(({ id, name, title: stepTitle, rest: stepRest, ...view }) => (
          <article key={id} id={id} className="kit-land-step">
            <p className="kit-land-step-label">{name}</p>
            <h3 className="kit-land-say" tabIndex={-1}>
              {stepTitle}
              {stepRest && <> <span>{stepRest}</span></>}
            </h3>
            <LandingView {...view} />
          </article>
        ))}
      </div>
    </Section>
  )
}

/* ================ 왼쪽 제목, 오른쪽 설명, 아래 폭 전체 화면 ================ */

type LandingWideProps = SectionBase &
  LandingViewProps & {
    title: ReactNode
    lead?: ReactNode
  }

export const LandingWide = ({ title, lead, view, phoneView, viewLabel, frame, cut, ...base }: LandingWideProps) => {
  const titleId = useId()
  return (
    <Section {...base} layout="wide" titleId={titleId}>
      <div className="kit-land-wide-head">
        <h2 id={titleId} className="kit-land-heading">
          {lined(title)}
        </h2>
        {lead && <p className="kit-land-lead">{lead}</p>}
      </div>
      <LandingView view={view} phoneView={phoneView} viewLabel={viewLabel} frame={frame} cut={cut} />
    </Section>
  )
}

/* ================ 안 되던 날의 장면 ================ */

export type LandingScene = Partial<ViewSlot> & {
  /** 시각과 자리 — "금요일 밤 9시, 주방" */
  when: ReactNode
  /** view 대신 큰 글자 한마디 — "1시 20분". 마지막 장면의 것은 제 줄에 가장 크게 서고 말은 그 옆에 붙는다 */
  mark?: ReactNode
  /** 큰 글자를 굵은 선으로 지운다 — 어긋난 약속·틀린 수 */
  struck?: boolean
  /** 두 줄 안의 한 문장 */
  say: ReactNode
  more?: ReactNode
  /** 폰은 셋이면 넉넉하다 — 빠져도 이야기가 이어지는 장면에 표시한다 */
  skipOnPhone?: boolean
}

type LandingSide = ViewSlot & {
  /** 날의 이름 — "지난 토요일" / "이번 토요일" */
  name: ReactNode
  detail?: ReactNode
}

type LandingBeforeProps = SectionBase &
  SectionSay & {
    /** 셋이나 넷 */
    scenes: LandingScene[]
    /** 같은 일의 전과 후 — 사람·날짜·값이 양쪽에서 똑같고 줄의 높이도 맞춘다 */
    shift?: { before: LandingSide; after: LandingSide }
  }

/** 글자가 아닌 한마디는 폭을 잴 수 없어 CSS의 기본값에 맡긴다 */
const markStyle = ({ mark, em }: { mark: ReactNode; em: number }): SectionStyle | undefined =>
  typeof mark === 'string' || typeof mark === 'number' ? { '--kit-land-mark-em': em } : undefined

const ShiftSide = ({ side, after }: { side: LandingSide; after?: boolean }) => {
  const nameId = useId()
  return (
    <div className="kit-land-shift-side" data-side={after ? 'after' : undefined} role="group" aria-labelledby={nameId}>
      <p className="kit-land-shift-name">
        <span id={nameId}>{side.name}</span>
        {side.detail && <small>{side.detail}</small>}
      </p>
      <div className="kit-land-shift-view" {...picture(side.viewLabel)}>
        <Slot view={side.view} phoneView={side.phoneView} />
      </div>
    </div>
  )
}

/** 큰 한마디의 폭(em). 앞의 것들은 크기가 같게 가장 긴 것에 맞추고, 마지막 하나는 제 폭을 쓴다 */
export const markWidths = (marks: ReactNode[]) => {
  const own = marks.map((mark) => roomy(widthEm({ text: mark, tracking: MARK_TRACKING })))
  const shared = Math.max(0, ...own.slice(0, -1))
  return own.map((em, index) => (index === own.length - 1 ? em : shared))
}

export const LandingBefore = ({ title, rest, loud, scenes, shift, ...base }: LandingBeforeProps) => {
  const titleId = useId()
  const widths = markWidths(scenes.map((scene) => scene.mark))
  return (
    <Section {...base} layout="before" titleId={titleId}>
      <LandingSay as="h2" id={titleId} title={title} rest={rest} loud={loud} />
      <ol className="kit-land-scenes">
        {scenes.map((scene, index) => (
          <li key={index} data-phone={scene.skipOnPhone ? 'skip' : undefined} style={markStyle({ mark: scene.mark, em: widths[index] })}>
            <p className="kit-land-scene-when">{scene.when}</p>
            {scene.mark && <p className="kit-land-scene-mark">{scene.struck ? <s>{scene.mark}</s> : scene.mark}</p>}
            {scene.view && (
              <div className="kit-land-scene-view" {...picture(scene.viewLabel)}>
                <Slot view={scene.view} phoneView={scene.phoneView} />
              </div>
            )}
            <p className="kit-land-scene-say">{scene.say}</p>
            {scene.more && <p className="kit-land-scene-more">{scene.more}</p>}
          </li>
        ))}
      </ol>
      {shift && (
        <div className="kit-land-shift">
          <ShiftSide side={shift.before} />
          <ShiftSide side={shift.after} after />
        </div>
      )}
    </Section>
  )
}

/* ================ 조작 한 줄만 크게 ================ */

export type LandingChoice = {
  value: string
  label: ReactNode
  /** 고르면 아래에 나오는 답 — 무엇이 달라지는지 한 문장 */
  say: ReactNode
  /** 답에 이어지는 회색 문장 */
  sayRest?: ReactNode
}

type LandingLineProps = SectionBase &
  SectionSay & {
    /** 제품 화면에 적힌 그 줄의 이름 — 구역에서 가장 큰 글자(웹 44)라 열 자 안팎 */
    name: ReactNode
    detail?: ReactNode
    /** 고르는 칸의 이름(낭독) */
    legend: string
    /** 둘이나 셋 */
    options: LandingChoice[]
    value?: string
    initial?: string
    onChange?: (value: string) => void
  }

export const LandingLine = ({ title, rest, loud, name, detail, legend, options, value, initial, onChange, ...base }: LandingLineProps) => {
  const titleId = useId()
  const group = useId()
  const [inner, setInner] = useState(initial ?? options[0]?.value)
  const picked = options.find((option) => option.value === (value ?? inner)) ?? options[0]
  const choose = (next: string) => {
    setInner(next)
    onChange?.(next)
  }
  return (
    <Section {...base} layout="line" titleId={titleId}>
      <LandingSay as="h2" id={titleId} title={title} rest={rest} loud={loud} />
      <div className="kit-land-line">
        <p className="kit-land-line-name">
          {name}
          {detail && <small>{detail}</small>}
        </p>
        <fieldset className="kit-land-choices">
          <legend className="kit-sr">{legend}</legend>
          {options.map((option) => (
            <label key={option.value} className="kit-land-choice">
              <input type="radio" name={group} value={option.value} checked={option.value === picked?.value} onChange={() => choose(option.value)} />
              <span>{option.label}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <p className="kit-land-line-say" role="status">
        {picked?.say}
        {picked?.sayRest && <> <span>{picked.sayRest}</span></>}
      </p>
    </Section>
  )
}

/* ================ 나온 결과를 늘어놓기 ================ */

export type LandingWallItem = Omit<ViewSlot, 'phoneView'> & { id: string }

type LandingWallProps = SectionBase &
  SectionSay & {
    /** 여덟에서 열둘. 앞의 셋이 폰에 남는다(첫 것이 크게) */
    items: LandingWallItem[]
    /** 넓은 화면의 열 수. 다섯이면 좌우 끝 열이 페이지 밖으로 나간다 */
    columns?: number
    /** 열마다 위에서 내려오는 길이(px). 없으면 CSS가 다섯 열을 0·72·24·96·40으로 어긋나게 건다 */
    shifts?: number[]
  }

/** 아래가 잘리는 벽이라 기본 바탕이 옅은 회색이다 — 다음 구역은 바탕이 달라야 베인 화면으로 보이지 않는다 */
export const LandingWall = ({ title, rest, loud, items, columns = 5, shifts = [], face = 'canvas', ...base }: LandingWallProps) => {
  const titleId = useId()
  return (
    <Section {...base} face={face} layout="wall" titleId={titleId}>
      <LandingSay as="h2" id={titleId} title={title} rest={rest} loud={loud} />
      <div className="kit-land-wall">
        {wallColumns({ count: items.length, columns }).map((column, columnIndex) => {
          const drop: SectionStyle | undefined = shifts.length > 0 ? { '--kit-land-wall-shift': `${shifts[columnIndex % shifts.length]}px` } : undefined
          return (
            <ul key={columnIndex} className="kit-land-wall-col" style={drop}>
              {column.map((index) => (
                <li key={items[index].id} className="kit-land-wall-item" data-phone={index === 0 ? 'main' : index < 3 ? 'side' : undefined}>
                  <div className="kit-land-wall-view" {...picture(items[index].viewLabel)}>
                    {items[index].view}
                  </div>
                </li>
              ))}
            </ul>
          )
        })}
      </div>
    </Section>
  )
}

export type LandingRecord = {
  /** 큰 숫자 — "1,284" */
  value: string
  unit?: string
  /** 무엇을 센 것인지, 그래서 무엇이 달라졌는지 */
  text: ReactNode
}

type LandingRecordsProps = SectionBase &
  SectionSay & {
    /** 첫 기록이 한 줄을 다 쓴다. 넷까지. 견본 한 사람의 기록이고, 회사의 실적이면 받은 자료만 쓴다 */
    items: LandingRecord[]
  }

export const LandingRecords = ({ title, rest, loud, items, style, ...base }: LandingRecordsProps) => {
  const titleId = useId()
  return (
    <Section {...base} layout="records" titleId={titleId} style={{ ...priceStyle(items.slice(0, 1)), ...style }}>
      <LandingSay as="h2" id={titleId} title={title} rest={rest} loud={loud} />
      <dl className="kit-land-records">
        {items.map((item, index) => (
          <div key={index}>
            <dt>{item.text}</dt>
            <dd>
              {item.value}
              {item.unit && <small>{item.unit}</small>}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}

/* ================ 긴 글 ================ */

type LandingEssayProps = SectionBase & {
  title: ReactNode
  loud?: boolean
  /** 문단마다 <strong>으로 진한 문장 하나. 화면 두 장 안 */
  paragraphs: ReactNode[]
  /** 글쓴이 한 줄 — 실제 사람이면 받은 이름만 */
  sign?: ReactNode
}

export const LandingEssay = ({ title, loud, paragraphs, sign, ...base }: LandingEssayProps) => {
  const titleId = useId()
  return (
    <Section {...base} layout="essay" titleId={titleId}>
      <h2 id={titleId} className="kit-land-say" data-size={loud ? 'loud' : undefined}>
        {lined(title)}
      </h2>
      <div className="kit-land-essay">
        {paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
        {sign && <p className="kit-land-sign-off">{sign}</p>}
      </div>
    </Section>
  )
}

/* ================ 요금 ================ */

const Price = ({ price, unit }: { price: string; unit?: string }) => (
  <p className="kit-land-price">
    {price}
    {unit && <small>{unit}</small>}
  </p>
)

type LandingFeeTableProps = SectionBase &
  SectionSay & {
    price: string
    unit?: string
    /** 값 아래 한 줄 — "한 달" */
    note?: ReactNode
    rows: { label: ReactNode; value: ReactNode }[]
  }

/** 값이 하나일 때 — 큰 값과 상자 없는 표 */
export const LandingFeeTable = ({ title, rest, loud, price, unit, note, rows, style, ...base }: LandingFeeTableProps) => {
  const titleId = useId()
  return (
    <Section {...base} layout="fee" kind="table" titleId={titleId} style={{ ...priceStyle([{ value: price, unit }]), ...style }}>
      <div className="kit-land-fee-head">
        <LandingSay as="h2" id={titleId} title={title} rest={rest} loud={loud} />
        <Price price={price} unit={unit} />
        {note && <p className="kit-land-lead">{note}</p>}
      </div>
      <dl className="kit-land-fee-rows">
        {rows.map((row, index) => (
          <div key={index}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}

export type LandingFeeFace = Partial<ViewSlot> & {
  price: string
  unit?: string
  /** 그 값으로 무엇을 얼마나 쓰는지 */
  text: ReactNode
}

type LandingFeeFacesProps = SectionBase & SectionSay & { /** 둘. 같은 항목을 같은 차례로 적는다 */ faces: [LandingFeeFace, LandingFeeFace] }

/** 값이 둘일 때 — 맞닿은 두 면이 한 바닥선을 나눠 쓴다 */
export const LandingFeeFaces = ({ title, rest, loud, faces, style, ...base }: LandingFeeFacesProps) => {
  const titleId = useId()
  return (
    <Section {...base} layout="fee" kind="faces" titleId={titleId} style={{ ...priceStyle(faces.map((face) => ({ value: face.price, unit: face.unit }))), ...style }}>
      <LandingSay as="h2" id={titleId} title={title} rest={rest} loud={loud} />
      <div className="kit-land-faces">
        {faces.map((face, index) => (
          <div key={index} className="kit-land-face">
            <Price price={face.price} unit={face.unit} />
            <p className="kit-land-lead">{face.text}</p>
            {face.view && (
              <div className="kit-land-face-view" {...picture(face.viewLabel)}>
                <Slot view={face.view} phoneView={face.phoneView} />
              </div>
            )}
          </div>
        ))}
      </div>
    </Section>
  )
}

const won = (amount: number) => amount.toLocaleString('ko-KR')

export type LandingSeatLabels = {
  /** 적는 칸의 이름(낭독) */
  seats: string
  less: string
  more: string
  /** 사람 수 뒤의 글자 — "명" */
  counter: string
  /** 값이 바뀔 때 낭독하는 한 문장 */
  total: (result: { seats: number; paid: number; total: string }) => string
}

const SEAT_LABELS: LandingSeatLabels = {
  seats: '사람 수',
  less: '한 명 줄이기',
  more: '한 명 늘리기',
  counter: '명',
  total: ({ seats, total }) => `${seats}명이면 한 달 ${total}원`,
}

type LandingFeeSeatsProps = SectionBase &
  SectionSay & {
    /** 돈을 내는 쪽의 이름 — 견본 가게나 팀 */
    name: ReactNode
    detail?: ReactNode
    each: number
    free?: number
    min?: number
    max?: number
    initial?: number
    /** 사람 수 옆의 말 — "한 사람 4,000원씩, 한 달" */
    how?: ReactNode
    unit?: string
    format?: (amount: number) => string
    /** 세지 않는 사람들. 셋까지 */
    aside?: { name: ReactNode; note?: ReactNode; value: number }[]
    onChange?: (result: { seats: number; paid: number; total: number }) => void
    labels?: Partial<LandingSeatLabels>
  }

const Minus = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" focusable="false">
    <path d="M5 12h14" />
  </svg>
)

const Plus = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" focusable="false">
    <path d="M12 5v14M5 12h14" />
  </svg>
)

/** 한 사람당 값일 때 — 사람 수를 바꾸면 정말로 낼 돈이 나온다 */
export const LandingFeeSeats = ({ title, rest, loud, name, detail, each, free = 0, min = 1, max = 999, initial = 5, how, unit = '원', format = won, aside = [], onChange, labels, style, ...base }: LandingFeeSeatsProps) => {
  const titleId = useId()
  const text = { ...SEAT_LABELS, ...labels }
  const [seats, setSeats] = useState(() => seatFee({ seats: initial, each, free, min, max }).seats)
  /** 적는 중인 글자. 비우거나 범위를 넘겨 적는 동안에는 칸의 글자를 고치지 않는다 */
  const [draft, setDraft] = useState<string>()
  const fee = seatFee({ seats, each, free, min, max })
  // 가장 큰 값으로 크기를 정한다 — 사람을 늘릴 때마다 글자가 작아지지 않게. 아주 큰 상한은 지금 값의 자리 수만 본다
  const widest = format(seatFee({ seats: Math.min(max, Math.max(99, seats)), each, free, min, max }).total)

  const change = (next: number) => {
    const result = seatFee({ seats: next, each, free, min, max })
    setDraft(undefined)
    if (result.seats === seats) return
    setSeats(result.seats)
    onChange?.(result)
  }

  const type = (typed: string) => {
    setDraft(typed)
    const read = seatsFromText({ text: typed, min, max })
    if (read === null || read === seats) return
    setSeats(read)
    onChange?.(seatFee({ seats: read, each, free, min, max }))
  }

  const nudge = (event: KeyboardEvent<HTMLInputElement>) => {
    const step = { ArrowUp: 1, ArrowDown: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    change(seats + step)
  }

  const vars: SectionStyle = { ...priceStyle([{ value: widest, unit }]), '--kit-land-seats-digits': String(max).length, ...style }
  return (
    <Section {...base} layout="fee" kind="seats" titleId={titleId} style={vars}>
      <div className="kit-land-fee-head">
        <LandingSay as="h2" id={titleId} title={title} rest={rest} loud={loud} />
      </div>
      <div className="kit-land-seats">
        <div className="kit-land-seats-main">
          <p className="kit-land-seats-name">
            {name}
            {detail && <small>{detail}</small>}
          </p>
          <div className="kit-land-seats-how">
            <div className="kit-land-stepper">
              <button type="button" aria-label={text.less} aria-disabled={seats <= min} onClick={() => change(seats - 1)}>
                <Minus />
              </button>
              <span className="kit-land-stepper-box">
                <input type="text" inputMode="numeric" autoComplete="off" aria-label={text.seats} value={draft ?? String(seats)} style={{ '--_typed': (draft ?? String(seats)).length || 1 } as SectionStyle} onChange={(event) => type(event.target.value)} onKeyDown={nudge} onBlur={() => setDraft(undefined)} />
                {text.counter}
              </span>
              <button type="button" aria-label={text.more} aria-disabled={seats >= max} onClick={() => change(seats + 1)}>
                <Plus />
              </button>
            </div>
            {how && <span>{how}</span>}
          </div>
          <p className="kit-land-seats-sum" aria-hidden="true">
            {format(fee.total)}
            <small>{unit}</small>
          </p>
          <p className="kit-sr" role="status">
            {text.total({ seats: fee.seats, paid: fee.paid, total: format(fee.total) })}
          </p>
        </div>
        {aside.map((other, index) => (
          <div key={index} className="kit-land-seats-other">
            <p className="kit-land-seats-name">
              {other.name}
              {other.note && <small>{other.note}</small>}
            </p>
            <p className="kit-land-seats-value">
              {format(other.value)}
              {unit}
            </p>
          </div>
        ))}
      </div>
    </Section>
  )
}

/* ================ 닫는 장면 ================ */

type LandingClosingProps = Omit<SectionBase, 'face'> & {
  /** 첫 화면의 말을 잇는 문장. 줄바꿈(\n)은 폰에서도 끊는다. LandingBlank를 낱말처럼 끼울 수 있다 */
  title: ReactNode
  lead?: ReactNode
  /** 답이 크게 나올 때 — 문장 속 칸의 값에 따라 바뀌는 값 */
  answer?: { value: ReactNode; note?: ReactNode }
  /** 첫 화면의 물건 — 그 안에 LandingSignRow를 넣으면 신청 칸이 된다. 색 면 위에서는 흰 글자를 물려받으므로 물건이 제 글자색을 정한다 */
  children?: ReactNode
  /** 신청 줄이 없을 때의 버튼. 첫 행동만 채우고 나머지는 윤곽선이다 — 둘까지 */
  actions?: LandingAction[]
  /** 맨 아래 한두 줄 — 결제하는 날, 그만두는 법 */
  fine?: ReactNode
  /** 바탕 — accent(강조색, 기본) · ink · canvas · plain(흰 면) */
  face?: 'accent' | 'ink' | 'canvas' | 'plain'
}

export const LandingClosing = ({ id, className, style, title, lead, answer, children, actions = [], fine, face = 'accent' }: LandingClosingProps) => {
  const titleId = useId()
  return (
    <section id={id} className={cx('kit-land-closing', className)} data-face={face} aria-labelledby={titleId} style={style}>
      <div className="kit-land-closing-head">
        <h2 id={titleId} className="kit-land-closing-title">
          {lined(title)}
        </h2>
        {lead && <p className="kit-land-lead">{lined(lead)}</p>}
        {answer && (
          <p className="kit-land-reply" role="status" style={priceStyle([{ value: answer.value }])}>
            {answer.value}
            {answer.note && <> <small>{answer.note}</small></>}
          </p>
        )}
      </div>
      {children && <div className="kit-land-closing-object">{children}</div>}
      {actions.length > 0 && (
        <div className="kit-land-closing-acts">
          {actions.map((action, index) => (
            <Act key={index} action={action} className={cx('kit-button', index > 0 && 'kit-button-outline')} />
          ))}
        </div>
      )}
      {fine && <p className="kit-land-closing-fine">{fine}</p>}
    </section>
  )
}

const BLANK_TRACKING = -0.055

type LandingBlankProps = {
  /** 칸의 이름(낭독) */
  label: string
  value: string
  onChange: (value: string) => void
  inputMode?: 'text' | 'numeric' | 'decimal'
  maxLength?: number
}

/** 문장 속 칸 — 적을 곳이 문장의 낱말이다. 칸은 적은 만큼 넓어진다 */
export const LandingBlank = ({ label, value, onChange, inputMode, maxLength = 8 }: LandingBlankProps) => {
  const width: SectionStyle = { '--kit-land-blank-em': Math.max(Math.round(textEm({ text: value, tracking: BLANK_TRACKING }) * 100) / 100, 0.8) }
  return (
    <span className="kit-land-blank">
      <input type="text" aria-label={label} value={value} inputMode={inputMode} maxLength={maxLength} autoComplete="off" onChange={(event) => onChange(event.target.value)} style={width} />
    </span>
  )
}

type LandingSignRowProps = {
  /** 하나나 둘. 값을 채워 둔다 */
  fields: LandingSignField[]
  action: ReactNode
  /** 보낸 뒤 그 자리에 서는 말 — "성수 국수집 반죽표를 만들었어요" */
  done: (values: Record<string, string>) => ReactNode
  /** 실제로 보내는 일. 기다렸다가 done으로 바뀐다 */
  onSubmit?: (values: Record<string, string>) => void | Promise<void>
  againLabel?: string
  /** 보내는 동안 버튼에 적히는 말 */
  sendingLabel?: string
  /** 보내지 못했을 때 — 칸의 잘못이 아니므로 줄 전체의 한 문장으로 알린다 */
  failedLabel?: string
}

/** 물건 안의 신청 줄 — 적고 누르면 그 칸이 바뀌어 됐다고 답한다 */
export const LandingSignRow = ({ fields, action, done, onSubmit, againLabel = '고쳐 적기', sendingLabel = '보내는 중', failedLabel = '보내지 못했어요. 다시 눌러 주세요' }: LandingSignRowProps) => {
  const uid = useId()
  const rowRef = useRef<HTMLDivElement>(null)
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((field) => [field.name, field.value])))
  const [problem, setProblem] = useState<{ name: string; message: string }>()
  const [state, setState] = useState<'edit' | 'sending' | 'done'>('edit')
  const [failed, setFailed] = useState(false)
  /** 보낸 순간의 값 — 됐다고 답할 때는 지금 칸에 적힌 것이 아니라 이것을 말한다 */
  const [sentValues, setSentValues] = useState(values)
  /** 되돌아왔을 때만 첫 칸에 초점을 둔다 — 처음 그릴 때 페이지 끝으로 끌려가지 않게 */
  const back = useRef(false)

  useEffect(
    function 되돌아온초점() {
      if (state === 'done') rowRef.current?.querySelector('button')?.focus({ preventScroll: true })
      if (state === 'edit' && back.current) rowRef.current?.querySelector('input')?.focus({ preventScroll: true })
      if (state !== 'sending') back.current = state === 'done'
    },
    [state],
  )

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (state === 'sending') return
    const found = firstProblem({ fields, values })
    setProblem(found)
    setFailed(false)
    if (found) {
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${found.name}"]`)?.focus()
      return
    }
    setSentValues(values)
    const sent = onSubmit?.(values)
    if (sent) {
      setState('sending')
      try {
        await sent
      } catch {
        setFailed(true)
        setState('edit')
        return
      }
    }
    setState('done')
  }

  const sending = state === 'sending'
  return (
    <div ref={rowRef}>
      {state === 'done' ? (
        <div className="kit-land-sign kit-land-sign-done">
          <p id={`${uid}done`} role="status">
            {done(sentValues)}
          </p>
          <button type="button" aria-describedby={`${uid}done`} onClick={() => setState('edit')}>
            {againLabel}
          </button>
        </div>
      ) : (
        <form className="kit-land-sign" noValidate aria-busy={sending || undefined} onSubmit={send}>
          {fields.map((field) => {
            const wrong = problem?.name === field.name ? problem.message : undefined
            return (
              <div key={field.name} className="kit-land-sign-field">
                <label htmlFor={`${uid}${field.name}`}>{field.label}</label>
                <input
                  id={`${uid}${field.name}`}
                  name={field.name}
                  type={field.type ?? 'text'}
                  autoComplete={field.autoComplete ?? 'off'}
                  placeholder={field.placeholder}
                  value={values[field.name] ?? ''}
                  readOnly={sending}
                  aria-invalid={wrong ? true : undefined}
                  aria-describedby={wrong ? `${uid}${field.name}-why` : undefined}
                  onChange={(event) => {
                    setValues({ ...values, [field.name]: event.target.value })
                    if (wrong) setProblem(undefined)
                  }}
                />
                {wrong && (
                  <p id={`${uid}${field.name}-why`} role="alert">
                    {wrong}
                  </p>
                )}
              </div>
            )
          })}
          <button type="submit" className="kit-button kit-land-sign-go" aria-disabled={sending || undefined}>
            {sending ? sendingLabel : action}
          </button>
          {failed && (
            <p className="kit-land-sign-fail" role="alert">
              {failedLabel}
            </p>
          )}
        </form>
      )}
    </div>
  )
}

type LandingLowClosingProps = Omit<SectionBase, 'face'> & {
  title: ReactNode
  action: LandingAction
  face?: 'accent' | 'ink' | 'canvas' | 'plain'
}

/** 낮은 띠 — 앞 구역이 무거웠을 때 한 문장과 버튼 하나로 끝낸다 */
export const LandingLowClosing = ({ id, className, style, title, action, face = 'canvas' }: LandingLowClosingProps) => {
  const titleId = useId()
  return (
    <section id={id} className={cx('kit-land-closing', className)} data-kind="low" data-face={face} aria-labelledby={titleId} style={style}>
      <h2 id={titleId} className="kit-land-heading">
        {lined(title)}
      </h2>
      <Act action={action} className="kit-button" />
    </section>
  )
}

/* ================ 얇은 바닥글 ================ */

export type LandingEndLink = { label: ReactNode; href: string; /** 개인정보처리방침은 다른 약관보다 도드라져야 한다 */ strong?: boolean }

type LandingEndFooterProps = {
  brand: ReactNode
  brandHref?: string
  links?: LandingEndLink[]
  linksLabel?: string
  /** 고객센터 — 여는 시간과 메일·전화를 한 줄씩 */
  help?: ReactNode[]
  policies?: LandingEndLink[]
  policiesLabel?: string
  /** 상호·대표·사업자등록번호, 사진 출처. 실제 회사 정보가 없으면 예시라고 적는다 */
  legal?: ReactNode
  /** 닫는 장면 바로 뒤면 그 face와 같은 값 — 같은 색으로 이어진다. 없으면 흰 면 */
  face?: 'accent' | 'ink' | 'canvas' | 'plain'
  className?: string
}

const EndLinks = ({ items, label, className }: { items: LandingEndLink[]; label: string; className: string }) => (
  <nav className={className} aria-label={label}>
    <ul>
      {items.map((item, index) => (
        <li key={index}>
          <a href={item.href} data-strong={item.strong ? '' : undefined}>
            {item.label}
          </a>
        </li>
      ))}
    </ul>
  </nav>
)

/** 두세 줄 바닥글 — face를 닫는 장면과 같게 주면 한 색으로 이어진다. 링크를 열로 묶어야 할 만큼 많으면 LandingFooter를 쓴다 */
export const LandingEndFooter = ({ brand, brandHref = '/', links = [], linksLabel = '바로 가기', help = [], policies = [], policiesLabel = '약관', legal, face, className }: LandingEndFooterProps) => (
  <footer className={cx('kit-land-end', className)} data-face={face}>
    <div className="kit-land-end-in">
      <div className="kit-land-end-row">
        <a className="kit-land-end-brand" href={brandHref}>
          {brand}
        </a>
        {links.length > 0 && <EndLinks items={links} label={linksLabel} className="kit-land-end-links" />}
      </div>
      <div className="kit-land-end-row">
        {help.length > 0 && (
          <div className="kit-land-end-help">
            {help.map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </div>
        )}
        {policies.length > 0 && <EndLinks items={policies} label={policiesLabel} className="kit-land-end-policies" />}
      </div>
      {legal && <p className="kit-land-end-legal">{legal}</p>}
    </div>
  </footer>
)
