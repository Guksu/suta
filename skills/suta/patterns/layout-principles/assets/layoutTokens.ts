/* @shared-core layoutTokens.ts origin: layout-principles — 다른 패턴 assets에 복사될 때 이 헤더를 유지한다(저장소 검사가 원본과 해시 비교) */
/**
 * layout-principles — 레이아웃 토큰의 JS 쪽 정본 (의존성 0). layout-tokens.css와 같은 값이다.
 * 레이아웃 검사기(layout-audit)가 같은 척도로 판정하고, 데모·JS 계산(가상 목록 행 높이 등)이 같은 값을 쓰기 위한 것.
 *
 * 두 파일의 값이 어긋나면 검사기와 화면이 다른 척도를 쓰므로, 값을 바꿀 때는 둘 다 바꾼다(테스트가 비교한다).
 */

/**
 * 글꼴 — layout-tokens.css의 --font-sans·--font-serif·--font-mono. UI는 sans 한 벌이고, serif·mono는 업종에 따라 일부 자리에만 쓴다(references/tone.md 5절).
 * sans는 Pretendard(SIL OFL 1.1)를 먼저 찾고 운영체제 한국어 글꼴로 내려간다(파일은 프로젝트에 넣는다).
 */
export const FONT = {
  sans: '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, Roboto, "Helvetica Neue", "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif',
  /** 명조 — 출판·매체의 제목과 긴 글, 공공·브랜드의 큰 제목. Noto Serif KR·나눔명조(SIL OFL 1.1)를 먼저 찾고, 없으면 운영체제 명조(맥 AppleMyungjo, 윈도 바탕)로.
   *  한국어 명조가 없는 기기에서는 라틴 명조가 아니라 고딕 목록으로 내려간다 — 라틴 명조로 내려가면 한글은 고딕, 숫자·영문만 명조로 섞여 그려진다 */
  serif: '"Noto Serif KR", "Nanum Myeongjo", AppleMyungjo, "Apple Myungjo", Batang, "Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, Roboto, "Helvetica Neue", "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif',
  /** 고정폭 — 개발 도구의 코드·키·명령, 자릿수를 맞출 표. D2Coding(SIL OFL 1.1, 한글 포함)을 먼저 찾는다 */
  mono: 'D2Coding, "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
} as const

/** 간격 척도(px) — 키의 숫자 × 4 = px. --space-{키} */
export const SPACE = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 12: 48, 16: 64 } as const

/** 간격의 역할(px) — 묶음 안 ≤ 묶음 사이의 1/2, 구역 사이는 그보다 넓게. sectionWide는 768px 이상, band는 구역 사이 옅은 띠 높이 */
export const GAP = { item: 8, group: 24, section: 32, sectionWide: 48, band: 8 } as const

/** 글자 크기(px) — 역할로 고른다. meta(13)는 목록의 옅은 보조 줄, name(15)은 격자 이름·버튼, price(17)는 상단 바 제목·큰 주 버튼, section(18)은 구역 제목 */
export const TEXT = { caption: 12, meta: 13, small: 14, name: 15, body: 16, price: 17, section: 18, heading: 20, title: 24, display: 30, hero: 40 } as const

export const LEADING = { tight: 1.3, body: 1.45 } as const

/** 굵기 다섯 단계 — 앱·업무 화면은 400·500·600 세 단계만 쓴다. 700·800은 랜딩·매체의 큰 제목 */
export const WEIGHT = { regular: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800 } as const

/** 모서리 반경(px) — 바탕 다섯 값과 완전 둥근 것(full). tag는 꼬리표·칩, control은 입력칸, card는 회색 상자·넓은 화면의 카드, surface는 채운 덩어리·랜딩 그림, sheet는 시트 */
export const RADIUS = { tag: 6, control: 8, card: 12, surface: 16, sheet: 24, full: 999 } as const

/** 반경의 역할 이름 → 기본값으로 쓰는 바탕 토큰. 모서리 벌(identity.ts)이 버튼만 알약으로, 사진만 더 둥글게 바꿀 수 있게 이름을 나눴다.
 * button은 한 줄 버튼·검색칸·시간 칸, button-small은 스테퍼·업무 화면의 36 버튼, cta는 하단 큰 주 버튼, media는 사진, panel은 업무 화면의 흰 카드·표, chip은 거르개 칩·떠 있는 알약 버튼, mark는 분류 아이콘·사진의 원 */
export const RADIUS_ROLE = { button: 'control', 'button-small': 'tag', cta: 'card', media: 'tag', panel: 'control', chip: 'full', mark: 'full' } as const satisfies Record<string, keyof typeof RADIUS>

/** 이미지 비율 — 사이트 전체에서 2~3개만 */
export const RATIO = { square: '1 / 1', photo: '4 / 3', wide: '16 / 9' } as const

