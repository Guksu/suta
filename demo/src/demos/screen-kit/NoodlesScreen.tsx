import { useRef, useState } from 'react'
import { AxisCut, AxisRack, ShareStrip, GradedRow, type AxisItem } from '@skills/screen-kit/assets/ScreenKitCatalogAxis'
import { gradedRows } from '@skills/screen-kit/assets/catalogAxis'
import { salePercent } from '@skills/screen-kit/assets/catalogBuy'
import { CatalogSort } from '@skills/screen-kit/assets/ScreenKitCatalog'
import { SitePicture } from '@skills/screen-kit/assets/ScreenKitSite'
import { defineCopy, useDemoLang } from '../../demoLang'
import { dishPhoto, hungStrand, laidStrands, noodlePhoto, ROD, tastePhoto } from '../../shared/noodlePhotos'
import { BAND_STARTS, backShort, BANDS, bandWords, findNoodles, KINDS, listOf, listTitle, NOODLE_SHOP, NOODLES, sortNoodles, WIDTHS, type Noodle, type SortId } from './noodleData'
import { noodleHref, NoodleShell, useNoodleShop } from './noodleShell'
import { price } from './siteData'

/* 면 목록 — 첫 장면은 봉에 실제 굵기로 걸린 서른 가닥이다. 숫자를 누르면 그 구간만 남고, 한 가닥을 고르면 그 아래에 이름과 값이 붙는다.
 * 그 아래는 사이 없이 붙은 띠 여섯. 칸의 폭과 숫자의 획이 면의 굵기를 따르고 아래로 갈수록 높아진다. */

const COPY = defineCopy({
  ko: {
    screen: '면 목록',
    rack: '굵기로 고르기',
    band: ({ width, n }: { width: string; n: number }) => `${width}, ${n}가지`,
    between: "'~'",
    added: '1봉지 담았어요.',
    words: { add: '담기', addName: (name: string) => `${name} 담기` },
    all: '모두 보기',
    sort: '차례',
    sorts: { thin: '가는 것부터', wide: '넓은 것부터', fast: '빨리 익는 것부터', cheap: '값이 낮은 것부터' },
    minutes: (n: number) => `${n}분`,
    soldOut: (day: string) => `품절, ${day}에 들어와요`,
    isNew: '12월에 새로 만든 면',
    none: '다른 재료나 굵기로 찾아보세요. ‘밀가루’, ‘메밀’, ‘1.2mm’처럼 적으면 돼요.',
    ways: '어떻게 드실 거예요?',
    kinds: (n: number) => `${n}가지`,
    taste: { name: '맛보기 묶음', added: '담았어요.', title: ['0.9mm부터 7mm까지', '한 그릇씩'], body: '소면, 비트면, 메밀면, 시금치칼국수, 납작면을 100g씩 묶었어요. 굵기를 정하기 어려우면 다섯 끼 드셔 보고 고르세요.', cost: (amount: string) => `다섯 묶음 ${amount}`, add: '맛보기 묶음 담기' },
  },
  en: {
    screen: 'All noodles',
    rack: 'Choose by width',
    band: ({ width, n }: { width: string; n: number }) => `${width}, ${n} kinds`,
    between: "'–'",
    added: '1 bag added.',
    words: { add: 'Add', addName: (name: string) => `Add ${name}` },
    all: 'Show all',
    sort: 'Order',
    sorts: { thin: 'Thinnest first', wide: 'Widest first', fast: 'Quickest first', cheap: 'Cheapest first' },
    minutes: (n: number) => `${n} min`,
    soldOut: (day: string) => `Sold out, back ${day}`,
    isNew: 'New in December',
    none: 'Try another ingredient or width: “wheat”, “buckwheat” or “1.2mm”.',
    ways: 'How will you eat them?',
    kinds: (n: number) => `${n} kinds`,
    taste: { name: 'Tasting set', added: 'Added.', title: ['0.9mm to 7mm,', 'one bowl of each'], body: 'Thin wheat, beet, buckwheat, spinach and flat wheat, 100g of each. If you can’t decide on a width, try five dinners first.', cost: (amount: string) => `Five bundles, ${amount}`, add: 'Add the tasting set' },
  },
})

const LAID = laidStrands(BANDS.map(({ at, count }) => ({ widths: NOODLES.slice(at, at + count).map(({ width }) => width) })))

