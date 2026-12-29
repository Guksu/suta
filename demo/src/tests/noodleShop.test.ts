import { existsSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { boardCells, findNoodles, KINDS, listOf, nearFive, NOODLES, noodleOf, packsOf, sortNoodles, stepFrom, whenOf } from '../demos/screen-kit/noodleData'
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

  it('갈래의 개수를 더하면 전체이고, 어느 갈래에도 면이 있다', () => {
    const counts = KINDS.map(({ id }) => listOf({ kind: id }).length)
    expect(counts.every((count) => count > 0)).toBe(true)
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(30)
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

describe('서른가락 — 표본판', () => {
  // 제목 두 칸 + 면 하나에 한 칸 + 장면 하나에 네 칸. 여섯 열·네 열 어느 폭에서도 마지막 줄이 꽉 찬다
  it.each(['all', ...KINDS.map(({ id }) => id)] as const)('%s — 여섯 열과 네 열 모두 빈칸이 없다', (kind) => {
    const cells = boardCells({ items: listOf({ kind }), kind })
    const size = 2 + cells.reduce((sum, cell) => sum + (cell.type === 'scene' ? 4 : 1), 0)
    expect(size % 6).toBe(0)
    expect(size % 4).toBe(0)
  })

  // 개수가 맞아도 장면의 자리가 틀리면 가운데에 구멍이 난다 — 브라우저의 dense 채우기를 그대로 따라가 본다
  it.each(['all', ...KINDS.map(({ id }) => id)] as const)('%s — 두·네·여섯 열에 놓아도 구멍이 없다', (kind) => {
    const cells = boardCells({ items: listOf({ kind }), kind })
    for (const columns of [2, 4, 6]) {
      const used = new Set<string>()
      const put = ({ wide, tall }: { wide: number; tall: number }) => {
        for (let row = 0; ; row += 1)
          for (let column = 0; column + wide <= columns; column += 1) {
            const spots = Array.from({ length: wide * tall }, (_, at) => `${row + Math.floor(at / wide)}:${column + (at % wide)}`)
            if (spots.some((spot) => used.has(spot))) continue
            spots.forEach((spot) => used.add(spot))
            return
          }
      }
      put({ wide: 2, tall: 1 })
      cells.forEach(({ type }) => put(type === 'scene' ? { wide: 2, tall: 2 } : { wide: 1, tall: 1 }))
      const rows = Math.max(...[...used].map((spot) => Number(spot.split(':')[0]))) + 1
      expect({ columns, used: used.size }).toEqual({ columns, used: rows * columns })
    }
  })

  it('면의 차례는 장면이 끼어도 바뀌지 않는다', () => {
    const ids = boardCells({ items: NOODLES, kind: 'all' }).flatMap((cell) => (cell.type === 'noodle' ? [cell.noodle.id] : []))
    expect(ids).toEqual(NOODLES.map(({ id }) => id))
  })

  it('찾은 결과에는 장면을 끼우지 않는다', () => {
    expect(boardCells({ items: findNoodles({ items: NOODLES, words: '쑥' }), kind: 'all', words: '쑥' }).every(({ type }) => type === 'noodle')).toBe(true)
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
  it('지금 보는 면을 가운데에 두고 다섯이다', () => {
    expect(nearFive('jung').map(({ id }) => id)).toEqual(['naeng', 'beet', 'jung', 'heukmi', 'memil'])
  })

  it('양 끝에서도 다섯이고 지금 보는 면이 들어 있다', () => {
    expect(nearFive('sil').map(({ id }) => id).indexOf('sil')).toBe(0)
    expect(nearFive('belt').map(({ id }) => id).indexOf('belt')).toBe(4)
    expect(nearFive('sil')).toHaveLength(5)
  })

  it('폭과 삶는 시간의 차이를 말한다', () => {
    const jung = noodleOf('jung')
    expect(stepFrom({ from: jung, to: noodleOf('somyeon'), lang: 'ko' })).toBe('0.3mm 가늘고 1분 빨라요')
    expect(stepFrom({ from: jung, to: noodleOf('kal'), lang: 'ko' })).toBe('2.8mm 굵고 3분 더 걸려요')
    expect(stepFrom({ from: jung, to: noodleOf('memil'), lang: 'ko' })).toBe('0.3mm 굵고 시간은 같아요')
    expect(stepFrom({ from: noodleOf('kal'), to: noodleOf('sigeumchi'), lang: 'ko' })).toBe('폭도 시간도 같아요')
    expect(stepFrom({ from: noodleOf('ssal'), to: noodleOf('tongkal'), lang: 'ko' })).toBe('폭은 같고 5분 더 걸려요')
    expect(stepFrom({ from: jung, to: noodleOf('somyeon'), lang: 'en' })).toBe('0.3mm thinner, 1 min faster')
    expect(stepFrom({ from: noodleOf('kal'), to: noodleOf('sigeumchi'), lang: 'en' })).toBe('Same width, same time')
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

  it('면마다 세 장이 있고 남는 파일이 없다', () => {
    const files = [...NOODLES.flatMap(({ id }) => NOODLE_VIEWS.map((view) => `${view}-${id}.webp`)), 'taste.webp', 'japchae.webp']
    expect(readdirSync(DIR).sort()).toEqual(files.sort())
  })

  it('한 장 90KB, 모두 합쳐 3MB를 넘지 않는다', () => {
    const sizes = readdirSync(DIR).map((file) => statSync(resolve(DIR, file)).size)
    expect(Math.max(...sizes)).toBeLessThanOrEqual(90_000)
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThanOrEqual(3_000_000)
  })

  it('대체 글이 두 언어이고, 받은 사진은 출처가 있다', () => {
    expect(noodlePhoto({ id: 'jung', view: 'end', lang: 'ko', name: '중면' }).alt).toMatch(HANGUL)
    expect(noodlePhoto({ id: 'jung', view: 'end', lang: 'en', name: 'Medium wheat' }).alt).not.toMatch(HANGUL)
    NOODLE_CREDITS.forEach((credit) => {
      expect(credit.source).toMatch(/^https:\/\//)
      expect(existsSync(resolve(PUBLIC, credit.src))).toBe(true)
    })
  })
})
