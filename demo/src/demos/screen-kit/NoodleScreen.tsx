import { useState } from 'react'
import { QuantityStepper } from '@skills/quantity-stepper/assets/QuantityStepper'
import { valueWeight } from '@skills/screen-kit/assets/catalogAxis'
import { cartWords, salePercent } from '@skills/screen-kit/assets/catalogBuy'
import { BuyBar, BuyPick } from '@skills/screen-kit/assets/ScreenKitCatalogBuy'
import { Wrap, WrapAll, WrapMark, WrapPay, WrapSay } from '@skills/screen-kit/assets/ScreenKitCatalogWrap'
import { SitePicture } from '@skills/screen-kit/assets/ScreenKitSite'
import { defineCopy, useDemoLang } from '../../demoLang'
import { cookPhoto, noodlePhoto, type NoodleView } from '../../shared/noodlePhotos'
import { backOf, besideOf, kindOf, NOODLE_SHOP, NOODLES, noodleOf, packsOf, whenOf, WIDTHS, type Noodle, type PackId } from './noodleData'
import { noodleHref, NoodleShell, useNoodleShop } from './noodleShell'
import { price } from './siteData'

/* 면 하나 — 고른 면발이 화면을 채우고, 종이 띠 하나가 허리를 묶는다. 굵기·이름·봉지·값·담기가 모두 그 띠에 적혀 있다.
 * 그 아래는 서른 가지가 붙어 선 벽(누르면 그 자리에서 바뀐다), 삶는 차례, 재료와 보관. */

const PANEL_ID = 'noodle-buy'
const END_ID = 'noodle-end'

