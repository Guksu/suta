/**
 * layout-audit — suta 토큰의 이름 목록과, 없는 이름을 가려내는 판단 (의존성 0).
 *
 * 왜 필요한가: `padding: var(--space-10) var(--space-4)`에서 --space-10이 어디에도 없으면 브라우저는 그 선언 전체를 버린다.
 * 오류도 경고도 없이 여백이 0이 되고, 색은 물려받은 값이 된다. 화면을 열어 보기 전에는 드러나지 않는다.
 *
 * 이름은 토큰 파일 세 개(layout-tokens.css·tone-presets.css·motion-tokens.css)가 선언한 것과 같다. 토큰을 더하거나 빼면 여기도 고친다(테스트가 비교한다).
 * CSS를 읽지 않고 적어 두는 까닭: 이 검사는 브라우저에서도 돌고, 이 폴더만 복사해 간 프로젝트에는 토큰 파일이 없을 수 있다.
 */

/** 앞머리(--space-…)마다 뒤에 오는 이름 */
const FAMILIES: Record<string, string> = {
  chart: '1 2 3 4 5 6 7 other',
  color:
    'accent accent-active accent-hover accent-soft accent-text canvas danger danger-soft fall icon-muted info info-soft line line-control line-elevated line-strong on-accent on-danger on-info on-success on-warning reward reward-bronze reward-bronze-ink reward-ink reward-silver reward-silver-ink rise success success-soft surface surface-elevated surface-hover surface-subtle text text-secondary text-tertiary warning warning-soft',
  disabled: 'surface text',
  focus: 'ring-color ring-color-inverse ring-offset ring-offset-inset ring-width',
  font: 'mono sans serif',
  gap: 'group item section',
  leading: 'body tight',
  motion:
    'duration-base duration-base-plus duration-fast duration-fast-plus duration-instant duration-page duration-press duration-release duration-slow ease-drawer ease-in-out ease-linear ease-out ease-overshoot exit-ratio press-scale stagger',
  radius: 'button button-small card chip control cta full mark media panel sheet surface tag',
  ratio: 'photo square wide',
  shadow: 'low overlay raised',
  space: '1 2 3 4 5 6 8 12 16',
  text: 'body caption display heading hero meta name price section small title',
  weight: 'bold extrabold medium regular semibold',
  z: 'overlay popover sticky toast viewer',
}
/** 이름이 하나뿐인 앞머리 — --content-…·--page-…는 다른 뜻으로도 흔히 쓰여, 앞머리만 보고 suta의 이름을 잘못 적었다고 할 수 없다 */
const SINGLES = '--band --content-max --control-height --hover-mix --measure --page-inline --scrim --tap-min'

const FAMILY_NAMES = new Map(Object.entries(FAMILIES).map(([family, tails]) => [family, new Set(tails.split(' ').map((tail) => `--${family}-${tail}`))] as const))
export const SUTA_TOKENS: ReadonlySet<string> = new Set([...[...FAMILY_NAMES.values()].flatMap((names) => [...names]), ...SINGLES.split(' ')])

/** 이름의 앞머리가 suta 토큰의 것이면 그 앞머리(space), 아니면 null */
const familyOf = (name: string) => {
  const family = name.match(/^--([a-z]+)-/)?.[1]
  return family != null && FAMILY_NAMES.has(family) ? family : null
}

/** 다른 디자인 체계에서 보기 어려운 이름 — --color-text·--space-4 같은 흔한 이름은 어느 체계의 것인지 말해 주지 않는다 */
const SIGNATURES: ReadonlySet<string> = new Set(
  `--color-accent-soft --color-accent-text --color-icon-muted --color-line-control --color-line-strong --color-surface-hover --color-surface-subtle --color-text-tertiary
   --text-caption --text-hero --text-meta --text-name --text-price --text-section --leading-body --weight-regular
   --radius-control --radius-cta --radius-mark --radius-media --radius-panel --radius-surface --radius-tag
   --gap-group --gap-item --gap-section --control-height --page-inline --tap-min
   --motion-duration-base-plus --motion-duration-fast-plus --motion-duration-press --motion-duration-release --motion-ease-drawer --motion-press-scale`.split(/\s+/),
)
const MIN_SIGNATURES = 3
/** 선언이 이만큼 suta의 것이면 그 앞머리는 suta의 것이다 */
const MIN_OURS = 3
/** 목록의 이만큼을 선언했으면 토큰 파일을 옮긴 것이다 — 제 이름을 아무리 많이 더했어도 */
const FULL_SHARE = 0.7

