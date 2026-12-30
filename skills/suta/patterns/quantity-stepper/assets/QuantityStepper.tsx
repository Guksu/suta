import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { createHoldRepeat } from './createHoldRepeat'
import './quantity-stepper.css'

type QuantityStepperProps = {
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  step?: number
  /** 그룹의 접근성 이름 (예: "멸치국수 수량") */
  label?: string
  /**
   * 최솟값에서 한 번 더 줄이려 할 때. 주면 − 버튼이 최솟값에서도 살아 있고 "삭제"로 읽힌다
   * (장바구니에서 수량 1일 때 −를 누르면 항목을 빼는 관례).
   */
  onBelowMin?: () => void
  disabled?: boolean
  /** − / + 버튼의 이름 — 그룹 이름(label)을 받아 만든다. 기본은 "{label} 줄이기·삭제·늘리기" */
  buttonLabels?: StepperButtonLabels
}

type StepperButtonLabels = {
  decrease: (label: string) => string
  remove: (label: string) => string
  increase: (label: string) => string
}

const DEFAULT_BUTTON_LABELS: StepperButtonLabels = {
  decrease: (label) => `${label} 줄이기`,
  remove: (label) => `${label} 삭제`,
  increase: (label) => `${label} 늘리기`,
}

/** −·+·휴지통이 같은 크기·같은 굵기의 선 아이콘이다 — 휴지통으로 바뀌는 순간 굵기가 튀지 않게. 이름은 버튼의 aria-label이 말한다 */
const StepIcon = ({ children }: { children: ReactNode }) => (
  <svg className="qty-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
)

// 포인터로 누른 뒤 따라오는 click을 알아보는 시간(ms). 터치의 click은 pointerup 뒤 수십 ms 안에 온다
const CLICK_AFTER_POINTER_MS = 700

/** 소수 눈금(0.5 등)에서 부동소수 오차가 남지 않게 */
const decimalsOf = (step: number) => (String(step).split('.')[1] ?? '').length

/**
 * 수량 스테퍼 — 누르고 있으면 점점 빨라지며 올라간다.
 *
 * 숫자는 직접 입력할 수도 있다. 20을 맞추려고 버튼을 열아홉 번 누르게 하지 않기 위한 것으로,
 * 입력이 끝나면(blur·Enter) 눈금과 범위에 맞춰 정리된다.
 */
