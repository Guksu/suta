import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-site.css'
import './screen-kit-site-sections.css'

import { longestEm, sideBearings, textEm } from './fitText'
import { SiteAddButton, SiteItemPrice, type SiteAction, type SiteFact, type SiteLink, type SiteMenuEntry, type SiteMenuLabels, type SitePhoto } from './ScreenKitSite'

/* screen-kit 웹사이트 아래쪽 구역 열한 가지와 닫는 장면의 얇은 React 래퍼 — 마크업과 접근성 연결, 큰 글자의 크기 어림만 한다.
 * 모양과 "언제 이 꼴인가", 지도를 그리는 규칙은 screen-kit-site-sections.css의 머리 주석에 있다.
 * 문구는 모두 prop이고 낭독 문구의 기본은 한국어다. 제목 글자열의 줄바꿈(\n)은 줄이 되고, 문장으로 된 제목은 넓은 화면에서만 끊는다.
 *
 * 비슷한 부품과 가르는 기준 — 요청에 없는 구역을 만들지 않는다
 *   사진 옆에 제목·설명·버튼·구성표 → SiteSplit | 할 말이 문장 하나 → SiteLead | 갈래마다 사진과 문장 → SiteHalves
 *   메뉴를 분류 탭과 격자로 → SiteMenu | 분류가 견줄 수 있는 수(삶는 시간·숙성 일수·도수)다 → SiteBoard
 *   사진 위에 제목만 → SiteBand | 그 사진에 하루의 차례가 딸린다 → SiteTimeline
 *   요일이 늘 같다 → SiteWeek | 고른 것에 따라 답이 다르다 → SiteAnswer | 며칠의 날짜가 곧 내용이다 → SiteDates
 *   매장 정보가 작은 안내다 → SiteStore | 찾아오는 일이 중요하고 지도 자료가 있다 → SitePlace
 *   사진 옆 좁은 구성표 → SiteParts | 구역 전체가 값 3~5줄 → SiteRates | 질문과 접는 답 → SiteFaq
 *   사업자 정보·약관이 많다 → SiteFooter(닫는 장면 뒤면 저절로 같은 색) | 큰 이름으로 닫는다 → SiteEndFooter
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

/** 선반 숫자의 크기(글이 서는 폭의 비). 넓은 화면은 선반의 높이가, 폰은 폭이 먼저 막는다. em은 글꼴이 뜬 뒤 잰 폭 — 없으면 어림한다 */
export const siteRackSizes = ({ mark, em = figureEm(mark) }: { mark: string; em?: number }) => {
  const width = Math.max(em, 0.1)
  return { wide: round(Math.min(0.95 / width, 0.42), 3), phone: round(Math.min(0.96 / width, 0.54), 3) }
}

/** 72px을 넘는 한글을 더 조이면 받침과 옆 글자가 붙는다 */
const ANSWER_TRACKING = -0.02
/** 폰에서 지도 틀의 높이는 380이라 배율 1에서 그림의 폭이 608이다. 틀의 폭을 340으로 보면 그림의 1%가 틀의 1.79%다 */
const MAP_SPREAD = 1.79
/** 폰의 지도가 담는 범위(틀의 %) — 가게 점의 자리와 출발 역의 자리. 가게 이름은 점의 오른쪽에 서므로 역이 왼쪽일 때 자리가 더 남는다 */
const MAP_VIEW = { fromLeft: { here: 64, from: 11 }, fromFarLeft: { here: 90, from: 11 }, fromRight: { here: 24, from: 88 } }

/** 이보다 오른쪽에 놓인 이름표는 글을 점의 왼쪽에 둔다 — 지도 밖으로 잘리지 않게 */
const EDGE_LABEL = 78

type MapPoint = { x: number; y: number }

/** 폰에서 가게와 출발 역이 함께 보이는 배율과 가게 점의 자리(%). 출발 역을 모르면 CSS의 기본값(1.5 · 40)에 맡긴다 */
export const siteMapView = ({ here, from }: { here: MapPoint; from?: MapPoint }) => {
  if (!from) return undefined
  const away = from.x - here.x
  const down = from.y - here.y
  const view = away > 0 ? MAP_VIEW.fromRight : MAP_VIEW[here.x >= EDGE_LABEL ? 'fromFarLeft' : 'fromLeft']
  const byWidth = Math.abs(view.from - view.here) / Math.max(Math.abs(away) * MAP_SPREAD, 0.1)
  // 세로로는 점의 %가 틀의 %와 같게 놓이므로 남은 높이를 거리로 나눈다
  const byHeight = (down < 0 ? here.y - 14 : 90 - here.y) / Math.max(Math.abs(down), 0.1)
  return { zoom: round(Math.min(Math.max(Math.min(byWidth, byHeight), 1), 1.9), 2), at: view.here }
}

