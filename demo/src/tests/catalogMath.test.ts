import { boxInsets, captionLines, lineupPhone, lineupUnit, packRows, rowStarts, rulerStep, rulerTicks, splitSmall, wallUnit, zoomFor } from '@skills/screen-kit/assets/catalogScale'
import { buyBarVisible, cartWords, chosenWords, dateWords, facetCounts, filterByFacets, monthSpans, perPiece, salePercent, shipDates, tidyChosen, toggleFacet, unitWords } from '@skills/screen-kit/assets/catalogBuy'

const lamp = (id: string, width: number, height: number) => ({ id, width, height })
const LAMPS = [lamp('dome-l', 60, 34), lamp('disc', 52, 14), lamp('paper', 45, 38), lamp('dome', 42, 24), lamp('cone', 36, 26), lamp('bell', 24, 22), lamp('tube', 9, 30)]
/** 한 줄에 놓인 칸의 폭 합 — 칸은 물건보다 좁아지지 않고 min보다도 좁아지지 않는다 */
const used = ({ row, unit, min, gap }: { row: { width: number }[]; unit: number; min: number; gap: number }) =>
  row.reduce((sum, item) => sum + Math.max(min, item.width * unit), 0) + gap * (row.length - 1)

describe('catalogScale — 치수를 화면의 크기로', () => {
  it('한 배율로 그린다 — 가장 큰 것이 높이 안에 들고, 가장 넓은 다섯이 한 줄에 선다', () => {
    const unit = wallUnit({ items: LAMPS, inline: 1360, block: 420, perRow: 5 })
    expect(34 * unit).toBeLessThanOrEqual(420)
    expect(used({ row: LAMPS.slice(0, 5), unit, min: 176, gap: 24 })).toBeLessThanOrEqual(1360)
    // 한 단계만 키워도 넘친다 — 남길 만큼 남긴 값이 아니라 채울 만큼 채운 값이다
    expect(used({ row: LAMPS.slice(0, 5), unit: unit + 0.1, min: 176, gap: 24 })).toBeGreaterThan(1360)
  })

  it('키가 이끄는 물건은 높이가 배율을 정한다', () => {
    const tall = [lamp('floor', 42, 152), lamp('dome', 34, 138), lamp('ball', 18, 23)]
    expect(wallUnit({ items: tall, inline: 1360, block: 456, perRow: 5 })).toBe(3)
  })

  it('하나뿐이어도 서고, 자료가 비었거나 치수가 0이면 0이다', () => {
    expect(wallUnit({ items: [lamp('one', 40, 40)], inline: 1360, block: 400 })).toBe(10)
    expect(wallUnit({ items: [], inline: 1360, block: 400 })).toBe(0)
    expect(wallUnit({ items: [lamp('zero', 0, 0)], inline: 1360, block: 400 })).toBe(0)
  })

  it('줄마다 넘치지 않게 담고, 차례를 바꾸지 않고, 하나도 빠뜨리지 않는다', () => {
    for (const inline of [350, 700, 960, 1360]) {
      const rows = packRows({ items: LAMPS, inline, unit: 5, min: 168, gap: 12 })
      expect(rows.flatMap((row) => row.items.map((item) => item.id))).toEqual(LAMPS.map((item) => item.id))
      for (const row of rows) {
        if (row.items.length > 1) expect(used({ row: row.items, unit: 5, min: 168, gap: 12 })).toBeLessThanOrEqual(inline)
        expect(row.height).toBe(Math.max(...row.items.map((item) => item.height)))
      }
    }
  })

  it('화면보다 넓은 물건도 한 줄을 차지한다', () => {
    expect(packRows({ items: [lamp('sofa', 240, 80), lamp('stool', 40, 45)], inline: 350, unit: 2, min: 168, gap: 12 })).toHaveLength(2)
  })

  it('눈금은 56px보다 촘촘하지 않고 1·2·5의 배수다', () => {
    expect(rulerStep({ unit: 3 })).toBe(20)
    expect(rulerStep({ unit: 6 })).toBe(10)
    expect(rulerStep({ unit: 0.5 })).toBe(200)
    expect(rulerStep({ unit: 30 })).toBe(2)
    expect(rulerTicks({ height: 118, step: 20 })).toEqual([20, 40, 60, 80, 100])
    expect(rulerTicks({ height: 120, step: 20 })).toEqual([20, 40, 60, 80, 100, 120])
    expect(rulerTicks({ height: 10, step: 0 })).toEqual([])
  })

  it('너무 작게 그려지는 것만 모아 정수 배로 한 번 키운다', () => {
    const items = [lamp('floor', 42, 152), lamp('mush', 30, 38), lamp('ball', 18, 23), lamp('tiny', 9, 12)]
    const { rest, small, zoom } = splitSmall({ items, unit: 1.5, floor: 72 })
    expect(rest.map((item) => item.id)).toEqual(['floor'])
    expect(small.map((item) => item.id)).toEqual(['mush', 'ball', 'tiny'])
    expect(zoom).toBe(4)
    expect(12 * 1.5 * zoom).toBeGreaterThanOrEqual(72)
    // 키울 것이 없으면 나누지 않는다
    expect(splitSmall({ items: items.slice(0, 1), unit: 1.5, floor: 72 })).toEqual({ rest: items.slice(0, 1), small: [], zoom: 1 })
    // 모두 작으면 배율을 잘못 고른 것이다 — 나누지 않고 그대로 돌려준다
    expect(splitSmall({ items: items.slice(3), unit: 1.5, floor: 72 })).toEqual({ rest: items.slice(3), small: [], zoom: 1 })
    expect(zoomFor({ items: [], unit: 1, floor: 72 })).toBe(1)
  })

  it('진열은 폭과 높이 가운데 먼저 닿는 쪽이 배율을 정하고, 칸의 45%보다 작은 것을 알린다', () => {
    const books = [lamp('art', 24, 30), lamp('novel', 13, 20), lamp('pocket', 10.5, 14.8)]
    const { unit, tooSmall } = lineupUnit({ items: books, cell: 320, block: 420 })
    expect(unit).toBe(13.3)
    expect(tooSmall).toEqual(['pocket'])
    expect(lineupUnit({ items: [], cell: 320, block: 420 })).toEqual({ unit: 0, tooSmall: [] })
  })

  it('폰의 진열 — 넓은 물건 몇은 두 칸을 쓰고, 나머지가 그 때문에 작아지지 않는다', () => {
    const books = [lamp('a', 105, 148), lamp('b', 113, 188), lamp('c', 128, 188), lamp('d', 140, 210), lamp('e', 152, 225), lamp('f', 152, 225), lamp('g', 170, 240), lamp('wide', 250, 210)]
    const plain = lineupUnit({ items: books, cell: 169, block: 264 })
    const { unit, broad } = lineupPhone({ items: books, cell: 169, gap: 12, block: 264 })
    expect(unit).toBeGreaterThan(plain.unit)
    expect(broad).toEqual(['wide'])
    expect(250 * unit).toBeLessThanOrEqual(169 * 2 + 12)
    // 두 칸을 쓰지 않는 것은 모두 제 칸에 든다
    for (const book of books.slice(0, -1)) expect(book.width * unit).toBeLessThanOrEqual(169)
    // 폭이 고르면 두 칸짜리가 없다
    expect(lineupPhone({ items: books.slice(0, 2), cell: 169, gap: 12, block: 264 }).broad).toEqual([])
    expect(lineupPhone({ items: [], cell: 169, gap: 12, block: 264 })).toEqual({ unit: 0, broad: [] })
  })

  it('이름이 몇 줄이 되는지 어림해 한 줄에 선 칸들의 글 높이를 맞춘다', () => {
    const names = [{ ...lamp('a', 10, 10), name: '달' }, { ...lamp('b', 10, 10), name: '접어서 보내는 종이 갓이 달린 아주 긴 이름의 등' }]
    expect(captionLines({ items: names.slice(0, 1), unit: 4 })).toBe(1)
    expect(captionLines({ items: names, unit: 4 })).toBe(2)
    // 넓은 물건은 칸도 넓어 한 줄이 줄어든다
    expect(captionLines({ items: [{ ...names[1], width: 90 }], unit: 4 })).toBe(1)
    expect(captionLines({ items: [], unit: 4 })).toBe(1)
  })

  it('줄의 첫 칸 — 화면이 실제로 나눈 줄에서 읽는다(폭마다 줄이 달라진다)', () => {
    expect(rowStarts([0, 0, 0, 480, 480, 901])).toEqual([true, false, false, true, false, true])
    // 소수점 아래의 흔들림은 같은 줄이다
    expect(rowStarts([0, 0.4, 480.2, 480])).toEqual([true, false, true, false])
    expect(rowStarts([])).toEqual([])
  })

  it('사진 속 물건의 자리를 치수선의 끝으로 옮긴다', () => {
    expect(boxInsets({ left: 0.1, top: 0.2, right: 0.9, bottom: 1 })).toEqual({ left: '10%', top: '20%', right: '10%', bottom: '0%' })
    expect(boxInsets()).toEqual({ left: '0%', top: '0%', right: '0%', bottom: '0%' })
  })
})