export const QuantityStepper = ({
  value,
  onChange,
  min = 1,
  max = 99,
  step = 1,
  label = '수량',
  onBelowMin,
  disabled = false,
  buttonLabels = DEFAULT_BUTTON_LABELS,
}: QuantityStepperProps) => {
  const [draft, setDraft] = useState<string>()
  // 화면 낭독기에 알릴 값 — 버튼에 초점이 있으면 숫자 칸이 바뀌어도 읽히지 않는다
  const [spoken, setSpoken] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const directionRef = useRef<'up' | 'down'>('up')
  const valueRef = useRef(value)
  valueRef.current = value
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const atMin = value <= min
  const atMax = value >= max
  const deleteAtMin = atMin && Boolean(onBelowMin)

  const clamp = (next: number) => {
    // 순서가 중요하다: 먼저 범위로 가두고 눈금에 맞춘다.
    // 반대로 하면 999가 눈금에 맞은 뒤 최댓값으로 잘려, 눈금에 없는 값이 남는다.
    const bounded = Math.min(Math.max(next, min), max)
    const snapped = min + Math.round((bounded - min) / step) * step
    const onGrid = snapped > max ? min + Math.floor((max - min) / step) * step : snapped
    return Number(onGrid.toFixed(decimalsOf(step)))
  }

  const bump = (delta: number) => {
    const next = clamp(valueRef.current + delta)
    if (next === valueRef.current) return
    // 반복이 빠르면 React가 여러 번의 변경을 묶어 처리한다 — 다시 그려지기를 기다리면
    // 그동안의 반복이 모두 같은 값에서 출발해 한 번만 오른다. 그래서 즉시 기록한다.
    valueRef.current = next
    directionRef.current = delta > 0 ? 'up' : 'down'
    onChangeRef.current(next)
  }
  const bumpRef = useRef(bump)
  bumpRef.current = bump

  // 숫자가 바뀌면 방향대로 밀려 들어온다.
  // key로 다시 마운트시키지 않는 이유: 입력에 포커스를 둔 채 방향키를 누르면 포커스를 잃는다.
  // 대신 속성을 뗐다 붙여 애니메이션을 재시작한다(중간에 강제 리플로우가 있어야 재시작된다).
  const mounted = useRef(false)
  useLayoutEffect(
    function replayBump() {
      const input = inputRef.current
      if (!input) return
      if (!mounted.current) {
        mounted.current = true
        return // 처음 그려질 때는 연출하지 않는다
      }
      input.removeAttribute('data-bump')
      void input.offsetWidth
      input.setAttribute('data-bump', directionRef.current)
      const done = () => input.removeAttribute('data-bump')
      input.addEventListener('animationend', done, { once: true })
      return () => input.removeEventListener('animationend', done)
    },
    [value],
  )

  // 누르고 있는 동안 반복 — 버튼마다 하나씩, 언마운트·값 변화와 무관하게 유지된다
  const holdRef = useRef<{ up: ReturnType<typeof createHoldRepeat>; down: ReturnType<typeof createHoldRepeat> } | null>(null)
  if (!holdRef.current) {
    const repeat = (delta: number) => () => {
      onClickRef.current = false
      bumpRef.current(delta)
    }
    holdRef.current = { up: createHoldRepeat({ onRepeat: repeat(step) }), down: createHoldRepeat({ onRepeat: repeat(-step) }) }
  }

  // 누르기 시작할 때의 값 — 뗄 때 값이 달라졌으면 멎은 값을 한 번 알린다. 누르고 있지 않으면 null
  const pressedFromRef = useRef<number | null>(null)
  // 마지막 pointerdown·pointerup 시각 — 바로 뒤따르는 click은 같은 누름이라 다시 세지 않는다
  const pointerAtRef = useRef(Number.NEGATIVE_INFINITY)
  // 뗄 때(click) 셀 누름인가 — 손가락으로 누른 것과 휴지통. 반복이 시작되면 이미 셌으므로 끈다
  const onClickRef = useRef(false)

  const announce = () => setSpoken(String(valueRef.current))

  const release = () => {
    holdRef.current?.up.stop()
    holdRef.current?.down.stop()
    const from = pressedFromRef.current
    pressedFromRef.current = null
    // 누르고 있는 동안에는 알리지 않는다(초당 스무 번 읽힌다) — 뗐을 때 멎은 값만
    if (from !== null && from !== valueRef.current) announce()
  }
  const releaseRef = useRef(release)
  releaseRef.current = release

  useEffect(function stopOnUnmountOrBlur() {
    const held = holdRef.current
    // 누른 채 다른 창으로 가면 pointerup이 그 창으로 간다 — 포커스를 잃는 순간 멈추지 않으면 끝까지 올라간다
    const onBlur = () => releaseRef.current()
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('blur', onBlur)
      held?.up.stop()
      held?.down.stop()
    }
  }, [])

  useEffect(
    function stopWhenDisabled() {
      // 누르고 있는 동안 잠기면(저장 중 등) 반복도 멈춘다
      if (disabled) releaseRef.current()
    },
    [disabled],
  )

  const stepOnce = (delta: number) => {
    if (disabled) return false
    if (delta < 0 && deleteAtMin) {
      onBelowMin?.()
      return false
    }
    bump(delta)
    return true
  }

  const press = ({ delta, event }: { delta: number; event: PointerEvent<HTMLButtonElement> }) => {
    // 주 버튼(왼쪽 클릭·터치·펜)만 받는다 — 오른쪽 클릭은 메뉴가 떠 pointerup이 오지 않아 반복이 멎지 않는다
    if (event.button > 0) return
    pointerAtRef.current = event.timeStamp
    pressedFromRef.current = valueRef.current
    // 휴지통과 손가락은 누르는 순간에 세지 않는다 — 버튼 위에서 스크롤을 시작해도 행이 지워지거나 수량이 바뀌고,
    // 지우면서 시트를 닫으면 이어지는 click이 뒤 화면의 버튼을 누른다. 스크롤이 되거나 벗어나서 떼면 click이 오지 않아 취소된다
    const removes = delta < 0 && deleteAtMin
    onClickRef.current = removes || event.pointerType === 'touch'
    if (removes || disabled) return
    if (!onClickRef.current && !stepOnce(delta)) return // 마우스·펜은 누르는 즉시
    const held = delta > 0 ? holdRef.current?.up : holdRef.current?.down
    held?.start()
  }

  // 키보드(Enter·Space)와 화면 낭독기의 활성화는 pointerdown 없이 click만 보낸다 — 이것을 받지 않으면 버튼이 포커스만 받고 눌리지 않는다
  const click = ({ delta, event }: { delta: number; event: MouseEvent<HTMLButtonElement> }) => {
    const counts = onClickRef.current
    onClickRef.current = false
    // 마우스로 누른 것은 pointerdown에서, 길게 누른 것은 반복이 이미 셌다
    if (!counts && event.timeStamp - pointerAtRef.current < CLICK_AFTER_POINTER_MS) return
    const from = valueRef.current
    if (stepOnce(delta) && from !== valueRef.current) announce()
  }

  const commitDraft = () => {
    if (draft === undefined) return
    const digits = draft.replace(/[^\d.-]/g, '')
    setDraft(undefined)
    // 빈 문자열은 Number()가 0으로 읽는다 — "곱빼기"를 0으로 받아 최솟값이 되면 안 된다
    if (digits === '') return
    const parsed = Number(digits)
    if (Number.isNaN(parsed)) return // 알아볼 수 없는 입력은 되돌린다
    const next = clamp(parsed)
    if (next !== value) {
      directionRef.current = next > value ? 'up' : 'down'
      valueRef.current = next
      onChange(next)
    }
    // 친 값이 범위·눈금에 맞춰 바뀌었으면 바뀐 값을 알린다(999 → 20). 친 그대로면 다시 읽지 않고, 앞서 알린 옛 값만 비운다
    setSpoken(next !== parsed ? String(next) : '')
  }

  const bumpByKey = (delta: number) => {
    const from = valueRef.current
    bump(delta)
    if (from !== valueRef.current) announce()
  }

  const buttonProps = (delta: number) => ({
    type: 'button' as const,
    className: 'qty-button',
    // disabled 대신 aria-disabled — 포커스가 닿아야 "왜 더 못 줄이는지"를 알 수 있다
    'aria-disabled': disabled || (delta > 0 ? atMax : atMin && !deleteAtMin) ? ('true' as const) : undefined,
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => press({ delta, event }),
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => {
      pointerAtRef.current = event.timeStamp
      release()
    },
    onPointerLeave: release,
    onPointerCancel: release,
    onClick: (event: MouseEvent<HTMLButtonElement>) => click({ delta, event }),
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      // Enter를 누르고 있으면 click이 반복된다 — 줄이다가 최솟값에 닿은 채로 삭제까지 넘어가지 않게, 삭제는 새로 누른 한 번만 받는다
      if (event.repeat && event.key === 'Enter' && delta < 0 && deleteAtMin) event.preventDefault()
    },
  })

  return (
    <div className="qty" role="group" aria-label={label} data-disabled={disabled ? 'true' : undefined}>
      <button {...buttonProps(-step)} aria-label={deleteAtMin ? buttonLabels.remove(label) : buttonLabels.decrease(label)}>
        {deleteAtMin ? (
          // 삭제는 휴지통 선 아이콘(layout-principles 아이콘 한 벌의 trash와 같은 Lucide 경로) — 이모지는 기기마다 모양·색이 달라 버튼 한 벌이 어긋난다
          <StepIcon>
            <path d="M3 6h18" />
            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            <line x1="10" x2="10" y1="11" y2="17" />
            <line x1="14" x2="14" y1="11" y2="17" />
          </StepIcon>
        ) : (
          <StepIcon>
            <path d="M5 12h14" />
          </StepIcon>
        )}
      </button>

      <input
        ref={inputRef}
        className="qty-value"
        type="text"
        inputMode="numeric"
        aria-label={label}
        disabled={disabled}
        value={draft ?? String(value)}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commitDraft}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            commitDraft()
            event.currentTarget.blur()
          } else if (event.key === 'Escape' && draft !== undefined) {
            // 치던 글자를 버린다. 치던 것이 없을 때의 Escape는 건드리지 않는다(시트·대화상자 닫기에 쓰인다)
            event.preventDefault()
            setDraft(undefined)
          } else if (event.key === 'ArrowUp') {
            event.preventDefault()
            bumpByKey(step)
          } else if (event.key === 'ArrowDown') {
            event.preventDefault()
            bumpByKey(-step)
          }
        }}
      />

      <button {...buttonProps(step)} aria-label={buttonLabels.increase(label)}>
        <StepIcon>
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </StepIcon>
      </button>

      {/* 버튼·방향키로 바꾼 값을 화면 낭독기에 알린다 — 보이지 않는다 */}
      <span className="qty-sr" role="status">
        {spoken}
      </span>
    </div>
  )
}