/** Tailwind 4가 스스로 넣는 테마 변수 — 프로젝트에는 선언이 없다 */
const TAILWIND_TOKEN =
  /^--(?:color-(?:black|white|(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-(?:50|[1-9]00|950))|text-(?:xs|sm|base|lg|[2-9]?xl)(?:--line-height)?|radius-(?:xs|sm|md|lg|[2-4]?xl)|shadow-(?:2xs|xs|sm|md|lg|xl|2xl)|font-(?:sans|serif|mono)|leading-(?:tight|snug|normal|relaxed|loose))$/
const USES_TAILWIND = /@import\s+["']tailwindcss|@tailwind\s|@theme\b|["']tailwindcss["']/

/** 선언이 있는 곳 — names는 선언한 이름, stems는 이름을 이어 붙여 선언한 앞부분(`--space-${n}`) */
export type TokenDeclarations = {
  names: Set<string>
  stems: Set<string>
  tailwind: boolean
}
/** 검사 범위 밖에서 찾은 선언. partial은 다 찾아보지 못했다는 뜻이다 */
export type ProjectTokens = TokenDeclarations & { partial: boolean }

const NAME = '--[A-Za-z_][\\w-]*'
// 앞이 글자면 클래스 이름의 일부다(.tag--color-brand:hover)
const DECLARED = new RegExp(`(?<![\\w-])(${NAME})\\s*:|(['"\`])(${NAME})\\2|@property\\s+(${NAME})`, 'g')
const STEM = /(?<![\w-])(--(?:[\w-]*-)?)(?:[$#@]\{|['"`]\s*\+)/g
/** 바로 앞이 var( 이면 이어 붙여 읽는 것이다 */
const READS = /var\(\s*$/
const QUOTED_WORD = /(['"`])([a-z]+-[\w-]+)\1/g

/** 글(CSS·마크업·스크립트) 하나가 선언한 이름 — `--x:`, 따옴표로 적은 이름(setProperty·style 객체·next/font), @property, 이어 붙인 이름 */
export const declaredTokens = (text: string): TokenDeclarations => {
  const names = new Set<string>()
  const stems = new Set<string>()
  if (!text.includes('--')) return { names, stems, tailwind: USES_TAILWIND.test(text) }
  const code = text.replace(/\/\*[\s\S]*?\*\//g, ' ')
  for (const match of code.matchAll(DECLARED)) names.add(match[1] ?? match[3] ?? match[4])
  for (const match of code.matchAll(STEM)) if (!READS.test(code.slice(Math.max(0, match.index - 12), match.index))) stems.add(match[1])
  // 이름 전체를 이어 붙이면(`--${key}`) 앞머리를 알 수 없다 — 같은 글에 따옴표로 적은 말('space-10')이 그 이름이라고 본다
  if (stems.delete('--')) for (const match of code.matchAll(QUOTED_WORD)) names.add(`--${match[2]}`)
  return { names, stems, tailwind: USES_TAILWIND.test(text) }
}

export const mergeDeclarations = (all: TokenDeclarations[]): TokenDeclarations => ({
  names: new Set(all.flatMap(({ names }) => [...names])),
  stems: new Set(all.flatMap(({ stems }) => [...stems])),
  tailwind: all.some(({ tailwind }) => tailwind),
})

const USED = new RegExp(`var\\(\\s*(${NAME})\\s*([,)])|[\\w-]\\((${NAME})\\)`, 'g')

/** 글 하나가 쓴 이름 — bare는 대체값 없이 쓴 것 */
const usedTokens = (text: string) => {
  const used = new Set<string>()
  const bare = new Set<string>()
  if (text.includes('--')) {
    for (const match of text.replace(/\/\*[\s\S]*?\*\//g, ' ').matchAll(USED)) {
      const name = match[1] ?? match[3]
      used.add(name)
      if (match[2] !== ',') bare.add(name)
    }
  }
  return { used, bare }
}

/** missing은 알릴 이름, absent는 선언을 찾지 못한 이름 전부(남의 체계일 수도 있는 것까지), declared는 찾은 선언 */
export type MissingTokens = { missing: Set<string>; absent: string[]; declared: Set<string> }

/**
 * 없는 토큰의 이름 — suta 토큰의 앞머리를 달았는데 토큰 파일에도, 검사 범위와 프로젝트의 어느 선언에도 없고, 대체값 없이 쓴 것.
 *
 * 앞머리는 suta만 쓰는 것이 아니다(--color-·--space-는 어느 체계에나 있다). 그 앞머리가 suta의 것일 때만 알린다.
 *  - 선언한 이름 가운데 suta의 이름이 셋 이상이고 절반 이상이면 suta의 것이다. 토큰 파일을 통째로 옮겼으면 제 이름을 많이 더했어도 그렇다.
 *  - 제 이름이 더 많으면 그 프로젝트의 체계다. 빠진 이름은 우리가 보지 못하는 곳(npm 패키지·빌드가 만드는 CSS)에 있을 수 있고, 있는지 없는지 가릴 근거가 없어 조용히 둔다.
 *  - 선언이 거의 보이지 않으면(다른 곳에서 불러온다) 화면이 쓰는 이름으로 본다. suta에만 있는 이름을 셋 이상 쓰고, 목록에 없는 이름은 드물어야 한다.
 */
export const missingTokens = ({ texts, project = null }: { texts: string[]; project?: ProjectTokens | null }): MissingTokens => {
  const uses = texts.map(usedTokens)
  const candidates = new Set(uses.flatMap(({ bare }) => [...bare]).filter((name) => familyOf(name) != null && !SUTA_TOKENS.has(name)))
  if (candidates.size === 0) return { missing: candidates, absent: [], declared: new Set() }

  const { names: declared, stems, tailwind } = mergeDeclarations([...texts.map(declaredTokens), ...(project ? [project] : [])])
  const isDeclared = (name: string) => declared.has(name) || [...stems].some((stem) => name.startsWith(stem)) || (tailwind && TAILWIND_TOKEN.test(name))
  const absent = [...candidates].filter((name) => !isDeclared(name))
  if (absent.length === 0) return { missing: new Set(), absent, declared }

  const used = new Set(uses.flatMap((use) => [...use.used]))
  const known = [...used].filter((name) => SUTA_TOKENS.has(name))
  const strange = [...used].filter((name) => familyOf(name) != null && !SUTA_TOKENS.has(name) && !isDeclared(name))
  const speaksSuta = known.filter((name) => SIGNATURES.has(name)).length >= MIN_SIGNATURES && strange.length * 3 <= known.length

  const isOurs = (family: string) => {
    const list = FAMILY_NAMES.get(family) ?? new Set()
    const own = [...declared].filter((name) => familyOf(name) === family)
    const ours = own.filter((name) => list.has(name)).length
    if (ours >= Math.max(2, list.size * FULL_SHARE)) return true
    // 다 찾아보지 못했으면 선언이 더 있을 수 있다 — 토큰 파일이 눈앞에 있을 때만 말한다
    if (project?.partial || own.length > ours * 2) return false
    return ours >= Math.min(MIN_OURS, list.size) || speaksSuta
  }
  const verdicts = new Map([...new Set(absent.map((name) => familyOf(name) as string))].map((family) => [family, isOurs(family)]))
  return { missing: new Set(absent.filter((name) => verdicts.get(familyOf(name) as string))), absent, declared }
}

/** 다른 체계(Tailwind·Material·Bootstrap)의 이름 → 같은 자리의 suta 이름 */
const SAME_ROLE: Record<string, Record<string, string>> = {
  color: {
    background: 'canvas', bg: 'canvas', border: 'line', divider: 'line', outline: 'line-control', input: 'line-control', primary: 'accent', brand: 'accent', point: 'accent',
    foreground: 'text', fg: 'text', ink: 'text', muted: 'text-secondary', 'text-muted': 'text-secondary', 'text-subtle': 'text-tertiary', 'text-primary': 'text', subtle: 'surface-subtle',
    card: 'surface', panel: 'surface', error: 'danger', negative: 'danger', positive: 'success', caution: 'warning', 'on-primary': 'on-accent', 'primary-soft': 'accent-soft', 'accent-subtle': 'accent-soft',
  },
  text: { xs: 'caption', '2xs': 'caption', sm: 'small', base: 'body', md: 'body', lg: 'section', xl: 'heading', '2xl': 'title', '3xl': 'display', '4xl': 'hero', label: 'small', subtitle: 'section', h1: 'title', h2: 'heading', h3: 'section' },
  radius: { xs: 'tag', sm: 'tag', md: 'control', lg: 'card', xl: 'surface', '2xl': 'sheet', pill: 'full', round: 'full', input: 'control', modal: 'surface', badge: 'tag' },
  shadow: { xs: 'low', sm: 'low', md: 'raised', lg: 'overlay', xl: 'overlay', popover: 'raised', modal: 'overlay', card: 'low' },
  weight: { normal: 'regular', light: 'regular', heavy: 'extrabold', black: 'extrabold', strong: 'semibold' },
  z: { modal: 'overlay', dialog: 'overlay', sheet: 'overlay', drawer: 'overlay', dropdown: 'popover', menu: 'popover', tooltip: 'popover', header: 'sticky', nav: 'sticky', bar: 'sticky' },
  leading: { normal: 'body', relaxed: 'body', snug: 'tight', heading: 'tight' },
  font: { body: 'sans', heading: 'sans', code: 'mono' },
}

/** 두 이름의 다른 정도 — 한 글자를 넣고 빼고 바꾸는 횟수 */
const editDistance = (a: string, b: string) => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i]
    for (let j = 1; j <= b.length; j += 1) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

/** 없는 이름 대신 쓸 만한 이름을 둘까지 — 번호는 양옆, 다른 체계의 이름은 같은 자리, 나머지는 글자가 비슷한 것. names는 쓸 수 있는 이름 */
export const nearTokens = ({ name, names }: { name: string; names: ReadonlySet<string> }): string[] => {
  const family = familyOf(name)
  const options = [...names].filter((option) => familyOf(option) === family)
  const numbered = name.match(/^(--[\w-]*-)(\d+)$/)
  if (numbered) {
    const steps = options
      .filter((option) => option.startsWith(numbered[1]) && /^\d+$/.test(option.slice(numbered[1].length)))
      .map((option) => Number(option.slice(numbered[1].length)))
      .sort((a, b) => a - b)
    const target = Number(numbered[2])
    const near = [steps.filter((step) => step < target).at(-1), steps.find((step) => step > target)].filter((step): step is number => step != null)
    if (near.length > 0) return near.map((step) => `${numbered[1]}${step}`)
  }
  const tail = family == null ? name : name.slice(family.length + 3)
  const same = family == null ? null : SAME_ROLE[family]?.[tail]
  if (same != null && names.has(`--${family}-${same}`)) return [`--${family}-${same}`]
  return options
    .map((option) => ({ option, distance: editDistance(name, option) }))
    .filter(({ option, distance }) => distance <= Math.max(2, Math.floor(tail.length / 3)) || name.startsWith(`${option}-`))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 2)
    .map(({ option }) => option)
}
