import { useId, useState } from 'react'
import { LandingSay } from '@skills/screen-kit/assets/ScreenKitLandingSections'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../../demoLang'
import { price as money, SHOP } from '../siteData'
import { num, Paper } from './Papers'
import { findIn, ITEMS, SLIPS, STAFF, UNITS, upIn, VENDORS, type Slip, type SlipLine, type VendorId } from './slips'

/* 장부 — 찍은 명세서가 쌓인 웹 화면. 그림이 아니라 눌리는 화면이다: 거래처를 고르고, 품목을 찾고, 줄을 누르면 원본 종이가 나온다.
 * 폰에서는 옆 칸이 고른 줄 바로 아래로 들어간다 */

const COPY = defineCopy({
  ko: {
    title: `12월에 찍은 명세서 ${SLIPS.length}장이 날짜대로 쌓였어요.`,
    lead: '카운터에서는 웹으로 봐요. 거래처를 누르면 이번 달에 얼마를 보내야 하는지 나오고, 원본 종이도 옆에 그대로 남아요.',
    side: ['장부', '품목 단가', '거래처', '직원'],
    month: '2026년 12월',
    find: '품목이나 거래처 찾기',
    upload: '명세서 올리기',
    vendors: '거래처',
    all: '전체',
    sheets: (count: number) => `${count}장`,
    days: ['일', '월', '화', '수', '목', '금', '토'],
    more: (first: string, count: number) => `${first} 외 ${count}`,
    showAll: ({ name, count }: { name: string; count: number }) => `${name} 명세서 ${count}장 모두 보기`,
    found: (word: string) => `‘${word}’ 찾은`,
    whole: '12월',
    none: (word: string) => `12월 명세서에서 ‘${word}’ 줄을 찾지 못했어요.`,
    paper: (name: string) => `${name} 원본 명세서`,
    by: ({ day, time, name }: { day: number; time: string; name: string }) => `12월 ${day}일 오전 ${time}, ${name} 씨가 찍었어요`,
    total: '합계',
  },
  en: {
    title: `${SLIPS.length} notes from December, stacked by date.`,
    lead: 'At the counter, open it on the web. Pick a supplier to see what you owe this month. The original paper stays right beside it.',
    side: ['Books', 'Item prices', 'Suppliers', 'Staff'],
    month: 'December 2026',
    find: 'Find an item or supplier',
    upload: 'Add a note',
    vendors: 'Suppliers',
    all: 'All',
    sheets: (count: number) => `${count} notes`,
    days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    more: (first: string, count: number) => `${first} +${count}`,
    showAll: ({ name, count }: { name: string; count: number }) => `Show all ${count} notes, ${name}`,
    found: (word: string) => `“${word}”`,
    whole: 'December',
    none: (word: string) => `No line matches “${word}” in December.`,
    paper: (name: string) => `Original note from ${name}`,
    by: ({ day, time, name }: { day: number; time: string; name: string }) => `Taken by ${name}, Dec ${day}, ${time} am`,
    total: 'Total',
  },
})

/** 처음 보이는 줄 수 — 웹은 옆 칸의 높이만큼, 폰은 여섯 */
const WIDE_ROWS = 11
const PHONE_ROWS = 6

const Detail = ({ slip }: { slip: Slip }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const name = VENDORS[slip.vendor].name[lang]
  const won = (amount: number) => money({ amount, lang })
  return (
    <div className="skd-det">
      <div className="skd-det-paper" role="img" aria-label={t.paper(name)}><Paper slip={slip} lang={lang} /></div>
      <div className="skd-det-data">
        <p className="skd-det-name">{name}</p>
        <p className="skd-det-by">{t.by({ day: slip.day, time: slip.time, name: STAFF[slip.by][lang] })}</p>
        <dl>
          {slip.lines.map(({ item, qty, price, sum, diff }) => (
            <div key={item}>
              <dt>{ITEMS[item].name[lang]}</dt>
              <dd>
                <span>
                  {lang === 'ko' ? `${qty}${UNITS[ITEMS[item].unit].pen.ko}` : qty} × {won(price)}
                  {diff !== 0 && <em data-up={diff > 0 || undefined}> {diff > 0 ? '+' : '−'}{num(Math.abs(diff))}</em>}
                </span>
                <b>{num(sum)}</b>
              </dd>
            </div>
          ))}
          <div className="is-total"><dt>{t.total}</dt><dd><b>{won(slip.total)}</b></dd></div>
        </dl>
      </div>
    </div>
  )
}

