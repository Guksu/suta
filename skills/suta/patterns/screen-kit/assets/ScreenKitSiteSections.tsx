import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-site.css'
import './screen-kit-site-sections.css'

import { sideBearings, textEm } from './fitText'
import type { SiteAction, SiteFact, SiteLink, SitePhoto } from './ScreenKitSite'

/* screen-kit 웹사이트 아래쪽 구역 열 가지와 닫는 장면의 얇은 React 래퍼 — 마크업과 접근성 연결, 큰 글자의 크기 어림만 한다.
 * 모양과 "언제 이 꼴인가", 비슷한 부품(SiteSplit·SiteBand·SiteWeek·SiteStore·SiteFooter)과 가르는 기준은 screen-kit-site-sections.css의 머리 주석에 있다.
 * 문구는 모두 prop이고 낭독 문구의 기본은 한국어다. 제목 글자열의 줄바꿈(\n)은 줄이 되고, 문장으로 된 제목은 넓은 화면에서만 끊는다.
 *
 * 조립 순서 — 닫는 장면은 <main>의 마지막 자식, 바닥글은 바로 뒤에 둔다. 그래야 둘이 틈 없이 같은 색으로 이어진다.
 *   <div className="kit-screen" style={panelColors({ panel: '#84190f' })}>      (panelColors는 ScreenKitSiteHeroes.tsx)
 *     머리<main>첫 화면 <SiteRack … /><SiteValue … /><SitePlace … /><SiteClosing … /></main>
 *     <SiteEndFooter name="성수 국수집" … />   또는 SiteFooter
 *   </div>
 * 제목은 모두 h2다. 쪽의 h1은 첫 화면이 갖는다. */

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

/** 크기 변수는 style로 넘긴다 — style={{ '--kit-site-space': '96px' }} */
type SectionStyle = CSSProperties & Partial<Record<`--${string}`, string | number>>

type SectionBase = {
  id?: string
  className?: string
  style?: SectionStyle
}

/** 사진 위 글자의 색 — light(흰 글자) · dark(짙은 글자) */
type SectionInk = 'light' | 'dark'

/* ================ 순수 로직 — 큰 글자의 크기 ================ */

/** 숫자 1은 다른 숫자보다 이만큼 좁다(em) */
const NARROW_ONE = 0.14
const VALUE_TRACKING = -0.06
/** 단위 글자는 값의 이만큼 크다 — CSS의 .kit-site-value > small과 같다 */
const UNIT_SCALE = 0.44

/** 숫자 글의 폭(em). 1이 많은 값은 그만큼 크게 쓸 수 있다 */
const figureEm = (text: string) => textEm({ text, tracking: VALUE_TRACKING }) - [...text].filter((char) => char === '1').length * NARROW_ONE

const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits

export type SiteValueSetting = 'cutout' | 'sums' | 'photo' | 'line'

/** 큰 값이 쓸 수 있는 폭(cqi)과 가장 큰 크기 — 물건·셈 표·화면 끝에 닿지 않는 폭이다 */
const VALUE_ROOM: Record<SiteValueSetting, { wide: number; phone: number; max: number; phoneMax: number }> = {
  cutout: { wide: 48, phone: 80, max: 20, phoneMax: 38 },
  sums: { wide: 56, phone: 80, max: 27, phoneMax: 38 },
  photo: { wide: 60, phone: 80, max: 20, phoneMax: 38 },
  line: { wide: 53, phone: 77, max: 12, phoneMax: 18 },
}

/** 큰 값의 글자 크기 — 자리마다 비어 있는 폭을 채운다. px 상한은 화면이 아주 넓어질 때 혼자 커지지 않게 묶는 값이다 */
export const siteValueSizes = ({ value, unit = '', setting }: { value: string; unit?: string; setting: SiteValueSetting }) => {
  const em = figureEm(value) + textEm({ text: unit, tracking: -0.04 }) * UNIT_SCALE
  const room = VALUE_ROOM[setting]
  const wide = round(Math.min(room.wide / Math.max(em, 0.1), room.max), 1)
  const phone = round(Math.min(room.phone / Math.max(em, 0.1), room.phoneMax), 1)
  return { wide: `min(${wide}cqi, ${Math.round(wide * 15)}px)`, phone: `min(${phone}cqi, ${Math.round(phone * 7.6)}px)` }
}

/** 선반 숫자의 크기(글이 서는 폭의 비). 넓은 화면은 선반의 높이가, 폰은 폭이 먼저 막는다 */
export const siteRackSizes = (mark: string) => {
  const em = Math.max(figureEm(mark), 0.1)
  return { wide: round(Math.min(0.95 / em, 0.42), 3), phone: round(Math.min(0.96 / em, 0.54), 3) }
}

/** 바닥글의 큰 이름이 화면보다 높아지지 않게 — 한두 글자 이름은 폭을 다 채우지 않는다 */
const NAME_EM_MIN = 3
const NAME_TRACKING = -0.06
/** 왼쪽 선에 맞추려고 당긴 만큼(em) — CSS의 margin-inline-start와 같다 */
const NAME_PULL = 0.03

