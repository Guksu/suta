import { findUnchainedWeight } from '../../../scripts/lib/weightTokenChain'

const values = (css: string) => findUnchainedWeight(css).map((found) => found.value)

describe('weightTokenChain — 글자 굵기가 토큰을 거치는가', () => {
  it('맨 숫자를 잡는다 — SUIT처럼 획이 가는 글꼴에서 토큰만 한 단계 올라가 그 부품만 가늘게 남는다', () => {
    expect(findUnchainedWeight('.button {\n  font-weight: 600;\n}')).toEqual([{ line: 2, value: '600', text: 'font-weight: 600;' }])
    expect(values('.a {\n  font-weight: bold;\n}')).toEqual(['bold'])
  })

  it('공개 변수의 기본값이 숫자로 끝나도 잡는다', () => {
    expect(values('.a {\n  font-weight: var(--tab-weight, 600);\n}\n.b {\n  --tab-weight: 700;\n}')).toEqual(['600', '700'])
  })

  it('굵기 토큰을 거친 사슬과 inherit은 통과한다', () => {
    expect(values('.a {\n  font-weight: var(--weight-semibold, 600);\n}\n.b {\n  font-weight: var(--tab-weight, var(--weight-semibold, 600));\n}\n.c {\n  font-weight: inherit;\n}')).toEqual([])
  })

  it('같은 줄에 "토큰 밖" 이유가 있거나 주석 안이면 넘어간다', () => {
    expect(values('.a {\n  font-weight: 800; /* 토큰 밖: 상표 글자 */\n}\n/* .b { font-weight: 600; } */')).toEqual([])
  })
})
