import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { SlotState } from './eventPhase'
import './screen-kit.css'
import './screen-kit-event.css'

/* screen-kit 행사 웹의 얇은 React 래퍼 — 모양은 screen-kit-event.css, 때는 eventPhase.ts가 정한다 */

type EventBarProps = {
  /** 이름과 <time> — 날짜를 이름에 묶는다 */
  brand: ReactNode
  navLabel: string
  nav: { label: string; href: string }[]
  /** 표 버튼(<a className="kit-event-buy">). 끝난 뒤에는 <p className="kit-event-buy">내년에 만나요</p> */
  buy: ReactNode
  homeHref?: string
}

export const EventBar = ({ brand, navLabel, nav, buy, homeHref = '#' }: EventBarProps) => (
  <header className="kit-event-bar">
    <a className="kit-event-brand" href={homeHref}>
      {brand}
    </a>
    <nav className="kit-event-nav" aria-label={navLabel}>
      {nav.map(({ label, href }) => (
        <a key={href} href={href}>
          {label}
        </a>
      ))}
    </nav>
    {buy}
  </header>
)

export type EventFact = { term: string; value: ReactNode; note?: ReactNode }

/** 사실 넷까지 — 날짜·곳·값·남은 자리. 여는 중에는 지금·다음, 끝난 뒤에는 남은 기록으로 바꾼다 */
export const EventFacts = ({ facts }: { facts: EventFact[] }) => (
  <dl className="kit-event-facts">
    {facts.map(({ term, value, note }) => (
      <div key={term}>
        <dt>{term}</dt>
        <dd>
          <strong>{value}</strong>
          {note && <span>{note}</span>}
        </dd>
      </div>
    ))}
  </dl>
)

export type LineStop = {
  id: string
  /** 그 자리("20 m", "B동 3") */
  at: string
  name: string
  note: string
  /** 이웃 조각과 이어지는 그림 한 장 */
  src: string
}

type LongLineProps = {
  stops: LineStop[]
  /** 늘어선 것의 이름 — "국숫집 열두 곳, 상에 앉은 차례" */
  label: string
  /** 조각 그림의 크기 */
  size: { width: number; height: number }
  /** 고른 칸. onPick이 없으면 고를 수 없는 목록이다 */
  value?: string
  onPick?: (id: string) => void
  moveLabels: { start: string; end: string }
}

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

/** 나온 사람·가게가 실제로 늘어선 차례 그대로의 한 줄. 웹은 옆으로 넘기고 폰은 세로로 내려간다 */
export const LongLine = ({ stops, label, size, value, onPick, moveLabels }: LongLineProps) => {
  const trackRef = useRef<HTMLOListElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })

  useEffect(function 끝에닿았는지보기() {
    const track = trackRef.current
    if (!track) return
    const look = () => {
      const gone = Math.abs(track.scrollLeft) // rtl에서는 음수다
      const next = { start: gone < 2, end: gone + track.clientWidth > track.scrollWidth - 2 }
      setEdge((now) => (now.start === next.start && now.end === next.end ? now : next))
    }
    look()
    track.addEventListener('scroll', look, { passive: true })
    const watch = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(look)
    watch?.observe(track)
    return () => {
      track.removeEventListener('scroll', look)
      watch?.disconnect()
    }
  }, [])

  const move = (to: 1 | -1) => {
    const track = trackRef.current
    if (!track) return
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const way = getComputedStyle(track).direction === 'rtl' ? -to : to
    track.scrollBy({ left: way * track.clientWidth * 0.7, behavior: calm ? 'auto' : 'smooth' })
  }

  return (
    <div className="kit-longline">
      <ol ref={trackRef} className="kit-longline-track" aria-label={label} tabIndex={onPick ? undefined : 0}>
        {stops.map(({ id, at, name, note, src }) => {
          const body = (
            <>
              <span className="kit-longline-art">
                <img src={src} {...size} alt="" />
              </span>
              <span className="kit-longline-text">
                <small>{at}</small> <strong>{name}</strong> <span>{note}</span>
              </span>
            </>
          )
          return (
            <li key={id} className="kit-longline-item">
              {onPick ? (
                <button type="button" className="kit-longline-pick" aria-pressed={value === id} onClick={() => onPick(id)}>
                  {body}
                </button>
              ) : (
                <div className="kit-longline-pick">{body}</div>
              )}
            </li>
          )
        })}
      </ol>
      {/* 초점은 칸을 따라 저절로 넘어간다 — 이 두 버튼은 마우스로 넘기는 사람을 위한 것이다 */}
      <button type="button" className="kit-longline-move" data-to="start" hidden={edge.start} aria-label={moveLabels.start} onClick={() => move(-1)}>
        <Arrow d="m15 18-6-6 6-6" />
      </button>
      <button type="button" className="kit-longline-move" data-to="end" hidden={edge.end} aria-label={moveLabels.end} onClick={() => move(1)}>
        <Arrow d="m9 18 6-6-6-6" />
      </button>
    </div>
  )
}

export type EventPrice = { name: string; who?: string; price: string }

export const EventPrices = ({ prices }: { prices: EventPrice[] }) => (
  <dl className="kit-event-prices">
    {prices.map(({ name, who, price }) => (
      <div key={name}>
        <dt>
          {name}
          {who && <small>{who}</small>}
        </dt>
        <dd>{price}</dd>
      </div>
    ))}
  </dl>
)

export type EventSession = { id: string; time: string; title: string; note: ReactNode; state: SlotState }
export type EventPlace = { id: string; name: string; at?: string; sessions: EventSession[] }

/** 방이 두셋일 때의 시간표 — 방이 열이고, 그 안에서 시각이 내려간다 */
export const PlaceProgram = ({ places, nowText, overText }: { places: EventPlace[]; nowText: string; overText: string }) => (
  <div className="kit-event-places">
    {places.map(({ id, name, at, sessions }) => (
      <section key={id} className="kit-event-place">
        <h3>
          {name} {at && <small>{at}</small>}
        </h3>
        <ol>
          {sessions.map(({ id: key, time, title, note, state }) => (
            <li key={key} className="kit-event-session" data-state={state}>
              <time>{time}</time>
              <div>
                <h4>
                  {title}
                  {state === 'over' && `, ${overText}`}
                </h4>
                <p>{note}</p>
                {state === 'now' && <strong>{nowText}</strong>}
              </div>
            </li>
          ))}
        </ol>
      </section>
    ))}
  </div>
)

/** 한 줄로 놓인 행사장. at은 0~1 — 실제 거리의 비로 준다. 첫 점은 0, 마지막 점은 1 */
export const EventWay = ({ points, label }: { points: { at: number; mark: string; name: string }[]; label: string }) => {
  // 이름이 설 수 있는 폭 — 다음 점까지. 마지막 이름은 안쪽으로 서므로 마지막 둘이 사이를 나눠 갖는다
  const last = points.length - 1
  const roomOf = (index: number) => (index < last - 1 ? points[index + 1].at - points[index].at : (points[last].at - (points[last - 1]?.at ?? 0)) / 2)
  return (
    <ol className="kit-event-way" aria-label={label}>
      {points.map(({ at, mark, name }, index) => (
        <li key={mark} style={{ '--at': at, '--room': roomOf(index) } as CSSProperties}>
          <strong>{mark}</strong> <span>{name}</span>
        </li>
      ))}
    </ol>
  )
}
