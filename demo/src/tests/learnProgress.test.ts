import { curriculum, goalLineShare, goalProgress, lessonSegments, percentOf, ringStroke, streakOf, weekRow } from '@skills/screen-kit/assets/learnProgress'

/* 학습 홈의 진행 판정 — 숫자끼리 맞아야 한다(링의 12분 = "8분 더 하면", 체크된 요일 수 = 연속 기록).
 * 지어낸 견본이라도 서로 어긋나면 판정 모델이 바로 짚는다(화면 관례 "게이미피케이션 — 숫자끼리 맞춘다") */

describe('goalProgress — 오늘 목표 링과 "N분 더 하면"', () => {
  it('한 값과 목표에서 진행률·남은 양을 함께 낸다', () => {
    expect(goalProgress({ done: 12, goal: 20 })).toEqual({ progress: 0.6, over: false, remaining: 8, reached: false })
  })

  it('목표를 넘으면 링은 한 바퀴에서 멈추고 남은 양은 0, 달성', () => {
    expect(goalProgress({ done: 26, goal: 20 })).toEqual({ progress: 1, over: true, remaining: 0, reached: true })
    expect(goalProgress({ done: 20, goal: 20 })).toMatchObject({ remaining: 0, reached: true, over: false })
  })

  it('남은 양은 올려 센다 — 7.5분 했으면 "13분 더"(12.5분을 12분으로 내리면 다 했는데 못 채운다)', () => {
    expect(goalProgress({ done: 7.5, goal: 20 }).remaining).toBe(13)
  })

  it('음수·NaN·목표 0은 0으로 막는다(링이 가득 차거나 "NaN분 더"가 나오지 않게)', () => {
    expect(goalProgress({ done: -3, goal: 20 })).toEqual({ progress: 0, over: false, remaining: 20, reached: false })
    expect(goalProgress({ done: Number.NaN, goal: 20 })).toMatchObject({ progress: 0, remaining: 20 })
    expect(goalProgress({ done: 5, goal: 0 })).toEqual({ progress: 0, over: false, remaining: 0, reached: false })
  })
})

describe('ringStroke — 링의 SVG 값', () => {
  it('지름·선 두께에서 반지름(선 가운데)과 둘레·남은 길이를 낸다', () => {
    const ring = ringStroke({ size: 96, stroke: 10, progress: 0.6 })
    expect(ring.radius).toBe(43)
    expect(ring.circumference).toBeCloseTo(2 * Math.PI * 43, 6)
    expect(ring.offset).toBeCloseTo(2 * Math.PI * 43 * 0.4, 6)
  })

  it('진행률은 0~1로 자른다', () => {
    expect(ringStroke({ size: 96, stroke: 10, progress: 1.4 }).offset).toBe(0)
    expect(ringStroke({ size: 96, stroke: 10, progress: -1 }).offset).toBeCloseTo(2 * Math.PI * 43, 6)
  })
})

describe('lessonSegments — 이어서 하기 카드의 칸 막대', () => {
  it('레슨 수만큼 칸 — 지난 칸·지금 칸·남은 칸', () => {
    expect(lessonSegments({ count: 5, current: 2 })).toEqual(['done', 'done', 'now', 'todo', 'todo'])
  })

  it('시작 전이면 첫 칸이 지금, 다 끝났으면 모두 지남', () => {
    expect(lessonSegments({ count: 3, current: 0 })).toEqual(['now', 'todo', 'todo'])
    expect(lessonSegments({ count: 3, current: 3 })).toEqual(['done', 'done', 'done'])
    expect(lessonSegments({ count: 3, current: 9 })).toEqual(['done', 'done', 'done'])
  })

  it('칸 수가 0이거나 음수면 빈 줄, 지금 칸이 음수면 모두 남음', () => {
    expect(lessonSegments({ count: 0, current: 0 })).toEqual([])
    expect(lessonSegments({ count: -2, current: 0 })).toEqual([])
    expect(lessonSegments({ count: 2, current: -1 })).toEqual(['todo', 'todo'])
  })
})

describe('percentOf — 강의 진도 %', () => {
  it('내림한다 — 다 끝내기 전에는 100%가 나오지 않는다', () => {
    expect(percentOf({ done: 6, total: 13 })).toBe(46)
    expect(percentOf({ done: 199, total: 200 })).toBe(99)
    expect(percentOf({ done: 13, total: 13 })).toBe(100)
  })

  it('총수가 0이면 0, 넘치면 100', () => {
    expect(percentOf({ done: 3, total: 0 })).toBe(0)
    expect(percentOf({ done: 15, total: 13 })).toBe(100)
  })
})

