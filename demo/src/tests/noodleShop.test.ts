import { existsSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { BANDS, bandWords, besideOf, eatenAs, findNoodles, KINDS, listOf, listTitle, NOODLES, packsOf, sortNoodles, whenOf } from '../demos/screen-kit/noodleData'
import { NOODLE_CREDITS, noodlePhoto, NOODLE_VIEWS } from '../shared/noodlePhotos'

const HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]/
const PUBLIC = resolve(__dirname, '../../public')

describe('서른가락 — 자료', () => {
  it('면은 서른 가지이고 가는 것부터 적혀 있다', () => {
    expect(NOODLES).toHaveLength(30)
    expect(new Set(NOODLES.map(({ id }) => id)).size).toBe(30)
    const widths = NOODLES.map(({ width }) => width)
    expect(widths).toEqual([...widths].sort((a, b) => a - b))
  })

  it('어느 갈래에도 면이 있고, 모든 면이 한 갈래에는 든다', () => {
    // 두 가지로 먹는 면이 있어 더하면 서른을 넘는다
    expect(KINDS.map(({ id }) => listOf({ kind: id }).length)).toEqual([7, 6, 9, 6, 8])
    expect(NOODLES.every((noodle) => KINDS.some(({ id }) => eatenAs({ noodle, kind: id })))).toBe(true)
  })

  it('면마다 한국어와 영어 글이 있고 영어에 한글이 없다', () => {
    NOODLES.forEach(({ name, say, made }) => {
      ;[name, say, made].forEach((text) => {
        expect(text.ko).toMatch(HANGUL)
        expect(text.en).not.toMatch(HANGUL)
      })
    })
  })
})

describe('서른가락 — 굵기의 구간', () => {
  it('여섯 구간이 서른 가지를 남김없이 나눈다', () => {
    expect(BANDS.map(({ count }) => count)).toEqual([5, 6, 5, 6, 4, 4])
    expect(BANDS.map((_, band) => bandWords({ band, lang: 'ko' }))).toEqual(['0.6~1mm', '1.2~1.9mm', '2~3mm', '3.5~5mm', '6~10mm', '12~30mm'])
    expect(BANDS.flatMap((_, band) => listOf({ band }).map(({ id }) => id))).toEqual(NOODLES.map(({ id }) => id))
  })

  it('구간과 먹는 법을 함께 고르면 둘 다 맞는 것만 남는다', () => {
    expect(listOf({ kind: 'mixed', band: 0 }).map(({ id }) => id)).toEqual(['somyeon', 'naeng', 'beet'])
    expect(listOf({ kind: 'cold', band: 5 })).toEqual([])
  })

  it('제목이 무엇으로 걸러 몇 가지가 남았는지 말한다', () => {
    const none = { kind: 'all', band: null, words: '' } as const
    expect(listTitle({ ...none, count: 30, lang: 'ko' })).toBe('면 서른 가지')
    expect(listTitle({ ...none, kind: 'mixed', band: 0, count: 3, lang: 'ko' })).toBe('0.6~1mm 비벼 먹는 면 세 가지')
    expect(listTitle({ ...none, words: ' 메밀 ', count: 3, lang: 'ko' })).toBe('‘메밀’ 찾은 면 세 가지')
    expect(listTitle({ ...none, words: '밀가루', count: 21, lang: 'ko' })).toBe('‘밀가루’ 찾은 면 21가지')
    expect(listTitle({ ...none, words: '파스타', count: 0, lang: 'ko' })).toBe('맞는 면이 없어요')
    expect(listTitle({ ...none, count: 30, lang: 'en' })).toBe('Thirty noodles')
    expect(listTitle({ ...none, kind: 'cold', count: 6, lang: 'en' })).toBe('Six noodles to eat cold')
    expect(listTitle({ ...none, band: 0, words: 'beet', count: 1, lang: 'en' })).toBe('One noodle at 0.6–1mm matching “beet”')
  })
})

