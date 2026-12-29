import { useState } from 'react'
import { QuantityStepper } from '@skills/quantity-stepper/assets/QuantityStepper'
import { cartWords, salePercent } from '@skills/screen-kit/assets/catalogBuy'
import { Buy, BuyBar, BuyFacts, BuyFold, BuyNear, BuyPanel, BuyPart, BuyPhotos, BuyPick, BuyRead } from '@skills/screen-kit/assets/ScreenKitCatalogBuy'
import { SiteSplit } from '@skills/screen-kit/assets/ScreenKitSite'
import { defineCopy, useDemoLang } from '../../demoLang'
import { noodleMore, noodlePhoto, type NoodleView } from '../../shared/noodlePhotos'
import { backOf, kindOf, nearFive, NOODLE_SHOP, noodleOf, packsOf, stepFrom, whenOf, type KindId, type Noodle, type PackId } from './noodleData'
import { kindHref, noodleHref, NoodleShell, useNoodleShop, type SiteFrame } from './noodleShell'
import { price } from './siteData'
import { sitePhoto } from './siteShell'

/* 면 하나 — 목록에서 누른 면이 열린다. 왼쪽은 봉지 · 같은 거리의 면발 · 자른 끝, 오른쪽은 사는 칸.
 * 아래는 굵기가 이웃한 다섯을 붙여 견주는 구역 하나와, 그 면의 삶는 시간이 제목인 구역 하나다. */

const PANEL_ID = 'noodle-buy'
const KIND_SPOT = { clear: 'boardJanchi', thick: 'boardKal', mixed: 'menuBibim', cold: 'menuDongchi' } as const satisfies Partial<Record<KindId, string>>

