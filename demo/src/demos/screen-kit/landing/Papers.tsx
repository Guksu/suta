import type { Lang } from '../../../i18n'
import { Hand, Stamp } from './ink'
import { ITEMS, UNITS, VENDORS, YEAR, type Slip } from './slips'

/* 거래처가 주는 종이 세 가지 — 손으로 쓴 거래명세표(작은 크기) · 도트 프린터 명세서 · 계산대 영수증.
 * 글씨는 종이에 인쇄된 것이라 낭독하지 않는다(감싸는 쪽이 aria-hidden이나 role="img"를 준다). 영어 화면에서는 종이도 영어다 */

export const num = (value: number) => value.toLocaleString('en-US')
const pad = (value: number) => String(value).padStart(2, '0')
const isoDay = ({ month, day }: Slip) => `${YEAR}-${pad(month)}-${pad(day)}`

const PAPER = {
  ko: {
    slip: '거래명세표', cols: ['품목', '규격', '수량', '단가', '금액'], date: ({ month, day }: Slip) => `${month}월 ${day}일`,
    dot: '거래명세서', from: '공급자', to: '성수 국수집 귀중', dotCols: ['품명', '수량', '단가', '금액'], sum: '합계', credit: '외상',
  },
  en: {
    slip: 'DELIVERY NOTE', cols: ['Item', 'Unit', 'Qty', 'Price', 'Amount'], date: ({ month, day }: Slip) => `${month === 11 ? 'Nov' : 'Dec'} ${day}`,
    dot: 'DELIVERY NOTE', from: 'From', to: 'To Seongsu Noodle House', dotCols: ['Item', 'Qty', 'Price', 'Amount'], sum: 'Total', credit: 'On account',
  },
} satisfies Record<Lang, unknown>

const HandSlip = ({ slip, lang }: { slip: Slip; lang: Lang }) => {
  const t = PAPER[lang]
  const vendor = VENDORS[slip.vendor]
  return (
    <div className="skd-slip is-small">
      <div className="skd-slip-cap">
        <div>
          <span className="skd-form">{t.slip}</span>
          <Hand amp={0.6} salt={slip.id}>{t.date(slip)}</Hand>
        </div>
        <Stamp name={vendor.name[lang]} seal={vendor.seal?.[lang] ?? ''}>
          {vendor.place?.[lang]}
        </Stamp>
      </div>
      <div className="skd-slip-body">
        <div className="skd-slip-r is-head">
          {t.cols.map((name) => <span key={name}>{name}</span>)}
        </div>
        {Array.from({ length: Math.max(7, slip.lines.length) }, (_, index) => {
          const line = slip.lines[index]
          const salt = `${slip.id}${index}`
          return (
            <div key={index} className="skd-slip-r">
              <span>{line && <Hand amp={0.6} salt={salt}>{ITEMS[line.item].name[lang]}</Hand>}</span>
              <span>{line && <Hand amp={0.6} salt={salt}>{UNITS[ITEMS[line.item].unit].pen[lang]}</Hand>}</span>
              <span className="is-num">{line && <Hand amp={0.6} salt={salt}>{String(line.qty)}</Hand>}</span>
              <span className="is-num">{line && <Hand amp={0.6} salt={salt}>{num(line.price)}</Hand>}</span>
              <span className="is-num">{line && <Hand amp={0.6} salt={salt}>{num(line.sum)}</Hand>}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const DotSheet = ({ slip, lang }: { slip: Slip; lang: Lang }) => {
  const t = PAPER[lang]
  const origin = slip.vendor === 'daewon' && lang === 'ko' ? '국내산 ' : ''
  return (
    <div className="skd-dot">
      <p className="skd-dot-title">{t.dot}</p>
      <p>{isoDay(slip)}</p>
      <p>{t.from} {VENDORS[slip.vendor].name[lang]}</p>
      <p>{t.to}</p>
      <hr />
      <div className="skd-dot-r">{t.dotCols.map((name) => <span key={name}>{name}</span>)}</div>
      <hr />
      {slip.lines.map(({ item, qty, price, sum }) => (
        <div key={item} className="skd-dot-r">
          <span>{origin}{ITEMS[item].name[lang]}{ITEMS[item].size && ` ${ITEMS[item].size}`}</span>
          <span>{ITEMS[item].unit === 'kg' ? `${qty}.0` : qty}</span>
          <span>{num(price)}</span>
          <span>{num(sum)}</span>
        </div>
      ))}
      <hr />
      <div className="skd-dot-r is-sum"><span>{t.sum}</span><span>{num(slip.total)}</span></div>
    </div>
  )
}

/** hit은 지금 읽고 있는 품목의 자리 — 찍기 버튼을 누르면 차례로 켜진다 */
const Receipt = ({ slip, lang, hit }: { slip: Slip; lang: Lang; hit?: number }) => {
  const t = PAPER[lang]
  return (
    <div className="skd-rcpt">
      <p className="skd-rcpt-title">{VENDORS[slip.vendor].name[lang]}</p>
      <p className="skd-rcpt-date">{isoDay(slip)} {slip.time}</p>
      <hr />
      {slip.lines.map(({ item, qty, price, sum }, index) => (
        <div key={item} className="skd-rcpt-item" data-hit={hit === index || undefined}>
          <p>{ITEMS[item].name[lang]} {ITEMS[item].size}</p>
          <p className="skd-rcpt-r"><span>{num(price)} × {qty}</span><span>{num(sum)}</span></p>
        </div>
      ))}
      <hr />
      <p className="skd-rcpt-r is-sum"><span>{t.sum}</span><span>{num(slip.total)}</span></p>
      <p className="skd-rcpt-r is-sum"><span>{t.credit}</span><span>{num(slip.total)}</span></p>
    </div>
  )
}

export const Paper = ({ slip, lang, hit }: { slip: Slip; lang: Lang; hit?: number }) => {
  const { paper } = VENDORS[slip.vendor]
  if (paper === 'hand') return <HandSlip slip={slip} lang={lang} />
  if (paper === 'dot') return <DotSheet slip={slip} lang={lang} />
  return <Receipt slip={slip} lang={lang} hit={hit} />
}
