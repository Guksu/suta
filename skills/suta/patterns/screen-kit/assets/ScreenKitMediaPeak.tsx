import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { refineFit, sideBearings, textEm } from './fitText'
import { peakCopy, peakDigits, peakFigure, peakMarks, peakMax, peakNameLines, peakPlaces, peakShare, peakSizes, peakTail, peakText, peakTitle, peakWords } from './mediaPeak'
import { MediaPic, type MediaPhoto } from './ScreenKitMedia'
import { MediaFigure } from './ScreenKitMediaArticle'
import './screen-kit-media-peak.css'

/** 절정이 있는 기사 — 값이 자라다가 한 번 꺾이는 글. <Article layout="peak"> 안에 순서대로 놓는다.
 *  PeakHead(값 줄) → PeakPart + PeakRow(글) → PeakSteps(커지는 숫자와 막대) → PeakScene + PeakStand(절정 두 박자) → PeakRecord(기록표)
 *  언제 고르는지와 마크업은 screen-kit-media-peak.css 머리 주석에 있다. */

const style = (values: Record<string, string | number | undefined>) => values as CSSProperties

/** 폭마다 줄이 다른 큰 글자 — 낱말은 한 번만 적고 줄바꿈만 폭에 따라 켠다 */
const BigWords = ({ text, wide, phone }: { text: string; wide: string[]; phone: string[] }) => {
  const words = text.trim().split(/\s+/)
  const ends = (lines: string[]) => lines.slice(0, -1).map((_, index) => lines.slice(0, index + 1).join(' ').split(' ').length)
  const [wideEnds, phoneEnds] = [ends(wide), ends(phone)]
  return words.map((word, index) => (
    <span key={index}>
      {word}
      {index < words.length - 1 && ' '}
      {wideEnds.includes(index + 1) && <br data-for="web" />}
      {phoneEnds.includes(index + 1) && <br data-for="phone" />}
    </span>
  ))
}

type Fit = { size: number; max: number }

/** 첫 획을 여백 선까지 당기는 만큼(em)의 처음 값 — CSS의 기본과 같다. 한글 고딕의 왼쪽 틈이다 */
const PULL = 0.05
/** 캔버스에 잡는 글자 크기 — 획의 끝이 정수 px로 돌아오는 브라우저가 있어 크게 잡는다 */
const PEN = 400

/** 글자 수로 어림한 크기로 먼저 그리고, 화면이 뜨면 실제 폭을 재어 여백 선까지 채운다.
 *  글꼴마다 로마자의 폭이 달라 어림만으로는 영어 제목이 폭의 일곱 할에서 끝난다. 서버가 보낸 첫 그림과 테스트 환경은 어림값 그대로다 */
const useFitWords = <T extends HTMLElement>({ text, wide, phone }: { text: string; wide: Fit; phone: Fit }) => {
  const wordsRef = useRef<T>(null)
  const first = { text, wide: wide.size, phone: phone.size, pull: PULL }
  const [fitted, setFitted] = useState(first)
  const { wide: wideSize, phone: phoneSize, pull } = fitted.text === text ? fitted : first

  useLayoutEffect(
    function 큰글자를폭에맞추기() {
      const words = wordsRef.current
      const box = words?.closest<HTMLElement>('.kit-screen')
      const frame = words?.parentElement
      if (!words || !box || !frame) return
      let alive = true
      const measure = () => {
        if (!alive || !box.clientWidth) return
        const pen = document.createElement('canvas').getContext('2d')
        if (!pen) return
        const css = getComputedStyle(words)
        const around = getComputedStyle(frame)
        const px = (value: string) => parseFloat(value) || 0
        const size = px(css.fontSize)
        pen.font = `${css.fontWeight} ${PEN}px ${css.fontFamily}`
        const bearings = (char: string) => {
          const { width, actualBoundingBoxLeft: left, actualBoundingBoxRight: right } = pen.measureText(char)
          return sideBearings({ advance: width, left, right, size: PEN })
        }
        const spans = [...words.children] as HTMLElement[]
        const starts = spans.filter((span, index) => index === 0 || span.offsetTop > spans[index - 1].offsetTop)
        const next = Math.min(...starts.map((span) => bearings([...span.innerText.trim()][0] ?? '').start))
        const last = spans.reduce((a, b) => (b.offsetLeft + b.offsetWidth > a.offsetLeft + a.offsetWidth ? b : a))
        const end = bearings([...last.innerText.trim()].at(-1) ?? '').end
        // 끝 글자 뒤에는 자간이 남는다(음수면 그만큼 획이 상자 밖으로 나간다)
        const ink = last.offsetLeft + last.offsetWidth - starts[0].offsetLeft - px(css.letterSpacing) - (next + end) * size
        const margin = px(css.marginInlineStart) + px(css.marginInlineEnd) + px(css.getPropertyValue('--pull')) * size
        const room = frame.clientWidth - px(around.paddingInlineStart) - px(around.paddingInlineEnd) - margin
        const at = box.clientWidth > 900 ? 'wide' : 'phone'
        const now = (size / box.clientWidth) * 100
        const fit = refineFit({ size: now, measured: ink, available: room, max: (at === 'wide' ? wide : phone).max })
        setFitted((before) => {
          const base = before.text === text ? before : first
          const pull = Math.abs(base.pull - next) > 0.002 ? Math.round(next * 1000) / 1000 : base.pull
          // 이미 맞으면 그대로 둔다 — 고친 크기를 다시 재며 맴돌지 않게
          return fit === now && pull === base.pull ? before : { ...base, [at]: fit === now ? base[at] : fit, pull }
        })
      }
      measure()
      document.fonts?.ready.then(measure)
      const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
      observer?.observe(words)
      return () => {
        alive = false
        observer?.disconnect()
      }
    },
    [text],
  )

  return { wordsRef, sizes: { '--size': `${wideSize}cqi`, '--size-phone': `${phoneSize}cqi`, '--pull': pull } }
}

