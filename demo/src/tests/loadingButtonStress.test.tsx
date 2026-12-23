import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// 실무 에지 케이스 — 긴 버튼 글자. jsdom은 레이아웃이 없어 폭을 잴 수 없으므로 정본 CSS의 선언을 읽어 지킨다
// (브라우저에서 잰 값: 320px에서 공백 없는 긴 글자는 문서 폭 1,136px → 320px, 줄이 꺾인 진행 문구의 스피너는 8.8×16px → 16×16px)
describe('loading-button.css — 긴 글자', () => {
  // vitest는 demo/에서 돌지만 저장소 루트에서 --root demo로 돌려도 찾는다
  const cssPath = ['../skills', 'skills'].map((skills) => resolve(process.cwd(), skills, 'suta/patterns/loading-button/assets/loading-button.css')).find(existsSync)
  const css = readFileSync(cssPath ?? '', 'utf8')
  /** 주석을 걷고 선택자 하나의 선언 블록을 꺼낸다 */
  const rule = (selector: string) => {
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '')
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return stripped.match(new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`))?.[1] ?? ''
  }

  it('버튼은 담긴 칸보다 넓어지지 않고, 공백 없는 긴 글자(주소·이메일)는 어디서든 꺾인다', () => {
    const button = rule('.loading-button')
    expect(button).toMatch(/max-width:\s*100%/)
    expect(button).toMatch(/overflow-wrap:\s*anywhere/)
  })

  it('진행 문구의 줄이 꺾여도 스피너는 줄어들지 않는다 — 원이 찌그러지지 않는다', () => {
    expect(rule('.loading-button-spinner')).toMatch(/flex:\s*none/)
  })
})
