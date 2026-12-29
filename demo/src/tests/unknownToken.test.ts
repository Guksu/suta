import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { auditLayout } from '@skills/layout-audit/assets/auditLayout'
import { SUTA_TOKENS, declaredTokens, nearTokens } from '@skills/layout-audit/assets/tokenNames'

const patterns = resolve(__dirname, '../../../skills/suta/patterns')
const scripts = resolve(__dirname, '../../../skills/suta/scripts')
const read = (path: string) => readFileSync(join(patterns, path), 'utf8')
const TOKENS = read('layout-principles/assets/layout-tokens.css')
const MOTION = read('motion-principles/assets/motion-tokens.css')
const TONES = read('layout-principles/assets/tone-presets.css')

type Source = { file: string; text: string }
const found = (sources: Source[]) => auditLayout(sources).filter((f) => f.rule === 'unknown-token')
/** 토큰 파일과 함께 검사한 화면 하나 */
const withTokens = (text: string, file = 'app.css') => found([{ file: 'tokens.css', text: TOKENS }, { file: 'motion.css', text: MOTION }, { file, text }])
const namesIn = (findings: ReturnType<typeof found>) => findings.map((f) => f.message.match(/--[\w-]+/)?.[0])

describe('unknown-token — 토큰 이름 목록', () => {
  it('검사가 아는 이름은 토큰 파일 세 개가 선언한 이름과 같다', () => {
    const names = [TOKENS, TONES, MOTION].flatMap((css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?<![\w-])(--[\w-]+)\s*:/g)].map((m) => m[1]))
    expect([...SUTA_TOKENS].sort()).toEqual([...new Set(names)].sort())
  })
})

describe('unknown-token — 없는 토큰을 대체값 없이 쓰면 선언이 사라진다', () => {
  it('없는 간격 토큰을 warn으로 알리고 양옆의 이름을 권한다', () => {
    const findings = withTokens('.empty { padding: var(--space-10) var(--space-4); }')
    expect(findings.map((f) => [f.file, f.line, f.severity])).toEqual([['app.css', 1, 'warn']])
    expect(findings[0].message).toContain('--space-10')
    expect(findings[0].message).toContain('padding')
    expect(findings[0].fix).toContain('--space-8')
    expect(findings[0].fix).toContain('--space-12')
    // 편집 후 훅은 warn의 이유 한 줄만 돌려준다 — 고칠 이름이 거기에도 있어야 한다
    expect(findings[0].message).toContain('가까운 이름은 --space-8이나 --space-12')
  })

  it('같은 이름은 파일마다 한 번, 나온 줄을 모두 적는다', () => {
    const findings = withTokens('.a { gap: var(--space-10); }\n.b { color: red; }\n.c {\n  margin: calc(var(--space-10) * 2);\n}\n.d { color: var(--color-border); }')
    expect(findings.map((f) => [f.line, f.lines])).toEqual([[1, [1, 4]], [6, [6]]])
  })

  it('있는 토큰, 대체값이 있는 이름, 앞머리가 다른 이름, 비공개 변수에는 조용하다', () => {
    const css = '.a { padding: var(--space-4) var(--space-10, 40px); color: var(--color-text); width: var(--sidebar); --_x: 1px; margin: var(--_y); inset: var(--spacing-10); gap: var(--space-10,); }'
    expect(withTokens(css)).toEqual([])
  })

  it('주석 속 이름은 보지 않는다', () => {
    expect(withTokens('/* padding: var(--space-10) */\n.a { /* var(--space-14) */ gap: 8px; }')).toEqual([])
    expect(withTokens('// padding: var(--space-10);\n.a { gap: 8px; }', 'a.scss')).toEqual([])
    expect(withTokens("// el.style.padding = 'var(--space-10)'\n/* gap: 'var(--space-14)' */\nexport const a = 1", 'a.ts')).toEqual([])
  })

  it('style 블록·인라인 스타일·Tailwind 임의값·SVG 속성에서도 잡는다', () => {
    const html = ['<style>', '.a { gap: var(--space-10); }', '</style>', '<p style="margin: var(--space-14)">국수</p>', '<div class="p-[var(--space-7)] gap-(--space-9)">국수</div>', '<svg><path fill="var(--color-brand)"/></svg>'].join('\n')
    expect(withTokens(html, 'index.html').map((f) => [f.line, f.message.match(/--[\w-]+/)?.[0]])).toEqual([[2, '--space-10'], [4, '--space-14'], [5, '--space-7'], [5, '--space-9'], [6, '--color-brand']])
  })

  it('JSX 스타일 객체와 스크립트가 넣는 값에서도 잡는다', () => {
    const tsx = ["export const A = ({ on }: { on: boolean }) => (", "  <div style={{ padding: on ? 'var(--space-4)' : 'var(--space-10)' }}>국수</div>", ')'].join('\n')
    expect(withTokens(tsx, 'A.tsx').map((f) => f.line)).toEqual([2])
    const js = ["el.style.padding = 'var(--space-10)'", "el.style.setProperty('gap', 'var(--space-14)')", 'el.innerHTML = `<p style="margin: var(--space-7)">국수</p>`', 'const Box = styled.div`', '  border-radius: var(--radius-huge);', '`'].join('\n')
    expect(withTokens(js, 'a.js').map((f) => f.line)).toEqual([1, 2, 3, 5])
  })

  it('설명 글에 적은 이름은 쓴 것이 아니다', () => {
    expect(withTokens('<p>여백은 <code>padding: var(--space-10)</code>처럼 적으면 사라진다</p>', 'index.html')).toEqual([])
    expect(withTokens("export const note = 'padding: var(--space-10)을 쓰면 사라진다'", 'a.ts')).toEqual([])
    expect(withTokens("export const note = 'var(--space-10) 같은 이름은 없다'", 'a.ts')).toEqual([])
  })

  it('예외 주석을 단 줄은 세지 않는다', () => {
    expect(withTokens('.a {\n  /* layout-audit-ignore: unknown-token — 배포할 때 넣는 토큰 */\n  gap: var(--space-10);\n}')).toEqual([])
    expect(withTokens('.a {\n  /* layout-audit-ignore: unknown-token — 배포할 때 넣는 토큰 */\n  gap: var(--space-10);\n}\n.b { gap: var(--space-10); }').map((f) => f.lines)).toEqual([[5]])
  })
})