const Bar = ({ photo, share, eager }: { photo?: MediaPhoto; share: number; eager?: boolean }) =>
  share > 0 && (photo ? <MediaPic className="kit-peak-bar" photo={{ ...photo, alt: '' }} eager={eager} /> : <span className="kit-peak-bar" />)

/* ---------------- 머리 — 값마다 그 값의 높이로 선 막대 ---------------- */

export type PeakCell = {
  /** 없으면 때만 서고 비운다 — 결말의 칸 */
  value?: number
  /** 폰에서도 서는 짧은 말 — "10월", "6km" */
  when: string
  /** 넓은 화면에서 덧붙는 말 — "20일" */
  detail?: string
  dateTime?: string
  /** 막대가 될 세로 사진. 아래쪽을 남기고 위가 잘린다. 없으면 칠한 막대다 */
  photo?: MediaPhoto
}

type PeakHeadProps = {
  /** 폭을 채우는 제목 — 줄과 크기를 글자 수로 정하므로 문자열이다 */
  title: string
  say?: ReactNode
  credits?: ReactNode
  /** 막대가 무엇의 값인지 — "남긴 줄의 키" */
  name: string
  unit?: string
  /** 다섯에서 아홉 칸(열둘까지 선다 — 폰에서는 때를 건너뛰며 보인다). 0에서 시작하는 값만 */
  values: PeakCell[]
  /** 빈칸을 낭독할 말 */
  blankLabel?: string
}

export const PeakHead = ({ title, say, credits, name, unit, values, blankLabel = '아직 비어 있음' }: PeakHeadProps) => {
  const amounts = values.map(({ value }) => value)
  const max = peakMax(amounts)
  const places = peakPlaces(amounts)
  const shown = peakMarks(values.map(({ when }) => when))
  const { side, under } = peakCopy(amounts)
  const { wide, phone } = peakTitle(title)
  const { wordsRef, sizes } = useFitWords<HTMLHeadingElement>({ text: title, wide, phone })
  const opening = amounts[0]
  return (
    <header
      className="kit-peak-head"
      data-copy={side}
      data-lines={wide.lines.length > 1 ? wide.lines.length : undefined}
      style={style({
        ...sizes,
        '--under': under,
        '--digit': `${peakDigits({ values: amounts, columns: values.length })}cqi`,
        '--count': values.length,
        '--first': opening === undefined ? 0 : textEm({ text: peakText(opening, places) }).toFixed(2),
      })}
    >
      <h1 className="kit-peak-title" ref={wordsRef}>
        <BigWords text={title} wide={wide.lines} phone={phone.lines} />
      </h1>
      <div className="kit-peak-copy">
        {say && <p className="kit-peak-say">{say}</p>}
        {credits && <p className="kit-media-credits">{credits}</p>}
      </div>
      <figure className="kit-peak-line">
        <figcaption className="kit-peak-name">
          {name} {unit && <span>{unit}</span>}
        </figcaption>
        <ol>
          {values.map(({ value, when, detail, dateTime, photo }, index) => {
            const share = peakShare({ value, max })
            return (
              <li key={index} data-blank={value === undefined ? '' : undefined} data-skip={shown[index] ? undefined : ''} style={style({ '--share': share })}>
                {value === undefined ? <span className="kit-sr">{blankLabel}</span> : <b>{peakText(value, places)}</b>}
                <Bar photo={photo} share={share} eager />
                <time dateTime={dateTime}>
                  <b>{when}</b> {detail && <span>{detail}</span>}
                </time>
              </li>
            )
          })}
        </ol>
      </figure>
    </header>
  )
}

