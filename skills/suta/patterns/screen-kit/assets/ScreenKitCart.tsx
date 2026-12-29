import { useEffect, useId, useRef, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-cart.css'

export {
  cartCount,
  cartTotal,
  CART_MAX_COUNT,
  fitLines,
  isCartEmpty,
  lineLimits,
  lineTotal,
  removeLine,
  restoreLine,
  setLineCount,
  shownLines,
  type CartLineData,
} from './cartLines'

/* screen-kit 장바구니 부품의 얇은 React 래퍼 — 마크업과 접근성 연결(버튼 이름·초점)만 한다. 모양은 screen-kit-cart.css가,
 * 셈(줄 금액·합계·담은 수·빼기와 되돌리기)은 cartLines.ts가 맡는다.
 * 상단 바는 TopBar(ScreenKitApp.tsx), 하단 고정 바는 ActionBar(ScreenKit.tsx)다.
 * 수량 스테퍼는 quantity-stepper 패턴을 CartLine의 자식으로 끼운다 — 이 파일은 그것을 import하지 않는다(패턴은 따로 복사한다). */

/* ---------------- 가게 줄 ---------------- */

type CartStoreProps = {
  name: ReactNode
  /** 받는 방법 — "포장"·"배달" */
  method?: ReactNode
  /** 상단 바 제목(h1) 아래면 2(기본) */
  level?: 2 | 3
  className?: string
}

export const CartStore = ({ name, method, level = 2, className }: CartStoreProps) => {
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <div className={className ? `kit-cart-store ${className}` : 'kit-cart-store'}>
      <Heading className="kit-cart-store-name">{name}</Heading>
      {method && <span className="kit-cart-method">{method}</span>}
    </div>
  )
}

/* ---------------- 담은 행 ---------------- */

const CloseIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true" focusable="false">
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
)

const DownIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="m6 9 6 6 6-6" />
  </svg>
)

type CartLineLabels = {
  /** 빼기 버튼의 이름 — 행마다 다르게 읽히도록 메뉴 이름을 넣는다 */
  remove: (name: string) => string
  /** 보이는 글자. 버튼 이름은 앞에 메뉴 이름이 붙는다("비빔국수 옵션 변경") */
  change: string
  /** 낱개 가격 줄 — "1개 7,200원" */
  unit: (price: ReactNode) => ReactNode
  removed: ({ name, count }: { name: string; count: number }) => string
  restore: string
  soldOut: string
}

const DEFAULT_LINE_LABELS: CartLineLabels = {
  remove: (name) => `${name} 빼기`,
  change: '옵션 변경',
  unit: (price) => <>1개 {price}</>,
  removed: ({ name, count }) => `${name} ${count}개를 뺐어요`,
  restore: '되돌리기',
  soldOut: '품절이라 주문에서 뺐어요',
}

type CartLineProps = {
  name: string
  count: number
  /** 형식을 맞춘 줄 금액("14,400원") */
  total: ReactNode
  /** 형식을 맞춘 낱개 가격("7,200원") — 2개 이상일 때만 보인다(1개면 줄 금액과 같은 말이다) */
  unitPrice?: ReactNode
  /** 고른 옵션 한 줄("보통 · 덜 맵게") */
  option?: ReactNode
  /** 옵션 시트를 연다 — 없으면 "옵션 변경"을 두지 않는다 */
  onChangeOption?: () => void
  /** 빼기 — 확인 창 없이 바로 빼고, 같은 자리에 되돌리기를 남긴다 */
  onRemove: () => void
  /** 방금 뺀 줄(cartLines.ts의 removeLine) — 행 대신 "뺐어요"와 되돌리기 */
  removed?: boolean
  onRestore?: () => void
  /** 담아 둔 사이 품절 — 스테퍼와 금액 대신 이유 한 줄. 합계에서도 뺀다(cartLines.ts) */
  soldOut?: boolean
  /** 행 아래 한 줄 — 최대 수량에 닿은 이유("하루 3개까지 담을 수 있어요") */
  note?: ReactNode
  labels?: Partial<CartLineLabels>
  /** 그 메뉴의 사진(정사각) — 있으면 사진이 앞선 행이 된다: 스테퍼가 오른쪽 끝에 서고, ×와 낱개 가격을 두지 않는다.
   * 1개에서 빼는 일은 스테퍼의 휴지통이 맡으니 스테퍼에 onBelowMin={onRemove}를 준다. 품절되면 사진 없이 한 줄로 준다 */
  media?: ReactNode
  /** 수량 스테퍼(quantity-stepper) — min 1, max는 lineLimits(line).max. 크기는 CSS가 34(사진이 앞선 행은 36)로 맞춘다 */
  children: ReactNode
  className?: string
}