const COPY = defineCopy({
  ko: {
    screen: '면 상세',
    bag: (name: string) => `${name} 한 봉지`,
    steps: { label: '굵기 바꾸기', before: '가늘게', after: '굵게' },
    fact: (minutes: number) => `${minutes}분 삶아요. 한 봉지 400g, 네 그릇`,
    pack: '얼마나',
    bowls: (n: number) => `${n}그릇`,
    when: { today: ['오후 2시까지 주문하면 ', '에 받아요.'], box: ['사흘 말려서 보내요. ', '에 받아요.'], back: ['', '에 다시 들어와요. 걸어 둔 면이 마르고 있어요.'] },
    stepper: { decrease: (label: string) => `${label} 줄이기`, remove: (label: string) => `${label} 삭제`, increase: (label: string) => `${label} 늘리기` },
    add: '장바구니에 담기',
    notify: '들어오면 문자 받기',
    notified: '문자로 알려 드릴게요',
    fee: ({ fee, free }: { fee: string; free: string }) => `배송비 ${fee}, ${free}부터 무료`,
    noFee: '배송비 무료',
    all: '굵기를 바꿔 보세요',
    water: '물 1L에 소금을 조금 넣고 끓여요',
    plain: '물 1L를 끓여요. 소금은 넣지 않아요',
    soak: ({ much, say }: { much: string; say: string }) => `${say.replace(' 불려요', '')} ${much} 불려요`,
    minutes: ({ n, once }: { n: number; once: boolean }) => (once ? `${n}분 삶으면서 한 번만 뒤집어요` : `${n}분 삶아요`),
    last: { clear: '찬물에 한 번 헹궈 뜨거운 국물에 담아요', thick: '헹구지 말고 국물에 넣어 1분 더 끓여요', mixed: '찬물에 세 번 비벼 헹구고 물기를 꼭 짜요', cold: '얼음물에 세 번 헹구고 물기를 빼요', fry: '덜 익었을 때 건져 센 불에 1분 볶아요' },
    care: '재료와 보관',
    made: '재료',
    keep: { label: '보관', say: '뜯지 않으면 만든 날부터 2년까지 괜찮아요. 뜯은 뒤에는 띠로 다시 묶어 마른 곳에 세워 두세요.' },
    ship: { label: '배송', say: ({ fee, free }: { fee: string; free: string }) => `${fee}이고 ${free}부터 무료예요. 열 봉지부터는 주문을 받고 사흘 말려서 보내요.` },
    returns: { label: '반품', say: '받은 날부터 7일 안에 돌려보낼 수 있어요. 뜯은 봉지는 돌려받지 않지만, 부러져 왔으면 사진을 보내 주세요. 새로 보내 드려요.' },
    size: { label: '폭·두께', say: ({ width, deep }: Noodle) => `${width} × ${deep}mm` },
    added: ({ pack, count }: { pack: string; count: number }) => `${pack} ${count > 1 ? `${count}개 ` : ''}담았어요.`,
    region: '면 담기',
    out: '품절',
  },
  en: {
    screen: 'One noodle',
    bag: (name: string) => `${name}, one bag`,
    steps: { label: 'Change the width', before: 'Thinner', after: 'Wider' },
    fact: (minutes: number) => `Cooks in ${minutes} min. A 400g bag makes four bowls`,
    pack: 'How much',
    bowls: (n: number) => `${n} bowls`,
    when: { today: ['Order by 2 pm and it arrives ', '.'], box: ['Dried to order for three days. Arrives ', '.'], back: ['Back ', '. The next batch is hanging to dry.'] },
    stepper: { decrease: (label: string) => `Decrease ${label}`, remove: (label: string) => `Remove ${label}`, increase: (label: string) => `Increase ${label}` },
    add: 'Add to cart',
    notify: 'Text me when it is back',
    notified: 'We will text you',
    fee: ({ fee, free }: { fee: string; free: string }) => `Shipping ${fee}, free from ${free}`,
    noFee: 'Free shipping',
    all: 'Try another width',
    water: 'Bring a liter of lightly salted water to a boil',
    plain: 'Bring a liter of water to a boil. No salt',
    soak: ({ much, say }: { much: string; say: string }) => `${say} for ${much.replace('min', 'minutes')}`,
    minutes: ({ n, once }: { n: number; once: boolean }) => (once ? `Cook for ${n} minutes, turning once` : `Cook for ${n} ${n === 1 ? 'minute' : 'minutes'}`),
    last: { clear: 'Rinse once in cold water, then into hot broth', thick: 'Skip the rinse and simmer in the broth for 1 more minute', mixed: 'Rub clean in cold water three times and squeeze dry', cold: 'Rinse three times in ice water and drain', fry: 'Lift out early and fry over high heat for 1 minute' },
    care: 'Ingredients and storage',
    made: 'Made of',
    keep: { label: 'Storing', say: 'Unopened, it keeps for two years from the day it was made. Once opened, wrap the band around it again and stand it somewhere dry.' },
    ship: { label: 'Shipping', say: ({ fee, free }: { fee: string; free: string }) => `${fee}, free from ${free}. Ten bags are dried to order, which takes three days.` },
    returns: { label: 'Returns', say: 'Send it back within 7 days of delivery. We can’t take opened bags, but if the noodles arrive broken, send us a photo and we’ll ship new ones.' },
    size: { label: 'Cut end', say: ({ width, deep }: Noodle) => `${width}mm wide, ${deep}mm deep` },
    added: ({ pack, count }: { pack: string; count: number }) => `${pack}${count > 1 ? ` × ${count}` : ''} added.`,
    region: 'Add to cart',
    out: 'Sold out',
  },
})