/** 이름의 획이 차지하는 폭(em). advance는 자간까지 더한 폭, end는 끝 글자의 획 뒤에 남는 빈 자리 */
export const siteNameEm = ({ advance, end }: { advance: number; end: number }) =>
  Math.max(round(advance - NAME_TRACKING - NAME_PULL - end, 3), NAME_EM_MIN)

/** "06:00" → "6:00" — 화면에는 앞의 0 없이 보인다 */
export const clockMark = (time: string) => time.replace(/^0(?=\d:)/, '')

/* ================ 공통 조각 ================ */

/** 글자열의 줄바꿈(\n)을 줄로 — 큰 제목은 폰에서도 그대로 끊고, 문장(webOnly)은 폰에서 흐르게 둔다. 좁은 폭에서 한 낱말만 남는 줄을 막는다 */
const lined = (text: ReactNode, webOnly = false): ReactNode =>
  typeof text === 'string' && text.includes('\n')
    ? text.split('\n').map((line, index) => (
        <span key={index}>
          {index > 0 && <br className={webOnly ? 'kit-site-web' : undefined} />}
          {index > 0 && ' '}
          {line}
        </span>
      ))
    : text

const Picture = ({ photo, className = 'kit-site-photo', on, blend }: { photo: SitePhoto; className?: string; on?: boolean; blend?: boolean }) => {
  const focus: SectionStyle = {
    ...(photo.position && { '--kit-site-focus': photo.position }),
    ...(photo.phonePosition && { '--kit-site-focus-phone': photo.phonePosition }),
  }
  return (
    <picture className={className} data-on={on ? '' : undefined} data-blend={blend ? '' : undefined} style={focus}>
      {photo.phoneSrc && <source media="(max-width: 900px)" srcSet={photo.phoneSrc} />}
      <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" decoding="async" />
    </picture>
  )
}

/** 주소가 있으면 링크, 없으면 버튼 */
const Act = ({ action, className }: { action: SiteAction; className: string }) =>
  action.href ? (
    <a className={className} href={action.href} onClick={action.onClick}>
      {action.label}
    </a>
  ) : (
    <button type="button" className={className} onClick={action.onClick}>
      {action.label}
    </button>
  )

const Facts = ({ items, className }: { items: SiteFact[]; className: string }) => (
  <dl className={className}>
    {items.map((item, index) => (
      <div key={index}>
        <dt>{item.label}</dt>
        <dd>{item.value}</dd>
      </div>
    ))}
  </dl>
)

const SectionHead = ({ id, title, lead }: { id: string; title: ReactNode; lead?: ReactNode }) => (
  <div className="kit-site-section-head">
    <h2 id={id} className="kit-site-big">
      {lined(title)}
    </h2>
    {lead && <p className="kit-site-mid">{lined(lead, true)}</p>}
  </div>
)

type SectionLayout = 'lead' | 'value' | 'dates' | 'timeline' | 'answer' | 'halves' | 'place' | 'names' | 'rack' | 'rates'

type SectionProps = SectionBase & {
  layout: SectionLayout
  titleId: string
  ink?: SectionInk
  photoAs?: 'band'
  flip?: boolean
  children: ReactNode
}

const Section = ({ id, className, style, layout, titleId, ink, photoAs, flip, children }: SectionProps) => (
  <section
    id={id}
    className={cx('kit-site-section', className)}
    data-layout={layout}
    data-ink={ink}
    data-photo={photoAs}
    data-flip={flip ? '' : undefined}
    aria-labelledby={titleId}
    style={style}
  >
    {children}
  </section>
)

/** 값을 밖에서 쥐면 그 값, 아니면 안에서 쥔다 */
const useChoice = ({ value, initial, onChange }: { value?: string; initial: string; onChange?: (value: string) => void }) => {
  const [inner, setInner] = useState(initial)
  const choose = (next: string) => {
    setInner(next)
    onChange?.(next)
  }
  return [value ?? inner, choose] as const
}

/* ================ 큰 문장과 사진 ================ */

type SiteLeadProps = SectionBase & {
  /** 두세 문장. 이 구역의 제목이다 */
  title: ReactNode
  photo: SitePhoto
  /** 문장 아래의 작은 사진 — 큰 사진과 다른 장면을 고른다 */
  small?: SitePhoto
  /** 작은 사진이 없을 때 아래 끝에 서는 회색 한두 줄 */
  note?: ReactNode
  /** side — 문장 | 사진(기본). band — 폭 전체 사진 아래 오른쪽 반에 문장 */
  layout?: 'side' | 'band'
  /** side에서 사진을 왼쪽에 */
  flip?: boolean
}

export const SiteLead = ({ title, photo, small, note, layout = 'side', flip, ...base }: SiteLeadProps) => {
  const titleId = useId()
  const band = layout === 'band'
  const picture = <Picture photo={photo} />
  return (
    <Section {...base} layout="lead" titleId={titleId} photoAs={band ? 'band' : undefined} flip={!band && flip}>
      {band && picture}
      <div className="kit-site-lead-copy">
        <h2 id={titleId} className="kit-site-opening">
          {lined(title, true)}
        </h2>
        {small && <Picture photo={small} />}
        {note && <p className="kit-site-note">{note}</p>}
      </div>
      {!band && picture}
    </Section>
  )
}