/** ul.kit-cart 안의 li 하나 */
export const CartLine = ({ name, count, total, unitPrice, option, onChangeOption, onRemove, removed = false, onRestore, soldOut = false, note, labels, media, children, className }: CartLineProps) => {
  const text = { ...DEFAULT_LINE_LABELS, ...labels }
  const lineRef = useRef<HTMLLIElement>(null)
  const removeRef = useRef<HTMLButtonElement>(null)
  const restoreRef = useRef<HTMLButtonElement>(null)
  const wasRemoved = useRef(removed)
  const removedId = useId()

  // 누른 버튼(×·되돌리기)이 사라지면 초점이 페이지 맨 앞으로 튄다 — 같은 자리에 새로 생긴 버튼으로 옮긴다
  useEffect(
    function 초점옮기기() {
      if (wasRemoved.current === removed) return
      wasRemoved.current = removed
      // 사진이 앞선 행에는 ×가 없다 — 그 행의 첫 버튼(옵션이나 −)으로 돌아온다
      const next = removed ? restoreRef.current : (removeRef.current ?? lineRef.current?.querySelector<HTMLElement>('button:not(:disabled)'))
      next?.focus({ preventScroll: true })
      // 스테퍼는 누르는 순간(pointerdown)에 뺀다 — 뒤따르는 mousedown의 기본 동작이 사라진 버튼 대신 페이지로 초점을 옮기므로 한 번 더 본다
      const frame = requestAnimationFrame(() => {
        if (document.activeElement === document.body) next?.focus({ preventScroll: true })
      })
      return () => cancelAnimationFrame(frame)
    },
    [removed],
  )

  const classes = className ? `kit-cart-line ${className}` : 'kit-cart-line'

  if (removed) {
    return (
      <li ref={lineRef} className={classes} data-removed="">
        <p id={removedId} className="kit-cart-removed">
          {text.removed({ name, count })}
        </p>
        {/* 초점이 옮겨 오면 "되돌리기, 비빔국수 2개를 뺐어요"로 읽힌다 — 따로 알림을 띄우지 않아도 무엇이 빠졌는지 들린다 */}
        <button ref={restoreRef} type="button" className="kit-cart-restore" aria-describedby={removedId} onClick={onRestore}>
          {text.restore}
        </button>
      </li>
    )
  }

  if (media && !soldOut) {
    return (
      <li ref={lineRef} className={classes} data-media="">
        <span className="kit-cart-media">{media}</span>
        <div className="kit-cart-text">
          <p className="kit-cart-name">{name}</p>
          {onChangeOption ? (
            <button type="button" className="kit-cart-pick" onClick={onChangeOption}>
              {option}
              <span className="kit-sr">
                {' '}
                {name} {text.change}
              </span>
              <DownIcon />
            </button>
          ) : (
            option && <p className="kit-cart-pick">{option}</p>
          )}
          <p className="kit-cart-amount">{total}</p>
        </div>
        {children}
        {note && <p className="kit-cart-note">{note}</p>}
      </li>
    )
  }

  return (
    <li ref={lineRef} className={classes} data-soldout={soldOut ? '' : undefined} data-short={soldOut && media ? '' : undefined}>
      <p className="kit-cart-name">{name}</p>
      <button ref={removeRef} type="button" className="kit-cart-remove" onClick={onRemove} aria-label={text.remove(name)}>
        <CloseIcon />
      </button>
      {(option || onChangeOption) && !(soldOut && media) && (
        <p className="kit-cart-option">
          {option && <span>{option}</span>}
          {onChangeOption && !soldOut && (
            <button type="button" className="kit-cart-change" onClick={onChangeOption}>
              <span className="kit-sr">{name} </span>
              {text.change}
            </button>
          )}
        </p>
      )}
      {soldOut ? (
        <p className="kit-cart-note" data-tone="danger">
          {text.soldOut}
        </p>
      ) : (
        <div className="kit-cart-row">
          {children}
          <p className="kit-cart-price">
            {unitPrice && count > 1 && <span className="kit-cart-unit">{text.unit(unitPrice)}</span>}
            <span className="kit-cart-amount">{total}</span>
          </p>
        </div>
      )}
      {note && !soldOut && <p className="kit-cart-note">{note}</p>}
    </li>
  )
}

/* ---------------- 합계 ---------------- */

type CartSumProps = {
  /** 상품 금액·할인·배달비 — 받은 항목만 */
  rows?: { label: ReactNode; value: ReactNode }[]
  totalLabel: ReactNode
  /** 형식을 맞춘 결제할 금액 — 20/600 */
  total: ReactNode
  /** large면 24/600 — 금액 줄이 합계 하나뿐일 때 */
  size?: 'large'
  className?: string
}

export const CartSum = ({ rows = [], totalLabel, total, size, className }: CartSumProps) => (
  <dl className={className ? `kit-cart-sum ${className}` : 'kit-cart-sum'} data-size={size}>
    {rows.map((row, index) => (
      <div key={index}>
        <dt>{row.label}</dt>
        <dd>{row.value}</dd>
      </div>
    ))}
    <div className="kit-cart-total">
      <dt>{totalLabel}</dt>
      <dd>{total}</dd>
    </div>
  </dl>
)

/* ---------------- 빈 장바구니 ---------------- */

type CartEmptyProps = {
  /** 상황 한 줄 — "담은 메뉴가 없어요" */
  title: ReactNode
  /** 할 일 한 줄 — "먹고 싶은 메뉴를 담아 보세요" */
  sub?: ReactNode
  /** 선 아이콘(icons.ts의 cart) */
  icon?: ReactNode
  /** 버튼 하나(.kit-button) — 메뉴로 돌아가는 길 */
  action?: ReactNode
  className?: string
}

export const CartEmpty = ({ title, sub, icon, action, className }: CartEmptyProps) => (
  <div className={className ? `kit-cart-empty ${className}` : 'kit-cart-empty'}>
    {icon && (
      <span className="kit-cart-empty-icon" aria-hidden="true">
        {icon}
      </span>
    )}
    <p className="kit-cart-empty-title">{title}</p>
    {sub && <p className="kit-cart-empty-sub">{sub}</p>}
    {action}
  </div>
)