/** 색 역할 — 글자 3단계·표면 4단계·선 4단계·보조 아이콘·강조·상태 4종·등락·보상. --color-{이름}(camelCase는 하이픈으로) */
export const COLOR = {
  text: '#181818',
  textSecondary: '#575757',
  textTertiary: '#6a6a6a',
  line: '#ededed',
  lineControl: '#e0e0e0',
  lineElevated: 'transparent',
  lineStrong: '#858585',
  iconMuted: '#767676',
  surface: '#ffffff',
  surfaceElevated: '#ffffff',
  surfaceSubtle: '#f2f2f2',
  surfaceHover: '#ebebeb',
  canvas: '#f4f4f4',
  accent: '#181818',
  onAccent: '#ffffff',
  accentText: '#181818',
  accentSoft: '#ebebeb',
  accentHover: '#2e2e2e',
  accentActive: '#404040',
  /* 시맨틱 4종 — 명도를 L≈0.52로 맞추고 빨강만 0.55다(더 어두우면 갈색 기가 돌아 탁하다). 라이트 모든 표면과 각 soft에서 4.5:1 이상 */
  info: '#0062d6',
  infoSoft: '#e8f2ff',
  onInfo: '#ffffff',
  success: '#0a7d4b',
  successSoft: '#e4f5ea',
  onSuccess: '#ffffff',
  warning: '#945a00',
  warningSoft: '#ffedda',
  onWarning: '#ffffff',
  danger: '#cf2626',
  dangerSoft: '#ffebe9',
  onDanger: '#ffffff',
  rise: '#bc0021',
  fall: '#005dcb',
  /* 보상 색은 두 톤 — 밝은 채움(원판)과 그 위 아이콘·숫자의 짙은 잉크. 채움은 흰 면과 3:1이 안 되어 채움만으로 선·글자를 그리지 않는다 */
  reward: '#ffc233',
  rewardSilver: '#a9b4c5',
  rewardBronze: '#e07f42',
  rewardInk: '#6b4100',
  rewardSilverInk: '#2f3948',
  rewardBronzeInk: '#4d1f00',
} as const

/**
 * 분류 색 — --chart-1..7과 --chart-other. 지출·시간처럼 분류별 몫을 보이는 그림(누적 막대·분류 원·도넛)에만, 이 순서로 쓴다.
 * 색각 이상에서도 이웃 색이 갈리는 순서다(적·녹색 계열 ΔE 10 이상). 흰 면과 3:1이 안 되는 색이 있어 분류 이름·금액 글자를 늘 함께 둔다.
 * 강조색·상태색과 따로 센다(검사 규칙 hue-count). 글자·버튼·선택에는 쓰지 않는다.
 */
export const CHART = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2'] as const
export const CHART_OTHER = '#8d949b'
export const CHART_DARK = ['#4a8fe8', '#e8692c', '#00a886', '#c98a00', '#db6a9b', '#3a9c45', '#8a72ec'] as const
export const CHART_OTHER_DARK = '#7e858d'

/** 다크 기본 색 역할([data-theme="dark"]) — 프리셋 없이 layout-tokens.css만 써도 표면 계층(canvas < surface < elevated < subtle)과 AA 대비가 유지된다 */
export const COLOR_DARK = {
  text: '#f3f3f3',
  textSecondary: '#bdbdbd',
  textTertiary: '#9b9b9b',
  line: '#2f2f2f',
  lineControl: '#3d3d3d',
  lineElevated: 'rgb(255 255 255 / 0.12)',
  lineStrong: '#747474',
  iconMuted: '#919191',
  surface: '#1c1c1c',
  surfaceElevated: '#242424',
  surfaceSubtle: '#292929',
  surfaceHover: '#262626',
  canvas: '#121212',
  accent: '#f0f0f0',
  onAccent: '#141414',
  accentText: '#f0f0f0',
  accentSoft: '#2e2e2e',
  accentHover: '#dcdcdc',
  accentActive: '#c8c8c8',
  /* 다크 시맨틱 4종(L≈0.740 균일 명도) — 단일 HEX로 흰 글자와 어두운 배경 4.5:1을 동시에 만족할 수 없어 on-*에 짙은 잉크를 둔다 */
  info: '#6dadff',
  infoSoft: '#1a2b42',
  onInfo: '#081321',
  success: '#6cbf91',
  successSoft: '#182f23',
  onSuccess: '#07170e',
  warning: '#e19a3d',
  warningSoft: '#342412',
  onWarning: '#1c1205',
  danger: '#ff7e79',
  dangerSoft: '#3b1f1e',
  onDanger: '#240808',
  rise: '#ff7974',
  fall: '#74acff',
} as const