/* ================ 큰 값 하나 ================ */

type SiteValueProps = SectionBase & {
  /** 값 앞의 말 — "한 그릇에". 값과 이어서 읽힌다 */
  title: ReactNode
  /** 손님이 묻는 답 — "9,000". 실적 숫자에는 쓰지 않는다 */
  value: string
  /** 값 뒤의 작은 글자 — "원" · "그릇" */
  unit?: string
  /** 값에 딸린 셈 두세 줄 */
  sums?: SiteFact[]
  /** 배경을 딴 물건 사진. 넓은 화면은 오른쪽 밖으로 나간다 */
  object?: SitePhoto
  /** 물건의 폭과 왼쪽 자리(cqi). 기본은 넓은 화면 58 · 56, 폰 112 · 14 */
  objectSize?: number
  objectAt?: number
  phoneObjectSize?: number
  phoneObjectAt?: number
  /** 흰 바탕으로 찍은 사진이라 배경을 따지 못했을 때 */
  blend?: boolean
  /** 값이 사진 위에 선다. 하늘이나 벽처럼 결이 고른 사진에만. object와 함께 쓰지 않는다 */
  photo?: SitePhoto
  /** photo 위의 제목과 값의 글자색 */
  ink?: SectionInk
  /** photo의 아래쪽에 서는 한두 문장 */
  note?: ReactNode
  /** 사진의 아래쪽만 밝기가 다를 때 note의 글자색. 기본은 ink */
  noteInk?: SectionInk
  /** 크기를 직접 정할 때 — "18cqi". 없으면 글자 수로 어림한다 */
  size?: string
  phoneSize?: string
}

export const SiteValue = ({ title, value, unit, sums = [], object, objectSize, objectAt, phoneObjectSize, phoneObjectAt, blend, photo, ink = 'light', note, noteInk, size, phoneSize, style, ...base }: SiteValueProps) => {
  const titleId = useId()
  const fit = siteValueSizes({ value, unit, setting: photo ? 'photo' : object ? 'cutout' : 'sums' })
  const vars: SectionStyle = {
    '--kit-site-value-size': size ?? fit.wide,
    '--kit-site-value-size-phone': phoneSize ?? fit.phone,
    ...(objectSize !== undefined && { '--kit-site-prop-size': `${objectSize}cqi` }),
    ...(objectAt !== undefined && { '--kit-site-prop-at': `${objectAt}cqi` }),
    ...(phoneObjectSize !== undefined && { '--kit-site-prop-size-phone': `${phoneObjectSize}cqi` }),
    ...(phoneObjectAt !== undefined && { '--kit-site-prop-at-phone': `${phoneObjectAt}cqi` }),
    ...style,
  }
  return (
    <Section {...base} layout="value" titleId={titleId} ink={photo ? ink : undefined} style={vars}>
      {photo && <Picture photo={photo} />}
      <h2 id={titleId} className="kit-site-mid">
        {lined(title, true)}
      </h2>
      <p className="kit-site-value">
        {value}
        {unit && <small>{unit}</small>}
      </p>
      {!photo && object && <Picture photo={object} className="kit-site-prop" blend={blend} />}
      {!photo && sums.length > 0 && <Facts items={sums} className="kit-site-sums" />}
      {photo && note && (
        <p className="kit-site-mid" data-ink={noteInk ?? ink}>
          {note}
        </p>
      )}
    </Section>
  )
}

type SitePhoneLineProps = SectionBase & {
  title: ReactNode
  /** 보이는 번호 그대로 — tel: 주소는 숫자만 뽑아 만든다 */
  phone: string
  /** 전화 말고 다른 길 하나 — "문자 보내기" */
  link?: SiteAction
  note?: ReactNode
}

/** 전화가 유일한 길인 가게의 큰 번호. 주문이나 예약 버튼이 있는 화면에는 쓰지 않는다 — 번호는 바닥글이 맡는다 */
export const SitePhoneLine = ({ title, phone, link, note, style, ...base }: SitePhoneLineProps) => {
  const titleId = useId()
  const fit = siteValueSizes({ value: phone, setting: 'line' })
  return (
    <Section {...base} layout="value" titleId={titleId} style={{ '--kit-site-value-size': fit.wide, '--kit-site-value-size-phone': fit.phone, ...style }}>
      <h2 id={titleId} className="kit-site-mid">
        {lined(title, true)}
      </h2>
      <p className="kit-site-value" data-kind="line">
        <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>
      </p>
      {(link || note) && (
        <div className="kit-site-value-side">
          {link && <Act action={link} className="kit-site-link" />}
          {note && <p className="kit-site-note">{note}</p>}
        </div>
      )}
    </Section>
  )
}

/* ================ 날짜 줄 ================ */

export type SiteDateMark = {
  /** 기계가 읽는 날짜 — "2027-02-05" */
  date: string
  /** 보이는 큰 글자 — "2.5" */
  mark: string
  /** "여섯 시까지 열어요". 쉬는 날은 "쉬어요"라고 글자로도 적는다 — 줄은 낭독되지 않는다 */
  note: ReactNode
  closed?: boolean
}

