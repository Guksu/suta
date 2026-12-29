import { useState, type CSSProperties } from 'react'
import { defineCopy, useDemoLang } from '../../../demoLang'
import { sitePhotoAlt, sitePhotoSrc, SITE_PHOTOS, type SitePhotoId } from '../../../shared/sitePhotos'
import { price as money } from '../siteData'
import { Hand } from './ink'
import { num } from './Papers'
import { historyOf, ITEMS, PRICE_PICKS, UNITS, type PricePick } from './slips'

/* 단가 — 명세서에서 같은 품목 줄만 오려 모은다. 큰 것은 오른 값이고, 띠의 길이가 단가라 따로 그래프를 그리지 않는다.
 * 띠는 폭이 아니라 자리를 옮겨 길어진다(transform만) — 바깥이 왼쪽으로 가는 만큼 안쪽 종이는 오른쪽으로 되돌려 글씨는 제자리다 */

const COUNTS = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
const endsOpen = (word: string) => (word.charCodeAt(word.length - 1) - 0xac00) % 28 === 0

const COPY = defineCopy({
  ko: {
    head: (one: string) => `${one}${endsOpen(one) ? '가' : '이'}`,
    moved: (up: boolean): string => (up ? '올랐어요' : '내렸어요'),
    was: ({ prev, now }: { prev: string; now: string }) => `지난번에는 ${prev}, 오늘은 ${now}이에요.`,
    more: ({ qty, unit, extra }: { qty: number; unit: string; extra: string }) => ` ${COUNTS[qty]} ${unit}${endsOpen(unit) ? '를' : '을'} 받아서 ${extra}을 더 냈어요. 찍는 자리에서 바로 알려 드리니, 배달 온 분이 가시기 전에 물어볼 수 있어요.`,
    less: ' 내린 단가도 같은 줄에 적혀서, 언제 많이 들여놓을지 볼 수 있어요.',
    items: '품목',
    strip: ({ day, price }: { day: number; price: string }) => `12월 ${day}일 ${price}`,
    chart: (name: string) => `성호청과 ${name} 단가, 지난 여섯 번`,
  },
  en: {
    head: (one: string) => one,
    moved: (up: boolean): string => (up ? 'went up' : 'came down'),
    was: ({ prev, now }: { prev: string; now: string }) => `Last time it was ${prev}, today it is ${now}.`,
    more: ({ qty, extra }: { qty: number; unit: string; extra: string }) => ` You took ${qty}, so you paid ${extra} more. You hear about it as you snap the note, while the driver is still at the door.`,
    less: ' Drops go on the same line, so you can see when to stock up.',
    items: 'Item',
    strip: ({ day, price }: { day: number; price: string }) => `December ${day}, ${price}`,
    chart: (name: string) => `${name} prices from Sungho Produce, last six notes`,
  },
})

const PHOTO: Record<PricePick, SitePhotoId> = { daepa: 'land-scallion', jukini: 'land-zucchini', yangpa: 'land-onion' }

export const PriceSection = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [item, setItem] = useState<PricePick>('daepa')
  const won = (amount: number) => money({ amount, lang })

  const rows = historyOf({ item })
  const now = rows[rows.length - 1]
  const before = rows[rows.length - 2]
  const longest = Math.max(...rows.map(({ price }) => price))
  const gap = Math.abs(now.price - before.price)
  const up = now.price > before.price
  const { name, one, unit } = ITEMS[item]
  const moved = <em data-up={up || undefined}>{won(gap)}</em>

  return (
    <section className="skd-price" id="soban-price" aria-labelledby="soban-price-title">
      <div className="skd-price-text">
        <h2 id="soban-price-title" className="skd-big">
          <span>{t.head(one[lang])} </span>
          <span>{lang === 'ko' ? <>{moved} {t.moved(up)}</> : <>{t.moved(up)} {moved}</>}</span>
        </h2>
        <p className="skd-why" role="status">
          {t.was({ prev: won(before.price), now: won(now.price) })}
          {up ? t.more({ qty: now.qty, unit: UNITS[unit].pen[lang], extra: won(gap * now.qty) }) : t.less}
        </p>
        <div className="skd-items" role="group" aria-label={t.items}>
          {PRICE_PICKS.map((id) => (
            <button key={id} type="button" aria-pressed={id === item} onClick={() => setItem(id)}>{ITEMS[id].name[lang]}</button>
          ))}
        </div>
      </div>
      <div className="skd-price-photo">
        {PRICE_PICKS.map((id) => (
          <img
            key={id}
            src={sitePhotoSrc(PHOTO[id])}
            alt={id === item ? sitePhotoAlt({ id: PHOTO[id], lang }) : ''}
            width={SITE_PHOTOS[PHOTO[id]].width}
            height={SITE_PHOTOS[PHOTO[id]].height}
            data-on={id === item || undefined}
            loading="lazy"
          />
        ))}
      </div>
      <ol className="skd-strips" aria-label={t.chart(name[lang])}>
        {rows.map(({ day, qty, price, sum }, index) => (
          <li key={index} className="skd-strip" style={{ '--part': (price / longest).toFixed(4) } as CSSProperties}>
            <span className="kit-sr">{t.strip({ day, price: won(price) })}</span>
            <div className="skd-strip-paper" aria-hidden="true">
              <div className="skd-strip-clip">
                <div className="skd-strip-torn">
                  <div className="skd-strip-r">
                    <span><Hand>{`12/${day}`}</Hand></span>
                    <span><Hand salt={day} drift={5}>{name[lang]}</Hand></span>
                    <span><Hand salt={day} drift={5}>{UNITS[unit].pen[lang]}</Hand></span>
                    <span className="is-num"><Hand salt={day}>{String(qty)}</Hand></span>
                    <span className="is-num"><Hand salt={day}>{num(price)}</Hand></span>
                    <span className="is-num"><Hand salt={day}>{num(sum)}</Hand></span>
                  </div>
                </div>
              </div>
            </div>
            <span className="skd-strip-tag" aria-hidden="true">{won(price)}</span>
            {index === rows.length - 1 && (
              <svg className="skd-ring" viewBox="0 0 136 70" data-on={up || undefined} aria-hidden="true">
                <path d="M104 10C74 0 26 6 11 26c-14 20 10 38 52 39 40 1 69-13 66-34C126 13 92 4 60 9" />
              </svg>
            )}
          </li>
        ))}
        <li key={item} className="skd-gap" data-up={up || undefined} aria-hidden="true" style={{ '--from': (Math.min(now.price, before.price) / longest).toFixed(4), '--gap': (gap / longest).toFixed(4) } as CSSProperties}>
          {up ? '+' : '−'}{won(gap)}
        </li>
      </ol>
    </section>
  )
}
