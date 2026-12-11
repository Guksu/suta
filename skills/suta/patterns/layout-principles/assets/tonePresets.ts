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

export type TonePreset = {
  id: TonePresetId
  label: { ko: string; en: string }
  fit: { ko: string; en: string }
  tokens: TonePresetTokens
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
  },
  'editorial-calm': {
    id: 'editorial-calm',
    label: { ko: '차분한 읽기 · 학습', en: 'Editorial Calm' },
    fit: {
      ko: '기사 · 리뷰 · 문서 · 어학 학습 · 코스처럼 오래 읽고 집중하는 화면',
      en: 'Articles, reviews, docs, and learning screens focused on reading comfort',
    },
    tokens: {
      '--color-surface': '#fdfcf9',
      '--color-canvas': '#f4f1ea',
      '--color-line': '#e5dfd4',
      '--color-text': '#201e1b',
      '--color-text-secondary': '#565149',
      '--color-text-tertiary': '#666056',
      '--color-accent': '#b84824',
      '--color-on-accent': '#ffffff',
      '--color-accent-text': '#a8411f',
      '--color-accent-soft': '#f8ede9',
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
  },
}

/** 화면 성격과 실제 사진 유무로 가장 편안한 톤 프리셋을 고른다. 커머스라도 사진이 없으면 따뜻한 일상 톤으로 휑함을 막는다 */
export const pickTonePreset = ({ kind, hasPhotos = false }: { kind: ScreenDomainKind; hasPhotos?: boolean }): TonePreset => {
  if (kind === 'commerce') return hasPhotos ? TONE_PRESETS['crisp-commerce'] : TONE_PRESETS['warm-everyday']
  if (kind === 'product') return TONE_PRESETS['clean-product']
  if (kind === 'editorial') return TONE_PRESETS['editorial-calm']
  return TONE_PRESETS['warm-everyday']
}

/** 프리셋 하나를 복사해 바로 쓸 수 있는 :root CSS 블록으로 낸다 */
export const formatPresetCss = (id: TonePresetId) => {
  const preset = TONE_PRESETS[id]
  const rows = Object.entries(preset.tokens).map(([key, value]) => `  ${key}: ${value};`)
  return `/* suta 톤 프리셋: ${preset.label.ko} (${preset.id}) */\n:root {\n${rows.join('\n')}\n}\n`
}