type SiteDatesProps = SectionBase & {
  title: ReactNode
  lead?: ReactNode
  /** 둘에서 넷 */
  days: SiteDateMark[]
  /** 날짜와 같은 열에 서는 사실. 날짜 수와 같게 둔다 */
  notes?: SiteFact[]
}

export const SiteDates = ({ title, lead, days, notes = [], ...base }: SiteDatesProps) => {
  const titleId = useId()
  return (
    <Section {...base} layout="dates" titleId={titleId}>
      <SectionHead id={titleId} title={title} lead={lead} />
      <ol className="kit-site-dates">
        {days.map((day) => (
          <li key={day.date}>
            {day.closed ? (
              <s className="kit-site-date">
                <time dateTime={day.date}>{day.mark}</time>
              </s>
            ) : (
              <time className="kit-site-date" dateTime={day.date}>
                {day.mark}
              </time>
            )}{' '}
            <p>{day.note}</p>
          </li>
        ))}
      </ol>
      {notes.length > 0 && <Facts items={notes} className="kit-site-date-notes" />}
    </Section>
  )
}

/* ================ 시간표 ================ */

type SiteTimelineProps = SectionBase & {
  title: ReactNode
  lead?: ReactNode
  /** 왼쪽 아래가 어둡고 결이 고른 사진 — 거기에 제목이 선다 */
  photo: SitePhoto
  ink?: SectionInk
  /** 표의 머리 — "화요일의 순서" */
  heading: ReactNode
  /** 머리의 오른쪽 끝 — "1월 5일" */
  headingEnd?: ReactNode
  /** time은 "06:00". 화면에는 앞의 0 없이 보인다. mark로 직접 적을 수 있다 */
  rows: { time: string; mark?: string; text: ReactNode }[]
}

