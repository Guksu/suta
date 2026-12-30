import '@skills/screen-kit/assets/screen-kit-landing.css'
import { TierRow } from '@skills/screen-kit/assets/ScreenKitGate'
import { defineCopy, useDemoLang } from '../../demoLang'
import { rodsArt } from '../../shared/millPhotos'
import { BOWLS_PER_ROD, MillLogo, PLANS, money, useMill } from './millShop'
import './mill-demo.css'

const COPY = defineCopy({
  ko: {
    login: '로그인',
    title: '한 달에 막대 몇 개를\n맡아 둘까요?',
    lead: `막대 하나에 소면 2.5kg, ${BOWLS_PER_ROD}그릇이 걸려요. 두 밤 말려 이름표를 단 채로 보내 드려요.`,
    cycle: '결제 주기',
    monthly: '매달',
    annual: '매년',
    off: '10% 할인',
    unit: '막대',
    per: ' / 달',
    fits: { 4: '100그릇 · 가끔 국수를 내는 집', 12: '300그릇 · 하루 열 그릇꼴', 40: '1,000그릇 · 국수가 주메뉴인 집' },
    yearly: (total: string) => `1년 ${total}`,
    pick: (rods: number) => `${rods}개 맡기`,
    same: '다른 점은 막대 수뿐이에요. 값에는 부가세와 배송비가 들어 있어요.',
  },
  en: {
    login: 'Log in',
    title: 'How many rods\na month?',
    lead: `One rod carries 2.5 kg of thin wheat noodles, ${BOWLS_PER_ROD} bowls. We dry them for two nights and send them with your name tag on.`,
    cycle: 'Billing cycle',
    monthly: 'Monthly',
    annual: 'Yearly',
    off: '10% off',
    unit: 'rods',
    per: ' / mo',
    fits: { 4: '100 bowls · noodles now and then', 12: '300 bowls · about ten bowls a day', 40: '1,000 bowls · noodles are the menu' },
    yearly: (total: string) => `${total} a year`,
    pick: (rods: number) => `Get ${rods} rods`,
    same: 'The number of rods is the only difference. VAT and delivery are included.',
  },
})

export const PlansScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const { billing, setBilling, choose, go } = useMill()
  return (
    <div className="kit-screen skd-mill skd-plans">
      <header className="kit-gate-head skd-plans-head">
        <MillLogo />
        <button type="button" className="kit-gate-link" onClick={() => go('login')}>
          {t.login}
        </button>
      </header>
      <div className="skd-plans-top">
        <h1 tabIndex={-1}>{t.title}</h1>
        <p>{t.lead}</p>
        <div className="skd-plans-cycle">
          <div className="kit-land-billing" role="group" aria-label={t.cycle}>
            {(['monthly', 'annual'] as const).map((cycle) => (
              <button key={cycle} type="button" className="kit-land-billing-btn" aria-pressed={billing === cycle} onClick={() => setBilling(cycle)}>
                {t[cycle]}
                {cycle === 'annual' && ` ${t.off}`}
              </button>
            ))}
          </div>
        </div>
      </div>
      <ul className="kit-tiers">
        {PLANS.map((plan) => {
          const art = rodsArt(plan.rods)
          return (
            <TierRow
              key={plan.rods}
              pick={plan.rods === 12}
              amount={plan.rods}
              unit={t.unit}
              note={t.fits[plan.rods]}
              art={<img {...art} style={{ inlineSize: `calc(${art.width} / 2093 * 100%)` }} alt="" />}
              price={money({ amount: plan[billing], lang })}
              priceUnit={t.per}
              priceNote={billing === 'annual' ? t.yearly(money({ amount: plan.annual * 12, lang })) : undefined}
              action={
                <button type="button" className={plan.rods === 12 ? 'kit-button' : 'kit-button kit-button-outline'} onClick={() => choose(plan.rods)}>
                  {t.pick(plan.rods)}
                </button>
              }
            />
          )
        })}
      </ul>
      <p className="skd-plans-same">{t.same}</p>
    </div>
  )
}
