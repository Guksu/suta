import { useState } from 'react'
import { Catalog, CatalogBar, CatalogHead, CatalogKinds, CatalogScene, CatalogSort, Swatchboard, Ware } from '@skills/screen-kit/assets/ScreenKitCatalog'
import { salePercent } from '@skills/screen-kit/assets/catalogBuy'
import { defineCopy, useDemoLang } from '../../demoLang'
import type { Lang } from '../../i18n'
import { noodleMore, noodlePhoto } from '../../shared/noodlePhotos'
import { backOf, boardCells, findNoodles, KINDS, kindOf, listOf, sortNoodles, type KindFilter, type Noodle, type SceneId, type SortId } from './noodleData'
import { kindHref, noodleHref, NoodleShell, TASTE_HREF, useNoodleShop, type SiteFrame } from './noodleShell'
import { price } from './siteData'
import { sitePhoto } from './siteShell'

/* 면 목록 — 폭을 다 쓰는 표본판. 서른 칸이 모두 같은 거리에서 찍은 면발이라 아래로 갈수록 선이 굵어진다.
 * 제목·갈래·정렬이 왼쪽 위 두 칸에 앉고, 장면 넷이 사이에 끼어 마지막 줄이 꽉 찬다(셈은 noodleData의 boardCells). */

const COPY = defineCopy({
  ko: {
    screen: '면 목록',
    title: '면 서른 가지',
    lead: '모두 같은 거리에서 찍었어요. 사진에서 두 배면 실제로도 두 배예요.',
    kinds: '먹는 법',
    all: '모두',
    count: (n: number) => `${n}가지`,
    found: ({ words, n }: { words: string; n: number }) => (n > 0 ? `‘${words}’ 찾은 면 ${n}가지` : `‘${words}’에 맞는 면이 없어요. 모두를 누르면 서른 가지가 다시 보여요.`),
    sort: '차례',
    sorts: { thin: '가는 것부터', wide: '굵은 것부터', fast: '빨리 삶기는 것부터', cheap: '값이 낮은 것부터' },
    fact: ({ width, minutes }: Noodle) => `${width}mm, ${minutes}분`,
    soldOut: (day: string) => `품절, ${day}에 들어와요`,
    isNew: '12월에 새로 들였어요',
    taste: '다섯 가지를 한 그릇씩, 6,500원',
  },
  en: {
    screen: 'All noodles',
    title: 'Thirty noodles',
    lead: 'All shot from the same distance. If one looks twice as wide, it is.',
    kinds: 'How you eat it',
    all: 'All',
    count: (n: number) => `${n} ${n === 1 ? 'noodle' : 'noodles'}`,
    found: ({ words, n }: { words: string; n: number }) => (n > 0 ? `${n} for “${words}”` : `Nothing matches “${words}”. Press All to see the thirty again.`),
    sort: 'Order',
    sorts: { thin: 'Thinnest first', wide: 'Widest first', fast: 'Quickest to cook', cheap: 'Lowest price' },
    fact: ({ width, minutes }: Noodle) => `${width}mm, ${minutes} min`,
    soldOut: (day: string) => `Sold out, back ${day}`,
    isNew: 'New in December',
    taste: 'Taste five, one bowl each, ₩6,500',
  },
})

/** 갈래의 장면 — 그 갈래의 면으로 만든 실제 음식 */
const scenePhoto = ({ scene, lang, frame }: { scene: SceneId; lang: Lang; frame: SiteFrame }) => {
  if (scene === 'taste') return noodleMore({ id: 'taste', lang })
  if (scene === 'fry') return noodleMore({ id: 'japchae', lang })
  return sitePhoto({ spot: ({ clear: 'boardJanchi', thick: 'boardKal', mixed: 'menuBibim', cold: 'menuDongchi' } as const)[scene], lang, frame })
}

export const NoodlesScreen = ({ frame }: { frame: SiteFrame }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const { kind, words } = useNoodleShop()
  const [by, setBy] = useState<SortId>('thin')

  const items = sortNoodles({ items: findNoodles({ items: listOf({ kind }), words }), by })
  const cells = boardCells({ items, kind, words })
  const won = (amount: number) => price({ amount, lang })
  // 갈래마다 여섯 가지씩이라 개수를 적지 않는다 — 같은 숫자 여섯 개는 아무것도 가르지 않는다
  const kindLink = (id: KindFilter) => ({
    label: id === 'all' ? t.all : kindOf(id).label[lang],
    href: kindHref(id),
    current: id === kind && !words,
  })

  return (
    <NoodleShell name={t.screen} list>
      <Catalog layout="swatchboard">
        <Swatchboard
          title={
            <>
              <CatalogHead title={kind === 'all' || words ? t.title : kindOf(kind).scene[lang]} lead={t.lead} />
              <CatalogKinds label={t.kinds} kinds={[kindLink('all'), ...KINDS.map(({ id }) => kindLink(id))]} />
              <CatalogBar count={words ? t.found({ words, n: items.length }) : t.count(items.length)}>
                <CatalogSort label={t.sort} options={(Object.keys(t.sorts) as SortId[]).map((value) => ({ value, label: t.sorts[value] }))} value={by} onChange={(value) => setBy(value as SortId)} />
              </CatalogBar>
            </>
          }
        >
          {cells.map((cell, index) =>
            cell.type === 'scene' ? (
              <CatalogScene
                key={`scene-${cell.scene}`}
                board
                photo={scenePhoto({ scene: cell.scene, lang, frame })}
                link={cell.scene === 'taste' ? { label: t.taste, href: TASTE_HREF } : cell.link ? { label: kindOf(cell.scene).scene[lang], href: kindHref(cell.scene) } : undefined}
              />
            ) : (
              <Ware
                key={cell.noodle.id}
                eager={index < 10}
                item={{
                  id: cell.noodle.id,
                  name: cell.noodle.name[lang],
                  href: noodleHref(cell.noodle.id),
                  photo: noodlePhoto({ id: cell.noodle.id, view: 'top', lang, name: cell.noodle.name[lang] }),
                  hover: noodlePhoto({ id: cell.noodle.id, view: 'end', lang, name: cell.noodle.name[lang] }),
                  fact: t.fact(cell.noodle),
                  price: won(cell.noodle.price),
                  originalPrice: cell.noodle.was && won(cell.noodle.was),
                  discount: cell.noodle.was && `${salePercent({ price: cell.noodle.price, was: cell.noodle.was })}%`,
                  soldOut: cell.noodle.back && t.soldOut(backOf({ back: cell.noodle.back, lang })),
                  note: cell.noodle.isNew ? t.isNew : undefined,
                }}
              />
            ),
          )}
        </Swatchboard>
      </Catalog>
    </NoodleShell>
  )
}
