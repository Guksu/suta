/**
 * layout-principles — 편안한 디자인 비주얼 톤 프리셋 4종(의존성 0).
 *
 * 왜 프리셋인가: 브랜드색이 없을 때 무조건 흑백으로 고정하면 사진이 없는 예약·학습·업무·커뮤니티 화면은
 * 온기와 시각적 닻이 사라져 와이어프레임처럼 죽어 보인다.
 * v0.32.0에서는 4단 표면(canvas·surface·surface-elevated·surface-subtle), 선/아이콘 3단계, 상태(hover·active),
 * OKLCH 균일 명도 시맨틱 4종 + 등락 색을 라이트·다크 양쪽으로 맞춰 440쌍 모두 기준 대비를 통과하게 했다.
 */

export type TonePresetId = 'warm-everyday' | 'clean-product' | 'editorial-calm' | 'crisp-commerce'
export type ScreenDomainKind = 'everyday' | 'product' | 'editorial' | 'commerce'
export type ToneTheme = 'light' | 'dark' | 'both'

export type TonePresetTokens = {
  '--color-canvas': string
  '--color-surface': string
  '--color-surface-elevated': string
  '--color-surface-subtle': string
  '--color-line': string
  '--color-line-elevated': string
  '--color-line-strong': string
  '--color-icon-muted': string
  '--color-surface-hover': string
  '--color-text': string
  '--color-text-secondary': string
  '--color-text-tertiary': string
  '--color-accent': string
  '--color-on-accent': string
  '--color-accent-text': string
  '--color-accent-soft': string
  '--color-accent-hover': string
  '--color-accent-active': string
  '--color-info': string
  '--color-info-soft': string
  '--color-on-info': string
  '--color-success': string
  '--color-success-soft': string
  '--color-on-success': string
  '--color-warning': string
  '--color-warning-soft': string
  '--color-on-warning': string
  '--color-danger': string
  '--color-danger-soft': string
  '--color-on-danger': string
  '--color-rise': string
  '--color-fall': string
  '--disabled-surface': string
  '--disabled-text': string
}

/** 다크 모드에서는 올라온 면(surface)과 내부 서브틀 칸(surface-subtle)이 canvas보다 단계적으로 밝아져 어두운 구멍이 생기지 않는다 */
export type ToneDarkTokens = TonePresetTokens

export type TonePreset = {
  id: TonePresetId
  label: { ko: string; en: string }
  fit: { ko: string; en: string }
  tokens: TonePresetTokens
  darkTokens: ToneDarkTokens
}

/** TDS 2025식 균일 명도 공통 시맨틱 4종 + 국내 등락 색(라이트 L≈0.502, 다크 L≈0.740) */
const SEMANTIC_LIGHT = {
  '--color-info': '#0061bf',
  '--color-info-soft': '#e7f1ff',
  '--color-on-info': '#ffffff',
  '--color-success': '#007749',
  '--color-success-soft': '#e4f5ea',
  '--color-on-success': '#ffffff',
  '--color-warning': '#8c5600',
  '--color-warning-soft': '#ffedda',
  '--color-on-warning': '#ffffff',
  '--color-danger': '#b61e2a',
  '--color-danger-soft': '#ffebe9',
  '--color-on-danger': '#ffffff',
  '--color-rise': '#bc0021',
  '--color-fall': '#005dcb',
} as const

const SEMANTIC_DARK = {
  '--color-info': '#6dadff',
  '--color-info-soft': '#1a2b42',
  '--color-on-info': '#081321',
  '--color-success': '#6cbf91',
  '--color-success-soft': '#182f23',
  '--color-on-success': '#07170e',
  '--color-warning': '#e19a3d',
  '--color-warning-soft': '#342412',
  '--color-on-warning': '#1c1205',
  '--color-danger': '#ff7e79',
  '--color-danger-soft': '#3b1f1e',
  '--color-on-danger': '#240808',
  '--color-rise': '#ff7974',
  '--color-fall': '#74acff',
} as const