/** 넓은 화면에서 주소를 담은 흰 면이 덮는 자리 — 거기 놓인 이름표는 폰에서만 보인다 */
const underAddress = ({ x, y }: MapPoint) => x < 38 && y > 42

/** 바닥글의 큰 이름이 화면보다 높아지지 않게 — 한두 글자 이름은 폭을 다 채우지 않는다 */
const NAME_EM_MIN = 3
const NAME_TRACKING = -0.01
/** 왼쪽 선에 맞추려고 당긴 만큼(em) — CSS의 margin-inline-start와 같다 */
const NAME_PULL = 0.03

/** 이름의 획이 차지하는 폭(em). advance는 자간까지 더한 폭, end는 끝 글자의 획 뒤에 남는 빈 자리 */
export const siteNameEm = ({ advance, end }: { advance: number; end: number }) =>
  Math.max(round(advance - NAME_TRACKING - NAME_PULL - end, 3), NAME_EM_MIN)

/** "06:00" → "6:00" — 화면에는 앞의 0 없이 보인다 */
export const clockMark = (time: string) => time.replace(/^0(?=\d:)/, '')

/* ================ 공통 조각 ================ */

/** 글자열의 줄바꿈(\n)을 줄로 — 큰 제목은 폰에서도 그대로 끊고, 문장(webOnly)은 폰에서 흐르게 두되 마침표로 끝난 곳은 끊는다("…돼요. 생면과 / 육수"처럼 다음 문장의 첫 낱말이 매달리지 않게). 좁은 폭에서 한 낱말만 남는 줄을 막는다 */
const lined = (text: ReactNode, webOnly = false): ReactNode =>
  typeof text === 'string' && text.includes('\n')
    ? text.split('\n').map((line, index, all) => (
        <span key={index}>
          {index > 0 && <br className={webOnly && !/[.?!]$/.test(all[index - 1]) ? 'kit-site-web' : undefined} />}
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
      {/* 601~900에서는 구역이 가로로 넓다 — 세로로 자른 폰 파일을 넣으면 물건이 아래로 밀려 잘린다 */}
      {photo.phoneSrc && <source media="(max-width: 600px)" srcSet={photo.phoneSrc} />}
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

type SectionLayout = 'lead' | 'value' | 'dates' | 'timeline' | 'answer' | 'halves' | 'place' | 'names' | 'rack' | 'rates' | 'board'

type SectionProps = SectionBase & {
  layout: SectionLayout
  titleId: string
  ink?: SectionInk
  photoAs?: 'band' | 'scene'
  flip?: boolean
  open?: boolean
  children: ReactNode
}

const Section = ({ id, className, style, layout, titleId, ink, photoAs, flip, open, children }: SectionProps) => (
  <section
    id={id}
    className={cx('kit-site-section', className)}
    data-layout={layout}
    data-ink={ink}
    data-photo={photoAs}
    data-flip={flip ? '' : undefined}
    data-open={open ? '' : undefined}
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

/** 캔버스에 잡는 글자 크기 — 획의 끝이 정수 px로 돌아오는 브라우저가 있어 크게 잡는다 */
const PEN = 400

type Pen = (text: string) => { advance: number; descent: number; end: number }

/** 요소에 실제로 걸린 글꼴의 붓 — 글의 폭과 획의 끝을 em으로 잰다. 글꼴마다 숫자의 폭이 2할까지, 밑선이 1할 가까이 달라 글자 수만으로는 맞지 않는다.
 * 글꼴이 새로 뜰 때마다 붓도 새로 온다. 잴 수 없는 곳(서버·숨은 화면·테스트)에서는 undefined라 쓰는 쪽이 어림값을 쓴다 */
const usePen = <T extends HTMLElement>() => {
  const penRef = useRef<T>(null)
  const [held, setHeld] = useState<{ pen: Pen; key: string }>()

  useLayoutEffect(function 글꼴읽기() {
    const node = penRef.current
    if (!node) return
    let alive = true
    const read = () => {
      if (!alive || !(node.getBoundingClientRect().width > 0)) return
      const style = getComputedStyle(node)
      const canvas = document.createElement('canvas').getContext('2d')
      if (!canvas) return
      const font = `${style.fontWeight} ${PEN}px ${style.fontFamily}`
      canvas.font = font
      const pen: Pen = (text) => {
        const ink = canvas.measureText(text)
        const { end } = sideBearings({ advance: ink.width, left: ink.actualBoundingBoxLeft, right: ink.actualBoundingBoxRight, size: PEN })
        return { advance: ink.width / PEN, descent: ink.actualBoundingBoxDescent / PEN, end }
      }
      // 같은 글꼴이면 다시 그리지 않는다 — 늦게 온 글꼴은 이름이 같아도 폭이 달라진다. 몇 글자만 담은 로고 글꼴도 알아채게 제 글도 함께 잰다
      const key = `${font} ${pen('0가').advance} ${pen('1.:').advance} ${pen(node.textContent ?? '').advance}`
      setHeld((before) => (before?.key === key ? before : { pen, key }))
    }
    read()
    document.fonts?.ready.then(read)
    // 글자마다 나뉜 웹폰트는 ready 뒤에도 조각이 더 온다
    document.fonts?.addEventListener?.('loadingdone', read)
    return () => {
      alive = false
      document.fonts?.removeEventListener?.('loadingdone', read)
    }
  }, [])

  return { penRef, pen: held?.pen }
}

/** 한 줄의 폭(em). 붓이 있으면 재고, 없으면 글자 수로 어림한다 */
const lineEm = ({ text, tracking, pen }: { text: string; tracking: number; pen?: Pen }) =>
  pen ? pen(text).advance + [...text].length * tracking : textEm({ text, tracking })

/* ================ 큰 문장과 사진 ================ */

type SiteLeadProps = SectionBase & {
  /** 두세 문장. 이 구역의 제목이다 */
  title: ReactNode
  photo: SitePhoto
  /** 문장 아래의 작은 사진 — 큰 사진과 다른 장면을 고른다. 넓은 화면은 문장이 쓰고 남은 높이를 채운다. side에만 */
  small?: SitePhoto
  /** 작은 사진이 없을 때 아래 끝에 서는 회색 한두 줄 */
  note?: ReactNode
  /** side — 문장 | 사진(기본). band — 폭 전체 사진 아래 오른쪽 반에 문장 */
  layout?: 'side' | 'band'
  /** side에서 사진을 왼쪽에. 사진이 같은 쪽 끝에 닿는 구역(lead·names·answer)을 이어 놓을 때 하나를 뒤집는다 */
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
        {small && !band && <Picture photo={small} />}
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
  /** 사진이 있으면 쓰지 않는다 — 장면에는 제목과 단계만 둔다 */
  lead?: ReactNode
  /** 날짜 대신 단계(0:00 → 3:00)일 때 폭 전체 사진 위에 세운다. 위와 아래가 어둡고 결이 고른 사진 — 폰은 사진 아래에 줄로 선다 */
  photo?: SitePhoto
  ink?: SectionInk
  /** 둘에서 넷 */
  days: SiteDateMark[]
  /** 날짜와 같은 열에 서는 사실. 날짜 수와 같게 둔다 */
  notes?: SiteFact[]
}

export const SiteDates = ({ title, lead, photo, ink = 'light', days, notes = [], style, ...base }: SiteDatesProps) => {
  const titleId = useId()
  const { penRef, pen } = usePen<HTMLTimeElement>()
  // 가장 긴 날짜가 제 칸을 넘지 않는 크기 — 칸 수는 CSS가 센다
  const em = Math.max(1, ...days.map((day) => (pen ? lineEm({ text: day.mark, tracking: VALUE_TRACKING, pen }) : figureEm(day.mark))))
  return (
    <Section {...base} layout="dates" titleId={titleId} ink={photo && ink} photoAs={photo && 'scene'} style={{ '--kit-site-date-em': round(em, 2), ...style }}>
      {photo && <Picture photo={photo} />}
      <SectionHead id={titleId} title={title} lead={photo ? undefined : lead} />
      <ol className="kit-site-dates">
        {days.map((day, index) => (
          <li key={day.date}>
            {day.closed ? (
              <s ref={index === 0 ? penRef : undefined} className="kit-site-date">
                <time dateTime={day.date}>{day.mark}</time>
              </s>
            ) : (
              <time ref={index === 0 ? penRef : undefined} className="kit-site-date" dateTime={day.date}>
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
  /** 이 답에만 딸린 말 — "이번 금요일은 쉬어서 5일 화요일에 와요" */
  extra?: ReactNode
}

type SiteAnswerProps = SectionBase & {
  /** 여는 말. 칸과 답이 같은 말을 이미 하면 비운다 — 고르는 칸으로 바로 열고, 구역의 이름은 legend가 된다 */
  title?: ReactNode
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
  /** 답 바로 아래의 한 줄 — 마감과 쉬는 날. 여는 말과 같은 내용을 되풀이하지 않는다 */
  note?: ReactNode
  photo?: SitePhoto
  /** 사진을 왼쪽에 */
  flip?: boolean
}

const isText = (node: ReactNode): node is string => typeof node === 'string'

/** 칸은 실제 라디오라 화살표로 움직인다. 답은 바뀔 때 세 줄이 한 번에 읽힌다 */
export const SiteAnswer = ({ title, legend, options, tail, value, initial, onChange, name, note, photo, flip, style, ...base }: SiteAnswerProps) => {
  const titleId = useId()
  const groupName = useId()
  const { penRef, pen } = usePen<HTMLParagraphElement>()
  const [picked, choose] = useChoice({ value, initial: initial ?? options[0]?.value ?? '', onChange })
  const current = options.find((option) => option.value === picked) ?? options[0]
  // 모든 답의 가장 긴 줄로 정한다 — 고를 때마다 글자 크기가 달라지면 답이 아니라 크기가 먼저 보인다
  const lines = options.flatMap((option) => [option.when, ...option.answer]).filter(isText)
  const em = pen ? Math.max(0, ...lines.map((text) => lineEm({ text, tracking: ANSWER_TRACKING, pen }))) : longestEm({ lines, tracking: ANSWER_TRACKING })
  return (
    <Section {...base} layout="answer" titleId={titleId} flip={Boolean(photo) && flip} style={{ ...(em > 0 && { '--kit-site-answer-em': round(em + 0.05, 2) }), ...style }}>
      <div className="kit-site-answer">
        <h2 id={titleId} className={title ? 'kit-site-opening' : 'kit-sr'}>
          {title ? lined(title, true) : legend}
        </h2>
        <div className="kit-site-answer-ask">
          <fieldset className="kit-site-cells" aria-labelledby={title ? undefined : titleId}>
            {title && <legend className="kit-sr">{legend}</legend>}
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
          // 답은 세 줄이 한 덩이로 읽히고, 바뀌지 않는 안내(note)는 고를 때마다 되풀이해 읽지 않는다
          <div className="kit-site-answer-say" role="status" aria-atomic={false}>
            <p ref={penRef} className="kit-site-answer-big" aria-atomic>
              <span className="kit-site-answer-if">{current.when}</span>
              {current.answer.map((line, index) => [' ', <span key={index}>{line}</span>])}
            </p>
            {note && <p className="kit-site-note">{note}</p>}
            {/* 딸린 말이 없는 칸에서도 자리를 비워 둔다 — 고를 때마다 아래가 오르내리지 않게 */}
            {options.some((option) => option.extra) && <p className="kit-site-answer-extra">{current.extra}</p>}
          </div>
        )}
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
  /** top — 이름을 점 위로(선로처럼 비스듬한 선 위의 역). bottom — 점 아래로(폰에서 오른쪽이 모자라는 긴 가게 이름). start — 점의 왼쪽으로. 오른쪽 끝(x 78부터)의 이름은 저절로 왼쪽에 선다 */
  side?: 'top' | 'bottom' | 'start'
}

type SitePlaceProps = SectionBase & {
  /** 큰 주소 — "연무장길\n41-7" */
  title: ReactNode
  /** 지도 그림 — viewBox가 1.6:1인 <svg>나 <img>. 그리는 규칙은 CSS 머리 주석에 있다. 실제 좌표 자료가 없으면 이 구역 대신 SiteStore */
  map: ReactNode
  /** 지도가 말하는 것(낭독) — "성수역 3번 출구에서 남쪽으로 걸어 6분" */
  mapLabel: string
  /** 첫째는 가게(kind: 'here'), 둘째는 걸어오기 시작하는 역이나 정류장 — 폰은 이 둘이 함께 보이는 만큼만 키운다.
   * 넓은 화면에서 주소의 흰 면이 덮는 왼쪽 아래의 이름표는 저절로 숨는다 */
  labels: SiteMapLabel[]
  /** 지도의 왼쪽 아래가 바다·강·빈 땅일 때만 — 흰 면을 빼고 주소를 지도 위에 바로 놓는다 */
  open?: boolean
  /** 폰의 배율과 가게 점이 놓일 자리(왼쪽에서 %)를 직접 정할 때 */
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

/** 큰 주소의 가장 긴 줄(em) — 이보다 짧으면 CSS의 기본 크기 그대로 */
const WAY_EM = 5
const WAY_EM_MAX = 9

export const SitePlace = ({ title, map, mapLabel, labels, open, phoneZoom, phoneAt, address, copyLabel = '주소 복사', copiedLabel = '복사했어요', copyFailedLabel = '복사하지 못했어요', link, facts = [], style, ...base }: SitePlaceProps) => {
  const titleId = useId()
  const { penRef, pen } = usePen<HTMLHeadingElement>()
  // 주소가 제 줄에서 끊기지 않는 크기(폰도 같다). 아주 긴 주소는 더 줄이지 않고 줄을 바꾼다
  const lines = isText(title) ? title.split('\n') : []
  const em = Math.min(WAY_EM_MAX, pen ? Math.max(0, ...lines.map((text) => lineEm({ text, tracking: ANSWER_TRACKING, pen }))) : longestEm({ lines, tracking: ANSWER_TRACKING }))
  const [copied, setCopied] = useState<CopyState>('idle')
  const here = labels.find((label) => label.kind === 'here') ?? labels[0]
  const fit = here && siteMapView({ here, from: labels.find((label) => label !== here && label.kind !== 'area') })
  const zoom = phoneZoom ?? fit?.zoom
  const at = phoneAt ?? fit?.at
  const view: SectionStyle = {
    ...(here && { '--kit-site-map-x': here.x, '--kit-site-map-y': here.y }),
    ...(zoom && { '--kit-site-map-zoom-phone': zoom }),
    ...(at !== undefined && { '--kit-site-map-at-phone': at }),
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
    <Section {...base} layout="place" titleId={titleId} open={open} style={{ ...(em > WAY_EM && { '--kit-site-way-em': round(em + 0.05, 2) }), ...style }}>
      <div className="kit-site-map" role="img" aria-label={mapLabel} style={view}>
        <div className="kit-site-map-in">
          {map}
          {labels.map((label, index) => (
            <span
              key={index}
              className="kit-site-map-label"
              data-kind={label.kind}
              data-side={label.side ?? (label.kind !== 'area' && label.x >= EDGE_LABEL ? 'start' : undefined)}
              data-under={!open && underAddress(label) ? '' : undefined}
              style={{ '--x': label.x, '--y': label.y } as SectionStyle}
            >
              {label.text}
            </span>
          ))}
        </div>
      </div>
      <div className="kit-site-way">
        <h2 ref={penRef} id={titleId} className="kit-site-way-title">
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
  /** 사진을 왼쪽에 */
  flip?: boolean
}

/** 이름을 고르면 옆 사진과 한 문장이 바뀐다. 실제 라디오라 화살표로 움직이고, 바뀐 문장은 한 번 읽힌다 */
export const SiteNames = ({ title, legend, items, value, initial, onChange, name, flip, ...base }: SiteNamesProps) => {
  const titleId = useId()
  const groupName = useId()
  const [picked, choose] = useChoice({ value, initial: initial ?? items[0]?.value ?? '', onChange })
  const current = items.find((item) => item.value === picked) ?? items[0]
  return (
    <Section {...base} layout="names" titleId={titleId} flip={flip}>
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
  /** 사진을 왼쪽에 */
  flip?: boolean
}

/** 같은 꼴의 링크 목록 — 고르는 일이 아니라 가는 일일 때 */
export const SiteNameLinks = ({ title, items, photo, flip, ...base }: SiteNameLinksProps) => {
  const titleId = useId()
  return (
    <Section {...base} layout="names" titleId={titleId} flip={flip}>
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
  /** 배경을 딴 사진 — 바닥이 파일의 아래 끝에 닿게 자른다. 이름이 아래에 있으므로 alt는 "". width·height를 함께 준다(같은 줄의 크기 비를 지키는 셈에 쓴다) */
  photo: SitePhoto
  name: ReactNode
  price?: ReactNode
  /** 값 뒤의 작은 글자 — "포장 돼요" */
  tag?: ReactNode
  /** 한 문장 */
  note?: ReactNode
  /** 물건의 폭 — 글이 서는 폭을 100으로 본 수. 같은 줄의 둘은 실제 크기의 비를 지킨다. 높이가 tall에 먼저 닿으면 그만큼 작아진다 */
  width: number
  phoneWidth: number
  /** 물건의 높이 상한(선반 높이의 비)을 직접 정할 때. 없으면 래퍼가 정한다 — 한 줄의 물건 뒤가 모두 0이면 0.8, 다른 숫자나 쌍점이 있으면 0.5(폰 0.62) */
  tall?: number
  phoneTall?: number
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

/** 물건이 서는 열의 왼쪽(글이 서는 폭의 %) — CSS의 27fr 40fr 33fr과 같다 */
const RACK_COLUMNS = [0, 27, 67]
/** 이만큼(글이 서는 폭의 %)까지는 스친 것으로 본다 */
const RACK_GRAZE = 2.5
/** 물건 높이의 상한(선반 높이의 비) — 뒤가 모두 0이면 plain, 다른 글자가 있으면 mixed. mixed는 CSS의 기본값과 같다 */
const RACK_TALL = { wide: { plain: 0.8, mixed: 0.5 }, phone: { plain: 0.8, mixed: 0.62 } }

/** 물건 뒤에 0만 서 있는가. 0은 아래를 가려도 0이지만 3·5·쌍점은 아래가 가려지면 몇 시인지 읽히지 않는다.
 * size는 숫자 크기, left·width는 물건의 자리와 폭(모두 글이 서는 폭의 %) */
export const onlyZerosBehind = ({ mark, size, left, width, emOf }: { mark: string; size: number; left: number; width: number; emOf: (char: string) => number }) => {
  let end = -NAME_PULL * size
  return [...mark].every((char) => {
    const start = end
    end += (emOf(char) + VALUE_TRACKING) * size
    return char === '0' || Math.min(end, left + width) - Math.max(start, left) < RACK_GRAZE
  })
}

/** 한 줄의 물건을 함께 줄이는 배율. CSS는 물건마다 따로 막으므로, 둘 다 키가 크면 큰 병과 작은 병이 같은 키가 된다. 사진의 가로·세로를 받았을 때만 셈한다 */
export const sharedScale = (goods: { width: number; photo: SitePhoto; limit: number }[]) =>
  Math.min(1, ...goods.map(({ width, photo, limit }) => (photo.width && photo.height ? (limit * photo.width) / (width * photo.height) : 1)))

type RackSpot = { width: number; at: number; tall: number }

/** 한 줄의 물건이 설 자리 — 숫자가 읽히는 높이를 정하고, 같은 줄은 실제 크기의 비를 지키며 함께 줄인다 */
const rackSpots = ({ row, size, emOf }: { row: SiteRackRow; size: { wide: number; phone: number }; emOf: (char: string) => number }): { wide: RackSpot; phone: RackSpot }[] => {
  const clear = {
    wide: row.goods.every((good, index) => onlyZerosBehind({ mark: row.mark, size: size.wide * 100, left: (RACK_COLUMNS[index + 1] ?? 0) + (good.at ?? 0), width: good.width, emOf })),
    // 폰의 둘째 물건은 숫자 앞이 아니라 글 옆에 선다
    phone: row.goods.slice(0, 1).every((good) => onlyZerosBehind({ mark: row.mark, size: size.phone * 100, left: good.phoneAt ?? 0, width: good.phoneWidth, emOf })),
  }
  const tall = row.goods.map((good) => ({
    wide: good.tall ?? RACK_TALL.wide[clear.wide ? 'plain' : 'mixed'],
    phone: good.phoneTall ?? RACK_TALL.phone[clear.phone ? 'plain' : 'mixed'],
  }))
  // 상한 = 선반 높이(29 · 68) × 비 + 선보다 앞으로 나온 12px
  const scale = {
    wide: sharedScale(row.goods.map((good, index) => ({ width: good.width, photo: good.photo, limit: 29 * (tall[index]?.wide ?? 0) + 1 }))),
    phone: sharedScale(row.goods.slice(0, 1).map((good) => ({ width: good.phoneWidth, photo: good.photo, limit: 68 * (tall[0]?.phone ?? 0) + 3 }))),
  }
  return row.goods.map((good, index) => ({
    wide: { width: round(good.width * scale.wide, 1), at: good.at ?? 0, tall: tall[index]?.wide ?? 0 },
    phone: { width: round(good.phoneWidth * scale.phone, 1), at: good.phoneAt ?? 0, tall: tall[index]?.phone ?? 0 },
  }))
}

type SiteRackProps = SectionBase & {
  title: ReactNode
  /** 셋까지 */
  rows: SiteRackRow[]
}

export const SiteRack = ({ title, rows, style, ...base }: SiteRackProps) => {
  const titleId = useId()
  const { penRef, pen } = usePen<HTMLHeadingElement>()
  // 명조 가운데는 숫자가 밑선보다 떠 있는 글꼴이 있다. 바닥이 평평한 1로 재어 선반 선까지 내린다
  const lift = pen ? round(-pen('1').descent, 3) : 0
  return (
    <Section {...base} layout="rack" titleId={titleId} style={{ '--kit-site-rack-lift': lift, ...style }}>
      <h2 id={titleId} className="kit-site-opening">
        {lined(title, true)}
      </h2>
      {rows.map((row, at) => {
        const fit = siteRackSizes({ mark: row.mark, em: pen && lineEm({ text: row.mark, tracking: VALUE_TRACKING, pen }) })
        const size = { wide: row.size ?? fit.wide, phone: row.phoneSize ?? fit.phone }
        const spots = rackSpots({ row, size, emOf: (char) => (pen ? pen(char).advance : figureEm(char) - VALUE_TRACKING) })
        return (
          <div key={row.mark} className="kit-site-rack" style={{ '--kit-site-rack-size': size.wide, '--kit-site-rack-size-phone': size.phone } as SectionStyle}>
            <h3 ref={at === 0 ? penRef : undefined} className="kit-site-rack-mark">
              <span aria-hidden="true">{row.mark}</span>
              <span className="kit-sr">{row.label}</span>
            </h3>
            {row.goods.map((good, index) => (
              <article key={index} className="kit-site-rack-item">
                <div
                  className="kit-site-rack-stand"
                  style={
                    {
                      '--kit-site-good': spots[index]?.wide.width,
                      '--kit-site-good-phone': spots[index]?.phone.width,
                      '--kit-site-good-at': spots[index]?.wide.at,
                      '--kit-site-good-at-phone': spots[index]?.phone.at,
                      '--kit-site-good-tall': spots[index]?.wide.tall,
                      '--kit-site-good-tall-phone': spots[index]?.phone.tall,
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

/* ================ 높이가 값인 메뉴판 ================ */

export type SiteBoardItem = Omit<SiteMenuEntry, 'category' | 'feature'>

export type SiteBoardColumn = {
  /** 견주는 수 — 사진의 높이가 이 수에 비례한다. 작은 것부터 적는다 */
  amount: number
  unit: string
  /** 낭독하는 묶음 이름 — "3분 삶는 국수" */
  label: string
  /** 첫 메뉴의 사진이 큰 사진이 된다 — 다 팔린 것은 맨 앞에 두지 않는다 */
  items: SiteBoardItem[]
  /** 이 수로 재지 않는 것 — 줄 아래에 이름을 붙여 따로 둔다 */
  more?: { title: ReactNode; items: SiteBoardItem[] }
}

/** 제목이 첫 묶음 위의 빈 곳에 설 수 있는가 — 가장 높은 묶음의 절반을 넘으면 자리가 모자라 구역 위로 올린다 */
export const boardHeadBeside = (amounts: number[]) => amounts.length > 1 && amounts[0] <= Math.max(...amounts) * 0.5

type SiteBoardProps = SectionBase & {
  title: ReactNode
  lead?: ReactNode
  /** 둘에서 넷 */
  columns: SiteBoardColumn[]
  onAdd?: (item: SiteBoardItem) => void
  labels?: Partial<SiteMenuLabels>
}

export const SiteBoard = ({ id, title, lead, columns, onAdd, labels, className, style }: SiteBoardProps) => {
  const titleId = useId()
  const amounts = columns.map(({ amount }) => amount)
  // 큰 메뉴 하나만 설명이 있으면 그 아래 선만 내려가 세 묶음의 첫 줄이 어긋난다
  const notes = columns.every(({ items }) => items[0]?.note)

  const row = (item: SiteBoardItem, first = false) => (
    <li key={item.id} className="kit-site-item kit-site-board-item" data-first={first ? '' : undefined} data-soldout={item.soldOut ? '' : undefined}>
      {!first && item.photo && (
        <div className="kit-site-board-thumb">
          <Picture photo={item.photo} />
        </div>
      )}
      <div className="kit-site-board-text">
        <h4 className="kit-site-item-name">{item.href ? <a href={item.href}>{item.name}</a> : item.name}</h4>
        {/* 살 수 없는 메뉴는 값 자리에 까닭을 — 줄마다 두 줄이라 높이가 같다 */}
        {item.soldOut ? <p className="kit-site-item-price kit-site-board-out">{item.soldOut}</p> : <SiteItemPrice item={item} labels={labels} />}
        {first && notes && !item.soldOut && <p className="kit-site-item-note">{item.note}</p>}
      </div>
      {!item.soldOut && onAdd && <SiteAddButton name={item.name} labels={labels} onClick={() => onAdd(item)} />}
    </li>
  )

  return (
    <Section id={id} layout="board" titleId={titleId} className={className} style={style}>
      <div className="kit-site-board" data-beside={boardHeadBeside(amounts) ? '' : undefined} style={{ '--kit-site-board-max': Math.max(...amounts), '--kit-site-board-count': columns.length } as SectionStyle}>
        <div className="kit-site-board-head">
          <h2 id={titleId} className="kit-site-big">
            {lined(title)}
          </h2>
          {lead && <p className="kit-site-mid">{lined(lead)}</p>}
        </div>
        {columns.map(({ amount, unit, label, items, more }) => (
          <div key={amount} className="kit-site-board-col" data-unit={unit.trim().length > 2 ? 'long' : undefined} style={{ '--kit-site-board-at': amount } as SectionStyle}>
            <h3 className="kit-site-board-mark">
              <span aria-hidden="true">
                {amount}
                <small>{unit}</small>
              </span>
              <span className="kit-sr">{label}</span>
            </h3>
            {/* 큰 사진은 첫 메뉴의 것이다 — 이름과 링크는 바로 아래 줄에 있다 */}
            <div className="kit-site-board-bar">{items[0]?.photo && <Picture photo={{ ...items[0].photo, alt: '' }} />}</div>
            <ul className="kit-site-board-list">{items.map((item, index) => row(item, index === 0))}</ul>
            {more && (
              <>
                <p className="kit-site-board-more">{more.title}</p>
                <ul className="kit-site-board-list">{more.items.map((item) => row(item))}</ul>
              </>
            )}
          </div>
        ))}
      </div>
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
  /** 사진 위 글의 자리 — 아래쪽(end, 기본). 물건이 아래에 있고 위가 비었으면 위쪽(start), 물건이 왼쪽 절반에 있으면 오른쪽(side — 폰은 start와 같다) */
  at?: 'start' | 'end' | 'side'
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

export const SiteClosing = ({ id, title, lead, photo, object, objectSize, objectAt, phoneObjectSize, phoneObjectAt, at = 'end', ink, action, links = [], className, style }: SiteClosingProps) => {
  const titleId = useId()
  const vars: SectionStyle = {
    ...(objectSize !== undefined && { '--kit-site-prop-size': `${objectSize}cqi` }),
    ...(objectAt !== undefined && { '--kit-site-prop-at': `${objectAt}cqi` }),
    ...(phoneObjectSize !== undefined && { '--kit-site-prop-size-phone': `${phoneObjectSize}cqi` }),
    ...(phoneObjectAt !== undefined && { '--kit-site-prop-at-phone': `${phoneObjectAt}cqi` }),
    ...style,
  }
  return (
    <section id={id} className={cx('kit-site-closing', className)} data-kind={photo ? 'photo' : 'panel'} data-at={photo && at !== 'end' ? at : undefined} data-ink={photo ? ink : undefined} aria-labelledby={titleId} style={vars}>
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

/** 잴 수 없을 때 보는 끝 글자의 옆 여백(em) */
const END_BEARING = 0.05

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
  const { penRef, pen } = usePen<HTMLAnchorElement>()
  // 처음에는 글자 수로 어림하고, 글꼴이 뜨면 획의 폭으로 고친다. 폭과 글자 크기의 비라 화면이 넓어져도 다시 잴 필요가 없다
  const em = siteNameEm({ advance: lineEm({ text: name, tracking: NAME_TRACKING, pen }), end: pen ? pen([...name].at(-1) ?? '').end : END_BEARING })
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
      <a ref={penRef} className="kit-site-name-mark" href={href} style={{ '--kit-site-name-em': em } as SectionStyle}>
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
