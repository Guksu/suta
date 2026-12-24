import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { categoryLabelEm, categoryRowGap, categoryRowKind, fitCategoryRow, CATEGORY_LABEL_MAX_EM, CATEGORY_MAX_COUNT } from '@skills/screen-kit/assets/categoryRow'

/* 사진 분류 줄을 쓸지, 채운 칩 줄로 그릴지 — 받은 사진·이름 길이·분류 수로 정한다.
 * 이름 폭은 13px 글자가 66px 칸에 한 줄로 드는지를 글자 수로 어림한다(굵게 고른 상태 기준). */

describe('categoryLabelEm — 이름의 폭 어림(글자 크기 배수)', () => {
  it('한글은 한 자가 1em이다', () => {
    expect(categoryLabelEm('칼국수')).toBe(3)
    expect(categoryLabelEm('곁들임')).toBe(3)
  })

  it('가운뎃점·빈칸·붙임표는 좁게 센다', () => {
    expect(categoryLabelEm('국·찌개')).toBeLessThan(4)
    expect(categoryLabelEm('오늘의 국수')).toBeGreaterThan(5)
  })

  it('라틴 글자는 한글보다 좁게 센다 — 대문자·숫자가 소문자보다 넓다', () => {
    expect(categoryLabelEm('Noodles')).toBeLessThan(5)
    expect(categoryLabelEm('Knife-cut')).toBeLessThanOrEqual(CATEGORY_LABEL_MAX_EM)
    expect(categoryLabelEm('Dumplings')).toBeGreaterThan(CATEGORY_LABEL_MAX_EM)
    expect(categoryLabelEm('Ab')).toBeGreaterThan(categoryLabelEm('ab'))
  })
})

describe('categoryRowKind — 사진 분류 줄인가, 칩 줄인가', () => {
  const noodle = [
    { label: '국수', photo: 'janchi.webp' },
    { label: '칼국수', photo: 'deulkkae.webp' },
    { label: '만두', photo: 'mandu.webp' },
    { label: '곁들임', photo: 'gamjajeon.webp' },
  ]

  it('분류마다 사진이 있으면 사진 분류 줄이다', () => {
    expect(categoryRowKind({ categories: noodle })).toBe('photo')
  })

  it('사진이 없는 분류가 섞여도 사진 분류 줄이다 — 그 칸만 회색 원 + 아이콘', () => {
    expect(categoryRowKind({ categories: [...noodle, { label: '음료' }] })).toBe('photo')
    expect(categoryRowKind({ categories: [{ label: '김치', photo: 'a.webp' }, { label: '나물' }, { label: '조림' }, { label: '전' }] })).toBe('photo')
  })

  it('받은 사진이 하나도 없으면 칩 줄이다', () => {
    expect(categoryRowKind({ categories: noodle.map(({ label }) => ({ label })) })).toBe('chips')
  })

  it('빈 문자열 사진은 사진이 아니다', () => {
    expect(categoryRowKind({ categories: [{ label: '국수', photo: '' }, { label: '만두', photo: '  ' }] })).toBe('chips')
  })

  it('이름 하나라도 한 줄(66px)을 넘으면 칩 줄이다', () => {
    expect(categoryRowKind({ categories: [...noodle, { label: '오늘의 국수', photo: 'x.webp' }] })).toBe('chips')
    expect(categoryRowKind({ categories: [{ label: 'Noodles', photo: 'a' }, { label: 'Dumplings', photo: 'b' }] })).toBe('chips')
  })

  it(`분류가 ${CATEGORY_MAX_COUNT}개를 넘으면 칩 줄이다 — 넘겨 찾기 어렵다`, () => {
    const many = Array.from({ length: CATEGORY_MAX_COUNT }, (_, index) => ({ label: `분류${index}`, photo: `${index}.webp` }))
    expect(categoryRowKind({ categories: many })).toBe('photo')
    expect(categoryRowKind({ categories: [...many, { label: '하나 더', photo: 'x.webp' }] })).toBe('chips')
  })

  it('분류가 없으면 칩 줄이다(그릴 사진이 없다)', () => {
    expect(categoryRowKind({ categories: [] })).toBe('chips')
  })

  it('넓은 칸으로 바꿔 쓰면 한도를 넘겨 줄 수 있다', () => {
    expect(categoryRowKind({ categories: [{ label: '오늘의 국수', photo: 'x' }], maxLabelEm: 6 })).toBe('photo')
  })
})