describe('streakOf — 연속 기록', () => {
  // 11월 10일 ~ 12월 2일(23일) 연속, 그 전 10월 1일 ~ 11월 10일 앞의 41일 연속 묶음
  const range = (from: string, days: number) =>
    Array.from({ length: days }, (_, index) => {
      const date = new Date(`${from}T00:00:00Z`)
      date.setUTCDate(date.getUTCDate() + index)
      return date.toISOString().slice(0, 10)
    })
  const doneDates = [...range('2026-09-20', 41), ...range('2026-11-10', 23)]

  it('오늘을 아직 안 했으면 어제까지의 연속 — 자정 전까지 기록이 살아 있다', () => {
    expect(streakOf({ today: '2026-12-03', doneDates })).toEqual({ current: 23, todayDone: false, ifTodayDone: 24, longest: 41 })
  })

  it('오늘 했으면 오늘까지 센다', () => {
    expect(streakOf({ today: '2026-12-02', doneDates })).toEqual({ current: 23, todayDone: true, ifTodayDone: 23, longest: 41 })
  })

  it('어제를 건너뛰었으면 0부터', () => {
    expect(streakOf({ today: '2026-12-05', doneDates })).toMatchObject({ current: 0, ifTodayDone: 1 })
  })

  it('같은 날이 두 번 있어도, 순서가 섞여도 한 번으로 센다', () => {
    expect(streakOf({ today: '2026-12-03', doneDates: ['2026-12-02', '2026-12-01', '2026-12-02T21:10:00+09:00'] })).toMatchObject({ current: 2, longest: 2 })
  })
})

describe('weekRow — 이번 주 요일 줄(월요일 시작)', () => {
  const doneDates = ['2026-11-30', '2026-12-01', '2026-12-02']

  it('한 날·안 한 날·오늘·앞으로의 날', () => {
    expect(weekRow({ today: '2026-12-03', doneDates }).map((day) => [day.date, day.state, day.today])).toEqual([
      ['2026-11-30', 'done', false],
      ['2026-12-01', 'done', false],
      ['2026-12-02', 'done', false],
      ['2026-12-03', 'today', true],
      ['2026-12-04', 'future', false],
      ['2026-12-05', 'future', false],
      ['2026-12-06', 'future', false],
    ])
  })

  it('오늘 했으면 오늘 칸도 한 날(오늘 표시는 따로 남는다), 지난 빈 날은 놓친 날', () => {
    const week = weekRow({ today: '2026-12-02', doneDates: ['2026-11-30', '2026-12-02'] })
    expect(week.map((day) => day.state)).toEqual(['done', 'missed', 'done', 'future', 'future', 'future', 'future'])
    expect(week[2].today).toBe(true)
  })

  it('요일 번호(0 = 일요일)를 함께 준다 — 글자는 부르는 쪽 언어로', () => {
    expect(weekRow({ today: '2026-12-06', doneDates }).map((day) => day.weekday)).toEqual([1, 2, 3, 4, 5, 6, 0])
  })
})

describe('curriculum — 단원과 레슨의 상태(차례대로 듣는 코스)', () => {
  it('끝낸 레슨 수에서 지난·지금·남음, 지금 단원 뒤의 단원은 잠김', () => {
    const result = curriculum({ units: [4, 5, 4], doneCount: 6 })
    expect(result.units.map((unit) => unit.state)).toEqual(['done', 'current', 'locked'])
    expect(result.units[1].lessons).toEqual(['done', 'done', 'now', 'todo', 'todo'])
    expect(result.units[2].lessons).toEqual(['locked', 'locked', 'locked', 'locked'])
    expect(result.current).toEqual({ unit: 1, lesson: 2 })
  })

  it('단원을 잠그지 않는 코스면 남은 단원은 남음', () => {
    const result = curriculum({ units: [2, 2], doneCount: 1, lockUnits: false })
    expect(result.units.map((unit) => unit.state)).toEqual(['current', 'todo'])
    expect(result.units[1].lessons).toEqual(['todo', 'todo'])
  })

  it('단원 끝에서 멈췄으면 다음 단원의 첫 레슨이 지금', () => {
    const result = curriculum({ units: [2, 3], doneCount: 2 })
    expect(result.units.map((unit) => unit.state)).toEqual(['done', 'current'])
    expect(result.current).toEqual({ unit: 1, lesson: 0 })
  })

  it('다 끝냈으면 지금 레슨이 없다', () => {
    const result = curriculum({ units: [2, 1], doneCount: 3 })
    expect(result.units.map((unit) => unit.state)).toEqual(['done', 'done'])
    expect(result.current).toBeNull()
  })

  it('끝낸 수는 0~전체로 자른다', () => {
    expect(curriculum({ units: [2], doneCount: -4 }).current).toEqual({ unit: 0, lesson: 0 })
    expect(curriculum({ units: [2], doneCount: 99 }).current).toBeNull()
  })
})

describe('goalLineShare — 주간 막대의 목표선', () => {
  it('막대 축의 위 끝은 가장 큰 값, 목표선은 그에 대한 비율', () => {
    expect(goalLineShare({ values: [18, 24, 32, 20], goal: 20 })).toEqual({ max: 32, share: 0.625 })
  })

  it('목표가 가장 큰 값보다 크면 축을 목표까지 늘린다 — 선이 그림 밖으로 나가지 않게', () => {
    expect(goalLineShare({ values: [5, 8, null], goal: 20 })).toEqual({ max: 20, share: 1 })
  })

  it('값도 목표도 없으면 0', () => {
    expect(goalLineShare({ values: [null, 0], goal: 0 })).toEqual({ max: 0, share: 0 })
  })
})
