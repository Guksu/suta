import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type InputHTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-form.css'
import './screen-kit-detail.css'
import './screen-kit-gate.css'

import { Field } from './ScreenKit'
import { agreeState, retype, toggleAll, type AgreeItem } from './gateForm'

export { agreeState, cardDigits, checkFields, expiryState, formatCard, formatExpiry, nextPayDate, payTotals, retype, toggleAll } from './gateForm'

/* screen-kit 로그인·가입, 요금제 줄, 카드 결제의 얇은 React 래퍼 — 마크업과 접근성 연결만 맡는다. 모양은 screen-kit-gate.css, 판정은 gateForm.ts가 정한다.
 * 계정·결제 요청은 프로젝트의 것이다. 카드 번호는 서버에 그대로 보내거나 저장하지 않는다(결제 대행사의 입력 창이나 토큰을 쓴다). */

type GateProps = {
  /** 그림 면의 내용 — 이 서비스에만 있는 물건 하나. 글자가 뜻을 전하면 안 되므로 낭독하지 않는다 */
  art: ReactNode
  logo: ReactNode
  /** 반대편 링크("처음이세요? 회원가입") */
  other: ReactNode
  /** 폼(.kit-gate-form) */
  children: ReactNode
  className?: string
}

/** 로그인과 가입이 함께 쓰는 틀 */
export const Gate = ({ art, logo, other, children, className }: GateProps) => (
  <div className={className ? `kit-gate ${className}` : 'kit-gate'}>
    <div className="kit-gate-art" aria-hidden="true">
      {art}
    </div>
    <div className="kit-gate-side">
      <header className="kit-gate-head">
        {logo}
        <p>{other}</p>
      </header>
      {children}
    </div>
  </div>
)

/* ---------------- 약관 ---------------- */

type AgreeListProps = {
  /** 묶음의 이름("약관 동의") */
  label: string
  allLabel: ReactNode
  /** label은 "(필수) 이용약관"처럼 필수 여부를 함께 적는다. href가 있으면 오른쪽 끝에 "보기" */
  items: (AgreeItem & { label: string; href?: string })[]
  values: string[]
  onChange: (values: string[]) => void
  viewText?: string
  onView?: (link: { event: MouseEvent<HTMLAnchorElement>; value: string }) => void
  /** 필수를 켜지 않고 눌렀을 때 한 줄 */
  error?: ReactNode
}

