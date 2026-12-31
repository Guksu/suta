import { useState } from 'react'
import '@skills/screen-kit/assets/screen-kit-landing.css'
import type { BillingCycle } from '@skills/screen-kit/assets/landingPricing'
import { PlanColumns } from '@skills/screen-kit/assets/ScreenKitPlans'
import { defineCopy, useDemoLang } from '../../demoLang'
import { BENCH } from '../../shared/benchArt'
import { money } from './millShop'
import './bench-demo.css'

/* 밀대방 — 면 뽑는 작업실을 달마다 빌려준다. 이용권마다 받는 것이 달라서 이어진 세 열이다.
 * 생각: "작업대 하나를 셋으로 나눈다". 이용권에 든 것이 그 열 바로 위 작업대에 놓여 있다.
 * 그림의 막대 수는 표의 건조대와 같다 — 0 · 2 · 10 */

const PASSES = [
  { id: 'share', monthly: 90000, annual: 81000 },
  { id: 'own', monthly: 240000, annual: 216000 },
  { id: 'room', monthly: 620000, annual: 558000 },
] as const

const PICK = 'own'

const COPY = defineCopy({
  ko: {
    brand: '밀대방',
    login: '로그인',
    title: '면 뽑을 자리를\n달마다 빌려드려요',
    cycle: '결제 주기',
    monthly: '매달',
    annual: '매년',
    off: '10% 할인',
    tabs: '이용권 고르기',
    pick: '추천',
    unit: '/ 달',
    none: '없음',
    yearly: (total: string) => `1년 ${total}`,
    ifYearly: (month: string) => `매년 내면 한 달 ${month}`,
    labels: ['쓰는 시간', '작업대', '제면기', '건조대', '보관'],
    passes: {
      share: { name: '함께 쓰는 자리', fit: '처음 면을 배우는 분', go: '함께 쓰는 자리 고르기', lines: ['평일 9–18시', '빈자리 60cm', null, null, null] },
      own: { name: '내 자리', fit: '팔 면을 연습하는 분', go: '내 자리 고르기', lines: ['매일 6–22시', '정해진 자리 130cm', '달마다 20시간', '막대 2개', '서랍 두 칸'] },
      room: { name: '내 방', fit: '가게에 낼 면을 뽑는 분', go: '내 방 고르기', lines: ['24시간', '문 달린 방 8㎡', '방 안에 한 대', '막대 10개', '냉장고 한 대'] },
    },
    foot: '밀대와 도마, 칼은 모두 빌려드려요. 값에 부가세와 물·전기·가스비가 들어 있어요.',
  },
  en: {
    brand: 'Pin Room',
    login: 'Log in',
    title: 'A noodle bench\nby the month',
    cycle: 'Billing cycle',
    monthly: 'Monthly',
    annual: 'Yearly',
    off: '10% off',
    tabs: 'Choose a pass',
    pick: 'recommended',
    unit: '/ mo',
    none: 'None',
    yearly: (total: string) => `${total} a year`,
    ifYearly: (month: string) => `${month} a month if you pay yearly`,
    labels: ['Hours', 'Bench', 'Machine', 'Drying', 'Storage'],
    passes: {
      share: { name: 'Shared', fit: 'For your first noodles', go: 'Choose Shared', lines: ['Weekdays 9–18', 'Any free 60 cm', null, null, null] },
      own: { name: 'My bench', fit: 'For practicing noodles to sell', go: 'Choose My bench', lines: ['Daily 6–22', 'Your own 130 cm', '20 hours a month', '2 rods', 'Two drawers'] },
      room: { name: 'My room', fit: 'For noodles your shop serves', go: 'Choose My room', lines: ['24 hours', '8 m² with a door', 'One in the room', '10 rods', 'One fridge'] },
    },
    foot: 'Pins, boards and knives are free to borrow. VAT, water, power and gas are included.',
  },
})

export const BenchScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [billing, setBilling] = useState<BillingCycle>('monthly')
  return (
    <div className="kit-screen skd-bench">
      <header className="skd-bench-head">
        <a className="skd-bench-brand" href="#bench" onClick={(event) => event.preventDefault()}>
          <svg viewBox="0 0 30 12" width="30" height="12" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
            <path d="M1.500 6h27" strokeWidth="3" />
            <path d="M9 6h12" strokeWidth="9" />
          </svg>
          {t.brand}
        </a>
        <a className="skd-bench-login" href="#bench-login" onClick={(event) => event.preventDefault()}>
          {t.login}
        </a>
      </header>
      <PlanColumns
        pick={PICK}
        pickLabel={t.pick}
        tabsLabel={t.tabs}
        noneText={t.none}
        head={
          <>
            <h1>{t.title}</h1>
            <div className="kit-land-billing" role="group" aria-label={t.cycle}>
              {(['monthly', 'annual'] as const).map((cycle) => (
                <button key={cycle} type="button" className="kit-land-billing-btn" aria-pressed={billing === cycle} onClick={() => setBilling(cycle)}>
                  {t[cycle]}
                  {cycle === 'annual' && ` ${t.off}`}
                </button>
              ))}
            </div>
          </>
        }
        scene={<img {...BENCH} alt="" />}
        plans={PASSES.map((pass) => {
          const { name, fit, go, lines } = t.passes[pass.id]
          return {
            id: pass.id,
            name,
            fit,
            price: money({ amount: pass[billing], lang }),
            unit: t.unit,
            note: billing === 'annual' ? t.yearly(money({ amount: pass.annual * 12, lang })) : t.ifYearly(money({ amount: pass.annual, lang })),
            action: (
              <a className={pass.id === PICK ? 'kit-button' : 'kit-button kit-button-outline'} href={`#bench-${pass.id}`} onClick={(event) => event.preventDefault()}>
                {go}
              </a>
            ),
            lines: t.labels.map((label, index) => ({ label, value: lines[index] ?? undefined })),
          }
        })}
        foot={t.foot}
      />
    </div>
  )
}
