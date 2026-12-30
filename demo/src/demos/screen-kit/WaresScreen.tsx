import { SceneRow, SceneTags, SideList, SizeTable, Spread, type SizeColumn, type SpreadLabels, type SpreadView } from '@skills/screen-kit/assets/ScreenKitCatalogTable'
import { defineCopy, useDemoLang } from '../../demoLang'
import { wareShot } from '../../shared/warePhotos'
import { price } from './siteData'
import { cm, fee, freeFrom, milli, WARE_USES, wareOf, WARES } from './wareData'
import { MEAL_STYLE, MEAL_TAGS, ROWS, SHAPES, WALL_PHONE, WALL_WIDE } from './wareScenes'
import { kindSection, useWareShop, wareHref, WareShell, type SiteFrame } from './wareShell'

const COPY = defineCopy({
  ko: {
    screen: '그릇 목록',
    title: ['마흔네 점을', '다 꺼내 놓았어요'],
    lead: '성수 국수집이 쓰는 그릇이에요. 손으로 빚어 같은 이름도 한\u00a0점씩 달라요.',
    spread: { ask: '무엇을 담으세요?', hint: '고르면 맞는 그릇만 남아요', skip: '그림 건너뛰고 고르기' } as Partial<SpreadLabels>,
    noodle: ['국수 그릇', '국물까지 국수 한 그릇은 650mL예요. 여기 다섯은 가장 작은 것도 850mL라 들고 가도 넘치지 않아요.'],
    meal: ['국수는 대접에,', '국물은 따로'],
    soup: ['국 그릇', '비빔국수에 딸려 나가는 국물 그릇이에요. 한 손에 들어오게 지름을 13cm 안팎으로 맞췄어요.'],
    low: '접시와 수저 받침',
    lowLead: ({ plate, rest }: { plate: string; rest: string }) => `국 그릇과 같은 축척으로 놓았어요. 전접시는 ${plate}, 조약돌받침은 ${rest}예요.`,
    note: ({ size, left, long }: { size: string; left: number; long?: boolean }) => `${long ? '' : '지름 '}${size} · ${left}점 남음`,
    table: '치수로 고르기',
    columns: { wide: '너비', tall: '높이', holds: '가득 담으면', weight: '무게', left: '남은 점수', price: '값' },
    pieces: (count: number) => `${count}점`,
    put: {},
    size: {},
    ship: ['신문지에 두 번 싸서', '상자에 세워 보내요'],
    ways: ({ fee: cost, free }: { fee: string; free: string }) => [
      { label: '보내는 날', value: '화요일과 금요일. 전날 밤 12시까지 주문하신 것' },
      { label: '배송비', value: `${cost}. ${free}부터 무료` },
      { label: '깨져 왔으면', value: '사진만 보내 주세요. 같은 이름의 다른 점으로 다시 보내요' },
      { label: '바꾸기', value: '받은 날부터 7일. 음식을 담기 전이면 돼요. 왕복 7,000원' },
    ],
  },
  en: {
    screen: 'Bowl list',
    title: ['All forty-four,', 'out on the table'],
    lead: 'The bowls Seongsu Noodle House serves in. No\u00a0two are alike.',
    spread: { ask: 'What will you serve?', hint: 'Pick one to see what fits', skip: 'Skip the picture and pick a dish', count: (count: number) => `${count} pieces fit`, numbered: ({ name, no }: { name: string; no: number }) => `${name} no. ${no}` } as Partial<SpreadLabels>,
    noodle: ['Noodle bowls', 'Noodles and broth come to 650mL. Even the smallest of these holds 850mL, so nothing spills.'],
    meal: ['Noodles in one,', 'broth in another'],
    soup: ['Soup bowls', 'For the broth that comes with mixed noodles. All are about 13cm across, so one fits in your hand.'],
    low: 'Plates and chopstick rests',
    lowLead: ({ plate, rest }: { plate: string; rest: string }) => `Shown at the same scale as the soup bowls. The pancake plate is ${plate} across, the pebble rest ${rest}.`,
    note: ({ size, left }: { size: string; left: number; long?: boolean }) => `${size} · ${left} left`,
    table: 'Pick by size',
    columns: { wide: 'Width', tall: 'Height', holds: 'To the brim', weight: 'Weight', left: 'Left', price: 'Price' },
    pieces: (count: number) => `${count}`,
    put: { add: 'Add', added: 'Added', remove: 'press to take out' },
    size: { name: 'Name', shape: 'Side view', order: 'Sort by', desc: 'Largest first', asc: 'Smallest first' },
    ship: ['Two layers of newspaper,', 'packed upright'],
    ways: ({ fee: cost, free }: { fee: string; free: string }) => [
      { label: 'Ships on', value: 'Tuesdays and Fridays, for orders placed by midnight the day before' },
      { label: 'Shipping', value: `${cost}, free from ${free}` },
      { label: 'Breakage', value: 'Send us a photo and we will send another piece of the same name' },
      { label: 'Exchanges', value: 'Within 7 days, as long as it has not held food. ₩7,000 both ways' },
    ],
  },
})

