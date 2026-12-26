import { useState } from 'react'
import { SiteBuy, SiteChoices, SiteExtras, SiteFacts, SiteGallery, SitePhoneBar, SiteProduct, SiteSplit, useSiteOrder, type SiteAddedItem } from '@skills/screen-kit/assets/ScreenKitSite'
import { QuantityStepper } from '@skills/quantity-stepper/assets/QuantityStepper'
import { defineCopy, useDemoLang } from '../../demoLang'
import { addedPrice, DISH, MENU_CATEGORIES, PATH, pickupNote, price } from './siteData'
import { Lines, sitePhoto, SiteScreen, useSiteCart, type SiteFrame } from './siteShell'

/* 메뉴 상세 — 왼쪽은 사진 셋, 오른쪽은 고르고 담는 열. 합계는 버튼 안에만 있고 고를 때마다 바뀐다. */

/** 폼과 폰의 아래 바를 잇는 이름 */
const FORM_ID = 'site-buy'

const COPY = defineCopy({
  ko: {
    screen: '메뉴 상세',
    back: '메뉴로 돌아가기',
    gallery: '닭칼국수 사진',
    lead: '닭과 멸치로 낸 육수에 아침에 썬 면을 넣어요.',
    quantity: '수량',
    stepper: { decrease: (label: string) => `${label} 줄이기`, remove: (label: string) => `${label} 삭제`, increase: (label: string) => `${label} 늘리기` },
    extras: '추가',
    extrasHint: '고르지 않아도 돼요',
    submit: (count: number) => `${count}그릇 담기`,
    order: '주문',
    added: ({ quantity, count }: { quantity: number; count: number }) => `${quantity}그릇 담았어요. 모두 ${count}개예요.`,
    facts: [
      {
        title: '재료',
        items: [
          { label: '육수', value: '닭, 국물용 멸치, 다시마, 황태, 대파' },
          { label: '고명', value: '닭고기, 감자, 애호박, 김가루, 쪽파' },
          { label: '알레르기', value: '밀, 대두, 닭고기가 들어 있어요' },
        ],
      },
      {
        title: '보관과 조리',
        items: [
          { label: '면', value: '받은 날 드세요' },
          { label: '육수', value: '냉장으로 이틀까지 괜찮아요' },
          { label: '데우기', value: '육수를 3분 끓여 면에 부어요' },
        ],
      },
    ],
    apart: ['면과 육수를', '따로 담아 드려요'],
    apartLead: ['가져가는 동안 면이 붇지 않아요.', '바로 드실 거면 말아서 담기를 골라 주세요.'],
  },
  en: {
    screen: 'Dish detail',
    back: 'Back to the menu',
    gallery: 'Photos of chicken knife-cut noodles',
    lead: 'Cut this morning, in chicken and anchovy broth.',
    quantity: 'Quantity',
    stepper: { decrease: (label: string) => `Decrease ${label}`, remove: (label: string) => `Remove ${label}`, increase: (label: string) => `Increase ${label}` },
    extras: 'Extras',
    extrasHint: 'Optional',
    submit: (count: number) => `Add ${count}`,
    order: 'Order',
    added: ({ quantity, count }: { quantity: number; count: number }) => `${quantity} added. ${count} items in all.`,
    facts: [
      {
        title: 'Ingredients',
        items: [
          { label: 'Broth', value: 'Chicken, dried anchovy, kelp, dried pollock, scallion' },
          { label: 'Toppings', value: 'Chicken, potato, zucchini, seaweed flakes, chives' },
          { label: 'Allergens', value: 'Contains wheat, soy and chicken' },
        ],
      },
      {
        title: 'Storing and reheating',
        items: [
          { label: 'Noodles', value: 'Best eaten the same day' },
          { label: 'Broth', value: 'Keeps for two days in the fridge' },
          { label: 'Reheating', value: 'Boil the broth for 3 minutes and pour it over the noodles' },
        ],
      },
    ],
    apart: ['Noodles and broth,', 'packed apart'],
    apartLead: ['The noodles stay firm on the way home.', 'Eating right away? Choose “In the broth”.'],
  },
})

export const DishScreen = ({ frame }: { frame: SiteFrame }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const cart = useSiteCart()
  const [added, setAdded] = useState<SiteAddedItem | null>(null)
  const won = (amount: number) => price({ amount, lang })
  const photo = (spot: Parameters<typeof sitePhoto>[0]['spot']) => sitePhoto({ spot, lang, frame })

  const order = useSiteOrder({
    price: DISH.amount,
    groups: DISH.groups.map(({ name, options }) => ({
      name,
      options: options.map(({ value, label, weight, amount }) => ({
        value,
        label: label[lang],
        // "850g, +1,500원" — 양과 더 내는 값을 한 줄로
        detail: weight && [weight, amount && addedPrice({ amount, lang })].filter(Boolean).join(', '),
        price: amount,
      })),
    })),
    extras: DISH.extras.map(({ value, amount }) => ({ value, price: amount })),
    defaultExtras: DISH.defaultExtras,
  })
  const label = t.submit(order.quantity)

  const add = () => {
    cart.add({ amount: order.total, quantity: order.quantity })
    const count = cart.count + order.quantity
    setAdded({ key: count, name: DISH.name[lang], detail: t.added({ quantity: order.quantity, count }), photo: { ...photo('dishMain'), alt: '' } })
  }

  return (
    <SiteScreen
      name={t.screen}
      current="menu"
      pickup
      header={{ back: { href: PATH.store, label: t.back }, added, onAddedClose: () => setAdded(null) }}
      bar={<SitePhoneBar label={label} total={won(order.total)} form={FORM_ID} regionLabel={`${t.screen} ${t.order}`} />}
    >
      <SiteProduct
        gallery={
          <SiteGallery label={t.gallery} photos={[photo('dishMain'), photo('dishCut'), photo('dishBroth')]} />
        }
      >
        <SiteBuy
          id={FORM_ID}
          category={MENU_CATEGORIES.find(({ id }) => id === DISH.category)?.label[lang]}
          name={DISH.name[lang]}
          lead={t.lead}
          price={won(DISH.amount)}
          quantityLabel={t.quantity}
          stepper={<QuantityStepper value={order.quantity} onChange={order.setQuantity} min={1} max={DISH.max} label={t.quantity} buttonLabels={t.stepper} />}
          submit={{ label, total: won(order.total) }}
          note={pickupNote({ time: cart.pickup, lang })}
          onSubmit={add}
        >
          {DISH.groups.map(({ name, legend }) => (
            <SiteChoices key={name} legend={legend[lang]} {...order.choice(name)} />
          ))}
          <SiteExtras
            legend={t.extras}
            hint={t.extrasHint}
            options={DISH.extras.map(({ value, label: extra, amount }) => ({ value, label: extra[lang], price: addedPrice({ amount, lang }) }))}
            values={order.extras}
            onChange={order.setExtras}
          />
        </SiteBuy>
      </SiteProduct>
      <SiteFacts groups={t.facts} />
      <SiteSplit bleed photo={photo('dishTakeout')} title={<Lines of={t.apart} />} lead={<Lines of={t.apartLead} />} />
    </SiteScreen>
  )
}