const HINGES = [
  { id: 'a', facets: { metal: ['brass'], width: ['76'], use: ['door', 'box'] } },
  { id: 'b', facets: { metal: ['steel'], width: ['76'], use: ['door'] } },
  { id: 'c', facets: { metal: ['steel'], width: ['102'], use: ['gate'] } },
  { id: 'd', facets: { metal: ['black'], width: ['102'], use: ['gate'] } },
]
const GROUPS = [
  { id: 'metal', label: '재질', options: [{ value: 'brass', label: '황동' }, { value: 'steel', label: '스테인리스' }, { value: 'black', label: '검정 도장' }] },
  { id: 'width', label: '폭', options: [{ value: '76', label: '76mm' }, { value: '102', label: '102mm' }] },
  { id: 'use', label: '다는 곳', options: [{ value: 'door', label: '방문' }, { value: 'gate', label: '대문' }, { value: 'box', label: '상자' }] },
]

describe('catalogBuy — 고른 것에 따른 값·날짜 셈', () => {
  it('한 묶음 안에서는 어느 하나, 묶음끼리는 모두 맞는 것만 남는다', () => {
    expect(filterByFacets({ items: HINGES, chosen: { metal: ['brass', 'steel'] } }).map((item) => item.id)).toEqual(['a', 'b', 'c'])
    expect(filterByFacets({ items: HINGES, chosen: { metal: ['brass', 'steel'], width: ['102'] } }).map((item) => item.id)).toEqual(['c'])
    expect(filterByFacets({ items: HINGES, chosen: {} })).toHaveLength(4)
    expect(filterByFacets({ items: HINGES, chosen: { metal: [] } })).toHaveLength(4)
  })

  it('개수는 "이것을 더 고르면 몇 개"다 — 자기 묶음의 고른 것은 빼고 센다', () => {
    const counts = facetCounts({ items: HINGES, groups: GROUPS, chosen: { metal: ['brass'] } })
    expect(counts.metal).toEqual({ brass: 1, steel: 2, black: 1 })
    expect(counts.width).toEqual({ 76: 1, 102: 0 })
  })

  it('고르기·풀기·남은 글자·없는 값 치우기', () => {
    const one = toggleFacet({ chosen: {}, group: 'metal', value: 'steel' })
    expect(one).toEqual({ metal: ['steel'] })
    const two = toggleFacet({ chosen: one, group: 'metal', value: 'brass' })
    // 고른 차례가 아니라 보이는 차례로 읽는다
    expect(chosenWords({ groups: GROUPS, chosen: two }).map((word) => word.label)).toEqual(['황동', '스테인리스'])
    expect(toggleFacet({ chosen: one, group: 'metal', value: 'steel' })).toEqual({})
    expect(tidyChosen({ groups: GROUPS, chosen: { metal: ['steel', 'gold'], price: ['1'] } })).toEqual({ metal: ['steel'] })
  })

  it('한 개 값 — 10원보다 싸면 한 자리까지, 그 위는 원 단위', () => {
    expect(perPiece({ price: 5000, count: 200 })).toBe(25)
    expect(perPiece({ price: 3900, count: 500 })).toBe(7.8)
    expect(perPiece({ price: 4900, count: 300 })).toBe(16)
    expect(perPiece({ price: 4900, count: 0 })).toBe(4900)
    expect(unitWords({ price: 5000, count: 200 })).toBe('한 개 25원')
    // 하나짜리는 값과 같은 말이라 적지 않는다
    expect(unitWords({ price: 5000, count: 1 })).toBe('')
    expect(unitWords({ price: 5000, count: 200, lang: 'en' })).toBe('₩25 each')
  })

  it('할인율은 두 값에서 셈하고, 할인이 아니면 0이다', () => {
    expect(salePercent({ price: 27000, was: 36000 })).toBe(25)
    expect(salePercent({ price: 9900, was: 12000 })).toBe(17)
    // 반올림해서 부풀리지 않는다 — 17.5%는 17%다
    expect(salePercent({ price: 8250, was: 10000 })).toBe(17)
    expect(salePercent({ price: 12000, was: 12000 })).toBe(0)
    expect(salePercent({ price: 12000 })).toBe(0)
  })

  it('담는 버튼의 말 — 고른 것과 값이 함께 있고, 여럿이면 합친 값이다', () => {
    expect(cartWords({ picked: '62cm', price: 39000 })).toBe('62cm 39,000원 장바구니에 담기')
    expect(cartWords({ picked: ['로즈', '4g'], price: 18000, count: 2 })).toBe('로즈 4g 2개 36,000원 장바구니에 담기')
    expect(cartWords({ price: 21000 })).toBe('21,000원 장바구니에 담기')
    expect(cartWords({ picked: '62 cm', price: 39000, count: 2, lang: 'en' })).toBe('Add 62 cm × 2 to cart, ₩78,000')
    expect(cartWords({ price: 39000, lang: 'en' })).toBe('Add to cart, ₩39,000')
  })

  it('보내는 날과 받는 날 — 마감이 지나면 다음 날, 쉬는 날은 건너뛴다', () => {
    const wed = new Date(2027, 2, 10, 13, 0)
    const words = (now: Date, more = {}) => {
      const { ship, arrive } = shipDates({ now, cutoff: 14, ...more })
      return [dateWords({ date: ship }), dateWords({ date: arrive })]
    }
    expect(words(wed)).toEqual(['3월 10일 수요일', '3월 11일 목요일'])
    expect(words(new Date(2027, 2, 10, 14, 0))).toEqual(['3월 11일 목요일', '3월 12일 금요일'])
    // 금요일 마감 뒤 → 월요일에 보내 화요일에 받는다
    expect(words(new Date(2027, 2, 12, 15, 0))).toEqual(['3월 15일 월요일', '3월 16일 화요일'])
    // 정한 요일에만 보내는 곳, 일요일에는 받지 못한다
    expect(words(wed, { shipDays: [6], cutoff: 24 })).toEqual(['3월 13일 토요일', '3월 15일 월요일'])
    // 쉬는 날 하루
    expect(words(wed, { closed: ['2027-03-10', '2027-03-11'] })).toEqual(['3월 12일 금요일', '3월 13일 토요일'])
    expect(dateWords({ date: wed, lang: 'en' })).toBe('Wednesday, March 10')
  })

  it('보내는 요일이 없으면 끝없이 돌지 않고 오늘을 돌려준다', () => {
    const { ship } = shipDates({ now: new Date(2027, 2, 10, 9), shipDays: [] })
    expect(dateWords({ date: ship })).toBe('3월 10일 수요일')
  })

  it('열두 달 띠 — 해를 넘기는 때는 두 토막이다', () => {
    expect(monthSpans({ from: 3, to: 5 })).toEqual([{ start: 3, span: 3 }])
    expect(monthSpans({ from: 11, to: 2 })).toEqual([{ start: 1, span: 2 }, { start: 11, span: 2 }])
    expect(monthSpans({ from: 1, to: 12 })).toEqual([{ start: 1, span: 12 }])
    // 여러 때
    expect(monthSpans([{ from: 4, to: 4 }, { from: 9, to: 10 }])).toEqual([{ start: 4, span: 1 }, { start: 9, span: 2 }])
  })

  it('지나친 뒤의 막대 — 담는 버튼이 머리 위로 지나간 뒤부터 바닥글 앞까지만', () => {
    const view = { top: 0, bottom: 800 }
    expect(buyBarVisible({ button: { top: 500, bottom: 556 }, view })).toBe(false)
    expect(buyBarVisible({ button: { top: -80, bottom: -24 }, view })).toBe(true)
    expect(buyBarVisible({ button: { top: 20, bottom: 70 }, view, head: 76 })).toBe(true)
    // 아직 아래에 있을 때 — 넓은 화면은 기다리고, 폰은 버튼이 보일 때까지 막대가 대신한다
    expect(buyBarVisible({ button: { top: 1200, bottom: 1256 }, view })).toBe(false)
    expect(buyBarVisible({ button: { top: 1200, bottom: 1256 }, view, early: true })).toBe(true)
    // 바닥글이 보이면 비킨다
    expect(buyBarVisible({ button: { top: -900, bottom: -844 }, end: { top: 640 }, view })).toBe(false)
  })
})