/* ---------------- 글 ---------------- */

type PeakNoteProps = { when?: ReactNode; dateTime?: string; value?: ReactNode; unit?: string }

/** 왼쪽 여백의 때와 값 */
const PeakNote = ({ when, dateTime, value, unit }: PeakNoteProps) => (
  <p className="kit-peak-note">
    {when && <time dateTime={dateTime}>{when}</time>}{' '}
    {value !== undefined && (
      <b>
        {typeof value === 'number' ? peakText(value) : value}
        {unit && <small>{unit}</small>}
      </b>
    )}
  </p>
)

/** 장 하나. 머리 바로 뒤의 첫 문단은 크게 서고, 절정 바로 앞의 장은 스스로 좁고 조용해진다 */
export const PeakPart = ({ title, id, children }: { title?: ReactNode; id?: string; children: ReactNode }) => (
  <section className="kit-peak-part" id={id}>
    {title && <h2>{title}</h2>}
    {children}
  </section>
)

type PeakRowProps = PeakNoteProps & {
  /** 넓은 화면에서 글을 두 단으로 — 문단이 넷 안팎인 긴 대목에만 */
  columns?: 1 | 2
  /** 오른쪽 여백에 서는 사진(MediaFigure) */
  aside?: ReactNode
  children: ReactNode
}

/** 때가 바뀌는 자리마다 하나 — 왼쪽에 때와 값, 오른쪽에 글 */
export const PeakRow = ({ columns = 1, aside, children, ...note }: PeakRowProps) => (
  <div className="kit-peak-row" data-columns={columns === 2 ? 2 : undefined} data-aside={aside ? '' : undefined}>
    <PeakNote {...note} />
    <div className="kit-peak-text">{children}</div>
    {aside && <div className="kit-peak-aside">{aside}</div>}
  </div>
)

/* ---------------- 구간 — 값만큼 커지는 숫자와 견준 막대 ---------------- */

export type PeakStepItem = {
  when: ReactNode
  dateTime?: string
  value: number
  /** 견줄 값 — 없으면 막대 하나 */
  rival?: number
  photo?: MediaPhoto
  rivalPhoto?: MediaPhoto
  text: ReactNode
}

type PeakStepsProps = {
  steps: PeakStepItem[]
  /** 막대의 이름 — [이 글의 주인공, 견주는 쪽]. 막대 폭에 서므로 한두 낱말로 */
  names: [string] | [string, string]
  /** 머리와 같은 축척으로 세우려면 머리의 가장 큰 값(peakMax). 비우면 이 안에서 가장 큰 값 */
  max?: number
}