export const SiteTimeline = ({ title, lead, photo, ink = 'light', heading, headingEnd, rows, ...base }: SiteTimelineProps) => {
  const titleId = useId()
  const headingId = useId()
  return (
    <Section {...base} layout="timeline" titleId={titleId} ink={ink}>
      <Picture photo={photo} />
      <div className="kit-site-timeline-copy">
        <h2 id={titleId} className="kit-site-big">
          {lined(title)}
        </h2>
        {lead && <p className="kit-site-mid">{lined(lead, true)}</p>}
      </div>
      <div className="kit-site-timeline">
        <p id={headingId} className="kit-site-timeline-top">
          <span>{heading}</span> {headingEnd && <span>{headingEnd}</span>}
        </p>
        <ol aria-labelledby={headingId}>
          {rows.map((row) => (
            <li key={row.time}>
              <time className="kit-site-timeline-when" dateTime={row.time}>
                {row.mark ?? clockMark(row.time)}
              </time>{' '}
              <p>{row.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  )
}

/* ================ 고르면 바뀌는 답 ================ */

export type SiteAnswerOption = {
  value: string
  /** 칸의 글 — "화" */
  label: ReactNode
  /** 칸의 글에 붙는 낭독 글자 — "요일" */
  labelRest?: string
  /** 답의 첫 줄 — "화요일에 주문하면". 넓은 화면에서는 칸과 tail이 그 줄이라 낭독에만 남는다 */
  when: ReactNode
  /** 큰 답 두 줄 — ["수요일 아침에 썰어", "목요일에 도착해요"] */
  answer: ReactNode[]
}

type SiteAnswerProps = SectionBase & {
  title: ReactNode
  /** 칸 묶음의 이름(낭독) — "주문하는 요일" */
  legend: string
  options: SiteAnswerOption[]
  /** 넓은 화면에서 칸 뒤에 이어지는 말 — "요일에 주문하면". 칸의 글이 두 자를 넘으면 뺀다 */
  tail?: ReactNode
  /** 밖에서 쥘 때. 없으면 initial(기본 첫 칸)에서 시작한다 */
  value?: string
  initial?: string
  onChange?: (value: string) => void
  /** 폼 제출 값의 키 */
  name?: string
  note?: ReactNode
  photo?: SitePhoto
}

/** 칸은 실제 라디오라 화살표로 움직인다. 답은 낭독 영역 하나라 바뀔 때 세 줄이 한 번에 읽힌다 */
export const SiteAnswer = ({ title, legend, options, tail, value, initial, onChange, name, note, photo, ...base }: SiteAnswerProps) => {
  const titleId = useId()
  const groupName = useId()
  const [picked, choose] = useChoice({ value, initial: initial ?? options[0]?.value ?? '', onChange })
  const current = options.find((option) => option.value === picked) ?? options[0]
  return (
    <Section {...base} layout="answer" titleId={titleId}>
      <div className="kit-site-answer">
        <h2 id={titleId} className="kit-site-opening">
          {lined(title, true)}
        </h2>
        <div className="kit-site-answer-ask">
          <fieldset className="kit-site-cells">
            <legend className="kit-sr">{legend}</legend>
            {options.map((option) => (
              <label key={option.value} className="kit-site-cell">
                <input type="radio" name={name ?? groupName} value={option.value} checked={option.value === current?.value} onChange={() => choose(option.value)} />
                <span>
                  {option.label}
                  {option.labelRest && <span className="kit-sr">{option.labelRest}</span>}
                </span>
              </label>
            ))}
          </fieldset>
          {tail && (
            <span className="kit-site-answer-tail" aria-hidden="true">
              {tail}
            </span>
          )}
        </div>
        {current && (
          <p className="kit-site-answer-big" role="status">
            <span className="kit-site-answer-if">{current.when}</span>
            {current.answer.map((line, index) => [' ', <span key={index}>{line}</span>])}
          </p>
        )}
        {note && <p className="kit-site-note">{note}</p>}
      </div>
      {photo && <Picture photo={photo} />}
    </Section>
  )
}

/* ================ 맞닿은 반반 ================ */

type SiteHalvesProps = SectionBase & {
  /** 화면에는 보이지 않는 구역 이름(낭독) — "바지락과 손만두" */
  title: ReactNode
  /** 둘이나 셋. body는 문단 하나둘 — 첫 문장이 무엇인지 말한다 */
  items: { photo: SitePhoto; body: ReactNode[] }[]
}

export const SiteHalves = ({ title, items, ...base }: SiteHalvesProps) => {
  const titleId = useId()
  return (
    <Section {...base} layout="halves" titleId={titleId}>
      <h2 id={titleId} className="kit-sr">
        {title}
      </h2>
      {items.map((item, index) => (
        <div key={index} className="kit-site-half">
          <Picture photo={item.photo} />
          <div className="kit-site-half-copy">
            {item.body.map((line, at) => (
              <p key={at}>{line}</p>
            ))}
          </div>
        </div>
      ))}
    </Section>
  )
}

/* ================ 지도와 큰 주소 ================ */

export type SiteMapLabel = {
  text: ReactNode
  /** 지도 그림 안의 자리(%) */
  x: number
  y: number
  /** here — 가게(큰 점과 큰 글자). area — 강·동네(점 없음) */
  kind?: 'here' | 'area'
  /** top — 이름을 점 위로(선로처럼 비스듬한 선 위의 역). start — 점의 왼쪽으로(오른쪽 끝의 이름) */
  side?: 'top' | 'start'
}

type SitePlaceProps = SectionBase & {
  /** 큰 주소 — "연무장길\n41-7" */
  title: ReactNode
  /** 지도 그림 — viewBox가 1.6:1인 <svg>나 <img>. 그리는 규칙은 CSS 머리 주석에 있다. 실제 좌표 자료가 없으면 이 구역 대신 SiteStore */
  map: ReactNode
  /** 지도가 말하는 것(낭독) — "성수역 3번 출구에서 남쪽으로 걸어 6분" */
  mapLabel: string
  /** 첫째는 가게(kind: 'here') — 폰에서 이 점을 기준으로 지도를 키운다 */
  labels: SiteMapLabel[]
  /** 폰에서 지도를 키우는 배율(기본 1.5)과 가게 점이 놓일 자리(왼쪽에서 %, 기본 40) */
  phoneZoom?: number
  phoneAt?: number
  /** 복사할 주소 전체. 있으면 "주소 복사"가 나온다 */
  address?: string
  copyLabel?: string
  copiedLabel?: string
  copyFailedLabel?: string
  /** 주소 아래의 다른 길 — "지도 앱에서 보기" */
  link?: SiteAction
  facts?: SiteFact[]
}

type CopyState = 'idle' | 'done' | 'failed'

export const SitePlace = ({ title, map, mapLabel, labels, phoneZoom, phoneAt, address, copyLabel = '주소 복사', copiedLabel = '복사했어요', copyFailedLabel = '복사하지 못했어요', link, facts = [], ...base }: SitePlaceProps) => {
  const titleId = useId()
  const [copied, setCopied] = useState<CopyState>('idle')
  const here = labels.find((label) => label.kind === 'here') ?? labels[0]
  const view: SectionStyle = {
    ...(here && { '--kit-site-map-x': here.x, '--kit-site-map-y': here.y }),
    ...(phoneZoom && { '--kit-site-map-zoom-phone': phoneZoom }),
    ...(phoneAt !== undefined && { '--kit-site-map-at-phone': phoneAt }),
  }

  const copy = async (text: string) => {
    // 비운 다음에 채워야 두 번째로 눌렀을 때도 다시 읽힌다
    setCopied('idle')
    try {
      await navigator.clipboard.writeText(text)
      setCopied('done')
    } catch {
      setCopied('failed')
    }
  }

  return (
    <Section {...base} layout="place" titleId={titleId}>
      <div className="kit-site-map" role="img" aria-label={mapLabel} style={view}>
        <div className="kit-site-map-in">
          {map}
          {labels.map((label, index) => (
            <span key={index} className="kit-site-map-label" data-kind={label.kind} data-side={label.side} style={{ '--x': label.x, '--y': label.y } as SectionStyle}>
              {label.text}
            </span>
          ))}
        </div>
      </div>
      <div className="kit-site-way">
        <h2 id={titleId} className="kit-site-way-title">
          {lined(title)}
        </h2>
        {address && (
          <>
            <button type="button" className="kit-site-link" onClick={() => copy(address)}>
              {copyLabel}
            </button>
            {/* 버튼의 글자를 바꾸지 않고 옆에 적는다 — 버튼 이름까지 바뀌면 같은 말이 두 번 읽힌다 */}
            <span role="status" style={{ marginInline: 'var(--space-3, 12px)' }}>
              {copied === 'done' ? copiedLabel : copied === 'failed' ? copyFailedLabel : ''}
            </span>
          </>
        )}
        {link && <Act action={link} className="kit-site-link" />}
        {facts.length > 0 && <Facts items={facts} className="kit-site-way-facts" />}
      </div>
    </Section>
  )
}

/* ================ 크게 세운 이름 ================ */

export type SiteNameChoice = {
  value: string
  name: ReactNode
  /** 오른쪽 끝의 작은 글자 — "7,000원부터" */
  detail?: ReactNode
  /** 고르면 목록 아래에 서는 한 문장 */
  say: ReactNode
  photo: SitePhoto
}

type SiteNamesProps = SectionBase & {
  title: ReactNode
  /** 이름 묶음의 이름(낭독) — "국물" */
  legend: string
  /** 셋에서 여섯. 이름은 한 줄에 드는 짧은 낱말 */
  items: SiteNameChoice[]
  value?: string
  initial?: string
  onChange?: (value: string) => void
  /** 폼 제출 값의 키 */
  name?: string
}

/** 이름을 고르면 옆 사진과 한 문장이 바뀐다. 실제 라디오라 화살표로 움직이고, 바뀐 문장은 한 번 읽힌다 */
export const SiteNames = ({ title, legend, items, value, initial, onChange, name, ...base }: SiteNamesProps) => {
  const titleId = useId()
  const groupName = useId()
  const [picked, choose] = useChoice({ value, initial: initial ?? items[0]?.value ?? '', onChange })
  const current = items.find((item) => item.value === picked) ?? items[0]
  return (
    <Section {...base} layout="names" titleId={titleId}>
      <div className="kit-site-names-copy">
        <h2 id={titleId} className="kit-site-opening">
          {lined(title, true)}
        </h2>
        <fieldset className="kit-site-names">
          <legend className="kit-sr">{legend}</legend>
          {items.map((item) => (
            <label key={item.value} className="kit-site-name">
              <input type="radio" name={name ?? groupName} value={item.value} checked={item.value === current?.value} onChange={() => choose(item.value)} />
              <span>{item.name}</span> {item.detail && <small>{item.detail}</small>}
            </label>
          ))}
        </fieldset>
        <p className="kit-site-names-say" role="status">
          {current?.say}
        </p>
      </div>
      <div className="kit-site-names-view">
        {items.map((item) => (
          <Picture key={item.value} photo={item.photo} on={item.value === current?.value} />
        ))}
      </div>
    </Section>
  )
}

type SiteNameLinksProps = SectionBase & {
  title: ReactNode
  /** 가는 곳 — 지점 · 별실 · 글 */
  items: { name: ReactNode; detail?: ReactNode; href: string; onClick?: () => void }[]
  photo: SitePhoto
}

/** 같은 꼴의 링크 목록 — 고르는 일이 아니라 가는 일일 때 */
export const SiteNameLinks = ({ title, items, photo, ...base }: SiteNameLinksProps) => {
  const titleId = useId()
  return (
    <Section {...base} layout="names" titleId={titleId}>
      <div className="kit-site-names-copy">
        <h2 id={titleId} className="kit-site-opening">
          {lined(title, true)}
        </h2>
        <ul className="kit-site-names">
          {items.map((item, index) => (
            <li key={index}>
              <a className="kit-site-name" href={item.href} onClick={item.onClick}>
                <span>{item.name}</span> {item.detail && <small>{item.detail}</small>}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="kit-site-names-view">
        <Picture photo={photo} />
      </div>
    </Section>
  )
}

/* ================ 큰 숫자 앞의 선반 ================ */

export type SiteRackGood = {
  /** 배경을 딴 사진 — 바닥이 파일의 아래 끝에 닿게 자른다. 이름이 아래에 있으므로 alt는 "" */
  photo: SitePhoto
  name: ReactNode
  price?: ReactNode
  /** 값 뒤의 작은 글자 — "포장 돼요" */
  tag?: ReactNode
  /** 한 문장 */
  note?: ReactNode
  /** 물건의 폭 — 글이 서는 폭을 100으로 본 수. 같은 줄의 둘은 실제 크기의 비를 지킨다 */
  width: number
  phoneWidth: number
  /** 왼쪽에서 띄우는 수(같은 단위) — 숫자가 읽히게 옮길 때 */
  at?: number
  phoneAt?: number
  /** 바닥에 닿는 폭의 비 — 그릇 0.44(기본), 상자 0.8 */
  foot?: number
}

export type SiteRackRow = {
  /** 큰 숫자 — "11:00" · "2.14". 다섯 자까지 */
  mark: string
  /** 숫자가 뜻하는 말(낭독) — "오전 11시에 나오는 국수" */
  label: string
  /** 한 줄에 둘 */
  goods: SiteRackGood[]
  /** 숫자 아래 첫 열의 한두 문장 */
  note?: ReactNode
  /** 사진 없이 이름과 값만 두는 것 */
  extras?: { label: ReactNode; price: ReactNode }[]
  /** 숫자 크기를 직접 정할 때(글이 서는 폭의 비, 0.4쯤) */
  size?: number
  phoneSize?: number
}

type SiteRackProps = SectionBase & {
  title: ReactNode
  /** 셋까지 */
  rows: SiteRackRow[]
}

export const SiteRack = ({ title, rows, ...base }: SiteRackProps) => {
  const titleId = useId()
  return (
    <Section {...base} layout="rack" titleId={titleId}>
      <h2 id={titleId} className="kit-site-opening">
        {lined(title, true)}
      </h2>
      {rows.map((row) => {
        const fit = siteRackSizes(row.mark)
        return (
          <div key={row.mark} className="kit-site-rack" style={{ '--kit-site-rack-size': row.size ?? fit.wide, '--kit-site-rack-size-phone': row.phoneSize ?? fit.phone } as SectionStyle}>
            <h3 className="kit-site-rack-mark">
              <span aria-hidden="true">{row.mark}</span>
              <span className="kit-sr">{row.label}</span>
            </h3>
            {row.goods.map((good, index) => (
              <article key={index} className="kit-site-rack-item">
                <div
                  className="kit-site-rack-stand"
                  style={
                    {
                      '--kit-site-good': good.width,
                      '--kit-site-good-phone': good.phoneWidth,
                      '--kit-site-good-at': good.at ?? 0,
                      '--kit-site-good-at-phone': good.phoneAt ?? 0,
                      '--kit-site-good-foot': good.foot ?? 0.44,
                    } as SectionStyle
                  }
                >
                  <img src={good.photo.src} alt={good.photo.alt} width={good.photo.width} height={good.photo.height} loading="lazy" decoding="async" />
                </div>
                <div className="kit-site-rack-cap">
                  <h4>{good.name}</h4>
                  {good.price && (
                    <p className="kit-site-rack-price">
                      {good.price} {good.tag && <small>{good.tag}</small>}
                    </p>
                  )}
                  {good.note && <p>{good.note}</p>}
                </div>
              </article>
            ))}
            {(row.note || row.extras) && (
              <div className="kit-site-rack-more">
                {row.note && <p>{row.note}</p>}
                {row.extras && (
                  <ul>
                    {row.extras.map((extra, index) => (
                      <li key={index}>
                        {extra.label} <span>{extra.price}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )
      })}
    </Section>
  )
}

/* ================ 폭을 다 쓰는 값 표 ================ */

type SiteRatesProps = SectionBase & {
  title: ReactNode
  lead?: ReactNode
  /** 셋에서 다섯. detail은 가운데 열의 회색 글자 */
  items: { name: ReactNode; detail?: ReactNode; value: ReactNode }[]
}

export const SiteRates = ({ title, lead, items, ...base }: SiteRatesProps) => {
  const titleId = useId()
  return (
    <Section {...base} layout="rates" titleId={titleId}>
      <SectionHead id={titleId} title={title} lead={lead} />
      <dl className="kit-site-rates">
        {items.map((item, index) => (
          <div key={index}>
            <dt>{item.name}</dt>
            {item.detail && <dd className="kit-site-rate-detail">{item.detail}</dd>}
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}

/* ================ 닫는 장면 ================ */

type SiteClosingProps = SectionBase & {
  /** 한 문장 — 다음에 할 일이나 여는 때. 가게 이름이나 광고 문구를 되풀이하지 않는다 */
  title: ReactNode
  /** 제목 아래 한 문장. 색 면에만 — 사진 위에는 제목과 링크만 둔다 */
  lead?: ReactNode
  /** 폭 전체 사진. 없으면 색 면(--kit-site-panel)이다 */
  photo?: SitePhoto
  /** 색 면의 오른쪽에 서는 배경을 딴 물건. 폭과 왼쪽 자리는 cqi */
  object?: SitePhoto
  objectSize?: number
  objectAt?: number
  phoneObjectSize?: number
  phoneObjectAt?: number
  ink?: SectionInk
  /** 채운 버튼 하나 */
  action?: SiteAction
  /** 밑줄 링크 하나둘 */
  links?: SiteAction[]
}

export const SiteClosing = ({ id, title, lead, photo, object, objectSize, objectAt, phoneObjectSize, phoneObjectAt, ink, action, links = [], className, style }: SiteClosingProps) => {
  const titleId = useId()
  const vars: SectionStyle = {
    ...(objectSize !== undefined && { '--kit-site-prop-size': `${objectSize}cqi` }),
    ...(objectAt !== undefined && { '--kit-site-prop-at': `${objectAt}cqi` }),
    ...(phoneObjectSize !== undefined && { '--kit-site-prop-size-phone': `${phoneObjectSize}cqi` }),
    ...(phoneObjectAt !== undefined && { '--kit-site-prop-at-phone': `${phoneObjectAt}cqi` }),
    ...style,
  }
  return (
    <section id={id} className={cx('kit-site-closing', className)} data-kind={photo ? 'photo' : 'panel'} data-ink={photo ? ink : undefined} aria-labelledby={titleId} style={vars}>
      {photo ? <Picture photo={photo} /> : object && <Picture photo={object} className="kit-site-prop" />}
      <div className="kit-site-closing-copy">
        <h2 id={titleId} className="kit-site-closing-title">
          {lined(title)}
        </h2>
        {lead && <p className="kit-site-mid">{lined(lead, true)}</p>}
        {(action || links.length > 0) && (
          <p className="kit-site-closing-acts">
            {action && <Act action={action} className="kit-button" />}
            {links.map((link, index) => (
              <Act key={index} action={link} className="kit-site-link" />
            ))}
          </p>
        )}
      </div>
    </section>
  )
}

/* ================ 큰 이름 바닥글 ================ */

/** 캔버스에 잡는 글자 크기 — 획의 끝이 정수 px로 돌아오는 브라우저가 있어 크게 잡는다 */
const PEN = 400
/** 잴 수 없을 때 보는 끝 글자의 옆 여백(em) */
const END_BEARING = 0.05

const endBearing = ({ text, font }: { text: string; font: string }) => {
  const pen = document.createElement('canvas').getContext('2d')
  const char = [...text].at(-1)
  if (!pen || !char) return END_BEARING
  pen.font = font
  const { width, actualBoundingBoxLeft, actualBoundingBoxRight } = pen.measureText(char)
  return sideBearings({ advance: width, left: actualBoundingBoxLeft, right: actualBoundingBoxRight, size: PEN }).end
}

/** 이름의 폭(em) — 처음에는 글자 수로 어림하고, 글꼴이 뜨면 그려진 폭으로 고친다. 폭과 글자 크기의 비라 화면이 넓어져도 다시 잴 필요가 없다 */
const useNameEm = (name: string) => {
  const nameRef = useRef<HTMLAnchorElement>(null)
  const guess = siteNameEm({ advance: textEm({ text: name, tracking: NAME_TRACKING }), end: END_BEARING })
  const [fitted, setFitted] = useState({ name, em: guess })

  useLayoutEffect(
    function 이름의폭재기() {
      const mark = nameRef.current
      if (!mark) return
      let alive = true
      const fit = () => {
        const style = getComputedStyle(mark)
        const size = parseFloat(style.fontSize)
        const width = mark.getBoundingClientRect().width
        // 숨은 화면과 테스트 환경에서는 잴 수 없다 — 어림값을 그대로 쓴다
        if (!alive || !(size > 0) || !(width > 0)) return
        const em = siteNameEm({ advance: width / size, end: endBearing({ text: name, font: `${style.fontWeight} ${PEN}px ${style.fontFamily}` }) })
        setFitted((before) => (before.name === name && Math.abs(before.em - em) < 0.01 ? before : { name, em }))
      }
      fit()
      document.fonts?.ready.then(fit)
      // 글자마다 나뉜 웹폰트는 ready 뒤에도 조각이 더 온다
      document.fonts?.addEventListener?.('loadingdone', fit)
      return () => {
        alive = false
        document.fonts?.removeEventListener?.('loadingdone', fit)
      }
    },
    [name],
  )

  return { nameRef, em: fitted.name === name ? fitted.em : guess }
}

type SiteEndFooterProps = {
  /** 가게 이름 — 폭을 채우는 링크 하나다. 바닥글에 작은 로고를 또 두지 않는다 */
  name: string
  href?: string
  /** 여는 때나 찾아오는 말 한두 문장 */
  say?: ReactNode
  links?: SiteLink[]
  /** 링크 묶음의 이름(낭독) */
  linksLabel?: string
  /** 상호·대표·사업자등록번호·주소, 사진과 지도의 출처 */
  legal?: ReactNode
  policies?: { label: ReactNode; href: string; /** 개인정보처리방침은 다른 약관보다 도드라져야 한다 */ strong?: boolean }[]
  policiesLabel?: string
  className?: string
  style?: SectionStyle
}

export const SiteEndFooter = ({ name, href = '/', say, links = [], linksLabel = '바로 가기', legal, policies = [], policiesLabel = '약관', className, style }: SiteEndFooterProps) => {
  const { nameRef, em } = useNameEm(name)
  return (
    <footer className={cx('kit-site-foot', className)} data-end="" style={style}>
      {(say || links.length > 0) && (
        <div className="kit-site-foot-in">
          {say && <p className="kit-site-foot-say">{lined(say)}</p>}
          {links.length > 0 && (
            <ul className="kit-site-foot-links" aria-label={linksLabel}>
              {links.map((link, index) => (
                <li key={index}>
                  <a className="kit-site-foot-link" href={link.href} aria-current={link.current ? 'page' : undefined} onClick={link.onClick}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <a ref={nameRef} className="kit-site-name-mark" href={href} style={{ '--kit-site-name-em': em } as SectionStyle}>
        {name}
      </a>
      {(legal || policies.length > 0) && (
        <div className="kit-site-legal">
          {legal && <p>{legal}</p>}
          {policies.length > 0 && (
            <nav aria-label={policiesLabel}>
              {policies.map((policy, index) => (
                <a key={index} href={policy.href} data-strong={policy.strong ? '' : undefined}>
                  {policy.label}
                </a>
              ))}
            </nav>
          )}
        </div>
      )}
    </footer>
  )
}
