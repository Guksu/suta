/**
 * layout-principles — 서비스마다 다른 꼴 한 벌(의존성 0).
 *
 * 왜: 브랜드가 없는 프로젝트에서 기본값만 쓰면 서비스가 달라도 한 회사 화면처럼 보인다. 같은 업종의 실제 제품 두 개는
 * 16개 축 중 64%가 달랐는데 suta 0.36 화면끼리는 23%, 같은 회사의 두 쪽은 14%였다(공개 웹 78곳, 2026-12-26).
 * 왜 이름으로 정하나: "어울리는 꼴을 고르라"고 하면 모델은 늘 같은 것을 골랐다(여섯 서비스 모두 각진 모서리). 이름에서 정하면
 * 서비스마다 갈리고, 같은 서비스의 다음 화면은 같은 벌을 받는다.
 * 무엇을 정하지 않나: 색(강조색·무채색)은 톤 프리셋이나 받은 브랜드색이 정한다 — 이름으로 고른 색은 화면의 분류 색·할인 빨강과
 * 어울리지 않았다(사용자 결정 2026-12-26). 글자 크기·굵기 단계·간격·구조는 화면 유형이 정한다(한 회사 안에서도 바뀌는 값이다).
 * 보조 버튼은 어느 서비스나 윤곽선이다 — 회색 면으로 바꾸는 축도 재 봤지만 실제 앱의 보조 행동은 윤곽선이 훨씬 많았다(tone.md 4절).
 *
 * 하루 종일 켜 두는 업무 도구의 바깥 틀과 부속의 꼴은 identityDesk.ts가 따로 정한다(메뉴 수 같은 일의 조건이 먼저다).
 * 명령은 scripts/identity.mjs, 안내는 references/identity.md.
 */
import { FONT, RADIUS, RADIUS_ROLE } from './layoutTokens.ts'

export type CornerId = 'square' | 'soft' | 'round'
export type TabsId = 'line' | 'track'
export type NavId = 'line' | 'fill' | 'solid' | 'pill'
export type IdentityLang = 'ko' | 'en'
export type RadiusRole = Exclude<keyof typeof RADIUS, 'full'> | keyof typeof RADIUS_ROLE

export type Corner = { label: string; weight: number; radius: Record<RadiusRole, number>; tabs: TabsId[]; navs: NavId[] }
export type IdentityFont = { label: string; weight: number; family: string; install: string; imports: string[]; weights?: Record<string, number> }
export type Identity = { corner: CornerId; font: string; tabs: TabsId; nav: NavId }

/** 모서리 세 벌 — 비중은 실제 제품의 버튼 모서리를 센 수(0~4px 18곳·5px 이상 30곳·알약 29곳). 한 제품 안에서는 성격이 이어지므로 섞지 않는다.
 * 중간 벌은 토큰 기본값 그대로다. 각진 벌에는 밑줄 탭만 — 회색 통은 모서리가 둥글어야 통으로 읽힌다. 하단 탭 바의 알약도 같다:
 * 4px 네모로 깔면 고른 칸이 아니라 눌린 버튼처럼 보인다(알약을 쓰는 실제 앱 6곳은 모두 끝이 둥글다) */
export const CORNERS: Record<CornerId, Corner> = {
  square: {
    label: '각진',
    weight: 18,
    radius: { tag: 2, control: 4, card: 4, surface: 8, sheet: 8, button: 4, 'button-small': 4, cta: 4, media: 4, panel: 4, chip: 4, mark: 8 },
    tabs: ['line'],
    navs: ['line', 'fill', 'solid'],
  },
  soft: {
    label: '중간',
    weight: 30,
    radius: { tag: 6, control: 8, card: 12, surface: 16, sheet: 24, button: 8, 'button-small': 6, cta: 12, media: 6, panel: 8, chip: 999, mark: 999 },
    tabs: ['line', 'track'],
    navs: ['line', 'fill', 'solid', 'pill'],
  },
  round: {
    label: '둥근',
    weight: 29,
    radius: { tag: 8, control: 12, card: 20, surface: 24, sheet: 28, button: 999, 'button-small': 999, cta: 999, media: 20, panel: 20, chip: 999, mark: 999 },
    tabs: ['line', 'track'],
    navs: ['line', 'fill', 'solid', 'pill'],
  },
}

export const TABS: Record<TabsId, string> = { line: '밑줄', track: '회색 통' }