export const PeakSteps = ({ steps, names, max }: PeakStepsProps) => {
  const amounts = steps.flatMap(({ value, rival }) => [value, rival])
  const top = max ?? peakMax(amounts)
  const places = peakPlaces(amounts)
  const sizes = peakSizes({ values: steps.map(({ value }) => value) })
  return (
    <div className="kit-peak-steps">
      {steps.map(({ when, dateTime, value, rival, photo, rivalPhoto, text }, index) => {
        // 이름표는 첫 구간에서 알리고 가장 높은 끝 구간에서 한 번 더 — 사이에서는 숫자 옆의 말이 대신한다
        const named = index === 0 || index === steps.length - 1
        const bars = [
          { amount: value as number | undefined, photo, name: names[0] },
          { amount: rival, photo: rivalPhoto, name: names[1] },
        ].filter(({ amount }) => amount !== undefined)
        return (
          <section className="kit-peak-step" key={index} style={style({ '--count': bars.length, '--lines': named ? peakNameLines(names) : undefined, '--em': textEm({ text: peakText(value, places), tracking: -0.05 }).toFixed(2) })}>
            <p className="kit-peak-note">
              <time dateTime={dateTime}>{when}</time>{' '}
              <b style={style({ '--size': `${sizes[index]}px`, '--tail': peakTail({ value: peakText(value, places) }) || undefined })}>
                <span className="kit-sr">{names[0]} </span>
                {peakText(value, places)}
              </b>{' '}
              {rival !== undefined && (
                <span className="kit-peak-rival">
                  {names[1]} <i>{peakText(rival, places)}</i>
                </span>
              )}
            </p>
            <div className="kit-peak-text">{typeof text === 'string' ? <p>{text}</p> : text}</div>
            {/* 값은 왼쪽 글자가 이미 말했다 — 막대는 눈으로 견주는 그림이다 */}
            <ul className="kit-peak-pair" data-named={named ? '' : undefined} aria-hidden="true">
              {bars.map((bar, at) => {
                const share = peakShare({ value: bar.amount, max: top })
                return (
                  <li key={at} style={style({ '--share': share })}>
                    <Bar photo={bar.photo} share={share} />
                    {named && <span className="kit-peak-pair-name">{bar.name}</span>}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

/* ---------------- 절정 두 박자 ---------------- */

/** 값 하나 — 숫자의 아랫선이 이 칸의 바닥에 닿는다 */
const PeakFigure = ({ value, unit }: { value: string; unit?: string }) => {
  const { wide, phone } = peakFigure({ value, unit })
  return (
    <p className="kit-peak-figure" style={style({ '--size': `${wide}cqi`, '--size-phone': `${phone}cqi`, '--tail': peakTail({ value, unit }) || undefined })}>
      <b>
        {value}
        {unit && <small>{unit}</small>}
      </b>
    </p>
  )
}

const PeakSaying = ({ say }: { say: string }) => {
  const { wide, phone } = peakWords(say)
  const { wordsRef, sizes } = useFitWords<HTMLParagraphElement>({ text: say, wide, phone })
  return (
    <p className="kit-peak-words" ref={wordsRef} style={style(sizes)}>
      <BigWords text={say} wide={wide.lines} phone={phone.lines} />
    </p>
  )
}

type PeakSceneProps = {
  /** 화면을 꽉 채운 사진. 폰의 구도는 phoneSrc로 다시 자른다. 없으면 막대와 같은 색의 면에 값만 선다 */
  photo?: MediaPhoto
  /** 값이나 한마디 가운데 하나 */
  value?: string
  unit?: string
  say?: string
  when?: ReactNode
  dateTime?: string
  /** 무엇의 값인지 한 줄 */
  note?: ReactNode
  /** 글자가 서는 자리 — 사진이 비었거나 어두운 구석 */
  place?: 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end'
  /** 글자색 */
  ink?: 'light' | 'dark'
}

/** 첫 박자 — 앞의 글이 끝나면 사진과 값만 있다. 까닭은 두 박자가 지난 뒤의 글이 말한다 */
export const PeakScene = ({ photo, value, unit, say, when, dateTime, note, place = 'top-start', ink = 'light' }: PeakSceneProps) => (
  <section className="kit-peak-scene" data-place={place} data-ink={ink} data-bare={photo ? undefined : ''}>
    {photo && <MediaPic photo={photo} bleed />}
    <div className="kit-peak-scene-copy">
      {value !== undefined ? <PeakFigure value={value} unit={unit} /> : say && <PeakSaying say={say} />}
      {(when || note) && (
        <p className="kit-peak-when">
          {when && <time dateTime={dateTime}>{when}</time>} {note}
        </p>
      )}
    </div>
  </section>
)

type PeakStandProps = Pick<PeakSceneProps, 'value' | 'unit' | 'say' | 'note'> & {
  /** 값이 딛고 설 넓은 사진 */
  photo?: MediaPhoto
  caption?: ReactNode
  /** 폰에서 자를 비율 */
  phoneRatio?: string
}

/** 둘째 박자 — 첫 값을 뒤집는 값이 사진의 윗선을 딛고 선다. PeakScene 바로 뒤에, 사이에 글 없이 */
export const PeakStand = ({ value, unit, say, note, photo, caption, phoneRatio }: PeakStandProps) => (
  <section className="kit-peak-stand">
    <div className="kit-peak-stand-copy">
      {value !== undefined ? <PeakFigure value={value} unit={unit} /> : say && <PeakSaying say={say} />}
      {note && <p className="kit-peak-when">{note}</p>}
    </div>
    {photo && <MediaFigure photo={photo} width="wide" phoneRatio={phoneRatio} caption={caption} />}
  </section>
)

/* ---------------- 기록 ---------------- */

/** 글 끝의 기록표 — 안에 ArticleLegs를 하나나 둘 넣는다. 첫 표의 마지막 줄(결말)만 크게 서고, 둘째 표는 덧붙는 셈이다 */
export const PeakRecord = ({ title, note, children }: { title: ReactNode; note?: ReactNode; children: ReactNode }) => {
  const id = useId()
  return (
    <section className="kit-peak-record" aria-labelledby={id}>
      <div className="kit-peak-record-head">
        <h2 id={id}>{title}</h2>
        {note && <p className="kit-peak-record-note">{note}</p>}
      </div>
      <div className="kit-peak-record-tables">{children}</div>
    </section>
  )
}
