import { useState, type CSSProperties } from 'react'
import { ActionBar, PhotoFrame } from '@skills/screen-kit/assets/ScreenKit'
import { CheckList, HeroHead, OptionSection, PickGroup } from '@skills/screen-kit/assets/ScreenKitDetail'
import { QuantityStepper } from '@skills/quantity-stepper/assets/QuantityStepper'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { sitePhotoAlt, sitePhotoSrc } from '../../shared/sitePhotos'
import { defineCopy, useDemoLang } from '../../demoLang'
import { cookNote, HERE, LAVER, MAIN } from './shopApp'
import { addedPrice, dishOf, payFor, price } from './siteData'

/* 메뉴 상세 — 손님이 묻는 것은 "어떻게 해서 얼마지"다. 가장 큰 것은 한 그릇의 사진이고, 그 바로 아래에 이름과 값이 선다.
 * 사진은 390×256이다 — 더 크면 더 넣을 것이 첫 화면 밖으로 밀린다. 면 양은 말(곱빼기)만으로는 얼마나인지 몰라 g을 함께 적는다.
 * 처음에는 아무것도 더하지 않은 한 그릇이다 — 이름 아래 값과 담기 버튼의 값이 같아야 믿고 누른다. 고르는 대로 버튼의 값만 바뀐다.
 * 뒤로와 공유는 위에 붙어 있고, 이름이 지나가면 머리에 이름이 선다(HeroHead).
 * 값(가격·추가 금액)은 shopApp·siteData 한곳에 두고, 합계는 늘 (기본가 + 면 양 + 추가) × 수량으로 계산한다 */

const DISH = dishOf(MAIN)
const SIZES = [
  { id: 'regular', grams: 200, extra: 0 },
  { id: 'large', grams: 300, extra: 1500 },
] as const
const ADDONS = [
  { id: 'laver', extra: LAVER },
  { id: 'clam', extra: 2000 },
  { id: 'mandu', extra: 2500 },
] as const
type SizeId = (typeof SIZES)[number]['id']
type AddonId = (typeof ADDONS)[number]['id']

/** 고른 옵션과 수량의 합계 — 화면에 보이는 모든 금액이 이 한 곳에서 나온다 */
const sumOf = ({ size, addons, count }: { size: SizeId; addons: string[]; count: number }) => {
  const sizeExtra = SIZES.find((item) => item.id === size)?.extra ?? 0
  const addonExtra = ADDONS.filter((item) => addons.includes(item.id)).reduce((sum, item) => sum + item.extra, 0)
  return (payFor(DISH) + sizeExtra + addonExtra) * count
}

const COPY = defineCopy({
  ko: {
    back: '뒤로',
    share: '공유',
    desc: '바지락과 애호박을 넣고 끓인 국물에, 아침마다 손으로 썬 면을 삶아 넣어요.',
    left: (bowls: number) => `오늘 ${bowls}그릇 남음`,
    sizeTitle: '면 양',
    sizes: { regular: '보통', large: '곱빼기' } as Record<SizeId, string>,
    addonTitle: '더 넣기',
    addons: { laver: '김가루', clam: '바지락 한 줌', mandu: '손만두 2개' } as Record<AddonId, string>,
    qtyTitle: '수량',
    qtyLabel: '바지락칼국수 수량',
    qtyButtons: {
      decrease: (label: string) => `${label} 줄이기`,
      remove: (label: string) => `${label} 삭제`,
      increase: (label: string) => `${label} 늘리기`,
    },
    add: (total: string) => `${total} 담기`,
    addCount: '개',
    added: (count: number, total: string) => `바지락칼국수 ${count}그릇을 담았어요. ${total}`,
  },
  en: {
    back: 'Back',
    share: 'Share',
    desc: 'Noodles we cut by hand every morning, in a broth simmered with clams and zucchini.',
    left: (bowls: number) => `${bowls} bowls left today`,
    sizeTitle: 'Noodles',
    sizes: { regular: 'Regular', large: 'Large' } as Record<SizeId, string>,
    addonTitle: 'Extras',
    addons: { laver: 'Laver flakes', clam: 'More clams', mandu: '2 dumplings' } as Record<AddonId, string>,
    qtyTitle: 'Quantity',
    qtyLabel: 'Clam noodles quantity',
    qtyButtons: {
      decrease: (label: string) => `Decrease ${label}`,
      remove: (label: string) => `Remove ${label}`,
      increase: (label: string) => `Increase ${label}`,
    },
    add: (total: string) => `Add · ${total}`,
    addCount: ' items',
    added: (count: number, total: string) => `Added ${count} clam noodles. ${total}`,
  },
})

export const DetailScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [size, setSize] = useState<SizeId>('regular')
  const [addons, setAddons] = useState<string[]>([])
  const [count, setCount] = useState(1)
  const [status, setStatus] = useState('')
  const total = price({ amount: sumOf({ size, addons, count }), lang })

  return (
    <div className="kit-screen kit-app skd-dish" style={{ '--kit-hero-ratio': '390 / 256' } as CSSProperties}>
      <div className="kit-column">
        <HeroHead
          title={DISH.name[lang]}
          back={
            <a className="kit-hero-button" href={HERE} aria-label={t.back}>
              <Icon name="chevron-left" />
            </a>
          }
          action={
            <button type="button" className="kit-hero-button" aria-label={t.share}>
              <Icon name="share" size={22} />
            </button>
          }
        />
        <div className="kit-hero">
          <PhotoFrame src={sitePhotoSrc(MAIN)} alt={sitePhotoAlt({ id: MAIN, lang })} loading="eager" />
        </div>

        <div className="kit-info">
          <h2 className="kit-info-name">{DISH.name[lang]}</h2>
          <p className="kit-info-price">{price({ amount: payFor(DISH), lang })}</p>
          <p className="kit-info-desc">{t.desc}</p>
          <ul className="kit-info-meta">
            <li>{cookNote({ id: DISH.id, lang })}</li>
            <li>{t.left(42)}</li>
          </ul>
        </div>

        <OptionSection title={t.sizeTitle} titleId="skd-size" level={3}>
          <PickGroup
            name="skd-size"
            labelledBy="skd-size"
            value={size}
            onChange={(value) => setSize(value as SizeId)}
            stacked
            options={SIZES.map(({ id, grams, extra }) => ({ value: id, label: t.sizes[id], extra: extra ? `${grams}g, ${addedPrice({ amount: extra, lang })}` : `${grams}g` }))}
          />
        </OptionSection>

        <OptionSection title={t.addonTitle} titleId="skd-addon" level={3}>
          <CheckList
            labelledBy="skd-addon"
            name="skd-addon"
            values={addons}
            onChange={setAddons}
            options={ADDONS.map((item) => ({ value: item.id, label: t.addons[item.id], price: addedPrice({ amount: item.extra, lang }) }))}
          />
        </OptionSection>

        <section className="kit-option kit-qty" aria-labelledby="skd-qty">
          <h3 id="skd-qty" className="kit-option-title">
            {t.qtyTitle}
          </h3>
          <QuantityStepper value={count} onChange={setCount} min={1} max={20} label={t.qtyLabel} buttonLabels={t.qtyButtons} />
        </section>

        {/* 하나일 때는 개수를 적지 않는다 — 값만 읽으면 된다 */}
        <ActionBar count={count > 1 ? count : undefined} countLabel={t.addCount} label={t.add(total)} align="center" onClick={() => setStatus(t.added(count, total))} />
        <p className="kit-sr" role="status">
          {status}
        </p>
      </div>
    </div>
  )
}
