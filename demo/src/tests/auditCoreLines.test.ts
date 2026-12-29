import { describe, expect, it } from 'vitest'
import { lineOf } from '@skills/motion-audit/assets/auditCore'

/** 처음부터 줄바꿈을 세는 정의 — 빠른 길이 이것과 늘 같아야 한다 */
const counted = (text: string, index: number) => text.slice(0, index).split('\n').length

describe('lineOf — 자리의 줄 번호', () => {
  it('줄 끝·줄 처음·빈 글·끝 너머에서도 처음부터 센 값과 같다', () => {
    for (const text of ['', '\n', 'a', 'a\nb', '\n\na\r\nb\n', 'a {\n  b: c;\n}\n\n/* x\ny */ d {}'])
      for (let index = 0; index <= text.length + 2; index += 1) expect(lineOf(text, index), JSON.stringify([text, index])).toBe(counted(text, index))
  })

  it('여러 글을 번갈아 물어도 섞이지 않는다', () => {
    const texts = Array.from({ length: 12 }, (_, at) => `${'\n'.repeat(at)}x\ny`)
    for (const index of [0, 3, 9, 13]) for (const text of texts) expect(lineOf(text, index)).toBe(counted(text, index))
  })

  it('긴 글에서도 물을 때마다 처음부터 세지 않는다 — 부품 CSS를 한 파일에 이으면 1MB가 넘는다', () => {
    const text = '.a { top: 0; }\n'.repeat(70_000)
    const from = performance.now()
    let sum = 0
    for (let at = 0; at < 20_000; at += 1) sum += lineOf(text, at * 50)
    expect(sum).toBeGreaterThan(0)
    expect(performance.now() - from).toBeLessThan(2_000)
  })
})
