import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { pointSide } from './catalogPoint'
import { WHOLE, measurePoint, watchPoint, type PointDrawing, type PointSpec } from './catalogPointDraw'
import type { PhotoBox } from './catalogScale'
import './screen-kit.css'
import './screen-kit-catalog-point.css'

/** 짚는 상세 — 큰 물건 하나에서 선을 뽑아 자리마다 사실을 적는다. 만든 자리(이음매·끝·바닥)가 값을 설명하는 물건(그릇·만년필·조명·공구·신발).
 *  PointStage(제목 + 큰 그림 + 짚은 글) 안에 PointBuy(고르는 그림 · 값 · 버튼) → PointHalf(오린 물건 | 글) → PointCompare(고르는 것들을 크게 나란히)
 *  선을 재어 긋는 일은 catalogPointDraw.ts, 언제 고르는지와 마크업은 screen-kit-catalog-point.css 머리 주석에 있다. */

type PointStyle = CSSProperties & Partial<Record<`--${string}`, string | number>>

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export type PointPhoto = {
  src: string
  width: number
  height: number
  alt: string
  /** 사진 속 물건의 바깥 끝(0~1). 물건이 이 상자의 크기로 앉는다. 비우면 사진 전체 */
  box?: PhotoBox
}

export type Point = PointSpec & {
  /** 자리의 이름 — "입술" */
  name: string
  /** 폰의 그림 위에 서는 짧은 이름. 비우면 name */
  short?: string
  /** 큰 값 — "4.0mm". 자리마다 있을 필요는 없다 */
  value?: ReactNode
  text?: ReactNode
}

export type PointView = {
  /** PointBuy의 picks와 같은 id */
  id: string
  photo: PointPhoto
  /** 짚을 자리 셋에서 다섯. 없으면 선 없이 size가 선다 */
  points?: Point[]
  /** 짚을 자리가 없는 물건의 치수선 — level은 폭을 재는 높이(사진의 비율, 비우면 물건의 위 끝) */
  size?: { width: string; height: string; level?: number }
}

/** 물건의 상자를 CSS의 수로 — 크기와 자리는 CSS가 정하고, 여기서는 사진 속 비율만 넘긴다 */
const seat = ({ width, height, box = WHOLE }: PointPhoto) => {
  const [w, h] = [box.right - box.left, box.bottom - box.top]
  return { '--bw': w, '--bx': box.left + w / 2, '--by': box.top + h / 2, '--photo': width / height, '--thing': (w * width) / (h * height) } as CSSProperties
}

type Drawn = PointDrawing & { key: string }

/** 화면에 그려진 자리를 재어 선을 긋는다 — 글이 몇 줄이 되는지는 그려 본 뒤에야 안다 */
const usePointWires = ({ view, drawKey }: { view: PointView | undefined; drawKey: string }) => {
  const ref = useRef<HTMLElement>(null)
  const [drawn, setDrawn] = useState<Drawn | null>(null)
  const viewRef = useRef(view)
  useBrowserLayoutEffect(function 그린자료기억하기() {
    viewRef.current = view
  })

  useBrowserLayoutEffect(
    function 선긋기() {
      const root = ref.current
      if (!root) return
      const draw = () => {
        const current = viewRef.current
        const next = current?.points ? measurePoint({ root, points: current.points, thing: current.photo.box }) : null
        setDrawn(next && { ...next, key: drawKey })
      }
      draw()
      return watchPoint({ root, onResize: draw })
    },
    [drawKey],
  )
  return { ref, drawn }
}

/* ================ 첫 장면 ================ */

type PointStageProps = {
  id?: string
  title: ReactNode
  /** 한두 문장 — 이 물건이 왜 이렇게 생겼는지 */
  lead?: ReactNode
  /** 고르는 것마다 하나. 그림의 틀(카메라)이 같아야 바꿀 때 물건이 튀지 않는다 */
  views: PointView[]
  value: string
  /** PointBuy */
  children: ReactNode
  style?: PointStyle
}

