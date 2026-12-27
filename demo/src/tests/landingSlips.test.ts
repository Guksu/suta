import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { ASK, FLOUR, ITEMS, NOW, PAID, PRICE_PICKS, SLIPS, VENDORS, findIn, historyOf, monthOf, slipOn, sumOf, upIn } from '../demos/screen-kit/landing/slips'
import { PEN_GLYPHS, penCovers } from '../demos/screen-kit/landing/penGlyphs'

const HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]/
const PUBLIC = resolve(__dirname, '../../public')

describe('소프트웨어 소개 — 명세서의 셈', () => {
  it('모든 줄에서 수량 × 단가가 금액이고, 줄을 더하면 합계다', () => {
    SLIPS.forEach((slip) => {
      slip.lines.forEach(({ qty, price, sum }) => expect(sum).toBe(qty * price))
      expect(slip.total).toBe(slip.lines.reduce((all, { sum }) => all + sum, 0))
    })
  })

  it('첫 화면의 명세서는 12월 26일 성호청과이고, 대파가 지난번보다 800원 올랐다', () => {
    expect([NOW.vendor, NOW.day, NOW.total]).toEqual(['sungho', 26, 108400])
    expect(NOW.lines[0]).toMatchObject({ item: 'daepa', price: 3100, prev: 2300, diff: 800, sum: 15500 })
  })

  it('명세서는 날짜 차례이고 가게가 쉬는 일요일에는 없다', () => {
    const days = SLIPS.map(({ day }) => day)
    expect(days).toEqual([...days].sort((a, b) => a - b))
    SLIPS.forEach(({ weekday }) => expect(weekday).not.toBe(0))
  })

  it('거래처마다 더한 값을 다시 더하면 한 달의 합이다', () => {
    expect(Object.keys(VENDORS).reduce((all, id) => all + sumOf(SLIPS.filter(({ vendor }) => vendor === id)), 0)).toBe(sumOf(SLIPS))
    expect(monthOf('sungho')).toBe(sumOf(SLIPS.filter(({ vendor }) => vendor === 'sungho')))
  })
})

describe('소프트웨어 소개 — 가계부(LedgerScreen)와 맞는 값', () => {
  // 두 화면은 같은 국수집의 12월이다 — 가계부의 도매 지출은 그 사이에 받은 명세서를 모아 보낸 돈이다
  const book = readFileSync(resolve(__dirname, '../demos/screen-kit/LedgerScreen.tsx'), 'utf8')
  const december = book.slice(book.indexOf("'2026-12': ["), book.indexOf("'2026-11': ["))

  it.each(PAID.map((paid) => [`${paid.on}일 ${VENDORS[paid.vendor].name.ko}`, paid] as const))('%s — 보낸 돈이 명세서의 합이고 가계부에도 같은 줄이 있다', (_, { vendor, on, days, amount, place }) => {
    expect(sumOf(days.map((day) => slipOn({ vendor, day })))).toBe(amount)
    expect(december).toContain(`[${on}, '${place}', ${amount}]`)
  })

  it('밀가루는 한 포에 27,000원으로 받은 만큼이다', () => {
    FLOUR.forEach((day) => expect(slipOn({ vendor: 'hanbat', day }).lines[0].price).toBe(27000))
  })
})

describe('소프트웨어 소개 — 구역이 쓰는 셈', () => {
  it('단가를 고를 수 있는 품목은 지난 여섯 번의 값이 모두 있다', () => {
    PRICE_PICKS.forEach((item) => expect(historyOf({ item }).length).toBe(6))
    expect(historyOf({ item: 'daepa' }).map(({ price }) => price)).toEqual([2200, 2200, 2300, 2300, 2300, 3100])
  })

  it('1인지 7인지 — 7단이어야 명세서 금액과 맞는다', () => {
    expect(ASK.price * 7).toBe(ASK.written)
    expect(slipOn({ vendor: 'sungho', day: 24 }).lines[0]).toMatchObject({ item: 'jjokpa', qty: 7, sum: ASK.written })
  })

  it('찾기 — 품목이면 그 줄만, 거래처면 명세서 전체다', () => {
    const items = findIn({ slips: SLIPS, query: '대파', lang: 'ko' })
    expect(items.length).toBeGreaterThan(5)
    expect(items.every(({ lines }) => lines.length === 1 && lines[0].item === 'daepa')).toBe(true)
    const vendor = findIn({ slips: SLIPS, query: '푸른', lang: 'ko' })
    expect(vendor.map(({ slip, lines }) => lines.length === slip.lines.length)).toEqual([true, true, true, true])
    expect(findIn({ slips: SLIPS, query: 'scallion', lang: 'en' }).length).toBe(items.length)
    expect(findIn({ slips: SLIPS, query: '굴비', lang: 'ko' })).toEqual([])
  })

  it('오른 줄이 있으면 첫 줄 하나를 알린다', () => {
    expect(upIn(NOW.lines)).toMatchObject({ item: 'daepa', diff: 800 })
    expect(upIn(slipOn({ vendor: 'sungho', day: 22 }).lines)).toBeUndefined()
  })
})

describe('소프트웨어 소개 — 글자', () => {
  it('품목과 거래처의 영어 이름에 한글이 없다', () => {
    Object.values(ITEMS).forEach(({ name }) => expect(name.en).not.toMatch(HANGUL))
    Object.values(VENDORS).forEach(({ name }) => expect(name.en).not.toMatch(HANGUL))
  })

  it('종이에 손으로 적는 이름은 모두 볼펜 글꼴에 있는 글자다 — 한 글자만 다른 글꼴로 섞이지 않게', () => {
    const written = [...Object.values(ITEMS).flatMap(({ name }) => [name.ko, name.en]), '성수 국수집', 'Seongsu Noodle House', '2026년 12월 26일', '이하 여백', '소반장부 한 달', '처음 30일 무료']
    expect(written.filter((text) => !penCovers(text))).toEqual([])
  })

  it('글꼴에 없는 글자가 하나라도 있으면 볼펜 글씨로 적지 않는다', () => {
    expect(penCovers('뷁집')).toBe(false)
    expect(penCovers('')).toBe(true)
    expect(new Set(PEN_GLYPHS).size).toBe([...PEN_GLYPHS].length)
  })

  it('글꼴 파일은 하나 60KB, 모두 합쳐 200KB 이하이고 라이선스를 함께 둔다', () => {
    const sizes = ['pen', 'form', 'receipt', 'dot'].map((name) => {
      const file = resolve(PUBLIC, `fonts/landing-${name}.woff2`)
      expect(existsSync(file)).toBe(true)
      return statSync(file).size
    })
    expect(Math.max(...sizes)).toBeLessThanOrEqual(60_000)
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThanOrEqual(200_000)
    const license = readFileSync(resolve(PUBLIC, 'licenses/fonts-OFL.txt'), 'utf8')
    expect(license).toContain('NHN Corporation')
    expect(license).toContain('Lee Minseo')
  })
})