/** 하단 탭 바의 꼴 — 비중은 실제 앱의 탭 바에서 센 수다(탭 바가 보이는 23곳: 늘 채움 8·옅은 알약 6·선 4·고른 칸만 채움 4, 색이 든 그림 1은 뺐다).
 * 아이콘을 선으로 그리나 채우나는 제품끼리 70%가 다르고 한 회사 안에서는 같았다 — 화면이 아니라 서비스의 꼴이다.
 * 띄운 바(5곳)는 넣지 않는다: 바로 위에 붙는 주문 바와 함께 설 수 없다. 그리는 것은 bottom-nav.css가 맡는다 */
export const NAVS: Record<NavId, { label: string; weight: number }> = {
  line: { label: '선 아이콘', weight: 4 },
  fill: { label: '고른 칸만 채운 아이콘', weight: 4 },
  solid: { label: '늘 채운 아이콘', weight: 8 },
  pill: { label: '고른 칸 뒤에 옅은 알약', weight: 6 },
}

/** SUIT는 획이 가늘어 600이 다른 글꼴의 500보다 약하다(같은 글자의 잉크 양이 Pretendard 600의 81%). 한 단계씩 올리면 제목과 본문의 차이가 같아진다 */
const LIGHT_STROKE_WEIGHTS = { medium: 600, semibold: 700, bold: 800, extrabold: 900 }

/** UI 글꼴 후보 — 모두 SIL OFL 1.1이고 400·500·600 굵기가 있다. 글꼴은 이름만 적으면 설치된 기기에서만 쓰이므로 파일을 함께 넣는다 */
export const FONTS: Record<IdentityLang, Record<string, IdentityFont>> = {
  ko: {
    pretendard: { label: 'Pretendard', weight: 3, family: '"Pretendard Variable", Pretendard', install: 'pretendard', imports: ['pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'] },
    suit: { label: 'SUIT', weight: 2, family: '"SUIT Variable", SUIT', install: '@sun-typeface/suit', imports: ['@sun-typeface/suit/fonts/variable/woff2/SUIT-Variable.css'], weights: LIGHT_STROKE_WEIGHTS },
    'wanted-sans': { label: 'Wanted Sans', weight: 2, family: '"Wanted Sans Variable", "Wanted Sans"', install: 'wanted-sans', imports: ['wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.css'] },
    'ibm-plex-sans-kr': { label: 'IBM Plex Sans KR', weight: 2, family: '"IBM Plex Sans KR"', install: '@fontsource/ibm-plex-sans-kr', imports: ['400', '500', '600', '700'].map((w) => `@fontsource/ibm-plex-sans-kr/${w}.css`) },
    'noto-sans-kr': { label: 'Noto Sans KR', weight: 2, family: '"Noto Sans KR Variable", "Noto Sans KR"', install: '@fontsource-variable/noto-sans-kr', imports: ['@fontsource-variable/noto-sans-kr/index.css'] },
  },
  en: {
    inter: { label: 'Inter', weight: 3, family: '"Inter Variable", Inter', install: '@fontsource-variable/inter', imports: ['@fontsource-variable/inter/index.css'] },
    'ibm-plex-sans': { label: 'IBM Plex Sans', weight: 2, family: '"IBM Plex Sans"', install: '@fontsource/ibm-plex-sans', imports: ['400', '500', '600', '700'].map((w) => `@fontsource/ibm-plex-sans/${w}.css`) },
    'source-sans-3': { label: 'Source Sans 3', weight: 2, family: '"Source Sans 3 Variable", "Source Sans 3"', install: '@fontsource-variable/source-sans-3', imports: ['@fontsource-variable/source-sans-3/index.css'] },
    'public-sans': { label: 'Public Sans', weight: 2, family: '"Public Sans Variable", "Public Sans"', install: '@fontsource-variable/public-sans', imports: ['@fontsource-variable/public-sans/index.css'] },
    figtree: { label: 'Figtree', weight: 2, family: '"Figtree Variable", Figtree', install: '@fontsource-variable/figtree', imports: ['@fontsource-variable/figtree/index.css'] },
  },
}

const SYSTEM_FONTS = FONT.sans.slice(FONT.sans.indexOf('-apple-system'))

const fontOf = (id: string): IdentityFont => FONTS.ko[id] ?? FONTS.en[id]

// MurmurHash3(x86 32비트) — 비슷한 이름도 고르게 흩어진다. 축 이름을 씨앗으로 써서 축끼리 묶이지 않게 한다
const mix = (value: number) => {
  let h = value
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}

const murmur = ({ text, seed }: { text: string; seed: number }) => {
  const bytes = new TextEncoder().encode(text)
  let h = seed
  for (let i = 0; i < bytes.length; i += 4) {
    let k = bytes[i] | ((bytes[i + 1] ?? 0) << 8) | ((bytes[i + 2] ?? 0) << 16) | ((bytes[i + 3] ?? 0) << 24)
    k = Math.imul(k, 0xcc9e2d51)
    k = (k << 15) | (k >>> 17)
    h ^= Math.imul(k, 0x1b873593)
    h = (h << 13) | (h >>> 19)
    h = (Math.imul(h, 5) + 0xe6546b64) | 0
  }
  return mix(h ^ bytes.length)
}

