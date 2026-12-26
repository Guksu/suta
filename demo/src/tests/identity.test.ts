import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { CORNERS, FONTS, formatIdentityCss, formatIdentityNote, identityAttributes, identityTokens, pickIdentity, type Identity } from '@skills/layout-principles/assets/identity'
import { FONT, RADIUS, RADIUS_ROLE } from '@skills/layout-principles/assets/layoutTokens'

const css = readFileSync(resolve(process.cwd(), '../skills/suta/patterns/layout-principles/assets/layout-tokens.css'), 'utf8')
const cli = resolve(process.cwd(), '../skills/suta/scripts/identity.mjs')
const NAMES = Array.from({ length: 400 }, (_, i) => `서비스${i * 7919}`)
const share = <T,>({ list, test }: { list: T[]; test: (item: T) => boolean }) => list.filter(test).length / list.length

describe('identity — 이름에서 꼴 한 벌을 정한다', () => {
  it('같은 이름은 늘 같은 벌이다 — 앞뒤 공백·대소문자·한글 조합 방식이 달라도', () => {
    const first = pickIdentity({ name: 'Moa 살림' })
    expect(pickIdentity({ name: 'Moa 살림' })).toEqual(first)
    expect(pickIdentity({ name: '  moa  살림 ' })).toEqual(first)
    // 한국어 이름은 요청마다 띄어쓰기가 흔들린다
    for (const [spaced, joined] of [['성수 국수집', '성수국수집'], ['모아 살림', '모아살림'], ['Moa 살림', 'moa살림']]) expect(pickIdentity({ name: joined }), joined).toEqual(pickIdentity({ name: spaced }))
    expect(pickIdentity({ name: 'Moa 살림'.normalize('NFD') })).toEqual(first)
  })

  it('색은 정하지 않는다 — 강조색·무채색은 톤 프리셋이나 받은 브랜드색이 정한다', () => {
    expect(Object.keys(pickIdentity({ name: '성수 국수집' })).sort()).toEqual(['corner', 'font', 'tabs'])
    const out = NAMES.slice(0, 40).map((name) => formatIdentityCss({ name, identity: pickIdentity({ name }) })).join('\n')
    expect(out).not.toMatch(/--color-|#[0-9a-f]{3,8}\b|rgb\(|oklch\(/i)
  })

  it('크기·간격도 정하지 않는다 — 화면 유형이 정하는 값이다(굵기 숫자는 획이 가는 글꼴의 보정만)', () => {
    const out = NAMES.slice(0, 40).map((name) => formatIdentityCss({ name, identity: pickIdentity({ name }) })).join('\n')
    expect(out).not.toMatch(/--(text|space|gap|leading|control-height)-/)
  })

  it('모서리 비중은 실제 제품에서 센 수(각진 18·중간 30·둥근 29)를 따른다', () => {
    const picks = NAMES.map((name) => pickIdentity({ name }))
    expect(share({ list: picks, test: (p) => p.corner === 'square' })).toBeCloseTo(18 / 77, 1)
    expect(share({ list: picks, test: (p) => p.corner === 'soft' })).toBeCloseTo(30 / 77, 1)
    expect(share({ list: picks, test: (p) => p.corner === 'round' })).toBeCloseTo(29 / 77, 1)
  })

  it('축끼리 묶이지 않는다 — 한 축이 같아도 다른 축은 제 비중대로 갈린다', () => {
    const picks = NAMES.map((name) => pickIdentity({ name }))
    const track = (list: Identity[]) => share({ list, test: (p) => p.tabs === 'track' })
    const suit = (list: Identity[]) => share({ list, test: (p) => p.font === 'suit' })
    for (const corner of ['soft', 'round'] as const) {
      expect(track(picks.filter((p) => p.corner === corner))).toBeGreaterThan(0.35)
      expect(track(picks.filter((p) => p.corner === corner))).toBeLessThan(0.65)
    }
    for (const corner of ['square', 'soft', 'round'] as const) {
      expect(suit(picks.filter((p) => p.corner === corner))).toBeGreaterThan(0.08)
      expect(suit(picks.filter((p) => p.corner === corner))).toBeLessThan(0.3)
    }
  })

  it('각진 벌의 탭은 밑줄뿐이다 — 회색 통은 모서리가 둥글어야 통으로 읽힌다', () => {
    const square = NAMES.map((name) => pickIdentity({ name })).filter((p) => p.corner === 'square')
    expect(square.length).toBeGreaterThan(50)
    expect(square.every((p) => p.tabs === 'line')).toBe(true)
  })

  it('탭만 고정하면 그 탭을 쓸 수 있는 모서리에서 고른다 — 각진 모서리에 회색 통을 주지 않는다', () => {
    for (const name of NAMES) expect(pickIdentity({ name, fixed: { tabs: 'track' } }).corner).not.toBe('square')
    // 둘 다 받은 근거면 그대로 따른다
    expect(pickIdentity({ name: '모아', fixed: { corner: 'square', tabs: 'track' } })).toMatchObject({ corner: 'square', tabs: 'track' })
  })

  it('다른 후보(variant)는 앞 후보와 겹치지 않는다', () => {
    for (const name of NAMES.slice(0, 30)) {
      const seen = [1, 2, 3, 4].map((variant) => JSON.stringify(pickIdentity({ name, variant })))
      expect(new Set(seen).size).toBe(4)
    }
  })

  it('받은 근거는 그대로 두고 나머지만 정한다 — 각진으로 정했으면 탭도 밑줄이다', () => {
    for (const name of NAMES.slice(0, 40)) {
      expect(pickIdentity({ name, fixed: { corner: 'round', font: 'suit' } })).toMatchObject({ corner: 'round', font: 'suit' })
      expect(pickIdentity({ name, fixed: { corner: 'square' } }).tabs).toBe('line')
    }
  })

  it('다 정해 준 벌은 후보 번호가 커도 끝난다', () => {
    const fixed: Identity = { corner: 'round', font: 'suit', tabs: 'track' }
    expect(pickIdentity({ name: '모아', variant: 5, fixed })).toEqual(fixed)
  })

  it('영어 화면이면 영문 글꼴에서 고른다', () => {
    for (const name of NAMES.slice(0, 30)) expect(Object.keys(FONTS.en)).toContain(pickIdentity({ name, lang: 'en' }).font)
  })
})

describe('identity — 모서리 벌', () => {
  const ROLES = [...Object.keys(RADIUS).filter((role) => role !== 'full'), ...Object.keys(RADIUS_ROLE)]

  it('세 벌 모두 같은 역할을 빠짐없이 정한다', () => {
    for (const corner of Object.values(CORNERS)) expect(Object.keys(corner.radius).sort()).toEqual([...ROLES].sort())
  })

  it('중간 벌은 토큰 기본값과 같다 — 정체성을 정하지 않은 화면은 그대로다', () => {
    const defaults = { ...RADIUS, ...Object.fromEntries(Object.entries(RADIUS_ROLE).map(([role, base]) => [role, RADIUS[base]])) } as Record<string, number>
    for (const [role, px] of Object.entries(CORNERS.soft.radius)) expect(px, role).toBe(defaults[role])
  })

  it('역할 토큰이 CSS에 있고 기본값은 바탕 토큰을 가리킨다', () => {
    for (const [role, base] of Object.entries(RADIUS_ROLE)) expect(css).toMatch(new RegExp(`--radius-${role}:\\s*var\\(--radius-${base}\\);`))
  })

  it('여러 줄이 들어가는 면은 알약이 되지 않는다', () => {
    for (const role of ['tag', 'control', 'card', 'surface', 'sheet', 'media', 'panel'] as const) expect(CORNERS.round.radius[role]).toBeLessThanOrEqual(28)
  })
})

describe('identity — 내보내기', () => {
  const identity: Identity = { corner: 'round', font: 'suit', tabs: 'track' }

  it('CSS 한 덩이에 반경 역할과 글꼴 목록이 모두 있다', () => {
    const out = formatIdentityCss({ name: '모아살림', identity })
    for (const [role, px] of Object.entries(CORNERS.round.radius)) expect(out).toContain(`--radius-${role}: ${px}px;`)
    expect(out).toMatch(/--font-sans: "SUIT Variable", SUIT, /)
    expect(out).toContain('"Apple SD Gothic Neo"')
    expect(out).toContain('npm i @sun-typeface/suit')
    expect(out).toContain('data-suta-tabs="track"')
  })

  it('획이 가는 SUIT만 굵기를 한 단계씩 올린다 — 같은 600이 다른 글꼴의 500보다 가늘어 금액과 제목이 묻힌다', () => {
    const weights = (font: string) => Object.entries(identityTokens({ ...identity, font })).filter(([key]) => key.startsWith('--weight-'))
    expect(weights('suit')).toEqual([['--weight-medium', '600'], ['--weight-semibold', '700'], ['--weight-bold', '800'], ['--weight-extrabold', '900']])
    for (const font of [...Object.keys(FONTS.ko), ...Object.keys(FONTS.en)].filter((id) => id !== 'suit')) expect(weights(font), font).toEqual([])
    expect(formatIdentityCss({ name: '모아살림', identity })).toContain('--weight-semibold: 700;')
  })

  it('이름에 주석을 닫는 글자가 있어도 CSS가 깨지지 않는다', () => {
    for (const name of ['a */ body{display:none} /*', 'x **// body{display:none} /*', 'x *\n/ body{display:none}']) {
      const out = formatIdentityCss({ name, identity })
      expect(out.match(/\/\*/g), name).toHaveLength(1)
      expect(out.match(/\*\//g), name).toHaveLength(1)
      expect(out.replace(/\/\*[\s\S]*?\*\//g, ''), name).not.toContain('display:none')
    }
  })

  it('Pretendard를 고르면 토큰의 글꼴 목록과 같다', () => {
    expect(formatIdentityCss({ name: '모아', identity: { ...identity, font: 'pretendard' } })).toContain(`--font-sans: ${FONT.sans};`)
  })

  it('속성과 DESIGN.md 줄이 같은 결정을 말한다', () => {
    expect(identityAttributes(identity)).toEqual({ 'data-suta-tabs': 'track' })
    const note = formatIdentityNote({ name: '모아살림', identity })
    for (const word of ['둥근', 'SUIT', '회색 통']) expect(note).toContain(word)
    // 굵기를 올린 글꼴만 굵기 줄을 남긴다 — DESIGN.md만 읽는 다음 화면이 600으로 되돌리지 않게
    expect(note).toMatch(/- 굵기: .*600.*700/)
    expect(formatIdentityNote({ name: '모아살림', identity: { ...identity, font: 'inter' } })).not.toContain('- 굵기')
  })

  it('정적 파일로 나뉜 글꼴은 700까지 불러온다 — 랜딩의 큰 제목이 600으로 그려지지 않게', () => {
    for (const font of [FONTS.ko['ibm-plex-sans-kr'], FONTS.en['ibm-plex-sans']]) expect(font.imports.map((path) => path.match(/(\d+)\.css$/)?.[1])).toEqual(['400', '500', '600', '700'])
  })

  it('데모는 명령이 알려 주는 글꼴 파일을 그대로 불러온다', () => {
    const demo = readFileSync(resolve(process.cwd(), 'src/demos/screen-kit/ServiceShape.tsx'), 'utf8')
    for (const font of [...Object.values(FONTS.ko), ...Object.values(FONTS.en)]) for (const path of font.imports) expect(demo).toContain(`import('${path}')`)
  })
})

describe('identity.mjs — 명령', () => {
  const run = ({ args, cwd }: { args: string[]; cwd?: string }) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', cwd })

  it('이름을 주면 CSS를, --design이면 DESIGN.md 줄을, --json이면 값을 낸다', () => {
    const out = execFileSync(process.execPath, [cli, '성수 국수집'], { encoding: 'utf8' })
    expect(out).toContain(formatIdentityCss({ name: '성수 국수집', identity: pickIdentity({ name: '성수 국수집' }) }).trim())
    expect(run({ args: ['성수 국수집', '--design'] }).stdout).toContain('모서리')
    expect(JSON.parse(run({ args: ['성수 국수집', '--json', '--n', '2'] }).stdout).identity).toEqual(pickIdentity({ name: '성수 국수집', variant: 2 }))
  })

  it('이름이 없거나 모르는 값이면 쓰는 법을 알리고 종료 코드 2', () => {
    expect(run({ args: [] }).status).toBe(2)
    const wrong = run({ args: ['모아', '--corner', '동글'] })
    expect(wrong.status).toBe(2)
    expect(wrong.stderr).toContain('square')
    expect(run({ args: ['모아', '--n', '0'] }).status).toBe(2)
    expect(run({ args: ['모아', '--모름'] }).status).toBe(2)
    expect(run({ args: ['모아', '--corner'] }).status).toBe(2)
    // 줄표 하나짜리 옵션을 이름에 붙여 읽으면 엉뚱한 서비스의 벌이 나온다
    expect(run({ args: ['모아', '-n', '2'] }).status).toBe(2)
    expect(run({ args: ['-h'] }).status).toBe(2)
  })

  it('더 줄 후보가 없으면 같은 벌이라고 알린다 — 새 후보로 보고하지 않게', () => {
    const only = run({ args: ['모아', '--corner', 'square', '--font', 'pretendard', '--n', '2'] })
    expect(only.status).toBe(0)
    expect(only.stderr).toContain('1개')
    expect(run({ args: ['모아', '--n', '99'] }).stderr).toContain('25개')
    expect(run({ args: ['모아', '--n', '2'] }).stderr).toBe('')
  })

  it('DESIGN.md가 이미 있으면 먼저 읽으라고 알린다', () => {
    const dir = mkdtempSync(join(tmpdir(), 'suta-identity-'))
    try {
      expect(run({ args: ['모아'], cwd: dir }).stderr).toBe('')
      writeFileSync(join(dir, 'DESIGN.md'), '# DESIGN.md\n')
      const out = run({ args: ['모아'], cwd: dir })
      expect(out.status).toBe(0)
      expect(out.stderr).toContain('DESIGN.md')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