/**
 * 그림자 3단계 — --shadow-{이름}. 놓인 것(면·카드)에는 쓰지 않고 떠 있는 것에만 쓴다(references/elevation.md).
 * 모두 무채색·아래 방향이다. low는 트랙 위 손잡이, raised는 메뉴·자동완성·툴팁·토스트, overlay는 모달과 끌어 올린 항목.
 */
export const SHADOW = {
  low: '0 1px 3px rgb(0 0 0 / 0.2)',
  raised: '0 1px 2px rgb(0 0 0 / 0.08), 0 8px 24px rgb(0 0 0 / 0.12)',
  overlay: '0 2px 6px rgb(0 0 0 / 0.1), 0 24px 64px rgb(0 0 0 / 0.24)',
} as const

/** 덮는 것(시트·모달·사이드 패널) 뒤의 어두운 막 — --scrim */
export const SCRIM = 'rgb(0 0 0 / 0.5)'

/**
 * 겹치는 순서 — --z-{이름}. 붙은 것(머리·탭 바) < 덮는 것(스크림·시트) < 가리키는 것(메뉴·툴팁) < 전체 화면 뷰어 < 알림(토스트).
 * 단계 안에서는 +1·+2로 쌓는다(스크림 40, 시트 41). 네이티브 dialog·popover는 브라우저의 맨 위 층이라 이 숫자 밖이다.
 */
export const LAYER = { sticky: 30, overlay: 40, popover: 50, viewer: 90, toast: 100 } as const

/**
 * 상호작용 상태 — --focus-ring-*·--hover-mix·--disabled-*. 링은 2px 실선을 바깥 2px에(잘리는 칸만 안쪽 −2px),
 * 색은 강조색. 호버는 면을 주 글자색과 5% 섞는다. 잠김은 불투명도가 아니라 색(옅은 바탕 + 옅은 글자)이다.
 */
export const STATE = { focusRingWidthPx: 2, focusRingOffsetPx: 2, focusRingInsetPx: -2, hoverMixPercent: 5 } as const

/** 크기의 하한·상한 */
export const LIMITS = {
  /** 글자 크기 하한 — 보조 글자도 이 아래로 줄이지 않는다 */
  minTextPx: 12,
  /** 모바일 본문 하한 */
  bodyMinPx: 14,
  /** 누르는 영역의 최소 크기 */
  tapMinPx: 44,
  /** 글 덩어리 최대 폭(ch) */
  measureCh: 65,
  /** 입력칸·주 버튼 높이 */
  controlHeightPx: 48,
  /** 구역 컨테이너 최대 폭 */
  contentMaxPx: 1120,
} as const

const SPACE_SCALE: number[] = Object.values(SPACE)

/** CSS 길이 → px. px·rem·em(문서 기본 16px 기준)과 0만 안다. %·vw·var()·calc()는 렌더 없이 알 수 없어 null */
export const toPx = (value: string) => {
  const match = value.trim().match(/^(-?\d*\.?\d+)(px|rem|em)?$/i)
  if (!match) return null
  const amount = Number(match[1])
  const unit = (match[2] ?? '').toLowerCase()
  if (unit === '') return amount === 0 ? 0 : null
  return unit === 'px' ? amount : amount * 16
}

/** 4px 격자 위의 값인가 — 1·2px은 선 두께·미세 조정으로 허용한다. 음수(겹치기 margin)는 크기로 판정 */
export const isOnGrid = (px: number) => {
  const size = Math.abs(px)
  return size <= 2 ? Number.isInteger(size) : size % 4 === 0
}

/** 척도에서 가장 가까운 간격 — 척도 밖 값을 고칠 때 제안한다. 같은 거리면 작은 쪽(빈 곳은 넓히기보다 좁히기가 안전) */
export const nearestSpace = (px: number) => {
  const size = Math.abs(px)
  const nearest = SPACE_SCALE.reduce((best, step) => (Math.abs(step - size) < Math.abs(best - size) ? step : best))
  return px < 0 ? -nearest : nearest
}

/** 묶음이 간격만으로 읽히는가 — 묶음 안 간격이 묶음 사이 간격의 절반 이하일 때 */
export const groupGapOk = ({ inside, between }: { inside: number; between: number }) => inside * 2 <= between

/** #rgb·#rrggbb → 상대 휘도(WCAG 2.x) */
const luminance = (hex: string) => {
  const raw = hex.replace('#', '')
  const full = raw.length === 3 ? [...raw].map((digit) => digit + digit).join('') : raw
  const [r, g, b] = [0, 2, 4].map((start) => {
    const channel = parseInt(full.slice(start, start + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** 두 색의 명암비(1~21) — 보통 글자는 4.5 이상, 큰 글자(24px, 굵으면 19px 이상)는 3 이상이 기준이다 */
export const contrastRatio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100
}