export const PointStage = ({ id, title, lead, views, value, children, style }: PointStageProps) => {
  const titleId = useId()
  const view = views.find((one) => one.id === value) ?? views[0]
  const points = view?.points ?? []
  const { ref, drawn } = usePointWires({ view, drawKey: `${view?.id} ${points.map((point) => `${point.id}${point.x},${point.y}`).join()}` })
  const size = points.length === 0 ? view?.size : undefined
  const { top = 0, bottom = 1 } = view?.photo.box ?? WHOLE

  return (
    <section ref={ref} id={id} className="kit-point" aria-labelledby={titleId} style={{ '--push': `${drawn?.push ?? 0}px`, '--more': `${drawn?.more ?? 0}px`, ...style } as PointStyle}>
      <div className="kit-point-say">
        <h1 id={titleId}>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      <div className="kit-point-scene" style={view && seat(view.photo)}>
        {views.map(({ id: key, photo }) => (
          <img key={key} className="kit-point-photo" data-on={key === view?.id ? '' : undefined} src={photo.src} alt={key === view?.id ? photo.alt : ''} width={photo.width} height={photo.height} style={seat(photo)} />
        ))}
        {size && (
          <div className="kit-point-size" aria-hidden="true" style={{ '--level': ((size.level ?? top) - top) / (bottom - top) } as CSSProperties}>
            <span data-for="width">{size.width}</span>
            <span data-for="height">{size.height}</span>
          </div>
        )}
      </div>
      {points.length > 0 && (
        <>
          <svg key={drawn?.key} className="kit-point-wires" aria-hidden="true" focusable="false">
            {drawn?.wires.map(({ id: key, d, dot }) => (
              <g key={key}>
                <path d={d} />
                <circle cx={dot.x} cy={dot.y} r="3.5" />
              </g>
            ))}
          </svg>
          <div className="kit-point-tags" aria-hidden="true">
            {points.map(({ id: key, name, short }) => (
              <span key={key} style={{ '--x': `${drawn?.labels[key]?.x ?? 0}px`, '--y': `${drawn?.labels[key]?.y ?? 0}px` } as CSSProperties}>
                {short ?? name}
              </span>
            ))}
          </div>
        </>
      )}
      {children}
      {points.length > 0 && (
        <dl className="kit-point-notes">
          {points.map((point) => (
            <div key={point.id} className="kit-point-note" data-point={point.id} data-side={pointSide(point)} style={{ '--top': `${drawn?.tops[point.id] ?? 0}px` } as CSSProperties}>
              <dt>{point.name}</dt>
              {point.value && <dd className="kit-point-value">{point.value}</dd>}
              {point.text && <dd>{point.text}</dd>}
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}

/* ================ 사는 줄 ================ */

export type PointPick = {
  id: string
  label: string
  /** 고르는 까닭이 되는 사실 하나 — "620g" */
  note?: string
  /** 다른 데를 가까이 찍은 사진. 바탕까지 찬 네모 */
  photo?: { src: string; width: number; height: number }
}

type PointBuyProps = {
  /** 왼쪽 아래의 치수 — 한 줄에 하나 */
  facts?: ReactNode[]
  /** 고르는 것의 이름(낭독) — "세 점 가운데 고르기" */
  legend?: string
  /** 하나뿐이면 비운다 */
  picks?: PointPick[]
  value?: string
  onChange?: (id: string) => void
  /** 버튼 위의 한 줄 — 받는 날과 배송비 */
  when?: ReactNode
  price: ReactNode
  /** added면 윤곽선이 된다. 품절이면 disabled와 언제 들어오는지 */
  action: { label: ReactNode; onClick: () => void; added?: boolean; disabled?: boolean }
}

export const PointBuy = ({ facts = [], legend, picks = [], value, onChange, when, price, action }: PointBuyProps) => {
  const name = useId()
  return (
    <div className="kit-point-buy">
      {facts.length > 0 && (
        <p className="kit-point-facts">
          {facts.map((fact, index) => (
            <span key={index}>{fact} </span>
          ))}
        </p>
      )}
      {picks.length > 1 && (
        <fieldset className="kit-point-picks">
          <legend className="kit-sr">{legend}</legend>
          {picks.map(({ id, label, note, photo }) => (
            <label key={id}>
              <input type="radio" name={name} value={id} checked={id === value} onChange={() => onChange?.(id)} />
              {photo && <img src={photo.src} alt="" width={photo.width} height={photo.height} />}
              <span>
                <b>{label}</b> {note}
              </span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="kit-point-pay">
        {when && <p className="kit-point-when">{when}</p>}
        <p className="kit-point-price">{price}</p>
        <button type="button" className={action.added ? 'kit-button kit-button-outline' : 'kit-button'} disabled={action.disabled} onClick={action.onClick}>
          {action.label}
        </button>
      </div>
    </div>
  )
}

/* ================ 아래 구역 ================ */

type PointHalfProps = {
  id?: string
  title: ReactNode
  lead?: ReactNode
  /** 바탕을 딴 사진(<img>)이나 이름표가 달린 장면(SceneTags). 자르지 않는다 — 바탕이 있는 사진은 SiteSplit */
  media: ReactNode
  /** 글이 먼저 — 넓은 화면은 왼쪽, 폰은 위 */
  flip?: boolean
  children?: ReactNode
  style?: PointStyle
}

/** 오린 물건 하나와 두 줄 말 */
export const PointHalf = ({ id, title, lead, media, flip = false, children, style }: PointHalfProps) => {
  const titleId = useId()
  const picture = <div className="kit-point-half-media">{media}</div>
  return (
    <section id={id} className="kit-point-half" data-flip={flip ? '' : undefined} aria-labelledby={titleId} style={style}>
      {!flip && picture}
      <div className="kit-point-half-copy">
        <h2 id={titleId} className="kit-point-title">
          {title}
        </h2>
        {lead && <p>{lead}</p>}
        {children}
      </div>
      {flip && picture}
    </section>
  )
}

type PointCompareProps = {
  title: ReactNode
  /** 둘에서 넷 — 첫 장면의 고르는 것과 같은 id. 다른 방향(위·뒤)에서 찍은 사진 */
  items: { id: string; label: string; note?: ReactNode; photo: PointPhoto }[]
  value: string
  /** 누르면 그것이 골라진다. 쓰는 쪽에서 첫 장면으로 옮긴다 */
  onPick: (id: string) => void
  style?: PointStyle
}

/** 고르는 것들을 크게 나란히 — 눌러서 고르고 첫 장면으로 돌아간다 */
export const PointCompare = ({ title, items, value, onPick, style }: PointCompareProps) => {
  const titleId = useId()
  return (
    <section className="kit-point-compare" aria-labelledby={titleId} style={{ '--count': items.length, ...style } as CSSProperties}>
      <h2 id={titleId} className="kit-point-title">
        {title}
      </h2>
      <ul>
        {items.map(({ id, label, note, photo }) => (
          <li key={id}>
            <button type="button" aria-pressed={id === value} onClick={() => onPick(id)}>
              <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" />
              <b>{label}</b> {note && <span>{note}</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