export const AgreeList = ({ label, allLabel, items, values, onChange, viewText = '보기', onView, error }: AgreeListProps) => {
  const all = useRef<HTMLInputElement>(null)
  const errorId = useId()
  const state = agreeState({ items, values }).all

  useEffect(
    function showMixed() {
      // 섞임은 속성이 아니라 값으로만 줄 수 있다
      if (all.current) all.current.indeterminate = state === 'mixed'
    },
    [state],
  )

  const flip = (value: string) => onChange(items.map((item) => item.value).filter((item) => (item === value ? !values.includes(item) : values.includes(item))))

  return (
    <div className="kit-agree" role="group" aria-label={label}>
      <div className="kit-agree-all">
        <label className="kit-check">
          <input ref={all} className="kit-check-input" type="checkbox" checked={state === 'on'} onChange={() => onChange(toggleAll({ items, values }))} />
          <span className="kit-check-box" aria-hidden="true" />
          <span className="kit-check-name">{allLabel}</span>
        </label>
      </div>
      {items.map((item) => (
        <div key={item.value} className="kit-agree-row">
          <label className="kit-check">
            <input className="kit-check-input" type="checkbox" name={item.value} checked={values.includes(item.value)} aria-required={item.required || undefined} {...(error && item.required && !values.includes(item.value) ? { 'aria-invalid': true, 'aria-describedby': errorId } : {})} onChange={() => flip(item.value)} />
            <span className="kit-check-box" aria-hidden="true" />
            <span className="kit-check-name">{item.label}</span>
          </label>
          {item.href && (
            <a className="kit-gate-link" href={item.href} onClick={(event) => onView?.({ event, value: item.value })}>
              <span className="kit-sr">{item.label} </span>
              {viewText}
            </a>
          )}
        </div>
      ))}
      {error && (
        <p id={errorId} className="kit-agree-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/* ---------------- 숫자 칸 ---------------- */

type DigitsFieldProps = Omit<ComponentProps<typeof Field> & InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'multiline'> & {
  value: string
  onChange: (value: string) => void
  /** formatCard·formatExpiry처럼 숫자 사이에 띄어쓰기나 빗금을 넣는 함수 */
  format: (value: string) => string
}

/** 적는 대로 형식을 맞추는 칸(카드 번호·유효기간·사업자등록번호) — 가운데를 고쳐도 커서가 끝으로 튀지 않는다 */
export const DigitsField = ({ value, onChange, format, ...field }: DigitsFieldProps) => {
  const caret = useRef<{ input: HTMLInputElement; at: number } | null>(null)
  // 값이 그대로여도(더 들어가지 않는 숫자) 커서는 되돌려야 해서 늘 다시 그린다
  const [, redraw] = useState(0)

  useLayoutEffect(function keepCaret() {
    if (!caret.current) return
    const { input, at } = caret.current
    caret.current = null
    if (document.activeElement === input) input.setSelectionRange(at, at)
  })

  return (
    <Field
      inputMode="numeric"
      {...field}
      value={value}
      onChange={(event) => {
        const input = event.target as HTMLInputElement
        const next = retype({ value: input.value, caret: input.selectionStart ?? input.value.length, previous: value, forward: (event.nativeEvent as InputEvent).inputType === 'deleteContentForward', format })
        caret.current = { input, at: next.caret }
        redraw((now) => now + 1)
        onChange(next.value)
      }}
    />
  )
}

/* ---------------- 요금제 줄 ---------------- */

type TierRowProps = {
  amount: ReactNode
  unit: ReactNode
  /** 누구에게 맞는 양인지 한 줄 */
  note: ReactNode
  /** 줄마다 같은 축척의 그림. 양이 눈에 보이지 않는 것(권한·기능)이면 이 꼴을 쓰지 않는다 */
  art?: ReactNode
  price: ReactNode
  priceUnit: ReactNode
  priceNote?: ReactNode
  /** 버튼이나 링크(.kit-button) */
  action: ReactNode
  /** 권하는 줄 하나 — 색 면 */
  pick?: boolean
}

export const TierRow = ({ amount, unit, note, art, price, priceUnit, priceNote, action, pick }: TierRowProps) => (
  <li className="kit-tier" data-pick={pick ? '' : undefined}>
    <h2 className="kit-tier-name">
      <span className="kit-tier-amount">
        {amount}
        <small>{unit}</small>
      </span>{' '}
      <span className="kit-tier-for">{note}</span>
    </h2>
    <div className="kit-tier-art">{art}</div>
    <div className="kit-tier-price">
      <p className="kit-tier-value">
        {price}
        <small>{priceUnit}</small>
      </p>
      {priceNote && <p className="kit-tier-note">{priceNote}</p>}
    </div>
    {action}
  </li>
)

/* ---------------- 결제 ---------------- */

type PayFrameProps = {
  logo: ReactNode
  back: ReactNode
  /** 무엇을 · 얼마 동안 */
  what: ReactNode
  /** 형식을 맞춘 결제 금액 — 버튼·내역과 같은 셈(payTotals)에서 */
  amount: ReactNode
  lines: { label: ReactNode; value: ReactNode; sum?: boolean }[]
  /** 요약 면의 그림 — 무엇을 사는지 */
  art?: ReactNode
  /** 좁은 폭에서 요약을 접은 한 줄과 펼치는 글자 */
  fold: { line: ReactNode; open: string; close: string }
  children: ReactNode
}

export const PayFrame = ({ logo, back, what, amount, lines, art, fold, children }: PayFrameProps) => {
  const [open, setOpen] = useState(false)
  const side = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(false)

  useEffect(function followWidth() {
    // 넓은 폭에서는 접는 줄이 없다 — 닫힌 <details>의 내용은 CSS만으로 펼쳐지지 않는 브라우저가 있어 열어 둔다
    const frame = side.current?.closest('.kit-screen')
    if (!frame || typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(([entry]) => setWide(entry.contentRect.width >= 860))
    watch.observe(frame)
    return () => watch.disconnect()
  }, [])

  return (
    <div className="kit-pay">
      <div className="kit-pay-side" ref={side}>
        <header className="kit-gate-head">
          {logo}
          {back}
        </header>
        <details className="kit-pay-fold" open={wide || open}>
          <summary
            onClick={(event) => {
              event.preventDefault()
              setOpen(!open)
            }}
          >
            <span>{fold.line}</span>
            <span>{open ? fold.close : fold.open}</span>
          </summary>
          <div className="kit-pay-body">
            <p className="kit-pay-what">{what}</p>
            <p className="kit-pay-amount">{amount}</p>
            <dl className="kit-pay-lines">
              {lines.map((line, index) => (
                <div key={index} data-sum={line.sum ? '' : undefined}>
                  <dt>{line.label}</dt>
                  <dd>{line.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </details>
        {art && (
          <div className="kit-pay-art" aria-hidden="true">
            {art}
          </div>
        )}
      </div>
      <div className="kit-pay-main">{children}</div>
    </div>
  )
}

type PayPicksProps = {
  name: string
  labelledBy: string
  options: { value: string; label: ReactNode; price: ReactNode; note?: ReactNode }[]
  value: string
  onChange: (value: string) => void
}

/** 결제 주기처럼 값이 딸린 하나 고르기 — 떼어 둔 두 상자 */
export const PayPicks = ({ name, labelledBy, options, value, onChange }: PayPicksProps) => (
  <div className="kit-pay-picks" role="radiogroup" aria-labelledby={labelledBy}>
    {options.map((option) => (
      <label key={option.value} className="kit-pay-pick">
        <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
        <b>{option.label}</b>
        <span>{option.price}</span>
        {option.note && <small>{option.note}</small>}
      </label>
    ))}
  </div>
)
