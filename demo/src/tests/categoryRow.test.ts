import { categoryLabelEm, categoryRowGap, categoryRowKind, CATEGORY_LABEL_MAX_EM, CATEGORY_MAX_COUNT } from '@skills/screen-kit/assets/categoryRow'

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

  it('390 화면(앞 여백 16)에서는 기본 간격만으로 여섯째 칸이 반쯤 보인다 — 승인된 초안 그대로', () => {
    expect(categoryRowGap({ available: 374, count: 6 })).toBe(2)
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