describe('서른가락 — 찾기와 정렬', () => {
  it('이름·재료·폭으로 찾는다', () => {
    expect(findNoodles({ items: NOODLES, words: '메밀' }).map(({ id }) => id)).toEqual(['naeng', 'memil', 'memilkal'])
    expect(findNoodles({ items: NOODLES, words: 'BEET' }).map(({ id }) => id)).toEqual(['beet'])
    expect(findNoodles({ items: NOODLES, words: '1.2mm' }).map(({ id }) => id)).toEqual(['jung'])
    expect(findNoodles({ items: NOODLES, words: '  ' })).toHaveLength(30)
    expect(findNoodles({ items: NOODLES, words: '파스타' })).toEqual([])
  })

  it('정렬해도 원래 목록은 그대로다', () => {
    expect(sortNoodles({ items: NOODLES, by: 'wide' })[0].id).toBe('belt')
    expect(sortNoodles({ items: NOODLES, by: 'fast' })[0].minutes).toBe(1)
    expect(sortNoodles({ items: NOODLES, by: 'cheap' })[0].price).toBe(Math.min(...NOODLES.map(({ price }) => price)))
    expect(NOODLES[0].id).toBe('sil')
  })
})

describe('서른가락 — 이웃한 굵기', () => {
  it('하나 가는 것과 하나 굵은 것이고, 양 끝에서는 한쪽이 없다', () => {
    expect([besideOf('jung').before?.id, besideOf('jung').after?.id]).toEqual(['beet', 'heukmi'])
    expect(besideOf('sil').before).toBeUndefined()
    expect(besideOf('belt').after).toBeUndefined()
  })
})

describe('서른가락 — 봉지와 받는 날', () => {
  it('많이 담을수록 한 그릇이 싸진다', () => {
    NOODLES.forEach((noodle) => {
      const each = packsOf(noodle).map(({ price, bowls }) => price / bowls)
      expect(each[0]).toBeGreaterThan(each[1])
      expect(each[1]).toBeGreaterThan(each[2])
      packsOf(noodle).forEach(({ price }) => expect(price % 100).toBe(0))
    })
  })

  it('봉지는 내일, 상자는 말리는 사흘 뒤에 온다', () => {
    expect(whenOf({ pack: 'one', lang: 'ko' })).toBe('12월 3일 목요일')
    expect(whenOf({ pack: 'box', lang: 'ko' })).toBe('12월 8일 화요일')
    expect(whenOf({ pack: 'one', lang: 'en' })).toBe('Thursday, December 3')
  })
})

describe('서른가락 — 사진', () => {
  const DIR = resolve(PUBLIC, 'photos/noodles')

  const EATEN = KINDS.flatMap(({ id }) => [`dish-${id}.webp`, `cook-${id}.webp`])

  it('면마다 세 장이 있고 남는 파일이 없다', () => {
    const files = [...NOODLES.flatMap(({ id }) => NOODLE_VIEWS.map((view) => `${view}-${id}.webp`)), ...EATEN, 'strands.webp', 'rod.webp', 'hang-phone.webp', 'taste.webp']
    expect(readdirSync(DIR).sort()).toEqual(files.sort())
  })

  it('한 장 140KB, 모두 합쳐 3MB를 넘지 않는다', () => {
    const sizes = readdirSync(DIR).map((file) => statSync(resolve(DIR, file)).size)
    expect(Math.max(...sizes)).toBeLessThanOrEqual(140_000)
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThanOrEqual(3_000_000)
  })

  it('글꼴은 두 화면에 쓰는 글자만 담아 120KB를 넘지 않는다', () => {
    expect(statSync(resolve(PUBLIC, 'fonts/noodles-sans.woff2')).size).toBeLessThanOrEqual(120_000)
  })

  it('대체 글이 두 언어이고, 받은 사진은 출처가 있다', () => {
    expect(noodlePhoto({ id: 'jung', view: 'fin', lang: 'ko', name: '중면' }).alt).toMatch(HANGUL)
    expect(noodlePhoto({ id: 'jung', view: 'fin', lang: 'en', name: 'Medium wheat' }).alt).not.toMatch(HANGUL)
    NOODLE_CREDITS.forEach((credit) => {
      expect(credit.source).toMatch(/^https:\/\//)
      expect(existsSync(resolve(PUBLIC, credit.src))).toBe(true)
    })
  })
})