export const TONE_PRESETS: Record<TonePresetId, TonePreset> = {
  'warm-everyday': {
    id: 'warm-everyday',
    label: { ko: '따뜻한 일상', en: 'Warm Everyday' },
    fit: {
      ko: '예약 · 생활 · 동네 커뮤니티 · 가계부 · 건강처럼 사진이 적고 친근해야 하는 앱',
      en: 'Everyday consumer apps (booking, community, finance, wellness) without heavy photography',
    },
    tokens: {
      '--color-canvas': '#f5f2ed',
      '--color-surface': '#ffffff',
      '--color-surface-elevated': '#ffffff',
      '--color-surface-subtle': '#f0ece4',
      '--color-line': '#e5dfd5',
      '--color-line-elevated': 'transparent',
      '--color-line-strong': '#8c8477',
      '--color-icon-muted': '#756d62',
      '--color-surface-hover': '#ebe6dd',
      '--color-text': '#1f1c18',
      '--color-text-secondary': '#524c44',
      '--color-text-tertiary': '#635c52',
      '--color-accent': '#008451',
      '--color-on-accent': '#ffffff',
      '--color-accent-text': '#006e43',
      '--color-accent-soft': '#e6f4ec',
      '--color-accent-hover': '#007246',
      '--color-accent-active': '#00603b',
      ...SEMANTIC_LIGHT,
      '--disabled-surface': '#f0ece4',
      '--disabled-text': '#635c52',
    },
    darkTokens: {
      '--color-canvas': '#141210',
      '--color-surface': '#1e1b18',
      '--color-surface-elevated': '#26221e',
      '--color-surface-subtle': '#2c2722',
      '--color-line': '#312c27',
      '--color-line-elevated': 'rgb(255 255 255 / 0.12)',
      '--color-line-strong': '#7c756b',
      '--color-icon-muted': '#938b80',
      '--color-surface-hover': '#292520',
      '--color-text': '#f3efe9',
      '--color-text-secondary': '#c2bab0',
      '--color-text-tertiary': '#9e968b',
      '--color-accent': '#49c892',
      '--color-on-accent': '#0a1b13',
      '--color-accent-text': '#5cd39f',
      '--color-accent-soft': '#173025',
      '--color-accent-hover': '#60d4a2',
      '--color-accent-active': '#3ab682',
      ...SEMANTIC_DARK,
      '--disabled-surface': '#2c2722',
      '--disabled-text': '#9e968b',
    },
  },
  'clean-product': {
    id: 'clean-product',
    label: { ko: '깔끔한 업무 도구', en: 'Clean Product' },
    fit: {
      ko: 'SaaS · 대시보드 · 관리 표 · 작업 목록 · 채용처럼 정보 밀도와 신뢰가 중요한 도구',
      en: 'SaaS, dashboards, admin tables, tasks, and productivity tools',
    },
    tokens: {
      '--color-canvas': '#f2f4f6',
      '--color-surface': '#ffffff',
      '--color-surface-elevated': '#ffffff',
      '--color-surface-subtle': '#eef1f4',
      '--color-line': '#e5e8eb',
      '--color-line-elevated': 'transparent',
      '--color-line-strong': '#7c8796',
      '--color-icon-muted': '#6f7a87',
      '--color-surface-hover': '#e9edf1',
      '--color-text': '#191f28',
      '--color-text-secondary': '#4e5968',
      '--color-text-tertiary': '#616b78',
      '--color-accent': '#1d68e0',
      '--color-on-accent': '#ffffff',
      '--color-accent-text': '#1960d4',
      '--color-accent-soft': '#e7f0fe',
      '--color-accent-hover': '#185bc8',
      '--color-accent-active': '#144fae',
      ...SEMANTIC_LIGHT,
      '--disabled-surface': '#eef1f4',
      '--disabled-text': '#616b78',
    },
    darkTokens: {
      '--color-canvas': '#111419',
      '--color-surface': '#1b1f27',
      '--color-surface-elevated': '#232833',
      '--color-surface-subtle': '#272d38',
      '--color-line': '#2d323b',
      '--color-line-elevated': 'rgb(255 255 255 / 0.12)',
      '--color-line-strong': '#6e7786',
      '--color-icon-muted': '#8a94a5',
      '--color-surface-hover': '#242a34',
      '--color-text': '#f2f4f8',
      '--color-text-secondary': '#b8c1cf',
      '--color-text-tertiary': '#97a1b2',
      '--color-accent': '#68a2ff',
      '--color-on-accent': '#071224',
      '--color-accent-text': '#78acff',
      '--color-accent-soft': '#1a2b44',
      '--color-accent-hover': '#7fb0ff',
      '--color-accent-active': '#5792f0',
      ...SEMANTIC_DARK,
      '--disabled-surface': '#272d38',
      '--disabled-text': '#97a1b2',
    },
  },
  'editorial-calm': {
    id: 'editorial-calm',
    label: { ko: '차분한 읽기 · 학습', en: 'Editorial Calm' },
    fit: {
      ko: '기사 · 리뷰 · 문서 · 어학 학습 · 코스처럼 오래 읽고 집중하는 화면',
      en: 'Articles, reviews, docs, and learning screens focused on reading comfort',
    },
    tokens: {
      '--color-canvas': '#f4f6f8',
      '--color-surface': '#ffffff',
      '--color-surface-elevated': '#ffffff',
      '--color-surface-subtle': '#eef2f5',
      '--color-line': '#e3e8ed',
      '--color-line-elevated': 'transparent',
      '--color-line-strong': '#7b8794',
      '--color-icon-muted': '#6d7987',
      '--color-surface-hover': '#e8edf2',
      '--color-text': '#181d24',
      '--color-text-secondary': '#4b5461',
      '--color-text-tertiary': '#5f6977',
      '--color-accent': '#0078c8',
      '--color-on-accent': '#ffffff',
      '--color-accent-text': '#006ab3',
      '--color-accent-soft': '#e7f3fc',
      '--color-accent-hover': '#0067ad',
      '--color-accent-active': '#005894',
      ...SEMANTIC_LIGHT,
      '--disabled-surface': '#eef2f5',
      '--disabled-text': '#5f6977',
    },
    darkTokens: {
      '--color-canvas': '#111418',
      '--color-surface': '#1a1f26',
      '--color-surface-elevated': '#212730',
      '--color-surface-subtle': '#262d36',
      '--color-line': '#2c333c',
      '--color-line-elevated': 'rgb(255 255 255 / 0.12)',
      '--color-line-strong': '#6e7885',
      '--color-icon-muted': '#8a96a4',
      '--color-surface-hover': '#232932',
      '--color-text': '#f0f4f8',
      '--color-text-secondary': '#b5c0cc',
      '--color-text-tertiary': '#96a1ae',
      '--color-accent': '#5cb5f5',
      '--color-on-accent': '#071622',
      '--color-accent-text': '#6ec0fa',
      '--color-accent-soft': '#162939',
      '--color-accent-hover': '#73c2f8',
      '--color-accent-active': '#4ba4e4',
      ...SEMANTIC_DARK,
      '--disabled-surface': '#262d36',
      '--disabled-text': '#96a1ae',
    },
  },
  'crisp-commerce': {
    id: 'crisp-commerce',
    label: { ko: '사진이 주인공', en: 'Crisp Commerce' },
    fit: {
      ko: '음식 주문 · 커머스 · 숙소 · 갤러리처럼 실제 사진이 화면의 색을 채우는 화면',
      en: 'Commerce, food ordering, and galleries where real photos carry the color',
    },
    tokens: {
      '--color-canvas': '#f4f4f4',
      '--color-surface': '#ffffff',
      '--color-surface-elevated': '#ffffff',
      '--color-surface-subtle': '#efefef',
      '--color-line': '#e6e6e6',
      '--color-line-elevated': 'transparent',
      '--color-line-strong': '#858585',
      '--color-icon-muted': '#717171',
      '--color-surface-hover': '#ebebeb',
      '--color-text': '#181818',
      '--color-text-secondary': '#505050',
      '--color-text-tertiary': '#636363',
      '--color-accent': '#181818',
      '--color-on-accent': '#ffffff',
      '--color-accent-text': '#181818',
      '--color-accent-soft': '#eaeaea',
      '--color-accent-hover': '#2e2e2e',
      '--color-accent-active': '#404040',
      ...SEMANTIC_LIGHT,
      '--disabled-surface': '#efefef',
      '--disabled-text': '#636363',
    },
    darkTokens: {
      '--color-canvas': '#121212',
      '--color-surface': '#1c1c1c',
      '--color-surface-elevated': '#242424',
      '--color-surface-subtle': '#292929',
      '--color-line': '#2f2f2f',
      '--color-line-elevated': 'rgb(255 255 255 / 0.12)',
      '--color-line-strong': '#747474',
      '--color-icon-muted': '#919191',
      '--color-surface-hover': '#262626',
      '--color-text': '#f3f3f3',
      '--color-text-secondary': '#bdbdbd',
      '--color-text-tertiary': '#9b9b9b',
      '--color-accent': '#f0f0f0',
      '--color-on-accent': '#141414',
      '--color-accent-text': '#f0f0f0',
      '--color-accent-soft': '#2e2e2e',
      '--color-accent-hover': '#dcdcdc',
      '--color-accent-active': '#c8c8c8',
      ...SEMANTIC_DARK,
      '--disabled-surface': '#292929',
      '--disabled-text': '#9b9b9b',
    },
  },
}

