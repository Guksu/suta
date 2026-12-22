/* screen-kit — 랜딩 요금제 금액·절약률 판정(의존성 0).
 *
 * 왜 있는가: 월간/연간 결제 토글을 바꿀 때 카드의 표시 금액과 "N% 절약" 문구가 서로 어긋나지 않게
 * 한 함수에서 계산한다. 무료(0)·문의(null) 플랜이나 연간 단가가 월간 이상인 입력에서도
 * 음수 절약률이나 NaN이 화면으로 새지 않도록 방어한다. */

export type BillingCycle = 'monthly' | 'annual'

export type PlanPriceInput = {
  /** 월간 결제 금액. null이면 별도 문의 플랜 */
  monthly: number | null
  /** 연간 결제 시 월 환산 금액. 생략하거나 null이면 월간 금액을 유지한다 */
  annual?: number | null
  /** 현재 선택된 결제 주기 */
  billing: BillingCycle
}

export type PlanPriceResult = {
  /** 화면에 표시할 월 기준 금액. null이면 별도 문의 */
  amount: number | null
  /** 월간 대비 연간 결제 절약률(반올림 정수, 0~100) */
  savingsPercent: number
  /** 현재 연간 결제 단가로 청구되는 상태인지 여부 */
  billedAnnually: boolean
}

const isValidAmount = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0

/** 결제 주기에 따른 표시 금액과 월간 대비 절약률을 함께 계산한다 */
export const resolvePlanPrice = ({ monthly, annual, billing }: PlanPriceInput): PlanPriceResult => {
  // 문의 플랜(null)이나 유효하지 않은 금액은 계산하지 않고 문의 상태로 돌려준다
  if (!isValidAmount(monthly)) {
    return { amount: null, savingsPercent: 0, billedAnnually: false }
  }

  const hasAnnual = isValidAmount(annual)
  const useAnnual = billing === 'annual' && hasAnnual
  const amount = useAnnual ? annual : monthly

  // 무료(0원)이거나 연간 금액이 월간 이상이면 절약률을 0으로 고정해 음수·NaN을 막는다
  const savingsPercent =
    monthly > 0 && hasAnnual && annual < monthly ? Math.round(((monthly - annual) / monthly) * 100) : 0

  // 무료 플랜(0원)은 연간 결제를 선택해도 실제 연 단위 청구가 일어나지 않으므로 false로 둔다
  return {
    amount,
    savingsPercent,
    billedAnnually: useAnnual && amount > 0,
  }
}
