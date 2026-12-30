import { createContext, useContext, useState, type MouseEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { payTotals } from '@skills/screen-kit/assets/gateForm'
import type { BillingCycle } from '@skills/screen-kit/assets/landingPricing'
import { defineCopy, useDemoLang } from '../../demoLang'
import type { Lang } from '../../i18n'
import type { RodCount } from '../../shared/millPhotos'

/* 두밤 제면소 — 식당이 건조대의 막대를 제 이름으로 맡아 두고, 두 밤 말린 소면을 달마다 받는다.
 * 생각: "막대에 가게 이름표가 걸린다". 로그인은 건조대 전체, 가입은 이름이 찍히는 이름표, 요금제는 막대의 수, 결제는 그 막대에 걸린 이름표다. */

export type MillScreenId = 'login' | 'join' | 'plans' | 'pay'

/** 막대 하나에 소면 2.5kg, 한 그릇 100g */
export const BOWLS_PER_ROD = 25

export type Plan = { rods: RodCount; monthly: number; annual: number }
export const PLANS: Plan[] = [
  { rods: 4, monthly: 60000, annual: 54000 },
  { rods: 12, monthly: 168000, annual: 151200 },
  { rods: 40, monthly: 520000, annual: 468000 },
]

/** 데모의 오늘 */
export const TODAY = new Date(2026, 11, 30)

export const money = ({ amount, lang }: { amount: number; lang: Lang }) => (lang === 'ko' ? `${amount.toLocaleString('ko-KR')}원` : `₩${amount.toLocaleString('en-US')}`)

export const day = ({ date, lang }: { date: Date; lang: Lang }) => date.toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })

type Mill = {
  shop: string
  setShop: (shop: string) => void
  plan: Plan
  billing: BillingCycle
  setBilling: (billing: BillingCycle) => void
  pay: ReturnType<typeof payTotals>
  /** 결제 화면은 요금제를 새로 고를 때마다 처음 모습으로 돌아간다 */
  round: number
  choose: (rods: RodCount) => void
  go: (screen: MillScreenId) => void
}

const MillContext = createContext<Mill | null>(null)

export const useMill = () => {
  const mill = useContext(MillContext)
  if (!mill) throw new Error('useMill은 MillProvider 안에서 쓴다')
  return mill
}

const moveTo = (screen: MillScreenId) => {
  const frame = document.querySelector<HTMLElement>(`[data-screen="${screen}"]`)
  frame?.scrollTo({ top: 0 })
  frame?.closest('figure')?.scrollIntoView({ block: 'start' })
  frame?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
}

export const MillProvider = ({ children }: { children: ReactNode }) => {
  const [shop, setShop] = useState('')
  const [rods, setRods] = useState<RodCount>(12)
  const [billing, setBilling] = useState<BillingCycle>('monthly')
  const [round, setRound] = useState(0)
  const plan = PLANS.find((item) => item.rods === rods) ?? PLANS[1]

  const mill: Mill = {
    shop,
    setShop,
    plan,
    billing,
    setBilling,
    pay: payTotals({ ...plan, billing }),
    round,
    choose: (next) => {
      flushSync(() => {
        setRods(next)
        setRound(round + 1)
      })
      moveTo('pay')
    },
    go: moveTo,
  }
  return <MillContext value={mill}>{children}</MillContext>
}

const COPY = defineCopy({ ko: { name: '두밤 제면소' }, en: { name: 'Two Nights' } })

/** 막대 하나에 두 가닥이 걸려 있다 — 두 밤 */
export const MillLogo = () => (
  <a className="kit-gate-logo" href="#mill" onClick={(event: MouseEvent) => event.preventDefault()}>
    <svg className="skd-mill-mark" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
      <path d="M2 6h24" strokeWidth="4" />
      <path d="M7 7v16M12 7v16M17 7v11M22 7v11" strokeWidth="2.5" />
    </svg>
    {COPY[useDemoLang()].name}
  </a>
)

/* ---------------- 이름표 ---------------- */

/** 이름을 이름표에 앉힌다 — 띄어쓰기에서 줄을 나누고, 긴 낱말은 네 글자씩 끊는다. 글자 크기는 가장 긴 줄이 정한다 */
export const tagLines = (name: string) => {
  const wide = (text: string) => [...text].reduce((sum, letter) => sum + (letter.charCodeAt(0) > 0x2e7f || /[MWmw@%&]/.test(letter) ? 1 : /[A-Z0-9]/.test(letter) ? 0.74 : 0.58), 0)
  const lines = name
    .trim()
    .split(/\s+/)
    .flatMap((word) => {
      const parts: string[] = []
      for (const letter of word) {
        const last = parts.at(-1)
        if (last !== undefined && wide(last + letter) <= 5) parts[parts.length - 1] = last + letter
        else parts.push(letter)
      }
      return parts
    })
  const shown = lines.length > 4 ? [...lines.slice(0, 3), `${lines[3]}…`] : lines
  return { lines: shown, size: Math.min(104, 262 / Math.max(1, ...shown.map(wide))) }
}

/** 렌더한 그림에서 잰 이름표의 자리 — 왼쪽 위(175, 472), 가로 (332, 95), 세로 (-10, 590) */
export const TagText = ({ name, sample }: { name: string; sample: string }) => {
  const { lines, size } = tagLines(name || sample)
  return (
    <g transform="matrix(1 .287 -.017 1 175 472)" fontSize={size} fontWeight="700" letterSpacing="-.02em" fill={name ? '#23211c' : '#8b857a'}>
      {lines.map((line, index) => (
        <text key={index} x="34" y={64 + size * (0.85 + index * 1.18)}>
          {line}
        </text>
      ))}
    </g>
  )
}
