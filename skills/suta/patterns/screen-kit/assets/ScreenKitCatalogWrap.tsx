import type { CSSProperties, FormEvent, ReactNode } from 'react'
import { slimNames, valueWeight, wallShares } from './catalogAxis'
import type { AxisItem, AxisStyle } from './ScreenKitCatalogAxis'
import type { SiteLink, SitePhoto } from './ScreenKitSite'
import './screen-kit.css'
import './screen-kit-catalog-wrap.css'

/** 값 하나로 줄을 서는 가게의 상세 — 고른 물건의 결이 화면을 채우고, 종이 띠 하나가 허리를 묶는다.
 *  Wrap(결 + 띠) 안에 차례로 WrapMark(큰 값과 이웃) · WrapSay(이름) · 고르는 칸(BuyPick look="rows") · WrapPay(값과 담기).
 *  그 아래에 WrapAll(전부의 벽 — 고른 것이 튀어나와 있다). 짝이 되는 목록은 ScreenKitCatalogAxis.tsx다.
 *  모양과 까닭은 screen-kit-catalog-wrap.css 머리 주석에 있다. */

type WrapProps = {
  /** BuyBar의 panelId */
  id?: string
  /** 화면을 채우는 결 — 가로 사진. 물건이 위아래로 흐른다 */
  photo: SitePhoto
  /** 물건이 끝나는 아래 끝 — photo와 같은 폭·같은 거리에서 찍은 낮고 넓은 사진. 없으면 결이 끝까지 간다 */
  end?: SitePhoto
  /** 무엇의 한 묶음인지 — "중면 한 봉지" */
  label: string
  children: ReactNode
  onSubmit?: () => void
  style?: AxisStyle
}

export const Wrap = ({ id, photo, end, label, children, onSubmit, style }: WrapProps) => {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit?.()
  }
  return (
    <section className="kit-wrap" aria-label={label} data-end={end ? '' : undefined} style={style}>
      <img className="kit-wrap-photo" src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} />
      {end && <img className="kit-wrap-end" src={end.src} alt="" width={end.width} height={end.height} />}
      <form id={id} className="kit-wrap-band" onSubmit={submit}>
        {children}
      </form>
    </section>
  )
}

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 22 12" width={22} height={12} fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
    <path d={back ? 'M21 6H2M7 1 2 6l5 5' : 'M1 6h19M15 1l5 5-5 5'} />
  </svg>
)

type WrapStep = SiteLink & {
  /** 옮기면 만나는 것 — "비트면 1" */
  name: ReactNode
}

type WrapMarkProps = {
  value: number
  /** 가게 전체의 가장 작은 값과 큰 값 */
  range: { min: number; max: number }
  /** 적는 값과 단위 */
  mark: string
  unit?: string
  /** 값이 하나 작은 것과 큰 것. 양 끝에서는 한쪽이 없다 — label은 "가늘게"·"굵게"처럼 어느 쪽인지.
   *  쪽을 새로 열지 않고 제자리에서 바꾼다면, 끝에 닿아 누른 쪽이 사라질 때 초점을 남은 쪽으로 옮긴다 */
  before?: WrapStep
  after?: WrapStep
  /** 이웃으로 옮기는 길의 이름 — "굵기 바꾸기" */
  label: string
}

export const WrapMark = ({ value, range, mark, unit, before, after, label }: WrapMarkProps) => (
  <div className="kit-wrap-value">
    <p className="kit-wrap-mark" style={{ '--wt': valueWeight({ value, ...range }) } as CSSProperties}>
      {mark}
      {unit && <small>{unit}</small>}
    </p>
    <nav className="kit-wrap-steps" aria-label={label}>
      {[before, after].map(
        (step, index) =>
          step && (
            // 자리로 세는 key — 옮겨도 같은 링크가 남아 화살표를 이어서 누를 수 있다
            <a key={index} href={step.href} onClick={step.onClick} data-side={index ? 'after' : 'before'}>
              {!index && <Arrow back />}
              <span>
                {step.label} <small>{step.name}</small>
              </span>
              {index > 0 && <Arrow />}
            </a>
          ),
      )}
    </nav>
  </div>
)

export const WrapSay = ({ name, say, fact }: { name: ReactNode; /** 한두 문장 */ say?: ReactNode; /** 쓰는 데 드는 것 한 줄 — "4분 삶아요. 한 봉지 400g, 네 그릇" */ fact?: ReactNode }) => (
  <div className="kit-wrap-say">
    {/* 옆 물건으로 바뀌어도 쪽은 그대로라, 바뀐 이름을 읽어 준다 */}
    <h1 aria-live="polite">{name}</h1>
    {say && <p>{say}</p>}
    {fact && <p className="kit-wrap-fact">{fact}</p>}
  </div>
)

type WrapPayProps = {
  price: ReactNode
  originalPrice?: ReactNode
  /** "12%" — salePercent로 셈한다 */
  discount?: ReactNode
  /** 받는 날. 고르면 바뀌고, 바뀔 때마다 읽힌다 */
  when?: ReactNode
  /** 수량과 담는 버튼. BuyBar를 쓰면 담는 버튼은 바로 아래 자식인 .kit-button이어야 한다 */
  children: ReactNode
  /** 버튼 아래 한 줄 — 배송비 */
  note?: ReactNode
}

export const WrapPay = ({ price, originalPrice, discount, when, children, note }: WrapPayProps) => (
  <div className="kit-wrap-pay">
    <p className="kit-wrap-price">
      {discount && <em>{discount}</em>} <span>{price}</span> {originalPrice && <s>{originalPrice}</s>}
    </p>
    {when && (
      <p className="kit-wrap-when" role="status">
        {when}
      </p>
    )}
    <div className="kit-buy-act kit-wrap-act">{children}</div>
    {note && <p className="kit-wrap-note">{note}</p>}
  </div>
)

type WrapAllProps = {
  title: ReactNode
  /** 값이 작은 것부터 — 파는 것 전부 */
  items: Pick<AxisItem, 'id' | 'name' | 'href' | 'value' | 'mark' | 'photo'>[]
  current: string
}

/** 전부의 벽(둘부터) — 파는 것이 모두 한 줄에 붙어 있고, 지금 보는 것만 위아래로 빠져나와 있다. 다른 것을 누르면 그것으로 바뀐다 */
export const WrapAll = ({ title, items, current }: WrapAllProps) => {
  if (items.length < 2) return null
  const values = items.map(({ value }) => value)
  const shares = wallShares(values)
  const range = { min: Math.min(...values), max: Math.max(...values) }
  return (
    <section className="kit-wrap-all">
      <h2>{title}</h2>
      <ul data-slim={slimNames({ shares }) ? '' : undefined}>
        {items.map(({ id, name, href, value, mark, photo }, index) => (
          <li key={id} style={{ '--share': shares[index] } as CSSProperties}>
            <a href={href} aria-current={id === current ? 'true' : undefined}>
              <span className="kit-wrap-all-photo">{photo && <img src={photo.src} alt="" width={photo.width} height={photo.height} loading="lazy" />}</span>
              <span className="kit-wrap-all-say">
                <span style={{ '--wt': valueWeight({ value, ...range, to: 600 }) } as CSSProperties}>{mark}</span> <b>{name}</b>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
