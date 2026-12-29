import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { buyBarVisible, monthSpans, type MonthRange } from './catalogBuy'
import { boxInsets, wallUnit, type PhotoBox } from './catalogScale'
import type { SiteLink, SitePhoto } from './ScreenKitSite'
import './screen-kit.css'
import './screen-kit-site.css'
import './screen-kit-catalog-buy.css'

/** 상품이 많은 가게의 상세 — 무엇이 결정을 만드는지로 꼴 하나를 고른다.
 *  사진 여러 장 flow(BuyPhotos | BuyPanel) · 크기와 자리 wall(BuyWall | BuyPanel) · 읽을 글도 길다 columns(BuyCover | BuyPanel | BuyRead)
 *  첫 화면 아래에는 판단 도구를 하나만(Measure·YearBand) 두고, 맨 끝에 BuyBar를 둔다.
 *  셈은 catalogBuy.ts(받는 날·담는 말·할인율), 모양과 까닭은 screen-kit-catalog-buy.css 머리 주석에 있다. */

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

export type BuyStyle = CSSProperties & Partial<Record<`--${string}`, string | number>>

type BuyProps = {
  layout: 'flow' | 'wall' | 'columns'
  path?: SiteLink[]
  pathLabel?: string
  children: ReactNode
  className?: string
  style?: BuyStyle
}

