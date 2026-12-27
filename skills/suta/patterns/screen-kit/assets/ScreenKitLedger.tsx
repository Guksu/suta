import { useId, type CSSProperties, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-app.css'
import './screen-kit-ledger.css'

import { budgetState, type CategorySlot } from './ledgerMath'

export {
  answerOf,
  budgetedSpent,
  budgetState,
  categoryRows,
  compareLastMonth,
  dayLabel,
  earnedIn,
  firstDays,
  groupByDay,
  monthLabel,
  monthNav,
  overFirst,
  overTotal,
  shares,
  shiftMonth,
  slotOf,
  spentIn,
  totalBudget,
  withParticle,
} from './ledgerMath'
export type { BudgetState, CategoryRow, CategorySlot, LedgerDay, LedgerEntry, MonthCompare } from './ledgerMath'

/* screen-kit 가계부·장부 부품의 얇은 React 래퍼 — 마크업과 접근성 연결만 한다. 모양은 CSS(screen-kit-ledger.css)가 정한다.
 * 숫자(합계·몫·예산·지난달 비교·날짜 묶음)는 ledgerMath.ts가 내역 하나에서 센다 — 화면의 숫자끼리 어긋나지 않게.
 * 아이콘은 넘겨받는다(layout-principles의 icons.ts·Icon.tsx, 분류 원 20·선 2). 구역(.kit-ledger-section)과 띠(.kit-band)는 클래스로 쓴다. */

/* ---------------- 달 옮기기 ---------------- */

const Chevron = ({ to }: { to: 'prev' | 'next' }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={to === 'prev' ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
  </svg>
)

type MonthBarProps = {
  /** 달 이름 — "12월"(monthLabel). 화면의 제목이라 본문에 다시 쓰지 않는다 */
  title: ReactNode
  /** 화살표의 이름 — 가는 달을 말한다("11월 보기"). 갈 달이 없으면 그 사실("다음 달 없음") */
  prevLabel: string
  nextLabel: string
  /** 없으면 그쪽 화살표가 잠긴다(monthNav의 null) */
  onPrev?: () => void
  onNext?: () => void
  level?: 1 | 2
  className?: string
}

/** 앱 머리 줄에 달 이름과 화살표 둘. 스크롤해도 위에 붙는다.
 * 잠긴 화살표는 disabled가 아니라 aria-disabled다 — 첫 달에 닿는 순간 버튼이 잠겨도 키보드 초점이 남는다 */
export const MonthBar = ({ title, prevLabel, nextLabel, onPrev, onNext, level = 1, className }: MonthBarProps) => {
  const Heading = level === 1 ? 'h1' : 'h2'
  return (
    <header className={className ? `kit-appbar kit-ledger-month ${className}` : 'kit-appbar kit-ledger-month'}>
      <Heading className="kit-appbar-title" data-size="sub" aria-live="polite">
        {title}
      </Heading>
      <button type="button" className="kit-icon-button" aria-label={prevLabel} aria-disabled={onPrev ? undefined : true} onClick={() => onPrev?.()}>
        <Chevron to="prev" />
      </button>
      <button type="button" className="kit-icon-button" aria-label={nextLabel} aria-disabled={onNext ? undefined : true} onClick={() => onNext?.()}>
        <Chevron to="next" />
      </button>
    </header>
  )
}

/* ---------------- 쓴 돈 ---------------- */

type SpentSummaryProps = {
  /** "이번 달 쓴 돈"·"11월에 쓴 돈" */
  label: ReactNode
  /** 형식을 맞춘 금액 — 30/600. 화면에서 가장 큰 글자 하나 */
  amount: ReactNode
  /** 비교 문장 — 금액만 <b>. 견줄 달이 없으면 그 사실을 적거나 비운다 */
  compare?: ReactNode
  /** BudgetBar */
  children?: ReactNode
  className?: string
}

export const SpentSummary = ({ label, amount, compare, children, className }: SpentSummaryProps) => {
  const labelId = useId()
  return (
    <section className={className ? `kit-ledger-spent ${className}` : 'kit-ledger-spent'} aria-labelledby={labelId}>
      <p id={labelId} className="kit-ledger-label">
        {label}
      </p>
      <p className="kit-ledger-amount">{amount}</p>
      {compare && <p className="kit-ledger-compare">{compare}</p>}
      {children}
    </section>
  )
}

type BudgetBarProps = {
  spent: number
  /** 없거나 0이면 막대를 그리지 않는다 — 0%짜리 빈 막대는 예산이 있는 것처럼 보인다 */
  budget: number | null
  /** 그림의 이름 — "예산의 91%를 썼어요" */
  label: string
  /** 왼쪽 — "예산 2,400,000원" */
  budgetText: ReactNode
  /** 오른쪽 — "213,600원 남음"·"62,000원 넘었어요"·"딱 맞게 썼어요"(budgetState의 kind로 고른다) */
  restText: ReactNode
  className?: string
}

/** 값을 말하는 그림 하나(role="img") + 양 끝 글자. 넘으면 빨강이고 예산이 끝나는 자리에 틈을 둔다 */
export const BudgetBar = ({ spent, budget, label, budgetText, restText, className }: BudgetBarProps) => {
  const state = budgetState({ spent, budget })
  if (state.kind === 'none') return null
  return (
    <div className={className ? `kit-ledger-budget ${className}` : 'kit-ledger-budget'}>
      <div className="kit-ledger-bar" role="img" aria-label={label} data-state={state.kind} style={{ '--kit-ledger-value': state.fill } as CSSProperties} />
      <p className="kit-ledger-line">
        <span className="kit-ledger-budget-text">{budgetText}</span>
        <b className="kit-ledger-rest" data-state={state.kind}>
          {restText}
        </b>
      </p>
    </div>
  )
}

/* ---------------- 번 돈 ---------------- */

type IncomeBoxProps = {
  /** "번 돈" */
  title: ReactNode
  /** 어디서 왔는지 한 줄 — "월급 3,200,000원 · 부수입 220,000원" */
  sub?: ReactNode
  /** "+3,420,000원" */
  amount: ReactNode
  /** row — 회색 상자 없이 줄 하나. 위에 이미 큰 문장이나 막대가 있을 때(상자가 둘째 답처럼 보이지 않게) */
  look?: 'row'
  className?: string
}

export const IncomeBox = ({ title, sub, amount, look, className }: IncomeBoxProps) => (
  <div className={className ? `kit-ledger-income ${className}` : 'kit-ledger-income'} data-look={look}>
    <p className="kit-ledger-income-text">
      {title}
      {sub && <small>{sub}</small>}
    </p>
    <strong className="kit-ledger-income-amount">{amount}</strong>
  </div>
)

/* ---------------- 분류별 한 줄 막대 ---------------- */

type CategoryStackProps = {
  /** 그림의 이름 — 몫을 말한다("재료비 42%, 인건비 28%, …"). 몫은 shares()로 합을 100에 맞춘다 */
  label: string
  /** categoryRows의 순서 그대로 — 아래 행과 같은 순서라야 막대에서 행을 찾는다. over는 넘은 돈(budget을 줄 때만 쓴다) */
  parts: { slot: CategorySlot; amount: number; over?: number }[]
  /** 주면 막대 전체가 예산이다 — 분류 색 대신 회색 하나, 넘은 분류만 빨강(넘은 몫은 진하게), 남은 예산은 빈 칸. "어디서 샜나"가 물음일 때 예산 막대와 분류 막대를 하나로 합친다 */
  budget?: number | null
  className?: string
}

/** 칸은 낭독하지 않고 마우스 설명도 붙이지 않는다 — 같은 값이 바로 아래 행에 이름·금액 글자로 있다 */
export const CategoryStack = ({ label, parts, budget, className }: CategoryStackProps) => {
  const shown = parts.filter(({ amount }) => amount > 0)
  if (shown.length === 0) return null
  const rest = budget == null ? 0 : budget - shown.reduce((sum, { amount }) => sum + amount, 0)
  return (
    <div className={className ? `kit-ledger-stack ${className}` : 'kit-ledger-stack'} data-tone={budget == null ? undefined : 'budget'} role="img" aria-label={label}>
      {shown.map(({ slot, amount, over }, index) => (
        <span
          key={index}
          className="kit-ledger-part"
          data-slot={slot}
          data-over={budget != null && over ? '' : undefined}
          style={{ '--kit-ledger-amount': amount, ...(budget != null && over && { '--kit-ledger-over': over / amount }) } as CSSProperties}
        />
      ))}
      {rest > 0 && <span className="kit-ledger-part" data-slot="rest" style={{ '--kit-ledger-amount': rest } as CSSProperties} />}
    </div>
  )
}

/* ---------------- 행 — 분류 행과 내역 행이 같은 꼴 ---------------- */

type LedgerRowProps = {
  /** 분류의 색 자리(slotOf) — 내역 행도 그 분류의 자리를 쓴다. 번 돈은 income(무채색) */
  slot?: CategorySlot | 'income'
  /** 선 아이콘 20(원 없이 두는 목록 data-marks="plain"에서는 24) — 분류마다 다른 모양. 이름이 옆 글자로 있어 장식이다.
   * 없으면 이름부터 시작한다 — 날짜로 되짚는 내역은 원이 줄마다 서면 이름보다 원이 먼저 보인다 */
  icon?: ReactNode
  name: ReactNode
  /** 분류 행 "예산의 96%", 내역 행 "재료비 · 밀가루 20포" */
  sub?: ReactNode
  /** 예산을 넘은 분류만 — 빨강 */
  subTone?: 'over'
  value: ReactNode
  /** 들어온 돈만 — 강조색. 값에 +를 함께 적는다 */
  valueTone?: 'in'
  className?: string
}

/** ul.kit-ledger-rows 안의 li 하나 */
export const LedgerRow = ({ slot, icon, name, sub, subTone, value, valueTone, className }: LedgerRowProps) => (
  <li className={className ? `kit-ledger-row ${className}` : 'kit-ledger-row'}>
    {icon && (
      <span className="kit-ledger-mark" data-slot={slot} aria-hidden="true">
        {icon}
      </span>
    )}
    <span className="kit-ledger-text">
      <span className="kit-ledger-name">{name}</span>
      {sub && (
        <span className="kit-ledger-sub" data-tone={subTone}>
          {sub}
        </span>
      )}
    </span>
    <span className="kit-ledger-value" data-tone={valueTone}>
      {value}
    </span>
  </li>
)

type DayGroupProps = {
  /** "오늘"·"12월 16일 수요일"(dayLabel) */
  label: ReactNode
  /** LedgerRow들 */
  children: ReactNode
  level?: 2 | 3
}

export const DayGroup = ({ label, children, level = 3 }: DayGroupProps) => {
  const labelId = useId()
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <>
      <Heading id={labelId} className="kit-ledger-day">
        {label}
      </Heading>
      <ul className="kit-ledger-rows" aria-labelledby={labelId}>
        {children}
      </ul>
    </>
  )
}

/* ---------------- 더 보기 ---------------- */

type MoreButtonProps = {
  expanded: boolean
  /** 펼치는 목록의 id */
  controls: string
  onToggle: () => void
  /** 접혀 있으면 "분류 3개 더 보기", 펼쳤으면 "분류 접기" */
  children: ReactNode
  className?: string
}

export const MoreButton = ({ expanded, controls, onToggle, children, className }: MoreButtonProps) => (
  <button type="button" className={className ? `kit-ledger-more ${className}` : 'kit-ledger-more'} aria-expanded={expanded} aria-controls={controls} onClick={onToggle}>
    {children}
  </button>
)
