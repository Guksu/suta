import { globSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// 유리는 뒤에 무엇이 지나갈지 모른다. 어두운 유리 + 흰 글자는 뒤가 순백이어도 읽혀야 한다(4.5:1).
// 흐림과 채도 올리기는 순백보다 밝게 만들 수 없으므로, 순백 위에서 합친 색이 가장 나쁜 경우다.

type Rgba = [number, number, number, number]
const WHITE: Rgba = [255, 255, 255, 1]

const css = (file: string) => readFileSync(resolve(__dirname, '../../../skills/suta/patterns', file), 'utf8')
const defaultOf = ({ text, name }: { text: string; name: string }): Rgba => {
  const found = new RegExp(`var\\(${name}, rgba\\(([^)]+)\\)\\)`).exec(text)
  if (!found) throw new Error(`${name}의 기본값을 찾지 못했다`)
  return found[1].split(',').map(Number) as Rgba
}
/** 뒤 색 위에 반투명 색을 얹는다 */
const over = ({ top, back }: { top: Rgba; back: Rgba }): Rgba => [0, 1, 2].map((i) => top[i] * top[3] + back[i] * (1 - top[3])).concat(1) as Rgba
const luminance = ([r, g, b]: Rgba) => {
  const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * x + 0.7152 * y + 0.0722 * z
}
const contrast = ({ text, back }: { text: Rgba; back: Rgba }) => (luminance(text) + 0.05) / (luminance(back) + 0.05)

describe('어두운 유리 — 뒤에 순백이 지나가도 흰 글자가 4.5:1을 넘는다', () => {
  it('glass-surface의 data-tone="dark"', () => {
    const dark = css('glass-surface/assets/glass.css').split(".glass[data-tone='dark'] {")[1].split('}')[0]
    const plate = over({ top: defaultOf({ text: dark, name: '--glass-tint' }), back: WHITE })
    expect(contrast({ text: WHITE, back: plate })).toBeGreaterThanOrEqual(4.5)
  })

  it('glass-nav의 기본 유리 — 고르지 않은 링크의 옅은 글자와 활성 링크의 밝은 칸까지', () => {
    const text = css('glass-nav/assets/glass-nav.css')
    const plate = over({ top: defaultOf({ text, name: '--gnav-tint' }), back: WHITE })
    const opacity = Number(/\.gnav-links a \{[^}]*opacity: ([\d.]+)/.exec(text)?.[1] ?? 1)
    expect(contrast({ text: over({ top: [255, 255, 255, opacity], back: plate }), back: plate })).toBeGreaterThanOrEqual(4.5)
    const active = over({ top: defaultOf({ text, name: '--gnav-active-bg' }), back: plate })
    expect(contrast({ text: WHITE, back: active })).toBeGreaterThanOrEqual(4.5)
  })

  it('두 패턴의 어두운 유리는 같은 값이다 — 바와 그 아래의 카드가 한 재질로 보인다', () => {
    const dark = css('glass-surface/assets/glass.css').split(".glass[data-tone='dark'] {")[1].split('}')[0]
    expect(defaultOf({ text: css('glass-nav/assets/glass-nav.css'), name: '--gnav-tint' })).toEqual(defaultOf({ text: dark, name: '--glass-tint' }))
  })
})

describe('흐림 — 사파리 17 이하는 -webkit- 이름만 안다', () => {
  const root = resolve(__dirname, '../../../skills/suta/patterns')
  const files = globSync('*/assets/*.css', { cwd: root }).filter((file) => /^\s*backdrop-filter:/m.test(css(file)))

  it('흐림을 쓰는 CSS를 찾았다', () => expect(files.length).toBeGreaterThanOrEqual(5))

  it.each(files)('%s — 값마다 -webkit- 짝이 같은 값으로 앞에 있다', (file) => {
    const lines = css(file).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((line) => line.trim()).filter(Boolean)
    const missing = lines.filter((line, i) => line.startsWith('backdrop-filter:') && lines[i - 1] !== `-webkit-${line}`)
    expect(missing).toEqual([])
  })
})