export const Buy = ({ layout, path = [], pathLabel = '갈래 길', children, className, style }: BuyProps) => (
  <section className={cx('kit-buy', className)} data-layout={layout} style={style}>
    {path.length > 0 && (
      <nav className="kit-buy-path" aria-label={pathLabel}>
        <ol>
          {path.map((link, index) => (
            <li key={index}>
              <a href={link.href} onClick={link.onClick}>
                {link.label}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    )}
    {children}
  </section>
)

/* ================ 왼쪽 — 사진·벽·표지 ================ */

export type BuyPhoto = SitePhoto & {
  /** 두 열일 때 한 줄을 다 쓰는 가로 사진 */
  wide?: boolean
  /** 배경을 딴 사진 — 자르지 않는다 */
  fit?: 'cover' | 'inside'
  /** 사진만으로 알 수 없는 것 한 줄 — "4배로 찍은 짜임". 모든 사진에 달지 않는다 */
  caption?: ReactNode
}

/** 사진 줄 — 폰에서는 옆으로 넘긴다. 초점을 받아 화살표 키로도 넘어간다 */
export const BuyPhotos = ({ photos, columns = 1, label = '상품 사진', style }: { photos: BuyPhoto[]; columns?: 1 | 2; label?: string; style?: BuyStyle }) => (
  <div className="kit-buy-photos" data-columns={columns} role="group" aria-label={label} tabIndex={photos.length > 1 ? 0 : undefined} style={style}>
    {photos.map((photo, index) => (
      <figure key={index} data-wide={photo.wide ? '' : undefined} data-fit={photo.fit === 'inside' ? 'inside' : undefined}>
        <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading={index === 0 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : undefined} style={{ objectPosition: photo.position }} />
        {photo.caption && <figcaption>{photo.caption}</figcaption>}
      </figure>
    ))}
  </div>
)

export type BuySize = {
  /** BuyPick의 값과 같다 */
  value: string
  width: number
  height: number
  photo?: SitePhoto
  /** 물건 끝의 숫자 — 비우면 height(바닥)나 width(매단 것) */
  size?: ReactNode
  base?: { width: number; center?: number }
  tip?: number
}

type BuyWallProps = {
  sizes: BuySize[]
  picked: string
  /** 벽의 물건을 눌러도 고른다 — BuyPick의 idBase와 같은 값 */
  idBase: string
  align?: 'floor' | 'top'
  unitLabel?: string
  /** 견줄 것 하나 — 앉는 높이 45cm, 문손잡이 높이 100cm. 바닥에 선 물건에만 */
  level?: { at: number; label: ReactNode }
  /** 가장 큰 물건의 높이(px) — 넓은 화면·폰 */
  block?: number
  phoneBlock?: number
  style?: BuyStyle
}

const share = (value: number) => `${Math.round(value * 1000) / 10}%`

/** 고르는 칸의 id — 벽의 물건(label)과 칸(input)을 잇는다 */
const optionId = ({ base, value }: { base: string; value: string }) => `${base}-${value}`

export const BuyWall = ({ sizes, picked, idBase, align = 'floor', unitLabel = 'cm', level, block = align === 'top' ? 320 : 500, phoneBlock = align === 'top' ? 200 : 270, style }: BuyWallProps) => {
  const items = sizes.map((size) => ({ id: size.value, width: size.width, height: size.height }))
  const all = { items, perRow: sizes.length, min: 0 }
  const unit = wallUnit({ ...all, inline: 780, block, gap: 32 })
  const phone = wallUnit({ ...all, inline: 340, block: phoneBlock, gap: 12 })
  return (
    <div className="kit-buy-wall" data-align={align} style={{ '--kit-buy-unit': unit, '--kit-buy-unit-phone': phone, ...style } as CSSProperties}>
      {level && align === 'floor' && (
        <p className="kit-buy-level" style={{ '--at': level.at } as CSSProperties}>
          {level.label}
        </p>
      )}
      {sizes.map((size) => (
        <label
          key={size.value}
          className="kit-buy-thing"
          htmlFor={optionId({ base: idBase, value: size.value })}
          data-picked={size.value === picked ? '' : undefined}
          data-blank={size.photo ? undefined : ''}
          style={
            {
              '--w': size.width,
              '--h': size.height,
              ...(size.base && { '--base': share(size.base.width), '--base-x': share(size.base.center ?? 0.5) }),
              ...(size.tip !== undefined && { '--tip': share(size.tip) }),
            } as CSSProperties
          }
        >
          {size.photo && <img src={size.photo.src} alt="" width={size.photo.width} height={size.photo.height} />}
          <b aria-hidden="true">
            {size.size ?? (align === 'top' ? size.width : size.height)}
            <small>{unitLabel}</small>
          </b>
        </label>
      ))}
    </div>
  )
}

export const BuyCover = ({ photo, caption, children, style }: { photo?: SitePhoto; caption?: ReactNode; /** 사진 대신 그릴 것 */ children?: ReactNode; style?: BuyStyle }) => (
  <figure className="kit-buy-cover" style={style}>
    {photo ? <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} fetchPriority="high" /> : children}
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
)

/** 상세의 긴 글. columns의 가운데 기둥이면 column을 준다 */
export const BuyRead = ({ children, column = true }: { children: ReactNode; column?: boolean }) => {
  const words = <div className="kit-buy-words">{children}</div>
  return column ? <div className="kit-buy-read">{words}</div> : words
}

/* ================ 사는 칸 ================ */

type BuyPanelProps = {
  /** BuyBar와 BuyWall이 가리킨다 */
  id?: string
  /** 이름 위 한 줄 — 갈래·지은이 */
  kicker?: ReactNode
  name: ReactNode
  say?: ReactNode
  price: ReactNode
  originalPrice?: ReactNode
  discount?: ReactNode
  /** 값 옆의 작은 말 — "1m에" */
  per?: ReactNode
  /** 고르는 칸(BuyPick)들 */
  children?: ReactNode
  /** 받는 날 답 한 줄 — "<b>3월 11일 목요일</b>에 받아요". 고르면 바뀌고, 바뀔 때마다 읽힌다 */
  when?: ReactNode
  /** 수량(quantity-stepper 패턴) — 여러 개 사는 물건일 때만 */
  stepper?: ReactNode
  /** cartWords로 만든다 — 고른 것과 값이 버튼 안에 있다 */
  submitLabel: ReactNode
  disabled?: boolean
  note?: ReactNode
  /** 정보 줄(BuyFacts)과 접는 글(BuyFold) */
  after?: ReactNode
  onSubmit?: () => void
}

export const BuyPanel = ({ id, kicker, name, say, price, originalPrice, discount, per, children, when, stepper, submitLabel, disabled, note, after, onSubmit }: BuyPanelProps) => {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit?.()
  }
  return (
    <form id={id} className="kit-buy-panel" onSubmit={submit}>
      {kicker && <p className="kit-buy-kicker">{kicker}</p>}
      <h1 className="kit-buy-name">{name}</h1>
      {say && <p className="kit-buy-say">{say}</p>}
      <p className="kit-buy-price">
        {discount && (
          <>
            <em>{discount}</em>{' '}
          </>
        )}
        <span>{price}</span>
        {originalPrice && (
          <>
            {' '}
            <s>{originalPrice}</s>
          </>
        )}
        {per && (
          <>
            {' '}
            <small>{per}</small>
          </>
        )}
      </p>
      {children}
      {when && (
        <p className="kit-buy-when" role="status">
          {when}
        </p>
      )}
      <div className="kit-buy-act">
        {stepper}
        <button type="submit" className="kit-button" disabled={disabled}>
          {submitLabel}
        </button>
      </div>
      {note && <p className="kit-buy-note">{note}</p>}
      {after}
    </form>
  )
}

export type BuyOption = {
  value: string
  label: ReactNode
  /** 셋째 자리 — cells·rows. 품절이면 언제 들어오는지 */
  fact?: ReactNode
  /** 값이 달라지는 선택지는 값을 적는다 */
  price?: ReactNode
  /** rows — 같은 축척으로 찍은 작은 사진 */
  photo?: SitePhoto
  /** chips — CSS 색이나 url(…) */
  fill?: string
  soldOut?: boolean
  disabled?: boolean
}

type BuyPickProps = {
  label: ReactNode
  options: BuyOption[]
  value: string
  onChange: (value: string) => void
  /** cells 값이 든 단추(다섯까지) · rows 줄 64(다섯을 넘거나 사진으로 가를 때) · chips 견본 색 */
  look?: 'cells' | 'rows' | 'chips'
  /** 이름 옆에 적는 고른 것 — chips에서는 늘 적는다(색만으로 알리지 않는다) */
  said?: ReactNode
  /** BuyWall과 이을 때 */
  idBase?: string
  style?: BuyStyle
}

export const BuyPick = ({ label, options, value, onChange, look = 'cells', said, idBase, style }: BuyPickProps) => {
  const auto = useId()
  const base = idBase ?? auto
  const picked = options.find((option) => option.value === value)
  const words = said ?? (look === 'chips' ? picked?.label : undefined)
  return (
    <fieldset className="kit-buy-pick" data-look={look} style={style}>
      <legend>
        {label}
        {words && (
          <>
            {' '}
            <span>{words}</span>
          </>
        )}
      </legend>
      <div className="kit-buy-options">
        {options.map((option) => (
          <label key={option.value} className="kit-buy-option" data-soldout={option.soldOut ? '' : undefined}>
            <input type="radio" id={optionId({ base, value: option.value })} name={base} value={option.value} checked={option.value === value} disabled={option.disabled} onChange={() => onChange(option.value)} />
            <span className="kit-buy-face">
              {look === 'chips' ? (
                <>
                  <i aria-hidden="true" style={{ background: option.fill && `${option.fill} center / cover` }} />
                  <span className="kit-sr">
                    {option.label} {option.fact}
                  </span>
                </>
              ) : (
                <>
                  {look === 'rows' && option.photo && <img src={option.photo.src} alt="" loading="lazy" />}
                  <b>{option.label}</b> {option.fact && <small>{option.fact}</small>} {option.price && <em>{option.price}</em>}
                </>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** 정보 줄 — lines(양 끝 맞춤, 1px 선) · plain(선 없이 글로). 긴 것은 BuyFold로 접는다 */
export const BuyFacts = ({ facts, look = 'lines' }: { facts: { label: ReactNode; value: ReactNode }[]; look?: 'lines' | 'plain' }) => (
  <dl className="kit-buy-facts" data-look={look}>
    {facts.map((fact, index) => (
      <div key={index}>
        <dt>{fact.label}</dt>
        <dd>{fact.value}</dd>
      </div>
    ))}
  </dl>
)

export const BuyFold = ({ title, children, open }: { title: ReactNode; children: ReactNode; open?: boolean }) => (
  <details className="kit-buy-fold" open={open}>
    <summary>{title}</summary>
    <div>{children}</div>
  </details>
)

/* ================ 판단하는 도구 ================ */

export const BuyPart = ({ title, children, id, style }: { title?: ReactNode; children: ReactNode; id?: string; style?: BuyStyle }) => {
  const auto = useId()
  return (
    <section className="kit-buy-part" id={id} aria-labelledby={title ? auto : undefined} style={style}>
      {title && (
        <h2 id={auto} className="kit-buy-part-title">
          {title}
        </h2>
      )}
      {children}
    </section>
  )
}

type MeasureProps = {
  photo: SitePhoto
  /** 물건의 실제 폭과 높이 — 사진에 붙는 숫자이고, 비율이 그림의 크기를 정한다 */
  width: number
  height: number
  unitLabel?: string
  /** 사진 속 물건의 바깥 끝(0~1) — 여백 없이 자른 사진이면 비운다. 배경을 딴 사진이어야 한다(바탕이 있으면 띠 위에 네모가 뜬다) */
  box?: PhotoBox
  title: ReactNode
  /** 사진에 이미 적은 폭·높이는 넣지 않는다 */
  rows: { label: ReactNode; value: ReactNode }[]
}

/** 치수 띠 — 바깥 치수 둘은 사진에, 나머지는 표에 */
export const Measure = ({ photo, width, height, unitLabel = 'cm', box, title, rows }: MeasureProps) => {
  const inset = boxInsets(box)
  return (
    <div className="kit-measure">
      <figure className="kit-measure-view" style={{ '--w': width, '--h': height } as CSSProperties}>
        <div className="kit-measure-box" style={{ '--box-left': inset.left, '--box-top': inset.top, '--box-right': inset.right, '--box-bottom': inset.bottom, '--box-x': box ? 1 - (box.right - box.left) : 0 } as CSSProperties}>
          <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" />
          <b data-side="width">
            {width}
            {unitLabel}
          </b>
          <b data-side="height">
            {height}
            {unitLabel}
          </b>
        </div>
      </figure>
      <table>
        <caption>{title}</caption>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              <th scope="row">{row.label}</th>
              <td>{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export type YearRow = {
  label: ReactNode
  /** 무엇을 하는 때인지 — 달을 글로도 적는다("4월에서 6월"). 띠는 눈으로만 읽힌다 */
  words: ReactNode
  /** 해를 넘기면 { from: 11, to: 2 } */
  months: MonthRange | MonthRange[]
  /** CSS 색이나 url(…) — 천이면 그 천의 사진 */
  fill?: string
}

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1)

/** 한 해 띠 — 심는 때·입는 때·제철. 지금 달(now 1~12)에 밑줄이 선다 */
export const YearBand = ({ rows, now, monthLabel = (month) => `${month}` }: { rows: YearRow[]; now?: number; monthLabel?: (month: number) => ReactNode }) => (
  <div className="kit-year">
    <div className="kit-year-months" aria-hidden="true">
      {MONTHS.map((month) => (
        <span key={month} aria-current={month === now ? 'date' : undefined}>
          {monthLabel(month)}
        </span>
      ))}
    </div>
    {rows.map((row, index) => (
      <div key={index} className="kit-year-row">
        <p>
          {row.label} <small>{row.words}</small>
        </p>
        <div className="kit-year-track" aria-hidden="true">
          {monthSpans(row.months).map((span) => (
            <i key={span.start} style={{ '--from': span.start, '--span': span.span, ...(row.fill && { background: `${row.fill} center / 120px` }) } as CSSProperties} />
          ))}
        </div>
      </div>
    ))}
  </div>
)

/** 쓰는 차례 — 삶기·우리기·조립하기·바르기처럼 양이나 시간이 답인 두세 단계. 양이 먼저 크게 선다(번호를 붙이지 않는다 — 양이 차례를 가른다) */
export const BuySteps = ({ steps }: { steps: { much: ReactNode; say: ReactNode }[] }) => (
  <ol className="kit-buy-steps">
    {steps.map((step, index) => (
      <li key={index}>
        <b>{step.much}</b> <span>{step.say}</span>
      </li>
    ))}
  </ol>
)

export type NearItem = {
  id: string
  name: string
  href: string
  onClick?: () => void
  /** 모두 같은 거리·같은 자리에서 찍은 사진 — 거리가 다르면 견줄 수 없다 */
  photo: SitePhoto
  /** 그 단계의 값 — "1.2mm, 4분" */
  fact: ReactNode
  /** 지금 보는 것에서 옮기면 달라지는 것 — "0.3mm 가늘고 1분 빨라요" */
  say?: ReactNode
  /** 지금 보는 것 — 하나 */
  current?: boolean
}

/** 이웃한 단계를 붙여 견주기 — 굵기·볶음·번수·농도처럼 단계가 있는 물건. 지금 보는 것 앞뒤로 둘씩 다섯이 알맞다.
 * 사진 사이를 붙여 두 단계의 차이가 이음매에서 보인다. 지금 보는 것은 사진이 위로 더 길고, 글로도 적는다 */
export const BuyNear = ({ items, currentLabel = '지금 보는 것', label = '이웃한 단계', style }: { items: NearItem[]; currentLabel?: ReactNode; label?: string; style?: BuyStyle }) => {
  const listRef = useRef<HTMLOListElement>(null)
  const current = items.find((item) => item.current)?.id

  useEffect(
    function 지금것을가운데에두기() {
      // 폰에서는 옆으로 넘기는 줄이다 — 양쪽 이웃이 함께 보이는 자리에서 시작한다. 줄 안에서만 옮기고 화면은 움직이지 않는다
      const list = listRef.current
      if (!list) return
      const center = () => {
        const now = list.querySelector<HTMLElement>('[data-current]')
        if (now) list.scrollLeft = now.offsetLeft - (list.clientWidth - now.offsetWidth) / 2
      }
      center()
      if (typeof ResizeObserver === 'undefined') return
      // 넓은 화면에서 폰 폭으로 줄거나 화면을 돌리면 그때부터 넘기는 줄이 된다 — 폭이 바뀌면 다시 가운데에 둔다
      const watch = new ResizeObserver(center)
      watch.observe(list)
      return () => watch.disconnect()
    },
    [current],
  )

  return (
    <ol ref={listRef} className="kit-near" aria-label={label} style={style}>
      {items.map((item) => (
        <li key={item.id} data-current={item.current ? '' : undefined}>
          <div className="kit-near-photo">
            <img src={item.photo.src} alt="" width={item.photo.width} height={item.photo.height} loading="lazy" style={{ objectPosition: item.photo.position }} />
          </div>
          <div className="kit-near-text">
            <p className="kit-near-name">
              <a href={item.href} aria-current={item.current ? 'page' : undefined} onClick={item.onClick}>
                {item.name}
              </a>
            </p>
            <p>{item.fact}</p>
            {(item.current || item.say) && <p className="kit-near-say">{item.current ? currentLabel : item.say}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}

/* ================ 지나친 뒤의 막대 ================ */

type BuyBarProps = {
  /** BuyPanel의 id — 그 안의 담는 버튼이 지나갔는지 본다 */
  panelId: string
  /** 여기부터는 숨는다 — 바닥글의 id. 비우면 바닥글(.kit-site-foot)을 스스로 찾는다 */
  endId?: string
  photo?: SitePhoto
  name: ReactNode
  /** 고른 것과 값 — "62cm, 39,000원" */
  sub?: ReactNode
  submitLabel: ReactNode
  disabled?: boolean
  onSubmit?: () => void
  regionLabel?: string
}

/** 화면이 보이는 자리 — 안쪽 스크롤 칸(미리보기 틀) 안이면 그 칸이다 */
const viewEdges = (element: HTMLElement) => {
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (parent.scrollHeight > parent.clientHeight && /auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent.getBoundingClientRect()
  }
  return { top: 0, bottom: window.innerHeight }
}

/** 화면 틀의 맨 끝에 둔다. 폰에서는 사는 칸의 버튼이 아직 아래에 있을 때도 선다 */
export const BuyBar = ({ panelId, endId, photo, name, sub, submitLabel, disabled, onSubmit, regionLabel = '담기' }: BuyBarProps) => {
  const barRef = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)

  useEffect(
    function 담는버튼을지나쳤는지보기() {
      const read = () => {
        const bar = barRef.current
        const button = document.querySelector(`#${CSS.escape(panelId)} .kit-buy-act > .kit-button`)
        const screen = bar?.closest('.kit-screen')
        if (!bar || !button || !screen) return
        const foot = endId ? document.getElementById(endId) : screen.querySelector('.kit-site-foot')
        const head = screen.querySelector('.kit-site-head')
        setOn(
          buyBarVisible({
            button: button.getBoundingClientRect(),
            end: foot?.getBoundingClientRect(),
            view: viewEdges(bar),
            head: head && getComputedStyle(head).position === 'sticky' ? head.getBoundingClientRect().height : 0,
            early: screen.clientWidth <= 900,
          }),
        )
      }
      read()
      // 안쪽 스크롤 칸의 scroll은 위로 번지지 않는다 — 내려오는 길(capture)에서 듣는다
      document.addEventListener('scroll', read, { capture: true, passive: true })
      window.addEventListener('resize', read)
      return () => {
        document.removeEventListener('scroll', read, { capture: true })
        window.removeEventListener('resize', read)
      }
    },
    [panelId, endId],
  )

  return (
    <div ref={barRef} className="kit-buy-bar" data-on={on ? '' : undefined}>
      <div className="kit-buy-bar-in" role="region" aria-label={regionLabel}>
        {photo && <img src={photo.src} alt="" />}
        <p>
          {name} {sub && <small>{sub}</small>}
        </p>
        <button type={onSubmit ? 'button' : 'submit'} form={onSubmit ? undefined : panelId} className="kit-button" disabled={disabled} onClick={onSubmit}>
          {submitLabel}
        </button>
      </div>
    </div>
  )
}
