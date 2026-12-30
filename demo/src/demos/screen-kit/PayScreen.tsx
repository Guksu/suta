import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Field, FieldGroup, FieldPair } from '@skills/screen-kit/assets/ScreenKit'
import { DigitsField, PayFrame, PayPicks, cardDigits, checkFields, expiryState, formatCard, formatExpiry, nextPayDate, payTotals } from '@skills/screen-kit/assets/ScreenKitGate'
import { defineCopy, useDemoLang } from '../../demoLang'
import { TAG } from '../../shared/millPhotos'
import { BOWLS_PER_ROD, MillLogo, TODAY, TagText, day, money, useMill } from './millShop'
import './mill-demo.css'

const COPY = defineCopy({
  ko: {
    shop: '성수 국수집',
    back: '요금제',
    title: '결제',
    what: (rods: number, year: boolean) => `막대 ${rods}개 · ${year ? '1년' : '한 달'}`,
    fold: (rods: number, year: boolean, total: string) => `막대 ${rods}개 · ${year ? '1년' : '한 달'} ${total}`,
    open: '내역 보기',
    close: '접기',
    lines: { price: (one: string, months: number) => (months === 1 ? '한 달 값' : `${one} × ${months}달`), off: '연간 할인 10%', sum: '결제 금액', vat: '부가세 포함', bowls: '달마다 받는 양', next: '다음 결제일' },
    bowls: (count: number, kilos: number) => `소면 ${kilos}kg · ${count.toLocaleString('ko-KR')}그릇`,
    cycle: '결제 주기',
    monthly: '매달',
    annual: '매년',
    saves: (amount: string) => `1년에 ${amount} 덜 내요`,
    card: '카드',
    fields: { number: '카드 번호', expiry: '유효기간', pin: '비밀번호', pinHint: '앞 두 자리', month: '월 / 년', biz: '사업자등록번호', mail: '영수증 이메일' },
    bill: '청구 정보',
    errors: { number: '카드 번호를 끝까지 적어 주세요.', expiry: '월과 년을 적어 주세요.', past: '기간이 지난 카드예요.', pin: '두 자리를 적어 주세요.', biz: '숫자 열 자리를 적어 주세요.', mail: '이메일 주소를 확인해 주세요.', agree: '자동 결제에 동의해 주세요.' },
    agree: (date: string, amount: string) => `${date}부터 ${amount}이 자동으로 결제되는 데 동의해요`,
    submit: (amount: string) => `${amount} 결제하기`,
    busy: '결제하고 있어요',
    cancel: '해지는 다음 결제일 전날까지 할 수 있어요.',
    done: '결제했어요',
    doneBody: (shop: string, rods: number) => `막대 ${rods}개에 ${shop} 이름표를 걸게요. 오늘 반죽해 두 밤 말리면 1월 1일에 보내요.`,
    doneNext: '받을 주소 적기',
  },
  en: {
    shop: 'Seongsu Noodles',
    back: 'Plans',
    title: 'Payment',
    what: (rods: number, year: boolean) => `${rods} rods · ${year ? '1 year' : '1 month'}`,
    fold: (rods: number, _year: boolean, total: string) => `${rods} rods · ${total}`,
    open: 'Details',
    close: 'Close',
    lines: { price: (one: string, months: number) => (months === 1 ? 'One month' : `${one} × ${months} months`), off: 'Yearly discount 10%', sum: 'Total', vat: 'VAT included', bowls: 'Each month', next: 'Next payment' },
    bowls: (count: number, kilos: number) => `${kilos} kg · ${count.toLocaleString('en-US')} bowls`,
    cycle: 'Billing cycle',
    monthly: 'Monthly',
    annual: 'Yearly',
    saves: (amount: string) => `You save ${amount} a year`,
    card: 'Card',
    fields: { number: 'Card number', expiry: 'Expiry', pin: 'PIN', pinHint: '2 digits', month: 'MM / YY', biz: 'Business number', mail: 'Receipt email' },
    bill: 'Billing details',
    errors: { number: 'Enter the full card number.', expiry: 'Enter month and year.', past: 'This card has expired.', pin: 'Enter two digits.', biz: 'Enter all ten digits.', mail: 'Check the email address.', agree: 'Agree to automatic payment.' },
    agree: (date: string, amount: string) => `I agree to an automatic payment of ${amount} from ${date}`,
    submit: (amount: string) => `Pay ${amount}`,
    busy: 'Paying',
    cancel: 'You can cancel until the day before the next payment.',
    done: 'Payment complete',
    doneBody: (shop: string, rods: number) => `We’ll hang the ${shop} tag on ${rods} rods. Mixed today, dried for two nights, sent on January 1.`,
    doneNext: 'Add delivery address',
  },
})

