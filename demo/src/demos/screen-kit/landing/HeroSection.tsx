import { useEffect, useRef, useState } from 'react'
import { LandingHeroJoin, type LandingJoinRow } from '@skills/screen-kit/assets/ScreenKitLandingHeroes'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../../demoLang'
import { price as money } from '../siteData'
import { Ditto, Hand, Parts, Stamp } from './ink'
import { num } from './Papers'
import { ITEMS, NOW, SLIPS, UNITS, VENDORS, monthOf, type SlipLine } from './slips'

/* 첫 화면 — 큰 것은 제목 한 줄과, 같은 높이에서 맞물리는 종이의 줄과 폰의 줄이다.
 * 종이의 한 줄이 폰의 한 줄이 된다는 것이 이 서비스의 전부라, 줄을 누르면 양쪽이 함께 켜지고 폰 머리의 단가가 바뀐다 */

const COPY = defineCopy({
  ko: {
    title: '찍으면 적혀요',
    titlePhone: '찍으면\n적혀요',
    lead: ['거래처가 준 종이 명세서를 휴대폰으로 찍으면 ', '품목·수량·단가가', ' 장부에 한 줄씩 적혀요.'],
    start: '30일 무료로 시작하기',
    after: ['그다음부터', '한 달 19,000원'],
    phone: '명세서를 찍은 뒤의 앱 화면',
    done: '장부에 적었어요',
    date: '12월 26일 토요일',
    month: (amount: string) => `이번 달 성호청과 ${amount}`,
    last: (amount: string) => `지난 명세서 ${amount}`,
    count: `품목 ${NOW.lines.length}개`,
    amount: '금액',
    moved: ({ up, amount }: { up: boolean; amount: string }) => `${amount} ${up ? '올랐어요' : '내렸어요'}`,
    head: (one: string) => `${one}에`,
    same: (name: string) => [`${name} 단가는`, '지난번과 같아요'],
    before: ({ prev, now }: { prev: string; now: string }) => [`지난번 ${prev},`, `이번 ${now}`],
    each: (now: string) => `한 번에 ${now}`,
    slip: { title: '거래명세표', no: '412', date: [['2026', '년'], ['12', '월'], ['26', '일']], to: '성수 국수집', dear: '귀하', from: '공급자', owner: '대표 정성호', cols: ['월일', '품목', '규격', '수량', '단가', '금액'] },
  },
  en: {
    title: 'Snap. Logged.',
    titlePhone: 'Snap.\nLogged.',
    lead: ['Take a photo of a supplier’s paper delivery note. Items, quantities and prices land in your books, ', 'line by line.', ''],
    start: 'Start free for 30 days',
    after: ['Then ₩19,000', 'a month'],
    phone: 'The app right after a note is photographed',
    done: 'Added to your books',
    date: 'Saturday, December 26',
    month: (amount: string) => `Sungho this month ${amount}`,
    last: (amount: string) => `Last note ${amount}`,
    count: `${NOW.lines.length} items`,
    amount: 'Amount',
    moved: ({ up, amount }: { up: boolean; amount: string }) => `${up ? 'went up' : 'came down'} ${amount}`,
    head: (one: string) => one,
    same: (name: string) => [`${name} costs`, 'the same as last time'],
    before: ({ prev, now }: { prev: string; now: string }) => [`Last time ${prev},`, `now ${now}`],
    each: (now: string) => `${now} each`,
    slip: { title: 'DELIVERY NOTE', no: '412', date: [['Dec 26, 2026', '']], to: 'Seongsu Noodle House', dear: '', from: 'FROM', owner: 'Sungho Jung', cols: ['Date', 'Item', 'Unit', 'Qty', 'Price', 'Amount'] },
  },
})

/** 같은 거래처가 바로 앞에 준 명세서 */
const LAST = SLIPS.filter(({ vendor }) => vendor === NOW.vendor).slice(-2)[0]

const SlipHead = () => {
  const lang = useDemoLang()
  const t = COPY[lang].slip
  const { name, seal, place } = VENDORS[NOW.vendor]
  return (
    <div className="skd-note-head">
      <div className="skd-note-top">
        <span>No.</span>
        <span className="skd-note-no"><Hand salt="no">{t.no}</Hand></span>
        <span className="skd-form">{t.title}</span>
      </div>
      <div className="skd-note-info">
        <div className="skd-note-to">
          <span>
            {t.date.map(([value, unit], index) => (
              <span key={index}><Hand salt={index}>{value}</Hand>{unit && <b>{unit}</b>} </span>
            ))}
          </span>
          <span><Hand>{t.to}</Hand>{t.dear && <b>{t.dear}</b>}</span>
        </div>
        <div className="skd-note-from">
          <span className="skd-note-side">{t.from}</span>
          <Stamp name={name[lang]} seal={seal?.[lang] ?? ''}>
            {place?.[lang]}
            <br />
            {t.owner}
          </Stamp>
        </div>
      </div>
      <div className="skd-note-r is-head">{t.cols.map((col) => <span key={col}>{col}</span>)}</div>
    </div>
  )
}