export const NoodlesScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const shop = useNoodleShop()
  const { kind, band, words } = shop.filter
  const rootRef = useRef<HTMLDivElement>(null)
  const [by, setBy] = useState<SortId>('thin')
  const [pulled, setPulled] = useState('jung')

  const won = (amount: number) => price({ amount, lang })
  const itemOf = (noodle: Noodle): AxisItem => {
    const at = NOODLES.indexOf(noodle)
    const name = noodle.name[lang]
    return {
      id: noodle.id,
      name,
      href: noodleHref(noodle.id),
      value: noodle.width,
      mark: `${noodle.width}`,
      unit: 'mm',
      fact: t.minutes(noodle.minutes),
      price: won(noodle.price),
      originalPrice: noodle.was && won(noodle.was),
      discount: noodle.was && `${salePercent({ price: noodle.price, was: noodle.was })}%`,
      soldOut: noodle.back && t.soldOut(backShort({ back: noodle.back, lang })),
      note: noodle.isNew ? t.isNew : undefined,
      photo: noodlePhoto({ id: noodle.id, view: 'full', lang, name }),
      photoEnd: noodlePhoto({ id: noodle.id, view: 'fin', lang, name }),
      art: <AxisCut {...hungStrand(at)} />,
      artLaid: <AxisCut {...LAID[at]} axis="y" />,
      onAdd: () => shop.add({ count: 1, item: { name, detail: t.added, photo: { ...noodlePhoto({ id: noodle.id, view: 'full', lang, name }), alt: '' } } }),
    }
  }

  const all = NOODLES.map(itemOf)
  const found = findNoodles({ items: listOf({ kind, band }), words })
  const whole = found.length === NOODLES.length
  const shown = sortNoodles({ items: found, by }).map((noodle) => all[NOODLES.indexOf(noodle)])
  const lines = gradedRows({ items: shown, starts: whole && by === 'thin' ? BAND_STARTS : undefined })
  const count = (id: (typeof KINDS)[number]['id']) => listOf({ kind: id }).length
  // 고르는 법을 묻는 줄은 띠의 한가운데에 선다. 이미 골랐으면 다시 묻지 않는다
  const ways = kind === 'all' && (
    <ShareStrip
      key="ways"
      title={t.ways}
      items={KINDS.map(({ id, label }) => ({ id, name: label[lang], note: t.kinds(count(id)), share: count(id), photo: dishPhoto({ kind: id, lang }), onClick: () => rootRef.current && shop.eat({ from: rootRef.current, kind: id }) }))}
    />
  )
  const half = whole && by === 'thin' ? 3 : lines.length

  return (
    <NoodleShell name={t.screen} list>
      <div ref={rootRef}>
        <AxisRack
          label={t.rack}
          items={all}
          bands={BANDS.map((each, at) => ({ ...each, label: t.band({ width: bandWords({ band: at, lang }), n: each.count }) }))}
          band={band}
          onBand={(next) => shop.narrow({ band: next })}
          shown={found.map(({ id }) => id)}
          pick={pulled}
          onPick={setPulled}
          words={t.words}
          style={{ '--kit-axis-backdrop': `url("${ROD}") 0 0 / auto 100% repeat-x`, '--kit-axis-tail': '22px', '--kit-axis-between': t.between }}
        />
        <div className="skd-noodles-now">
          <h1 data-part="title" tabIndex={-1} aria-live="polite">
            {listTitle({ kind, band, words, count: found.length, lang })}
          </h1>
          {!whole && (
            // 누르면 이 버튼이 사라진다 — 초점은 제목이 받는다
            <button
              type="button"
              onClick={() => {
                shop.clear()
                rootRef.current?.querySelector<HTMLElement>('[data-part="title"]')?.focus({ preventScroll: true })
              }}
            >
              {t.all}
            </button>
          )}
          {found.length > 1 && <CatalogSort label={t.sort} options={(Object.keys(t.sorts) as SortId[]).map((value) => ({ value, label: t.sorts[value] }))} value={by} onChange={(value) => setBy(value as SortId)} />}
        </div>
        {lines.slice(0, half).map((line, at) => (
          <GradedRow key={line.items[0].id} line={line} range={WIDTHS} eager={at === 0} words={t.words} />
        ))}
        {!lines.length && <p className="skd-noodles-none">{t.none}</p>}
        {ways}
        {lines.slice(half).map((line) => (
          <GradedRow key={line.items[0].id} line={line} range={WIDTHS} words={t.words} />
        ))}
        <section className="skd-noodles-taste" data-part="taste" tabIndex={-1} aria-label={t.taste.title.join(' ')}>
          <div>
            <h2>
              {t.taste.title[0]}
              <br />
              {t.taste.title[1]}
            </h2>
            <p>{t.taste.body}</p>
            <p className="skd-noodles-cost">{t.taste.cost(won(NOODLE_SHOP.taste))}</p>
            <button type="button" className="kit-button" onClick={() => shop.add({ count: 1, item: { name: t.taste.name, detail: t.taste.added, photo: { ...tastePhoto(lang), alt: '' } } })}>
              {t.taste.add}
            </button>
          </div>
          <SitePicture photo={tastePhoto(lang)} />
        </section>
      </div>
    </NoodleShell>
  )
}