const digits = ({ value, most }: { value: string; most: number }) => value.replace(/\D/g, '').slice(0, most)
const bizNumber = (value: string) => digits({ value, most: 10 }).replace(/^(\d{3})(\d{1,2})(\d*)$/, (_, a, b, c) => (c ? `${a}-${b}-${c}` : `${a}-${b}`))

const EMPTY = { number: '', expiry: '', pin: '', biz: '', mail: '' }

const PayPage = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const live = useMill()
  const { shop, setBilling, go } = live
  // 누른 뒤에는 그때의 값이다 — 요금제 화면을 만져도 영수증이 바뀌지 않는다
  const [paid, setPaid] = useState<Pick<typeof live, 'plan' | 'billing' | 'pay'> | null>(null)
  const { plan, billing, pay } = paid ?? live
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<Partial<typeof EMPTY>>({})
  const [agreed, setAgreed] = useState(false)
  const [agreeError, setAgreeError] = useState(false)
  const [state, setState] = useState<'form' | 'busy' | 'done'>('form')
  const form = useRef<HTMLFormElement>(null)
  const done = useRef<HTMLHeadingElement>(null)
  const busy = state === 'busy'
  const name = shop.trim() || t.shop
  const year = billing === 'annual'
  const cash = (amount: number) => money({ amount, lang })
  const total = cash(pay.total)
  const next = day({ date: nextPayDate({ from: TODAY, months: pay.months }), lang })
  const yearly = payTotals({ ...plan, billing: 'annual' })
  const set = (field: keyof typeof EMPTY) => (value: string) => {
    setValues((now) => ({ ...now, [field]: value }))
    setErrors((now) => ({ ...now, [field]: undefined }))
  }

  useEffect(
    function finishPaying() {
      if (state === 'done') done.current?.focus({ preventScroll: true })
      if (state !== 'busy') return
      const timer = setTimeout(() => setState('done'), 900) // 데모라 아무것도 보내지 않고 기다리는 모습만 보인다
      return () => clearTimeout(timer)
    },
    [state],
  )

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (state !== 'form') return
    const result = checkFields({
      values,
      rules: {
        number: (value) => (cardDigits(value).length >= 15 ? null : t.errors.number),
        expiry: (value) => ({ ok: null, past: t.errors.past, incomplete: t.errors.expiry })[expiryState({ value, now: TODAY })],
        pin: (value) => (value.length === 2 ? null : t.errors.pin),
        biz: (value) => (digits({ value, most: 10 }).length === 10 ? null : t.errors.biz),
        mail: (value) => (/^\S+@\S+\.\S+$/.test(value.trim()) ? null : t.errors.mail),
      },
    })
    setErrors(result.errors)
    setAgreeError(!agreed)
    if (result.first) form.current?.querySelector<HTMLInputElement>(`[name="${result.first}"]`)?.focus()
    else if (!agreed) form.current?.querySelector<HTMLInputElement>('[name="auto"]')?.focus()
    else {
      setPaid({ plan, billing, pay })
      setState('busy')
    }
  }

  return (
    <div className="kit-screen skd-mill">
      <PayFrame
        logo={<MillLogo />}
        back={
          <button type="button" className="kit-gate-link" onClick={() => go('plans')}>
            {t.back}
          </button>
        }
        what={t.what(plan.rods, year)}
        amount={total}
        fold={{ line: t.fold(plan.rods, year, total), open: t.open, close: t.close }}
        lines={[
          { label: t.lines.price(cash(plan.monthly), pay.months), value: cash(pay.base) },
          ...(pay.discount ? [{ label: t.lines.off, value: `−${cash(pay.discount)}` }] : []),
          { label: `${t.lines.sum} (${t.lines.vat})`, value: total, sum: true },
          { label: t.lines.bowls, value: t.bowls(plan.rods * BOWLS_PER_ROD, plan.rods * 2.5) },
          { label: t.lines.next, value: next },
        ]}
        art={
          <svg className="skd-mill-art" viewBox={`0 0 ${TAG.width} ${TAG.height}`} preserveAspectRatio="xMinYMin slice">
            <image href={TAG.src} width={TAG.width} height={TAG.height} />
            <TagText name={name} sample="" />
          </svg>
        }
      >
        {state === 'done' ? (
          <div className="kit-pay-form">
            <h1 className="kit-pay-done" ref={done} tabIndex={-1}>
              {t.done}
            </h1>
            <p className="skd-mill-done">{t.doneBody(name, plan.rods)}</p>
            <button type="button" className="kit-button">
              {t.doneNext}
            </button>
          </div>
        ) : (
          <form className="kit-pay-form" ref={form} noValidate onSubmit={submit}>
            <h1 className="kit-sr" tabIndex={-1}>
              {t.title}
            </h1>
            <section className="kit-pay-part" aria-labelledby="mill-cycle">
              <h2 className="kit-pay-title" id="mill-cycle">
                {t.cycle}
              </h2>
              <PayPicks
                name="mill-billing"
                labelledBy="mill-cycle"
                value={billing}
                onChange={(value) => state === 'form' && setBilling(value === 'annual' ? 'annual' : 'monthly')}
                options={[
                  { value: 'monthly', label: t.monthly, price: cash(plan.monthly) },
                  { value: 'annual', label: t.annual, price: cash(yearly.total), note: t.saves(cash(yearly.discount)) },
                ]}
              />
            </section>
            <section className="kit-pay-part" aria-labelledby="mill-card">
              <h2 className="kit-pay-title" id="mill-card">
                {t.card}
              </h2>
              <FieldGroup labelledBy="mill-card">
                <DigitsField label={t.fields.number} name="number" readOnly={busy} format={formatCard} autoComplete="off" placeholder="0000 0000 0000 0000" value={values.number} error={errors.number} onChange={set('number')} />
                <FieldPair>
                  <DigitsField label={t.fields.expiry} name="expiry" readOnly={busy} format={formatExpiry} autoComplete="off" placeholder={t.fields.month} value={values.expiry} error={errors.expiry} onChange={set('expiry')} />
                  <Field label={t.fields.pin} name="pin" type="password" readOnly={busy} inputMode="numeric" autoComplete="off" placeholder={t.fields.pinHint} value={values.pin} error={errors.pin} onChange={(event) => set('pin')(digits({ value: event.target.value, most: 2 }))} />
                </FieldPair>
              </FieldGroup>
            </section>
            <section className="kit-pay-part" aria-labelledby="mill-bill">
              <h2 className="kit-pay-title" id="mill-bill">
                {t.bill}
              </h2>
              <FieldGroup labelledBy="mill-bill">
                <DigitsField label={t.fields.biz} name="biz" readOnly={busy} format={bizNumber} autoComplete="off" placeholder="000-00-00000" value={values.biz} error={errors.biz} onChange={set('biz')} />
                <Field label={t.fields.mail} name="mail" readOnly={busy} type="email" inputMode="email" autoComplete="off" value={values.mail} error={errors.mail} onChange={(event) => set('mail')(event.target.value)} />
              </FieldGroup>
              <label className="kit-check skd-mill-auto">
                <input
                  className="kit-check-input"
                  type="checkbox"
                  name="auto"
                  checked={agreed}
                  aria-invalid={agreeError || undefined}
                  aria-describedby={agreeError ? 'mill-auto-error' : undefined}
                  onChange={() => {
                    if (busy) return
                    setAgreed(!agreed)
                    setAgreeError(false)
                  }}
                />
                <span className="kit-check-box" aria-hidden="true" />
                <span className="kit-check-name">{t.agree(next, total)}</span>
              </label>
              {agreeError && (
                <p id="mill-auto-error" className="kit-pay-error" role="alert">
                  {t.errors.agree}
                </p>
              )}
              <p className="skd-mill-cancel">{t.cancel}</p>
            </section>
            <div className="kit-pay-submit">
              <button type="submit" className="kit-button" aria-disabled={state === 'busy' || undefined}>
                {state === 'busy' ? t.busy : t.submit(total)}
              </button>
            </div>
          </form>
        )}
      </PayFrame>
    </div>
  )
}

/** 요금제를 새로 고르면 폼이 처음 모습으로 돌아간다 */
export const PayScreen = () => <PayPage key={useMill().round} />
