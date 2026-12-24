/**
 * layout-principles — 비주얼 톤 프리셋 3종(의존성 0).
 *
 * 왜 프리셋인가: 브랜드색이 없을 때 무조건 흑백으로 고정하면 사진이 없는 예약·가계부·업무 화면은 와이어프레임처럼 죽어 보인다.
 * 왜 맑은 파랑인가: 예전에는 생활 앱에 베이지 바탕 + 진한 초록을 권했다. 같은 종류의 실제 앱 화면 46장과 나란히 재 보니
 * 베이지 바탕은 한 장도 없었고, 초록은 흰 글자 4.5:1을 지키면 맑기(채도)가 0.125에서 막혀 탁하게 보였다. 파랑은 0.21까지 간다.
 * 사용자가 초안을 보고 파랑을 골랐다(2026-12-24).
 * 표면 4단·선 4단계·상태(hover·active)·시맨틱 4종·등락 색을 라이트·다크 양쪽에서 기준 대비로 맞춘다(테스트가 모든 쌍을 잰다).
 */

export type TonePresetId = 'clean-product' | 'editorial-calm' | 'crisp-commerce'
export type ScreenDomainKind = 'everyday' | 'product' | 'editorial' | 'commerce'
export type ToneTheme = 'light' | 'dark' | 'both'

export type TonePresetTokens = {
  '--color-canvas': string
  '--color-surface': string
  '--color-surface-elevated': string
  '--color-surface-subtle': string
  '--color-line': string
  '--color-line-control': string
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

/** 공통 시맨틱 4종 + 국내 등락 색 — 명도를 맞춰(라이트 L≈0.52·빨강만 0.55, 다크 L≈0.740) 시각 무게가 비슷하다 */
const SEMANTIC_LIGHT = {
  '--color-info': '#0062d6',
  '--color-info-soft': '#e8f2ff',
  '--color-on-info': '#ffffff',
  '--color-success': '#0a7d4b',
  '--color-success-soft': '#e4f5ea',
  '--color-on-success': '#ffffff',
  '--color-warning': '#945a00',
  '--color-warning-soft': '#ffedda',
  '--color-on-warning': '#ffffff',
  '--color-danger': '#cf2626',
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
  'clean-product': {
    id: 'clean-product',
    label: { ko: '맑은 파랑', en: 'Clean Product' },
    fit: {
      ko: '예약 · 생활 · 가계부 · 커뮤니티 앱과 SaaS · 대시보드 · 관리 표처럼 사진이 주인공이 아닌 화면 대부분',
      en: 'Most screens not led by photos — booking, everyday, money and community apps, SaaS, dashboards, admin tables',
    },
    tokens: {
      '--color-canvas': '#f3f4f6',
      '--color-surface': '#ffffff',
      '--color-surface-elevated': '#ffffff',
      '--color-surface-subtle': '#f1f2f4',
      '--color-line': '#eceef0',
      '--color-line-control': '#dfe2e5',
      '--color-line-elevated': 'transparent',
      '--color-line-strong': '#858b92',
      '--color-icon-muted': '#7d838a',
      '--color-surface-hover': '#e9ecef',
      '--color-text': '#1b1d1f',
      '--color-text-secondary': '#54585d',
      '--color-text-tertiary': '#666b71',
      '--color-accent': '#0270ef',
      '--color-on-accent': '#ffffff',
      '--color-accent-text': '#0062d6',
      '--color-accent-soft': '#e8f2ff',
      '--color-accent-hover': '#0163d8',
      '--color-accent-active': '#0057c0',
      ...SEMANTIC_LIGHT,
      '--disabled-surface': '#f1f2f4',
      '--disabled-text': '#666b71',
    },
    darkTokens: {
      '--color-canvas': '#111419',
      '--color-surface': '#1b1f27',
      '--color-surface-elevated': '#232833',
      '--color-surface-subtle': '#272d38',
      '--color-line': '#2d323b',
      '--color-line-control': '#3a404b',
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
      '--color-line-control': '#d9dfe5',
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
      '--color-line-control': '#39414b',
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
      '--color-surface-subtle': '#f2f2f2',
      '--color-line': '#ededed',
      '--color-line-control': '#e0e0e0',
      '--color-line-elevated': 'transparent',
      '--color-line-strong': '#858585',
      '--color-icon-muted': '#767676',
      '--color-surface-hover': '#ebebeb',
      '--color-text': '#181818',
      '--color-text-secondary': '#575757',
      '--color-text-tertiary': '#6a6a6a',
      '--color-accent': '#181818',
      '--color-on-accent': '#ffffff',
      '--color-accent-text': '#181818',
      '--color-accent-soft': '#ebebeb',
      '--color-accent-hover': '#2e2e2e',
      '--color-accent-active': '#404040',
      ...SEMANTIC_LIGHT,
      '--disabled-surface': '#f2f2f2',
      '--disabled-text': '#6a6a6a',
    },
    darkTokens: {
      '--color-canvas': '#121212',
      '--color-surface': '#1c1c1c',
      '--color-surface-elevated': '#242424',
      '--color-surface-subtle': '#292929',
      '--color-line': '#2f2f2f',
      '--color-line-control': '#3d3d3d',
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

/** 화면 성격과 실제 사진 유무로 톤 프리셋을 고른다. 거의 검정은 사진이 색을 채우는 화면에서만 — 커머스라도 사진이 없으면 맑은 파랑이다 */
export const pickTonePreset = ({ kind, hasPhotos = false }: { kind: ScreenDomainKind; hasPhotos?: boolean }): TonePreset => {
  if (kind === 'commerce') return hasPhotos ? TONE_PRESETS['crisp-commerce'] : TONE_PRESETS['clean-product']
  if (kind === 'editorial') return TONE_PRESETS['editorial-calm']
  return TONE_PRESETS['clean-product']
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