/** 같은 서비스는 같은 벌 — 띄어쓰기·대소문자·한글 조합 방식의 차이를 지운다(한국어 이름은 요청마다 띄어쓰기가 흔들린다) */
export const normalizeName = (name: string) => name.normalize('NFC').replace(/\s+/g, '').toLowerCase()

/** 이름과 축에서 0 이상 1 미만의 수 하나 */
export const drawOf = ({ name, axis }: { name: string; axis: string }) => murmur({ text: name, seed: murmur({ text: axis, seed: 0 }) }) / 2 ** 32

/** 후보마다 따로 뽑아 차례를 세운다(비중 있는 순위 뽑기) — 후보 하나가 빠져도 나머지의 차례가 그대로라, 메뉴나 상품이 늘었다고 틀이 바뀌지 않는다. 업무 틀(identityDesk.ts)과 가게(identityShop.ts)가 쓴다 */
export const rankOf = <T extends string>({ name, axis, options }: { name: string; axis: string; options: Array<[T, number]> }): T[] =>
  options
    .map(([id, weight]) => ({ id, score: Math.log(Math.max(drawOf({ name, axis: `${axis}:${id}` }), Number.EPSILON)) / weight }))
    .sort((a, b) => b.score - a.score)
    .map((one) => one.id)

const pick = <T,>({ name, axis, options }: { name: string; axis: string; options: Array<[T, number]> }): T => {
  const total = options.reduce((sum, [, weight]) => sum + weight, 0)
  let rest = drawOf({ name, axis }) * total
  for (const [value, weight] of options) {
    rest -= weight
    if (rest < 0) return value
  }
  return options[options.length - 1][0]
}

/** 후보를 다시 뽑는 횟수의 상한 — 다 정해 준 벌이면 다른 후보가 없으므로 여기서 멈춘다 */
const MAX_DRAWS = 200

/**
 * 서비스 이름 → 꼴 한 벌. 같은 이름은 늘 같은 벌이다.
 * variant를 올리면 앞 후보와 겹치지 않는 다음 후보를 준다(사용자가 다른 꼴을 원할 때).
 * fixed는 받은 근거(로고의 모서리, 정해진 글꼴)다 — 그대로 두고 나머지만 정한다.
 * 하단 탭 바의 꼴(nav)은 따로 정해 얹는다: 후보를 가르는 데 넣으면 이 축이 없을 때 받은 다음 후보가 다른 모서리·글꼴로 바뀐다.
 */
export const pickIdentity = ({ name, variant = 1, lang = 'ko', fixed = {} }: { name: string; variant?: number; lang?: IdentityLang; fixed?: Partial<Identity> }): Identity => {
  const base = normalizeName(name)
  // 탭만 받은 근거로 고정했으면 그 탭을 쓸 수 있는 모서리에서만 고른다
  const corners = (Object.keys(CORNERS) as CornerId[]).filter((id) => fixed.tabs == null || CORNERS[id].tabs.includes(fixed.tabs))
  const seen: string[] = []
  let current: Identity | null = null
  for (let draw = 1; draw <= MAX_DRAWS; draw += 1) {
    const seed = draw === 1 ? base : `${base}#${draw}`
    const corner = fixed.corner ?? pick({ name: seed, axis: 'corner', options: corners.map((id) => [id, CORNERS[id].weight]) })
    const shape: Omit<Identity, 'nav'> = {
      corner,
      font: fixed.font ?? pick({ name: seed, axis: 'font', options: Object.entries(FONTS[lang]).map(([id, font]) => [id, font.weight]) }),
      tabs: fixed.tabs ?? pick({ name: seed, axis: 'tabs', options: CORNERS[corner].tabs.map((id) => [id, 1]) }),
    }
    const key = JSON.stringify(shape)
    if (seen.includes(key)) continue
    seen.push(key)
    current = { ...shape, nav: fixed.nav ?? pick({ name: seed, axis: 'nav', options: CORNERS[corner].navs.map((id) => [id, NAVS[id].weight]) }) }
    if (seen.length === variant) return current
  }
  return current as Identity
}

/** 데모·React에서 스타일로 바로 붙일 때 — CSS 변수 이름 → 값 */
export const identityTokens = (identity: Identity): Record<string, string> => ({
  '--font-sans': `${fontOf(identity.font).family}, ${SYSTEM_FONTS}`,
  ...Object.fromEntries(Object.entries(fontOf(identity.font).weights ?? {}).map(([step, weight]) => [`--weight-${step}`, `${weight}`])),
  ...Object.fromEntries(Object.entries(CORNERS[identity.corner].radius).map(([role, px]) => [`--radius-${role}`, `${px}px`])),
})