describe('unknown-token — 선언이 어디에 있든 찾는다', () => {
  it.each([
    ['다른 CSS', 'b.css', '.sheet { --space-10: 40px; }'],
    ['인라인 스타일', 'index.html', '<main style="--space-10: 40px">국수</main>'],
    ['JSX 스타일 객체', 'A.tsx', "export const A = () => <main style={{ '--space-10': '40px' } as CSSProperties}>국수</main>"],
    ['setProperty', 'a.js', "root.style.setProperty('--space-10', '40px')"],
    ['템플릿 문자열로 넣는 CSS', 'a.ts', 'export const css = `:root { --space-10: 40px }`'],
    ['next/font', 'layout.tsx', "const inter = Inter({ variable: '--space-10' })"],
    ['@property', 'c.css', "@property --space-10 { syntax: '<length>'; inherits: true; initial-value: 40px }"],
    ['이름을 이어 붙인 선언', 'b.js', "for (const n of [10]) root.style.setProperty(`--space-${n}`, `${n * 4}px`)"],
    ['SCSS 반복', 'd.scss', '@each $n in 10, 14 { :root { --space-#{$n}: #{$n * 4px}; } }'],
    ['이름 전체를 이어 붙인 선언', 'e.js', "for (const [k, v] of Object.entries({ 'space-10': '40px' })) root.style.setProperty(`--${k}`, v)"],
  ])('%s', (_, file, text) => {
    const use = { file: 'app.css', text: '.a { gap: var(--space-10); }' }
    expect(found([{ file: 'tokens.css', text: TOKENS }, use, { file, text }])).toEqual([])
    expect(found([{ file: 'tokens.css', text: TOKENS }, use])).toHaveLength(1)
  })

  it('이름이 비슷한 클래스 선택자는 선언이 아니다', () => {
    expect(withTokens('.tag--color-brand:hover { gap: 8px; }\n.a { color: var(--color-brand); }').map((f) => f.line)).toEqual([2])
  })

  it('이어 붙여 읽기만 하는 것은 선언이 아니다', () => {
    expect(withTokens("el.style.gap = `var(--space-${n})`\nel.style.padding = 'var(--space-10)'", 'a.js').map((f) => f.line)).toEqual([2])
  })
})

describe('unknown-token — 남의 체계에는 말하지 않는다', () => {
  it('같은 앞머리로 제 이름을 쓰는 프로젝트의 없는 이름은 알리지 않는다', () => {
    const own = ':root { --color-primary: #05f; --color-border: #ddd; --color-background: #fff; --color-text: #111; --space-xs: 4px; --space-sm: 8px; }'
    expect(found([{ file: 'theme.css', text: own }, { file: 'a.css', text: '.a { color: var(--color-link); gap: var(--space-lg); }' }])).toEqual([])
  })

  it('suta 토큰에 제 이름을 더한 프로젝트는 suta의 앞머리로 본다', () => {
    const extra = `:root { ${Array.from({ length: 40 }, (_, i) => `--color-brand-${i}: #05f;`).join(' ')} }`
    expect(namesIn(found([{ file: 'tokens.css', text: TOKENS }, { file: 'brand.css', text: extra }, { file: 'a.css', text: '.a { color: var(--color-brand-3); background: var(--color-border); }' }]))).toEqual(['--color-border'])
  })

  it('토큰 파일을 함께 주지 않아도, suta의 이름을 쓰는 화면이면 목록과 견줘 알린다', () => {
    const css = '.a { padding: var(--space-10) var(--space-4); color: var(--color-text-tertiary); background: var(--color-surface-subtle); font-size: var(--text-meta); }'
    expect(namesIn(found([{ file: 'a.css', text: css }]))).toEqual(['--space-10'])
  })

  it('어느 체계인지 알 수 없으면 조용하다 — 흔한 이름만 쓰는 화면, 목록에 없는 이름이 많은 화면', () => {
    expect(found([{ file: 'a.css', text: '.a { padding: var(--space-10) var(--space-4); color: var(--color-text); background: var(--color-surface); border-radius: var(--radius-card); }' }])).toEqual([])
    expect(found([{ file: 'a.css', text: '.a { color: var(--color-text-tertiary); background: var(--color-surface-subtle); font-size: var(--text-meta); border-color: var(--color-border); fill: var(--color-brand); stroke: var(--color-link); }' }])).toEqual([])
  })

  it('Tailwind가 스스로 넣는 이름은 알리지 않는다', () => {
    const css = '.a { color: var(--color-red-500); font-size: var(--text-sm); border-radius: var(--radius-lg); gap: var(--space-10); }'
    expect(namesIn(withTokens(`@import "tailwindcss";\n${css}`))).toEqual(['--space-10'])
    expect(namesIn(withTokens(css))).toEqual(['--color-red-500', '--text-sm', '--radius-lg', '--space-10'])
  })
})

