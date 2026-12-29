import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

/**
 * `--_title-font: var(--kit-media-title-font, inherit)`처럼 물려받기로 끝나는 변수는, 공개 변수를 주지 않으면 값이 비어 버린다.
 * 그 변수 하나만 값으로 쓰면(font-family) 물려받은 글꼴이 되어 뜻대로지만, 다른 값과 섞어 쓰면(font: 600 72px / 1 …) 브라우저가 선언 전체를 버린다 —
 * 크기와 굵기까지 사라진다. 데모는 공개 변수를 주어 두어서 화면으로는 드러나지 않는다.
 */
const PATTERNS = resolve(__dirname, '../../../skills/suta/patterns')
const cssFiles = (readdirSync(PATTERNS, { recursive: true }) as string[]).filter((path) => path.endsWith('.css'))
const read = (path: string) => readFileSync(join(PATTERNS, path), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ')
/** 값이 var( … ) 하나뿐인가 — 첫 괄호가 맨 끝에서 닫힌다 */
const isOneVar = (value: string) => {
  let depth = 0
  const end = [...value].findIndex((char) => {
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    return char === ')' && depth === 0
  })
  return value.startsWith('var(') && end === value.length - 1
}
const WIDE = '(?:inherit|initial|unset|revert)'

describe('물려받기로 끝나는 변수', () => {
  it('다른 값과 섞어 쓰지 않는다 — 비면 선언 전체가 사라진다', () => {
    const empty = new Set(cssFiles.flatMap((path) => [...read(path).matchAll(new RegExp(`(--[\\w-]+):\\s*(?:var\\([^;]*,\\s*)?${WIDE}\\)*\\s*;`, 'g'))].map((match) => match[1])))
    expect(empty).toContain('--_title-font')
    const mixed = cssFiles.flatMap((path) =>
      [...read(path).matchAll(/(?<![\w-])([a-z-]+):\s*([^;{}]*var\([^;{}]*)[;}]/g)]
        .filter(([, prop, value]) => {
          if (prop.startsWith('--')) return false
          const uses = [...value.matchAll(/var\((--[\w-]+)\)/g)].some(([, name]) => empty.has(name)) || new RegExp(`,\\s*${WIDE}\\)`).test(value)
          return uses && !isOneVar(value.trim())
        })
        .map(([, prop, value]) => `${path.split('/').at(-1)} ${prop}: ${value.trim()}`),
    )
    expect(mixed).toEqual([])
  })
})