/* 넘기는 줄의 끝 칸 — 칸 폭(66)은 고정이고, 간격만 조금 벌려 마지막에 보이는 칸이 반쯤 잘리게 한다.
 * 칸이 줄에 다 들어가면 간격은 기본(2) 그대로다. available은 줄의 보이는 폭에서 앞 여백을 뺀 값 */
const visibleFraction = ({ available, cell, gap }: { available: number; cell: number; gap: number }) => {
  const step = cell + gap
  const whole = Math.floor(available / step)
  return Math.min(1, (available - whole * step) / cell)
}

describe('categoryRowGap — 끝 칸이 반쯤 보이게 하는 간격', () => {
  it('칸이 다 들어가면 기본 간격이다', () => {
    expect(categoryRowGap({ available: 372, count: 5 })).toBe(2)
    expect(categoryRowGap({ available: 1000, count: 6 })).toBe(2)
  })

  it('390 화면(앞 끝 11 — 본문 여백 16)에서는 기본 간격만으로 여섯째 칸이 반쯤 보인다', () => {
    expect(categoryRowGap({ available: 379, count: 6 })).toBe(2)
  })

  it('넘치는데 끝 칸이 거의 안 보이거나 거의 다 보이면 간격을 벌려 반쯤으로 맞춘다', () => {
    for (const available of [340, 304, 270, 356, 430, 500]) {
      const gap = categoryRowGap({ available, count: 9 })
      expect(gap).toBeGreaterThanOrEqual(2)
      expect(gap).toBeLessThanOrEqual(24)
      const fraction = visibleFraction({ available, cell: 66, gap })
      expect(fraction).toBeGreaterThanOrEqual(0.3)
      expect(fraction).toBeLessThanOrEqual(0.7)
    }
  })

  it('보이는 폭이 칸 하나보다 좁으면 기본 간격이다(맞출 것이 없다)', () => {
    expect(categoryRowGap({ available: 50, count: 4 })).toBe(2)
  })

  it('칸 폭·기본 간격을 바꿔 쓸 수 있다', () => {
    expect(categoryRowGap({ available: 1000, count: 4, cell: 80, minGap: 8 })).toBe(8)
    const gap = categoryRowGap({ available: 330, count: 9, cell: 80, minGap: 8 })
    const fraction = visibleFraction({ available: 330, cell: 80, gap })
    expect(fraction).toBeGreaterThanOrEqual(0.3)
    expect(fraction).toBeLessThanOrEqual(0.7)
  })
})

/* ---------------- JS 없이 — 목록 CSS의 폭 구간 간격 ----------------
 * fitCategoryRow가 붙지 않은 화면(모델이 CSS만 옮긴 단독 HTML)도 끝 칸이 손톱만큼만 보이지 않게,
 * 목록 CSS가 화면 틀(kit) 폭 구간마다 categoryRowGap과 같은 식으로 간격을 정한다. 구간은 사진 격자 홈의 여백 16(앞 끝 11 = 16 − (칸 66 − 원 56) / 2) 기준이다. */