/** 화면 성격과 실제 사진 유무로 가장 편안한 톤 프리셋을 고른다. 커머스라도 사진이 없으면 따뜻한 일상 톤으로 휑함을 막는다 */
export const pickTonePreset = ({ kind, hasPhotos = false }: { kind: ScreenDomainKind; hasPhotos?: boolean }): TonePreset => {
  if (kind === 'commerce') return hasPhotos ? TONE_PRESETS['crisp-commerce'] : TONE_PRESETS['warm-everyday']
  if (kind === 'product') return TONE_PRESETS['clean-product']
  if (kind === 'editorial') return TONE_PRESETS['editorial-calm']
  return TONE_PRESETS['warm-everyday']
}

const renderRows = (tokens: Record<string, string>) =>
  Object.entries(tokens)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n')

/** 프리셋 하나를 복사해 바로 쓸 수 있는 :root CSS 블록으로 낸다(라이트 기본) */
export const formatPresetCss = (id: TonePresetId) => {
  const preset = TONE_PRESETS[id]
  return `/* suta 톤 프리셋: ${preset.label.ko} (${preset.id}) */\n:root {\n${renderRows(preset.tokens)}\n}\n`
}

/** 프리셋 하나를 light · dark · both(라이트+다크) CSS 블록으로 낸다 */
export const formatPresetBlock = ({ id, theme = 'light' }: { id: TonePresetId; theme?: ToneTheme }) => {
  if (theme === 'light') return formatPresetCss(id)
  const preset = TONE_PRESETS[id]
  const darkBlock = `/* suta 톤 프리셋(다크): ${preset.label.ko} (${preset.id}) */\n:root[data-theme="dark"] {\n  color-scheme: dark;\n${renderRows(preset.darkTokens)}\n}\n`
  if (theme === 'dark') return darkBlock
  return `${formatPresetCss(id)}\n${darkBlock}`
}