export const NoodleScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const shop = useNoodleShop()
  // 굵기를 옮기면 봉지와 수량은 처음부터다. key로 화면을 새로 열지 않는다 — 누른 화살표에 초점이 남아야 이어서 누른다
  const [choice, setChoice] = useState<{ id: string; pack: PackId; count: number; notified: boolean }>({ id: shop.picked, pack: 'one', count: 1, notified: false })
  const { pack: packId, count, notified } = choice.id === shop.picked ? choice : { pack: 'one' as PackId, count: 1, notified: false }
  const choose = (next: Partial<typeof choice>) => setChoice({ id: shop.picked, pack: packId, count, notified, ...next })

  const noodle = noodleOf(shop.picked)
  const name = noodle.name[lang]
  const packs = packsOf(noodle)
  const pack = packs.find((each) => each.id === packId) ?? packs[0]
  const won = (amount: number) => price({ amount, lang })
  const total = pack.price * count
  const was = packId === 'one' && noodle.was ? noodle.was * count : undefined
  const photo = ({ view, of = noodle }: { view: NoodleView; of?: Noodle }) => noodlePhoto({ id: of.id, view, lang, name: of.name[lang] })
  const { before, after } = besideOf(noodle.id)
  const step = ({ to, label }: { to?: Noodle; label: string }) => to && { label, href: noodleHref(to.id), name: `${to.name[lang]} ${to.width}` }
  const [lead, tail] = noodle.back ? t.when.back : packId === 'box' ? t.when.box : t.when.today
  const fees = { fee: won(NOODLE_SHOP.shipping), free: won(NOODLE_SHOP.freeFrom) }
  const submitLabel = noodle.back ? (notified ? t.notified : t.notify) : t.add

  const submit = () => {
    if (noodle.back) choose({ notified: true })
    else shop.add({ count, item: { name, detail: t.added({ pack: pack.label[lang], count }), photo: { ...photo({ view: 'full' }), alt: '' } } })
  }

  const steps = [
    noodle.soak && t.soak({ much: noodle.soak.much[lang], say: noodle.soak.say[lang] }),
    noodle.boil === 'plain' ? t.plain : t.water,
    t.minutes({ n: noodle.minutes, once: noodle.id === 'memil' }),
    t.last[noodle.kind],
  ].filter(Boolean)
  const facts = [
    { label: t.size.label, say: t.size.say(noodle) },
    { label: t.made, say: noodle.made[lang] },
    t.keep,
    { label: t.ship.label, say: t.ship.say(fees) },
    t.returns,
  ]

  return (
    <NoodleShell
      name={t.screen}
      endId={END_ID}
      bar={<BuyBar panelId={PANEL_ID} endId={END_ID} name={name} sub={noodle.back ? t.out : `${pack.label[lang]}${count > 1 ? ` × ${count}` : ''}, ${won(total)}`} submitLabel={noodle.back ? submitLabel : cartWords({ picked: pack.label[lang], price: pack.price, count, lang })} disabled={notified} regionLabel={t.region} />}
    >
      <Wrap id={PANEL_ID} photo={photo({ view: 'full' })} end={photo({ view: 'fin' })} label={t.bag(name)} onSubmit={submit}>
        <WrapMark value={noodle.width} range={WIDTHS} mark={`${noodle.width}`} unit="mm" label={t.steps.label} before={step({ to: before, label: t.steps.before })} after={step({ to: after, label: t.steps.after })} />
        <WrapSay name={name} say={noodle.say[lang]} fact={t.fact(noodle.minutes)} />
        <BuyPick label={t.pack} look="rows" options={packs.map((each) => ({ value: each.id, label: each.label[lang], fact: t.bowls(each.bowls), price: won(each.price), disabled: Boolean(noodle.back) }))} value={packId} onChange={(value) => choose({ pack: value as PackId })} />
        <WrapPay
          price={won(total)}
          originalPrice={was && won(was)}
          discount={was && `${salePercent({ price: noodle.price, was: noodle.was })}%`}
          when={
            <>
              {lead}
              <b>{noodle.back ? backOf({ back: noodle.back, lang }) : whenOf({ pack: packId, lang })}</b>
              {tail}
            </>
          }
          note={noodle.back ? undefined : total >= NOODLE_SHOP.freeFrom ? t.noFee : t.fee(fees)}
        >
          {!noodle.back && <QuantityStepper value={count} onChange={(next) => choose({ count: next })} min={1} max={20} label={name} buttonLabels={t.stepper} />}
          <button type="submit" className="kit-button" disabled={notified}>
            {submitLabel}
          </button>
        </WrapPay>
      </Wrap>

      <WrapAll title={t.all} current={noodle.id} items={NOODLES.map((each) => ({ id: each.id, name: each.name[lang], href: noodleHref(each.id), value: each.width, mark: `${each.width}`, photo: photo({ view: 'full', of: each }) }))} />

      <section className="skd-noodles-boil">
        <div>
          <h2>{kindOf(noodle.kind).cook[lang]}</h2>
          {/* 삶는 말의 획도 고른 면의 굵기를 따른다 — 읽히는 굵기(200~600) 안에서 */}
          <ol style={{ fontWeight: Math.max(200, valueWeight({ value: noodle.width, ...WIDTHS, to: 600 })) }}>
            {steps.map((say) => (
              <li key={say as string}>{say}</li>
            ))}
          </ol>
        </div>
        <SitePicture photo={cookPhoto({ kind: noodle.kind, lang })} />
      </section>

      <section className="skd-noodles-care">
        <SitePicture photo={photo({ view: 'band' })} />
        <div>
          <h2>{t.care}</h2>
          <dl>
            {facts.map(({ label, say }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{say}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </NoodleShell>
  )
}