/** 탭과 하단 탭 바의 꼴 — 톤(data-suta-tone)을 붙인 요소에 함께 붙인다. screen-kit.css와 bottom-nav.css가 읽는다 */
export const identityAttributes = (identity: Identity) => ({ 'data-suta-tabs': identity.tabs, 'data-suta-nav': identity.nav })

/** 한 줄 설명 — "둥근 모서리 · SUIT · 회색 통 탭 · 하단 탭 바는 늘 채운 아이콘" */
export const describeIdentity = (identity: Identity) =>
  `${CORNERS[identity.corner].label} 모서리 · ${fontOf(identity.font).label} · ${TABS[identity.tabs]} 탭 · 하단 탭 바는 ${NAVS[identity.nav].label}`

// 이름이 주석을 닫거나 줄을 바꾸면 CSS가 깨진다 — 지우면 남은 글자가 붙어 다시 닫을 수 있어 별표를 모두 뺀다
const inComment = (text: string) => text.replace(/[\r\n]+/g, ' ').replace(/\*/g, '')

/** 프로젝트에 저장할 CSS 한 덩이 — 토큰 파일(layout-tokens.css·tone-presets.css)보다 뒤에 불러온다 */
export const formatIdentityCss = ({ name, identity }: { name: string; identity: Identity }) => {
  const font = fontOf(identity.font)
  const attributes = Object.entries(identityAttributes(identity)).map(([key, value]) => `${key}="${value}"`).join(' ')
  return [
    `/* ${inComment(name)} — ${describeIdentity(identity)}`,
    ` * layout-tokens.css·tone-presets.css 뒤에 불러온다. 색은 여기서 정하지 않는다.`,
    ` * 글꼴 파일: npm i ${font.install} → ${font.imports.map((path) => `import '${path}'`).join('; ')}`,
    ...(font.weights ? [` * 굵기: 획이 가는 글꼴이라 --weight-*를 한 단계 올렸다. font-weight는 숫자가 아니라 토큰으로 적는다`] : []),
    // 선만 그린 아이콘에는 채운 꼴이 없어 속성을 붙여도 그대로다
    ...(identity.nav === 'line' ? [] : [` * 하단 탭 바: 아이콘을 withSolid로 그린다 — <Icon name="home" withSolid /> 또는 iconSvg({ name: 'home', withSolid: true })`]),
    ` * 탭: data-suta-tone을 붙인 요소에 ${attributes} */`,
    ':root {',
    ...Object.entries(identityTokens(identity)).map(([key, value]) => `  ${key}: ${value};`),
    '}',
    '',
  ].join('\n')
}

/** DESIGN.md에 적을 줄 — 다음 화면이 같은 벌을 이어받게 한다 */
export const formatIdentityNote = ({ name, identity }: { name: string; identity: Identity }) => {
  const { label, radius } = CORNERS[identity.corner]
  const font = fontOf(identity.font)
  const pill = (px: number) => (px >= 999 ? '알약' : `${px}px`)
  return [
    `## 서비스의 꼴 — ${inComment(name)}`,
    `- 모서리: ${label} 벌 — 버튼 ${pill(radius.button)}, 하단 큰 버튼 ${pill(radius.cta)}, 입력칸 ${radius.control}px, 사진 ${radius.media}px, 카드 ${radius.card}px, 꼬리표 ${radius.tag}px. 다른 벌의 값을 섞지 않는다`,
    `- 글꼴: ${font.label}(\`${font.install}\`, SIL OFL 1.1) 한 벌 — \`--font-sans\``,
    ...(font.weights
      ? [`- 굵기: 획이 가는 글꼴이라 토큰을 한 단계 올렸다 — 이름·보조 버튼 ${font.weights.medium}(\`--weight-medium\`), 제목·금액·주 버튼 ${font.weights.semibold}(\`--weight-semibold\`). 숫자 대신 토큰으로 적는다`]
      : []),
    `- 탭: ${TABS[identity.tabs]}(\`data-suta-tabs="${identity.tabs}"\`)`,
    `- 하단 탭 바: ${NAVS[identity.nav].label}(\`data-suta-nav="${identity.nav}"\`)${identity.nav === 'line' ? '' : '. 아이콘은 `withSolid`로 그린다'}`,
    '- 모든 화면이 이 벌을 쓴다. 색·글자 크기·간격은 화면마다 이 벌로 바꾸지 않는다',
    '',
  ].join('\n')
}