describe('사진 분류 줄 CSS — JS 없이도 끝 칸이 반쯤 걸친다', () => {
  const css = readFileSync(resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets/screen-kit-list.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  // @container kit (min-width: Apx) and (max-width: Bpx) { .kit-categories:has(> :nth-child(K)) { --_kit-category-shown: N; } }
  const bands = [...css.matchAll(/@container kit \(min-width: (\d+)px\) and \(max-width: (\d+)px\) \{\s*\.kit-categories:has\(> :nth-child\((\d+)\)\) \{\s*--_kit-category-shown: (\d+);/g)].map((m) => ({ min: +m[1], max: +m[2], guard: +m[3], shown: +m[4] }))
  const EDGE = 11
  const CELL = 66
  /** CSS가 그리는 간격 — 구간 안이고 칸이 guard개 이상이면 clamp(2, (A - 33) / n - 66, 24), 아니면 2 */
  const cssGap = ({ width, count }: { width: number; count: number }) => {
    const band = bands.find((b) => width >= b.min && width <= b.max && count >= b.guard)
    if (!band) return 2
    return Math.min(24, Math.max(2, (width - EDGE - CELL / 2) / band.shown - CELL))
  }
  const lastVisible = ({ width, count, gap }: { width: number; count: number; gap: number }) => {
    const shown = Array.from({ length: count }, (_, i) => EDGE + i * (CELL + gap)).map((left) => Math.max(0, Math.min(CELL, width - left)))
    return shown.filter((px) => px > 0 && px < CELL)
  }

  it('폭 구간 규칙이 있고 간격은 그 구간의 칸 수로 계산한다(JS가 붙으면 그 값이 앞선다)', () => {
    expect(bands.length).toBeGreaterThanOrEqual(6)
    expect(css).toMatch(/gap: var\(--_kit-category-fit-gap, var\(--_kit-category-band-gap, /)
    expect(css).toMatch(/--_kit-category-band-gap: clamp\(/)
  })

  it('분류가 많으면 320~720 모든 폭에서 categoryRowGap과 같은 간격이다', () => {
    for (let width = 300; width <= 720; width += 1) {
      const js = categoryRowGap({ available: width - EDGE, count: 11 })
      expect({ width, gap: Math.round(cssGap({ width, count: 11 }) * 10) / 10 }).toEqual({ width, gap: js })
    }
  })

  it('390·320 폭은 간격 2(390에서 여섯째 39px, 320에서 다섯째 37px 걸침)', () => {
    expect(cssGap({ width: 390, count: 7 })).toBe(2)
    expect(cssGap({ width: 320, count: 7 })).toBe(2)
    expect(lastVisible({ width: 390, count: 7, gap: 2 })).toEqual([39])
    expect(lastVisible({ width: 320, count: 7, gap: 2 })).toEqual([37])
  })

  it('360 폭의 반찬 가게(칸 일곱) — 여섯째 칸이 9px만 보이던 것을 다섯째 칸이 반쯤 걸치게', () => {
    expect(lastVisible({ width: 360, count: 7, gap: 2 })).toEqual([9])
    const gap = cssGap({ width: 360, count: 7 })
    expect(gap).toBeCloseTo(13)
    const partial = lastVisible({ width: 360, count: 7, gap })
    expect(partial).toHaveLength(1)
    expect(partial[0]).toBeCloseTo(CELL / 2, 0)
  })

  it('칸이 다 들어가는 줄은 간격 2 그대로다 — 넘길 것이 없는데 벌려 넘치게 하지 않는다', () => {
    for (let width = 320; width <= 720; width += 1) {
      for (let count = 2; count <= 11; count += 1) {
        if (count * CELL + (count - 1) * 2 <= width - EDGE) expect({ width, count, gap: cssGap({ width, count }) }).toEqual({ width, count, gap: 2 })
      }
    }
  })
})

describe('fitCategoryRow — 칸을 나중에 그리는 줄', () => {
  it('칸이 없을 때 붙여도, 칸을 그린 뒤(innerHTML·appendChild)에 간격을 다시 맞춘다 — 단독 HTML은 분류 칸을 JS로 그린다', async () => {
    const row = document.createElement('div')
    row.className = 'kit-categories'
    document.body.append(row)
    const detach = fitCategoryRow(row)
    expect(row.style.getPropertyValue('--_kit-category-fit-gap')).toBe('')
    row.innerHTML = '<button class="kit-category">전체</button><button class="kit-category">국수</button>'
    await new Promise((done) => setTimeout(done, 0))
    // jsdom은 폭이 0이라 맞출 것이 없어 기본 간격 2
    expect(row.style.getPropertyValue('--_kit-category-fit-gap')).toBe('2px')
    detach()
    expect(row.style.getPropertyValue('--_kit-category-fit-gap')).toBe('')
    row.innerHTML = '<button class="kit-category">만두</button>'
    await new Promise((done) => setTimeout(done, 0))
    expect(row.style.getPropertyValue('--_kit-category-fit-gap')).toBe('')
    row.remove()
  })
})