const COPY = defineCopy({
  ko: {
    screen: '면 상세',
    back: '면 목록으로',
    path: '갈래 길',
    list: '면 서른 가지',
    photos: (name: string) => `${name} 사진`,
    end: '자른 끝',
    per: (each: string) => `한 그릇에 ${each}`,
    pack: '얼마나',
    bowls: (n: number) => `${n}그릇`,
    when: ({ day, pack }: { day: string; pack: PackId }) => (pack === 'box' ? { day, rest: '에 받아요', more: '열 봉지부터는 주문을 받고 사흘 말려서 보내요.' } : { day, rest: '에 받아요', more: '오늘 오후 2시까지 주문하면 오늘 보내요.' }),
    back1: (day: string) => ({ day, rest: '에 다시 들어와요', more: '걸어 둔 면이 마르고 있어요.' }),
    quantity: '수량',
    stepper: { decrease: (label: string) => `${label} 줄이기`, remove: (label: string) => `${label} 삭제`, increase: (label: string) => `${label} 늘리기` },
    notify: '들어오면 문자 받기',
    notified: '문자로 알려 드릴게요',
    shipping: ({ fee, free }: { fee: string; free: string }) => `배송비 ${fee}, ${free}부터는 없어요`,
    facts: { size: '폭과 두께', time: '삶는 시간', made: '재료' },
    minutes: (n: number) => `${n}분`,
    fold: { keep: '보관', keepBody: '봉지를 뜯지 않으면 만든 날부터 2년까지 괜찮아요. 뜯은 뒤에는 띠로 다시 묶어 마른 곳에 세워 두세요.', back: '반품', backBody: '받은 날부터 7일 안에 돌려보낼 수 있어요. 뜯은 봉지는 돌려받지 않지만, 부러져 왔으면 사진을 보내 주세요. 새로 보내 드려요.' },
    near: '한 단계 가늘거나 굵으면',
    nearLabel: '굵기가 이웃한 면 다섯',
    now: '지금 보는 면',
    fact: ({ width, minutes }: Noodle) => `${width}mm, ${minutes}분`,
    cook: (n: number) => `${n}분 삶아요`,
    steps: ({ noodle, soak }: { noodle: Noodle; soak?: string }) => [
      ...(soak ? [{ do: soak, much: '삶기 전에' }] : []),
      { do: noodle.boil === 'plain' ? '소금 없이 물을 끓여요' : '물을 끓이고 소금을 조금 넣어요', much: '한 그릇에 1L' },
      { do: noodle.id === 'memil' ? '면을 넣고 한 번만 뒤집어요' : '면을 넣고 바닥에 붙지 않게 저어요', much: `${noodle.minutes}분` },
      { clear: { do: '찬물에 한 번 헹궈 뜨거운 국물에 담아요', much: '바로' }, thick: { do: '헹구지 않고 국물에 넣어 한 번 더 끓여요', much: '1분' }, mixed: { do: '찬물에 비벼 헹구고 물기를 꼭 짜요', much: '세 번' }, cold: { do: '얼음물에 헹궈 물기를 빼요', much: '세 번' }, fry: { do: '1분 일찍 건져 팬에서 마저 익혀요', much: '센 불 1분' } }[noodle.kind],
    ],
    added: ({ pack, count }: { pack: string; count: number }) => `${pack} ${count > 1 ? `${count}묶음 ` : ''}담았어요.`,
    region: '면 담기',
  },
  en: {
    screen: 'One noodle',
    back: 'Back to all noodles',
    path: 'Breadcrumb',
    list: 'All thirty',
    photos: (name: string) => `Photos of ${name.toLowerCase()} noodles`,
    end: 'Cut end',
    per: (each: string) => `${each} a bowl`,
    pack: 'How much',
    bowls: (n: number) => `${n} bowls`,
    when: ({ day, pack }: { day: string; pack: PackId }) => (pack === 'box' ? { day: `Arrives ${day}`, rest: '', more: 'Ten bags are dried to order, which takes three days.' } : { day: `Arrives ${day}`, rest: '', more: 'Order by 2 pm and it ships today.' }),
    back1: (day: string) => ({ day: `Back ${day}`, rest: '', more: 'The next batch is hanging to dry.' }),
    quantity: 'Quantity',
    stepper: { decrease: (label: string) => `Decrease ${label}`, remove: (label: string) => `Remove ${label}`, increase: (label: string) => `Increase ${label}` },
    notify: 'Text me when it is back',
    notified: 'We will text you',
    shipping: ({ fee, free }: { fee: string; free: string }) => `Shipping ${fee}, free from ${free}`,
    facts: { size: 'Width × depth', time: 'Cooking time', made: 'Made of' },
    minutes: (n: number) => `${n} min`,
    fold: { keep: 'Storing', keepBody: 'Unopened, it keeps for two years from the day it was made. Once opened, wrap the band around it again and stand it somewhere dry.', back: 'Returns', backBody: 'Send it back within 7 days of delivery. We can’t take opened bags, but if the noodles arrive broken, send us a photo and we’ll ship new ones.' },
    near: 'One step thinner, one step wider',
    nearLabel: 'Five noodles of neighboring widths',
    now: 'You are here',
    fact: ({ width, minutes }: Noodle) => `${width}mm, ${minutes} min`,
    cook: (n: number) => (n === 1 ? 'Boil for 1 minute' : `Boil for ${n} minutes`),
    steps: ({ noodle, soak }: { noodle: Noodle; soak?: string }) => [
      ...(soak ? [{ do: soak, much: 'First' }] : []),
      { do: noodle.boil === 'plain' ? 'Bring water to a boil, no salt' : 'Bring lightly salted water to a boil', much: '1L a bowl' },
      { do: noodle.id === 'memil' ? 'Add the noodles and turn them once' : 'Add the noodles and stir them off the bottom', much: `${noodle.minutes} min` },
      { clear: { do: 'Rinse once in cold water, then into hot broth', much: 'Right away' }, thick: { do: 'Don’t rinse. Finish them in the broth', much: '1 min' }, mixed: { do: 'Rub them clean in cold water and squeeze dry', much: '3 times' }, cold: { do: 'Rinse in ice water and drain', much: '3 times' }, fry: { do: 'Lift them out 1 minute early and finish in the pan', much: '1 min, high' } }[noodle.kind],
    ],
    added: ({ pack, count }: { pack: string; count: number }) => `${pack}${count > 1 ? ` × ${count}` : ''} added.`,
    region: 'Add to cart',
  },
})

export const NoodleScreen = ({ frame }: { frame: SiteFrame }) => {
  const { picked } = useNoodleShop()
  // 다른 면으로 옮기면 고른 봉지와 수량을 처음부터 — key로 화면을 새로 연다
  return <OneNoodle key={picked} id={picked} frame={frame} />
}

