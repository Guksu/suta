/**
 * layout-principles — 편안한 디자인 비주얼 톤 프리셋 4종(의존성 0).
 *
 * 왜 프리셋인가: 브랜드색이 없을 때 무조건 흑백(#1c1c1c + #f3f3f3)으로 고정하면
 * 사진이 많은 커머스 화면은 괜찮지만, 사진이 없는 예약·학습·업무·커뮤니티 화면은
 * 온기와 시각적 닻이 사라져 와이어프레임처럼 죽어 보인다.
 * 반대로 AI가 임의로 고르는 보라·인디고 그라데이션이나 연노랑 바탕은 AI 슬롭 티가 난다.
 * 화면의 성격에 맞는 검증된 4가지 톤 중 하나를 고르면, 첫 화면부터 편안하고 대비(4.5:1 이상)가 지켜진다.
 */

export type TonePresetId = 'warm-everyday' | 'clean-product' | 'editorial-calm' | 'crisp-commerce'
export type ScreenDomainKind = 'everyday' | 'product' | 'editorial' | 'commerce'
export type ToneTheme = 'light' | 'dark' | 'both'

export type TonePresetTokens = {
  '--color-surface': string
  '--color-canvas': string
  '--color-line': string
  '--color-text': string
  '--color-text-secondary': string
  '--color-text-tertiary': string
  '--color-accent': string
  '--color-on-accent': string
  '--color-accent-text': string
  '--color-accent-soft': string
}

/** 다크 모드에서는 올라온 면(surface)이 바탕(canvas)보다 밝고, 오류·완료·잠김 색도 어두운 면 위 4.5:1 이상으로 다시 맞춘다 */
export type ToneDarkTokens = TonePresetTokens & {
  '--color-danger': string
  '--color-success': string
  '--disabled-surface': string
  '--disabled-text': string
}

export type TonePreset = {
  id: TonePresetId
  label: { ko: string; en: string }
  fit: { ko: string; en: string }
  tokens: TonePresetTokens
  darkTokens: ToneDarkTokens
}

export const TONE_PRESETS: Record<TonePresetId, TonePreset> = {
  'warm-everyday': {
    id: 'warm-everyday',
    label: { ko: '따뜻한 일상', en: 'Warm Everyday' },
    fit: {
      ko: '예약 · 생활 · 동네 커뮤니티 · 가계부 · 건강처럼 사진이 적고 친근해야 하는 앱',
      en: 'Everyday consumer apps (booking, community, finance, wellness) without heavy photography',
    },
    tokens: {
      '--color-surface': '#ffffff',
      '--color-canvas': '#f6f3ee',
      '--color-line': '#e6e0d6',
      '--color-text': '#1f1c18',
      '--color-text-secondary': '#555048',
      '--color-text-tertiary': '#666056',
      '--color-accent': '#008451',
      '--color-on-accent': '#ffffff',
      '--color-accent-text': '#007045',
      '--color-accent-soft': '#e6f3ee',
    },
    darkTokens: {
      '--color-surface': '#1e1c19',
      '--color-canvas': '#141311',
      '--color-line': '#302c26',
      '--color-text': '#f2efe9',
      '--color-text-secondary': '#bab3a7',
      '--color-text-tertiary': '#979084',
      '--color-accent': '#3fc68d',
      '--color-on-accent': '#0d1a14',
      '--color-accent-text': '#4fd49b',
      '--color-accent-soft': '#162921',
      '--color-danger': '#f27474',
      '--color-success': '#4fd49b',
      '--disabled-surface': '#26231f',
      '--disabled-text': '#968f83',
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
      '--color-surface': '#ffffff',
      '--color-canvas': '#f4f5f7',
      '--color-line': '#e4e6eb',
      '--color-text': '#18181b',
      '--color-text-secondary': '#4d515a',
      '--color-text-tertiary': '#636874',
      '--color-accent': '#1b5fd4',
      '--color-on-accent': '#ffffff',
      '--color-accent-text': '#1b5fd4',
      '--color-accent-soft': '#e8effb',
    },
    darkTokens: {
      '--color-surface': '#1a1d24',
      '--color-canvas': '#111317',
      '--color-line': '#2b303b',
      '--color-text': '#eef1f6',
      '--color-text-secondary': '#b0b8c5',
      '--color-text-tertiary': '#8f98a8',
      '--color-accent': '#689eff',
      '--color-on-accent': '#0b1324',
      '--color-accent-text': '#7eadff',
      '--color-accent-soft': '#17233a',
      '--color-danger': '#f27474',
      '--color-success': '#4cc88e',
      '--disabled-surface': '#232730',
      '--disabled-text': '#929bab',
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
      '--color-surface': '#ffffff',
      '--color-canvas': '#f5f7f9',
      '--color-line': '#e4e8ee',
      '--color-text': '#191d23',
      '--color-text-secondary': '#4e5662',
      '--color-text-tertiary': '#636c79',
      '--color-accent': '#0078c8',
      '--color-on-accent': '#ffffff',
      '--color-accent-text': '#006fbc',
      '--color-accent-soft': '#eaf4fc',
    },
    darkTokens: {
      '--color-surface': '#191e24',
      '--color-canvas': '#111418',
      '--color-line': '#2a313c',
      '--color-text': '#eef2f6',
      '--color-text-secondary': '#aeb8c4',
      '--color-text-tertiary': '#8d98a6',
      '--color-accent': '#54b2f5',
      '--color-on-accent': '#091622',
      '--color-accent-text': '#6ec0fa',
      '--color-accent-soft': '#152736',
      '--color-danger': '#f27474',
      '--color-success': '#4cc88e',
      '--disabled-surface': '#222830',
      '--disabled-text': '#909ba9',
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
      '--color-surface': '#ffffff',
      '--color-canvas': '#f3f3f3',
      '--color-line': '#e6e6e6',
      '--color-text': '#1c1c1c',
      '--color-text-secondary': '#525252',
      '--color-text-tertiary': '#686868',
      '--color-accent': '#1c1c1c',
      '--color-on-accent': '#ffffff',
      '--color-accent-text': '#1c1c1c',
      '--color-accent-soft': '#ebebeb',
    },
    darkTokens: {
      '--color-surface': '#1c1c1c',
      '--color-canvas': '#121212',
      '--color-line': '#2e2e2e',
      '--color-text': '#f2f2f2',
      '--color-text-secondary': '#b5b5b5',
      '--color-text-tertiary': '#949494',
      '--color-accent': '#f0f0f0',
      '--color-on-accent': '#141414',
      '--color-accent-text': '#f0f0f0',
      '--color-accent-soft': '#292929',
      '--color-danger': '#f27474',
      '--color-success': '#4cc88e',
      '--disabled-surface': '#242424',
      '--disabled-text': '#949494',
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