describe('nearTokens — 가까운 이름', () => {
  const near = (name: string) => nearTokens({ name, names: SUTA_TOKENS })
  it('번호는 양옆, 다른 체계의 이름은 같은 뜻, 오타는 비슷한 이름을 권한다', () => {
    expect(near('--space-10')).toEqual(['--space-8', '--space-12'])
    expect(near('--space-20')).toEqual(['--space-16'])
    expect(near('--text-sm')).toEqual(['--text-small'])
    expect(near('--color-border')).toEqual(['--color-line'])
    expect(near('--radius-lg')).toEqual(['--radius-card'])
    expect(near('--z-modal')).toEqual(['--z-overlay'])
    expect(near('--weight-semi-bold')).toEqual(['--weight-semibold'])
    expect(near('--color-text-teriary')[0]).toBe('--color-text-tertiary')
  })
  it('프로젝트가 선언하지 않은 이름은 권하지 않는다', () => {
    expect(nearTokens({ name: '--space-10', names: new Set(['--space-4', '--space-6']) })).toEqual(['--space-6'])
  })
})

describe('declaredTokens — 글에서 선언을 찾는다', () => {
  it('선언·따옴표로 적은 이름·이어 붙인 앞부분을 가른다', () => {
    const { names, stems } = declaredTokens("a { --color-x: red; color: var(--color-y); }\nset('--space-9', 1); set(`--chart-${i}`, 2); get(`var(--gap-${i})`)")
    expect([...names].sort()).toEqual(['--color-x', '--space-9'])
    expect([...stems]).toEqual(['--chart-'])
  })
})

// 파일 하나만 검사하면(편집 후 훅은 늘 그렇다) 선언이 다른 파일에 있다 — 알리기 전에 프로젝트에서 찾아본다
describe('unknown-token — 검사 범위 밖의 선언', () => {
  let root: string
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'suta-token-'))
  })
  afterEach(() => rmSync(root, { recursive: true, force: true }))
  const put = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
    return join(root, path)
  }
  const audit = (...args: string[]) => spawnSync(process.execPath, [join(scripts, 'audit.mjs'), ...args], { encoding: 'utf8' }).stdout
  const hook = (file: string) => spawnSync(process.execPath, [join(scripts, 'post-edit-hook.mjs')], { encoding: 'utf8', input: JSON.stringify({ cwd: root, tool_name: 'Edit', tool_input: { file_path: file } }) }).stdout
  const USE = '.a { padding: var(--space-10) var(--space-4); color: var(--color-text-tertiary); background: var(--color-surface-subtle); font-size: var(--text-meta); }'

  it('다른 폴더의 파일이 선언한 이름은 알리지 않는다', () => {
    put('package.json', '{}')
    put('styles/tokens.css', `${TOKENS}\n:root { --space-10: 40px; }`)
    const file = put('src/cart/Cart.css', USE)
    expect(audit(file)).not.toContain('unknown-token')
    expect(hook(file)).toBe('')
  })

  it('프로젝트 어디에도 선언이 없으면 알리고, 프로젝트가 선언한 이름을 권한다', () => {
    put('package.json', '{}')
    put('styles/tokens.css', TOKENS)
    const file = put('src/cart/Cart.css', '.a { padding: var(--space-10); }')
    expect(audit(file)).toContain('unknown-token')
    expect(hook(file)).toContain('unknown-token')
  })

  it('프로젝트가 같은 앞머리로 제 이름을 쓰면 편집 후 훅이 막거나 알리지 않는다', () => {
    put('package.json', '{}')
    put('styles/theme.css', ':root { --space-sm: 8px; --space-md: 16px; --space-lg: 24px; }')
    const file = put('src/cart/Cart.css', '.a { padding: var(--space-10); }')
    expect(hook(file)).toBe('')
  })

  it('화면 하나만 있는 폴더에서 스타일 파일만 줘도 옆의 화면이 선언한 이름을 찾는다', () => {
    put('index.html', '<main style="--space-10: 40px">국수</main>')
    expect(audit(put('css/app.css', USE))).not.toContain('unknown-token')
  })
})