const lines = (text: string[]) =>
  text.map((line, index) => (
    <span key={line}>
      {index > 0 && <br />}
      {line}
    </span>
  ))

type Lined = { photo: 'row-noodle' | 'row-soup' | 'row-low'; row: 'noodle' | 'soup' | 'low' }

export const WaresScreen = ({ frame }: { frame: SiteFrame }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const shop = useWareShop()
  const won = (amount: number) => price({ amount, lang })
  // 귀얄대접은 상세에서 한 점씩 고른다 — 여기서 담으면 1번이다
  const put = (id: string) => shop.toggle({ id: id === 'gwiyal' && !shop.has(id) ? 'gwiyal-1' : id })

  const lined = ({ photo, row }: Lined) => ({
    photo: wareShot({ id: photo, lang }),
    onAdd: put,
    labels: t.put,
    items: ROWS[row].seats.flatMap((seat) => {
      const ware = wareOf(seat.id)
      return ware ? [{ ...seat, name: ware.name[lang], href: wareHref(ware.id), price: won(ware.price), note: t.note({ size: cm(ware.wide), left: ware.left, long: row === 'low' }), added: shop.has(ware.id) }] : []
    }),
  })
  const wide: SpreadView = {
    ...WALL_WIDE,
    photo: wareShot({ id: 'wall-desk', lang }),
    names: [{ spot: 'huin-2' }, { spot: 'meok-1' }, { spot: 'guk-jae-1' }, { spot: 'gwiyal-3' }, { spot: 'jeon-1', at: 'in' }, { spot: 'ban-2', at: 'down' }],
  }
  const phone: SpreadView = { ...WALL_PHONE, photo: wareShot({ id: 'wall-phone', lang }), names: [{ spot: 'jae-1' }, { spot: 'huin-3' }, { spot: 'jeon-3', at: 'in' }] }
  const tag = ({ id, x, y }: { id: string; x: number; y: number }) => {
    const ware = wareOf(id)
    return { id, x, y, name: ware?.name[lang] ?? id, note: ware && won(ware.price), href: wareHref(id) }
  }
  const columns: SizeColumn[] = (['wide', 'tall', 'holds', 'weight', 'left', 'price'] as const).map((id) => ({ id, label: t.columns[id], keep: id === 'price' }))

  return (
    <WareShell name={t.screen}>
      <div data-frame={frame}>
        <Spread
          title={lines(t.title)}
          lead={t.lead}
          wide={wide}
          phone={phone}
          items={WARES.map((ware) => ({ id: ware.id, name: ware.name[lang], price: won(ware.price), href: wareHref(ware.id), uses: ware.uses }))}
          uses={WARE_USES.map(({ id, label }) => ({ id, label: label[lang] }))}
          labels={t.spread}
        />
        <SceneRow id={kindSection('noodle')} title={t.noodle[0]} lead={t.noodle[1]} {...lined({ photo: 'row-noodle', row: 'noodle' })} />
        <SceneTags
          title={lines(t.meal)}
          photo={wareShot({ id: 'dish-meal', lang })}
          style={MEAL_STYLE}
          tags={MEAL_TAGS[lang].map(tag)}
        />
        <SceneRow id={kindSection('soup')} layout="side" title={t.soup[0]} lead={t.soup[1]} {...lined({ photo: 'row-soup', row: 'soup' })} />
        <SceneRow id={kindSection('plate')} title={t.low} lead={t.lowLead({ plate: cm(25.2), rest: cm(6.4) })} {...lined({ photo: 'row-low', row: 'low' })} />
        <SizeTable
          title={t.table}
          columns={columns}
          rows={WARES.map((ware) => {
            const [width, height, path] = SHAPES[ware.id]
            return {
              id: ware.id,
              name: ware.name[lang],
              href: wareHref(ware.id),
              note: ware.note[lang],
              shape: { width: ware.wide, height: ware.tall, path, view: [width, height] as [number, number] },
              cells: {
                wide: { text: cm(ware.wide), by: ware.wide },
                tall: { text: cm(ware.tall), by: ware.tall },
                holds: ware.holds > 0 ? { text: milli(ware.holds), by: ware.holds } : { text: '—' },
                weight: { text: `${ware.weight}g`, by: ware.weight },
                left: { text: t.pieces(ware.left), by: ware.left },
                price: { text: won(ware.price), by: ware.price },
              },
              added: shop.has(ware.id),
            }
          })}
          onAdd={put}
          labels={{ ...t.put, ...t.size }}
        />
        <SideList title={lines(t.ship)} items={t.ways({ fee: fee(lang), free: freeFrom(lang) })} />
      </div>
    </WareShell>
  )
}
