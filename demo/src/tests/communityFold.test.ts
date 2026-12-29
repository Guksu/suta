import { describe, expect, it } from 'vitest'
import { FOLD_START, foldNext } from '@skills/screen-kit/assets/communityFeed'

/* 떠 있는 글쓰기 버튼 — 내려 읽는 동안에는 아이콘 원으로 접혀 글과 공감 수를 가리지 않는다 */

describe('foldNext — 떠 있는 버튼을 접고 펴기', () => {
  const run = (tops: number[], max = 1000) => tops.reduce((state, top) => foldNext({ state, top, max }), FOLD_START)

  it('24 이상 내려가면 접히고, 그보다 적게 움직이면 그대로다', () => {
    expect(run([0, 23]).folded).toBe(false)
    expect(run([0, 24]).folded).toBe(true)
    expect(run([0, 10, 20, 30]).folded).toBe(true)
  })

  it('위로 올리면 다시 펼친다 — 손가락 떨림(8 미만)에는 반응하지 않는다', () => {
    expect(run([0, 300, 295]).folded).toBe(true)
    expect(run([0, 300, 290]).folded).toBe(false)
  })

  it('올렸다가 다시 내리면 그 자리부터 24를 센다', () => {
    expect(run([0, 300, 200, 220]).folded).toBe(false)
    expect(run([0, 300, 200, 224]).folded).toBe(true)
  })

  it('맨 위에서는 늘 펼친 꼴이고, 끝에서 튕기는 스크롤은 세지 않는다', () => {
    expect(run([0, 300, 0]).folded).toBe(false)
    expect(run([0, -60, 0, 20]).folded).toBe(false)
    // 끝(1000)을 지나 1060까지 끌었다가 되돌아온 것은 위로 올린 것이 아니다
    expect(run([0, 1060, 1000]).folded).toBe(true)
  })
})
