import { execFileSync, spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pickIdentity } from '@skills/layout-principles/assets/identity'
import { SHOP_FOOTS, SHOP_HEADS, formatShopNote, pickShop, shopFootsFor, shopHeadsFor, type ShopBy, type ShopGoods } from '@skills/layout-principles/assets/identityShop'

const cli = resolve(process.cwd(), '../skills/suta/scripts/identity.mjs')
const NAMES = Array.from({ length: 400 }, (_, i) => `서비스${i * 7919}`)
const BYS: ShopBy[] = ['eye', 'number', 'filter']
const share = <T,>({ list, test }: { list: T[]; test: (item: T) => boolean }) => list.filter(test).length / list.length

describe('identityShop — 파는 것으로 거른다', () => {
  it('어떤 가게든 머리도 바닥글도 둘 이상에서 고른다 — 조건이 같은 가게가 모두 한 모습이 되지 않게', () => {
    for (const by of BYS) {
      for (const items of [1, 12, 40, 41, 100, 101, 300, 5000]) {
        expect(shopHeadsFor({ items, by }).length, `${items} ${by} 머리`).toBeGreaterThanOrEqual(2)
        expect(shopFootsFor({ items, by }).length, `${items} ${by} 바닥글`).toBeGreaterThanOrEqual(2)
      }
    }
  })

  it('거르는 조건이 많고 상품도 많으면 찾는 칸을 눌러야 열리는 머리를 뺀다', () => {
    expect(shopHeadsFor({ items: 240, by: 'filter' })).toEqual(['bar', 'finder'])
    expect(shopHeadsFor({ items: 240, by: 'number' })).not.toContain('centre')
    expect(shopHeadsFor({ items: 24, by: 'filter' })).toContain('centre')
    expect(shopHeadsFor({ items: 44, by: 'number' })).toContain('centre')
  })

  it('눈으로 고르는 가게는 상품이 많아도 가운데 이름을 쓸 수 있고, 찾는 줄은 낱말이 길이 될 만큼 많을 때만이다', () => {
    expect(shopHeadsFor({ items: 44, by: 'eye' })).toEqual(['bar', 'centre'])
    expect(shopHeadsFor({ items: 1200, by: 'eye' })).toEqual(['bar', 'centre', 'finder'])
  })

  it('상품이 열 안팎이면 고르기 칸이 고를 것보다 많다', () => {
    expect(shopHeadsFor({ items: 8, by: 'number' })).not.toContain('finder')
    expect(shopHeadsFor({ items: 12, by: 'number' })).toContain('finder')
  })

  it('안내 링크를 네 칸으로 나눌 만큼 크지 않은 가게에는 여러 칸 바닥글을 주지 않는다', () => {
    expect(shopFootsFor({ items: 44, by: 'eye' })).toEqual(['name', 'cloth'])
    expect(shopFootsFor({ items: 100, by: 'eye' })).toContain('columns')
  })
})

describe('identityShop — 남은 것 가운데 이름이 고른다', () => {
  const lamps: ShopGoods = { items: 60, by: 'number' }

  it('같은 이름은 늘 같은 모습이다 — 띄어쓰기·대소문자가 달라도', () => {
    expect(pickShop({ name: '저녁 조명', goods: lamps })).toEqual(pickShop({ name: '저녁조명', goods: lamps }))
    expect(pickShop({ name: 'Moa Lamps', goods: lamps })).toEqual(pickShop({ name: ' moa lamps ', goods: lamps }))
  })

  it('고른 모습은 늘 그 가게에 맞는 것이고, 어느 하나가 셋에 둘을 넘거나 사라지지 않는다', () => {
    for (const goods of [lamps, { items: 44, by: 'eye' }, { items: 400, by: 'filter' }, { items: 2000, by: 'eye' }] as ShopGoods[]) {
      const picks = NAMES.map((name) => pickShop({ name, goods }))
      for (const head of shopHeadsFor(goods)) {
        const part = share({ list: picks, test: (one) => one.head === head })
        expect(part, `${JSON.stringify(goods)} ${head}`).toBeGreaterThan(0.15)
        expect(part, `${JSON.stringify(goods)} ${head}`).toBeLessThan(0.67)
      }
      for (const foot of shopFootsFor(goods)) expect(share({ list: picks, test: (one) => one.foot === foot }), `${JSON.stringify(goods)} ${foot}`).toBeGreaterThan(0.15)
      expect(picks.every((one) => shopHeadsFor(goods).includes(one.head) && shopFootsFor(goods).includes(one.foot))).toBe(true)
    }
  })

  it('찾는 도구는 그 머리가 그릴 수 있는 모습만이다 — 한 줄 머리의 도구는 아이콘이다', () => {
    const picks = NAMES.map((name) => pickShop({ name, goods: lamps }))
    expect(picks.filter((one) => one.head === 'bar').every((one) => one.tools === 'icon')).toBe(true)
    const rest = picks.filter((one) => one.head !== 'bar')
    expect(share({ list: rest, test: (one) => one.tools === 'word' })).toBeGreaterThan(0.35)
    expect(share({ list: rest, test: (one) => one.tools === 'word' })).toBeLessThan(0.65)
  })

  it('상품이 늘어도 고른 머리가 아직 맞으면 그대로다 — 상품을 더 들였다고 다른 가게가 되지 않는다', () => {
    for (const name of NAMES.slice(0, 200)) {
      const before = pickShop({ name, goods: { items: 60, by: 'number' } })
      const after = pickShop({ name, goods: { items: 160, by: 'number' } })
      if (before.head !== 'centre') expect(after.head, name).toBe(before.head)
    }
  })

  it('머리와 바닥글은 서로 묶이지 않고, 모서리와도 묶이지 않는다', () => {
    const picks = NAMES.map((name) => ({ ...pickShop({ name, goods: lamps }), corner: pickIdentity({ name }).corner }))
    for (const foot of shopFootsFor(lamps)) {
      for (const head of shopHeadsFor(lamps)) expect(share({ list: picks.filter((one) => one.head === head), test: (one) => one.foot === foot }), `${head} ${foot}`).toBeGreaterThan(0.3)
      for (const corner of ['square', 'soft', 'round']) expect(share({ list: picks.filter((one) => one.corner === corner), test: (one) => one.foot === foot }), `${corner} ${foot}`).toBeGreaterThan(0.3)
    }
  })

  it('다른 후보(variant)는 머리도 바닥글도 앞 후보와 다르다', () => {
    for (const name of NAMES.slice(0, 40)) {
      const [one, two] = [1, 2].map((variant) => pickShop({ name, goods: lamps, variant }))
      expect(one.head).not.toBe(two.head)
      expect(one.foot).not.toBe(two.foot)
    }
  })

  it('받은 근거는 그대로 둔다', () => {
    for (const name of NAMES.slice(0, 20)) {
      const free = pickShop({ name, goods: lamps })
      expect(pickShop({ name, goods: lamps, fixed: { foot: 'columns' } })).toEqual({ ...free, foot: 'columns' })
      expect(pickShop({ name, goods: lamps, fixed: { head: 'finder', tools: 'word' } })).toMatchObject({ head: 'finder', tools: 'word' })
      // 한 줄 머리에는 글자 도구가 없다 — 고정한 머리가 도구를 정한다
      expect(pickShop({ name, goods: lamps, fixed: { head: 'bar' } }).tools).toBe('icon')
    }
  })
})