const OneNoodle = ({ id, frame }: { id: string; frame: SiteFrame }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const shop = useNoodleShop()
  const [packId, setPackId] = useState<PackId>('one')
  const [count, setCount] = useState(1)
  const [notified, setNotified] = useState(false)

  const noodle = noodleOf(id)
  const name = noodle.name[lang]
  const packs = packsOf(noodle)
  const pack = packs.find((each) => each.id === packId) ?? packs[0]
  const won = (amount: number) => price({ amount, lang })
  const photo = ({ view, of = noodle }: { view: NoodleView; of?: Noodle }) => noodlePhoto({ id: of.id, view, lang, name: of.name[lang] })
  const soldOut = noodle.back
  const answer = soldOut ? t.back1(backOf({ back: soldOut, lang })) : t.when({ day: whenOf({ pack: pack.id, lang }), pack: pack.id })
  const submitLabel = soldOut ? (notified ? t.notified : t.notify) : cartWords({ picked: pack.label[lang], price: pack.price, count, lang })
  const dish = noodle.kind === 'fry' ? noodleMore({ id: 'japchae', lang }) : sitePhoto({ spot: KIND_SPOT[noodle.kind], lang, frame })

  const submit = () => {
    if (soldOut) {
      setNotified(true)
      return
    }
    shop.add({ count, item: { name, detail: t.added({ pack: pack.label[lang], count }), photo: { ...photo({ view: 'top' }), alt: '' } } })
  }

  return (
    <NoodleShell
      name={t.screen}
      back={t.back}
      bar={<BuyBar panelId={PANEL_ID} photo={{ ...photo({ view: 'top' }), alt: '' }} name={name} sub={soldOut ? answer.day + answer.rest : `${pack.label[lang]}, ${won(pack.price * count)}`} submitLabel={submitLabel} disabled={notified} regionLabel={t.region} />}
    >
      <Buy
        layout="flow"
        pathLabel={t.path}
        path={[
          { label: t.list, href: kindHref('all') },
          { label: kindOf(noodle.kind).label[lang], href: kindHref(noodle.kind) },
        ]}
      >
        <BuyPhotos label={t.photos(name)} columns={2} photos={[{ ...photo({ view: 'band' }), wide: true, position: '24% 50%' }, photo({ view: 'top' }), { ...photo({ view: 'end' }), caption: t.end }]} />
        <BuyPanel
          id={PANEL_ID}
          name={name}
          say={noodle.say[lang]}
          price={won(pack.price)}
          originalPrice={pack.id === 'one' && noodle.was ? won(noodle.was) : undefined}
          discount={pack.id === 'one' && noodle.was ? `${salePercent({ price: noodle.price, was: noodle.was })}%` : undefined}
          per={t.per(won(Math.round(pack.price / pack.bowls)))}
          when={
            <>
              <b>{answer.day}</b>
              {answer.rest}
              <small>{answer.more}</small>
            </>
          }
          stepper={soldOut ? undefined : <QuantityStepper value={count} onChange={setCount} min={1} max={20} label={t.quantity} buttonLabels={t.stepper} />}
          submitLabel={submitLabel}
          disabled={notified}
          note={soldOut ? undefined : t.shipping({ fee: won(NOODLE_SHOP.shipping), free: won(NOODLE_SHOP.freeFrom) })}
          onSubmit={submit}
          after={
            <>
              <BuyFacts
                facts={[
                  { label: t.facts.size, value: `${noodle.width} × ${noodle.deep}mm` },
                  { label: t.facts.time, value: t.minutes(noodle.minutes) },
                  { label: t.facts.made, value: noodle.made[lang] },
                ]}
              />
              <BuyFold title={t.fold.keep}>{t.fold.keepBody}</BuyFold>
              <BuyFold title={t.fold.back}>{t.fold.backBody}</BuyFold>
            </>
          }
        >
          {!soldOut && <BuyPick label={t.pack} options={packs.map((each) => ({ value: each.id, label: each.label[lang], fact: t.bowls(each.bowls), price: won(each.price) }))} value={pack.id} onChange={(value) => setPackId(value as PackId)} />}
        </BuyPanel>
      </Buy>

      <BuyPart title={t.near}>
        <BuyNear
          label={t.nearLabel}
          currentLabel={t.now}
          items={nearFive(noodle.id).map((each) => ({
            id: each.id,
            name: each.name[lang],
            href: noodleHref(each.id),
            photo: photo({ view: 'top', of: each }),
            fact: t.fact(each),
            say: stepFrom({ from: noodle, to: each, lang }),
            current: each.id === noodle.id,
          }))}
        />
      </BuyPart>

      <SiteSplit photo={dish} title={t.cook(noodle.minutes)} copy="wide">
        <BuyRead column={false}>
          <ol>
            {t.steps({ noodle, soak: noodle.soak?.[lang] }).map((step) => (
              <li key={step.do}>
                <span>{step.do}</span>
                <span>{step.much}</span>
              </li>
            ))}
          </ol>
        </BuyRead>
      </SiteSplit>
    </NoodleShell>
  )
}