const SlipRow = ({ line, index }: { line: SlipLine; index: number }) => {
  const lang = useDemoLang()
  const { name, unit } = ITEMS[line.item]
  return (
    <span className="skd-note-r">
      <span>{index === 0 ? <Hand>12/26</Hand> : <Ditto salt={index} />}</span>
      <span><Hand drift={5}>{name[lang]}</Hand></span>
      <span><Hand drift={6} salt={index}>{UNITS[unit].pen[lang]}</Hand></span>
      <span className="is-num"><Hand salt={index}>{String(line.qty)}</Hand></span>
      <span className="is-num"><Hand salt={index}>{num(line.price)}</Hand></span>
      <span className="is-num"><Hand salt={index}>{num(line.sum)}</Hand></span>
    </span>
  )
}

const PhoneHead = ({ line }: { line: SlipLine }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const won = (amount: number) => money({ amount, lang })
  const { name, one } = ITEMS[line.item]
  return (
    <>
      <p className="skd-app-bar" aria-hidden="true">
        <Icon name="chevron-left" size={22} />
        <span>{t.done}</span>
      </p>
      <div className="skd-app-sum">
        <p className="skd-app-name">{VENDORS[NOW.vendor].name[lang]}</p>
        <p className="skd-app-date">{t.date}</p>
        <p className="skd-app-total">{won(NOW.total)}</p>
        <p className="skd-app-month">{t.month(won(monthOf(NOW.vendor)))}</p>
        <p className="skd-app-last">{t.last(won(LAST.total))}</p>
      </div>
      <div className="skd-app-foot">
        <div className="skd-app-note" data-up={line.diff > 0 || undefined} role="status">
          {line.diff === 0 ? (
            <p><b>{t.same(name[lang])[0]}<br />{t.same(name[lang])[1]}</b></p>
          ) : (
            <p><b>{t.head(one[lang])}<br /><em>{t.moved({ up: line.diff > 0, amount: won(Math.abs(line.diff)) })}</em></b></p>
          )}
          {line.prev !== undefined && line.diff !== 0 ? (
            <p className="skd-app-was">
              <Parts of={t.before({ prev: won(line.prev), now: won(line.price) })} />
            </p>
          ) : (
            <p className="skd-app-was">{lang === 'ko' ? `${UNITS[ITEMS[line.item].unit].one}에 ${won(line.price)}` : t.each(won(line.price))}</p>
          )}
        </div>
        <p className="skd-app-cap"><span>{t.count}</span><span>{t.amount}</span></p>
      </div>
    </>
  )
}

const PhoneRow = ({ line }: { line: SlipLine }) => {
  const lang = useDemoLang()
  const { name, unit } = ITEMS[line.item]
  const won = (amount: number) => money({ amount, lang })
  const signed = line.diff > 0 ? `+${num(line.diff)}` : line.diff < 0 ? `−${num(-line.diff)}` : ''
  return (
    <span className="skd-app-row">
      <b>{name[lang]}</b>
      <span className="skd-app-amt">{won(line.sum)}</span>
      <small>
        {lang === 'ko' ? `${line.qty}${UNITS[unit].pen.ko}` : line.qty} × {won(line.price)}
        {signed && <em data-up={line.diff > 0 || undefined}> {signed}</em>}
      </small>
    </span>
  )
}

export const HeroSection = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const boxRef = useRef<HTMLDivElement>(null)
  const [reading, setReading] = useState(false)

  // 화면에 처음 들어올 때 폰의 줄이 차례로 적힌다. 줄은 처음부터 보이고, 들어온 순간에만 움직임을 켠다 — 관찰이 안 되는 곳에서 빈 폰으로 남지 않게
  useEffect(function readRowsOnce() {
    const box = boxRef.current
    if (!box || typeof IntersectionObserver === 'undefined') return undefined
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setReading(true)
        seen.disconnect()
      },
      { threshold: 0.2 },
    )
    seen.observe(box)
    return () => seen.disconnect()
  }, [])

  const rows: LandingJoinRow[] = NOW.lines.map((line, index) => ({ id: line.item, object: <SlipRow line={line} index={index} />, screen: <PhoneRow line={line} /> }))
  return (
    <div ref={boxRef} className="skd-hero" data-reading={reading || undefined}>
      <LandingHeroJoin
        id="soban-top"
        title={t.title}
        titlePhone={t.titlePhone}
        lead={<>{t.lead[0]}<span className="skd-keep">{t.lead[1]}</span>{t.lead[2]}</>}
        actions={<a className="kit-button" href="#soban-start">{t.start}</a>}
        note={<>{t.after[0]}<br />{t.after[1]}</>}
        objectHead={<SlipHead />}
        phoneHead={(row) => <PhoneHead line={NOW.lines.find(({ item }) => item === row.id)!} />}
        rows={rows}
        phoneLabel={t.phone}
        time="7:42"
      />
    </div>
  )
}