describe('identityShop — 적는 말', () => {
  it('모습마다 쓸 부품을 적고, 색은 말하지 않는다', () => {
    for (const head of Object.keys(SHOP_HEADS) as Array<keyof typeof SHOP_HEADS>) {
      for (const foot of Object.keys(SHOP_FOOTS) as Array<keyof typeof SHOP_FOOTS>) {
        const note = formatShopNote({ head, tools: SHOP_HEADS[head].tools[0], foot })
        expect(note).toContain(head === 'bar' ? '<SiteHeader>' : `<ShopHead look="${head}"`)
        expect(note).toContain(foot === 'columns' ? '<SiteFooter>' : `<ShopFoot look="${foot}">`)
        expect(note).not.toMatch(/#[0-9a-f]{3,8}\b|--color-/i)
      }
    }
  })
})

describe('identity.mjs --items', () => {
  const run = (...args: string[]) => execFileSync('node', [cli, ...args], { encoding: 'utf8' })
  const status = (...args: string[]) => spawnSync('node', [cli, ...args], { encoding: 'utf8' }).status

  it('상품 수와 고르는 법을 주면 가게의 모습도 알려 준다 — 모서리·글꼴·속성은 그대로다', () => {
    const shop = pickShop({ name: '저녁 조명', goods: { items: 1240, by: 'filter' } })
    const plain = JSON.parse(run('저녁 조명', '--json'))
    const withShop = JSON.parse(run('저녁 조명', '--json', '--items', '1240', '--by', 'filter'))
    expect(plain.shop).toBeUndefined()
    const { shop: got, ...rest } = withShop
    expect(rest).toEqual(plain)
    expect(got).toMatchObject({ ...shop, heads: ['bar', 'finder'] })
    expect(run('저녁 조명', '--design', '--items', '1240', '--by', 'filter')).toBe(run('저녁 조명', '--design') + formatShopNote(shop))
    expect(run('저녁 조명', '--items', '1240', '--by', 'filter').startsWith(run('저녁 조명'))).toBe(true)
  })

  it('조건에 맞지 않는 머리나 바닥글을 고정하면 알리고 그대로 낸다', () => {
    const out = spawnSync('node', [cli, '저녁 조명', '--items', '900', '--by', 'filter', '--head', 'centre', '--json'], { encoding: 'utf8' })
    expect(out.status).toBe(0)
    expect(out.stderr).toMatch(/centre/)
    expect(JSON.parse(out.stdout).shop.head).toBe('centre')
  })

  it('조건이 모자라거나 업무 도구의 조건과 섞이면 멈춘다', () => {
    expect(status('저녁 조명', '--items', '40')).toBe(2)
    expect(status('저녁 조명', '--by', 'eye')).toBe(2)
    expect(status('저녁 조명', '--foot', 'name')).toBe(2)
    expect(status('저녁 조명', '--items', '0', '--by', 'eye')).toBe(2)
    expect(status('저녁 조명', '--items', '40', '--by', 'hand')).toBe(2)
    expect(status('저녁 조명', '--items', '40', '--by', 'eye', '--menus', '3')).toBe(2)
    expect(status('저녁 조명', '--items', '40', '--by', 'eye', '--head', 'bar', '--tools', 'word')).toBe(2)
  })
})