const BookApp = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const findId = useId()
  const [vendor, setVendor] = useState<VendorId>()
  const [query, setQuery] = useState('')
  const [whole, setWhole] = useState(false)
  const [picked, setPicked] = useState(SLIPS[SLIPS.length - 1].id)

  const base = findIn({ slips: SLIPS, query, lang })
  const list = base.filter(({ slip }) => !vendor || slip.vendor === vendor).reverse()
  const add = (rows: typeof base) => rows.reduce((all, { total }) => all + total, 0)
  // 고른 명세서가 목록에서 빠지면 맨 위의 것을 편다
  const current = (list.find(({ slip }) => slip.id === picked) ?? list[0])?.slip
  const word = query.trim()
  const tabs = [undefined, ...(Object.keys(VENDORS) as VendorId[]).filter((id) => !word || id === vendor || base.some(({ slip }) => slip.vendor === id))]

  const say = ({ slip, lines }: { slip: Slip; lines: SlipLine[] }) => {
    if (word && lines.length < slip.lines.length) return lines.map(({ item, qty, price }) => `${ITEMS[item].name[lang]} ${lang === 'ko' ? `${qty}${UNITS[ITEMS[item].unit].pen.ko}` : qty} × ${num(price)}`).join(', ')
    const first = lines.slice(0, 2).map(({ item }) => ITEMS[item].name[lang]).join(', ')
    return lines.length > 2 ? t.more(first, lines.length - 2) : first
  }

  return (
    <div className="skd-book" data-whole={whole || undefined}>
      <div className="skd-book-side" aria-hidden="true">
        <strong>{SHOP.name[lang]}</strong>
        <ul>{t.side.map((name, index) => <li key={name} data-on={index === 0 || undefined}>{name}</li>)}</ul>
        <span>{SHOP.owner[lang]}</span>
      </div>
      <div className="skd-book-main">
        <div className="skd-book-head">
          <p className="skd-book-sum"><small>{t.month}</small> {money({ amount: add(list), lang })}</p>
          <div className="skd-book-find">
            <label className="kit-sr" htmlFor={findId}>{t.find}</label>
            <Icon name="search" size={16} />
            <input
              id={findId}
              type="search"
              value={query}
              placeholder={t.find}
              autoComplete="off"
              onChange={(event) => {
                setQuery(event.target.value)
                setWhole(false)
              }}
            />
          </div>
          <a className="skd-book-add" href="#soban-cam">{t.upload}</a>
        </div>
        <div className="skd-book-tabs" role="group" aria-label={t.vendors}>
          {tabs.map((id) => (
            <button
              key={id ?? 'all'}
              type="button"
              aria-pressed={vendor === id}
              onClick={() => {
                setVendor(id)
                setWhole(false)
              }}
            >
              {id ? VENDORS[id].name[lang] : t.all}
              <b>{id ? num(add(base.filter(({ slip }) => slip.vendor === id))) : t.sheets(base.length)}</b>
            </button>
          ))}
        </div>
        {list.length === 0 ? (
          <p className="skd-book-none" role="status">{t.none(word)}</p>
        ) : (
          <ol className="skd-book-list">
            {list.map(({ slip, lines, total }, index) => {
              const up = upIn(lines)
              const on = slip.id === current?.id
              return (
                <li key={slip.id} data-over={index >= WIDE_ROWS ? 'wide' : index >= PHONE_ROWS ? 'phone' : undefined}>
                  <button type="button" className="skd-book-row" aria-pressed={on} onClick={() => setPicked(slip.id)}>
                    <span className="is-day">12.{slip.day} {t.days[slip.weekday]}</span>
                    <b>{VENDORS[slip.vendor].name[lang]}</b>
                    <span className="is-items">{say({ slip, lines })}</span>
                    <span className="is-up">{up && `${ITEMS[up.item].name[lang]} +${num(up.diff)}`}</span>
                    <span className="is-amt">{num(total)}</span>
                  </button>
                  {on && <div className="skd-book-under"><Detail slip={slip} /></div>}
                </li>
              )
            })}
          </ol>
        )}
        {!whole && list.length > PHONE_ROWS && (
          <div className="skd-book-more" data-over={list.length > WIDE_ROWS ? 'wide' : 'phone'}>
            <button type="button" className="kit-button kit-button-outline" onClick={() => setWhole(true)}>
              {t.showAll({ name: word ? t.found(word) : vendor ? VENDORS[vendor].name[lang] : t.whole, count: list.length })}
            </button>
          </div>
        )}
      </div>
      <div className="skd-book-aside">{current && <Detail slip={current} />}</div>
    </div>
  )
}

export const BookSection = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  return (
    <section id="soban-book" className="kit-land-section skd-book-section" aria-labelledby="soban-book-title">
      <LandingSay as="h2" id="soban-book-title" title={t.title} rest={t.lead} />
      <BookApp />
    </section>
  )
}
