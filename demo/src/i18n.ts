import { useEffect, useState } from 'react'
import type { DemoCategory } from './demos'

export type Lang = 'ko' | 'en'

const STORAGE_KEY = 'suta-lang'

/** 처음 언어를 정하는 순서: URL의 ?lang= → 저장된 선택 → 브라우저 언어(한국어면 ko, 그 밖은 en) */
export const resolveInitialLang = ({ search, stored, navigatorLanguage }: { search: string; stored: string | null; navigatorLanguage: string }): Lang => {
  const fromUrl = new URLSearchParams(search).get('lang')
  if (fromUrl === 'ko' || fromUrl === 'en') return fromUrl
  if (stored === 'ko' || stored === 'en') return stored
  return navigatorLanguage.toLowerCase().startsWith('ko') ? 'ko' : 'en'
}

const readStored = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null // 사생활 보호 모드 등 — 저장이 막혀도 화면은 동작해야 한다
  }
}

/** 언어 상태 — 선택은 브라우저에 기억되고 <html lang>에 반영된다 */
export const useLang = () => {
  const [lang, setLang] = useState<Lang>(() =>
    resolveInitialLang({ search: window.location.search, stored: readStored(), navigatorLanguage: navigator.language ?? 'ko' }),
  )

  useEffect(
    function persistAndReflectLang() {
      document.documentElement.lang = lang
      try {
        window.localStorage.setItem(STORAGE_KEY, lang)
      } catch {
        /* 저장 불가 — 세션 안에서만 유지 */
      }
    },
    [lang],
  )

  const toggle = () => setLang((prev) => (prev === 'ko' ? 'en' : 'ko'))
  return { lang, toggle }
}

/** 뼈대 문구(사이드바·홈·데모 페이지 공통). 데모 안의 조절 라벨·콘텐츠는 각 데모가 defineCopy로 두 벌 가진다 */
export const STRINGS = {
  ko: {
    tagline: '에이전트 스킬 suta의 패턴 데모',
    langToggle: 'English',
    langToggleLabel: '영어로 보기',
    menu: (count: number) => `패턴 목록 ${count}`,
    navLabel: '패턴',
    homeIntro: (count: number) =>
      `suta는 Claude Code와 Codex가 React 화면을 만들거나 고칠 때 읽는 스킬입니다. 쓰기 불편한 곳을 먼저 막고, 디자인 기준이 없는 새 화면은 톤 프리셋 3종 중 하나로 시작합니다. 여기서 패턴 ${count}종을 직접 눌러 볼 수 있습니다.`,
    values: [
      { title: '쓰는 데 문제가 없는 것이 먼저', body: '키보드 조작, 포커스 복귀, 320px 폭에서 넘치지 않기, 동작 줄이기를 먼저 지킵니다. 쓰던 디자인이 있으면 따르고, 쓰기 불편한 값만 고칩니다.' },
      { title: '핵심 24종 · 특수 34종 패턴', body: '모달·바텀시트·토스트·폼처럼 자주 쓰는 것이 핵심, 제스처와 연출처럼 요청할 때만 쓰는 것이 특수입니다. React 말고는 의존성이 없어서 복사해 고쳐 씁니다.' },
      { title: '고칠 때마다 검사', body: '플러그인으로 설치하면 에이전트가 화면 코드를 고칠 때마다 오류와 사용 문제를 파일 이름과 줄 번호로 에이전트에게 돌려보냅니다.' },
    ],
    installTitle: '설치하고 첫 요청 보내기',
    installStep: 'Claude Code 대화창에서 실행합니다.',
    firstRequestLabel: '첫 요청 예',
    firstRequest: 'suta를 사용해서 이메일, 비밀번호, 로그인 버튼, 비밀번호 찾기 링크가 있는 로그인 화면을 만들어줘. 키보드로도 사용할 수 있게 해줘.',
    installNote: 'Codex와 다른 에이전트의 설치 방법은 README에 있습니다. 결과는 브라우저에서 키보드와 좁은 폭으로 직접 확인하세요.',
    patternsTitle: (count: number) => `패턴 ${count}종`,
    tierFilterLabel: '패턴 구분 필터',
    tierAll: (n: number) => `전체 ${n}`,
    tierCore: (n: number) => `핵심 ${n}`,
    tierSpecialty: (n: number) => `특수 ${n}`,
    tierCoreBadge: '핵심',
    tierHint: '핵심 패턴은 일반 화면의 기본 부품·원칙이고, 특수 패턴은 요청할 때만 고릅니다.',
    readmeFile: 'README.ko.md',
    github: 'GitHub',
    readme: 'README',
    searchPlaceholder: '패턴 검색 (이름·설명·slug)',
    searchLabel: '패턴 검색',
    matches: (n: number) => `${n}개 일치`,
    noMatch: (query: string) => `"${query}"에 맞는 패턴이 없습니다.`,
    usage: '사용 예시',
    copy: '코드 복사',
    copied: '복사됨',
    skillDoc: '패턴 문서 →',
    auditNote: '검사 결과 메시지는 한국어로 나옵니다.',
    creditsLink: '사진·아이콘 출처',
    creditsTitle: '사진·아이콘 출처',
    creditsIntro: '데모의 사진은 CC0이나 CC BY로 공개된 것만 받아 썼습니다. 가게의 방과 조리대는 사진이 아니라 직접 만든 3D 그림입니다.',
    creditsPhotos: '음식 사진',
    creditsPhotosBody: '앱 화면 데모에서 쓰는 사진입니다. 위키미디어 공용(Wikimedia Commons)에서 받아 모두 4:3으로 잘라 줄이고 WebP로 바꿨습니다. 어두운 사진 11장은 밝기와 색도 손봤습니다.',
    creditsSite: '웹사이트 데모의 사진',
    creditsSiteBody: '들어가는 자리에 맞게 자르고 줄인 뒤 색·밝기·선명도를 손보고 WebP로 바꿨습니다. 잔치국수 첫 화면 사진은 좌우도 뒤집었습니다.',
    creditsNoAuthor: '원본에 작가 이름 없음',
    creditsRenderBody: '직접 만든 3D 그림이고, 실제 매장을 찍은 사진이 아닙니다. 재질·소품·배경은 Poly Haven과 ambientCG에 CC0으로 공개된 것을 썼습니다.',
    creditsIcons: '선 아이콘',
    creditsIconsBody: '선 아이콘은 suta의 아이콘 한 벌(layout-principles/assets/icons.ts)이고, 경로는 Lucide v0.469.0(ISC License, Copyright (c) Lucide Contributors 2022. Feather에서 온 부분은 MIT, Copyright (c) 2013-2022 Cole Bemis)에서 가져왔습니다.',
    creditsFonts: '글꼴',
    creditsFontsBody: '화면 바탕 부품 데모에서 서비스의 꼴을 고르면 Pretendard·SUIT·Wanted Sans·IBM Plex Sans KR·Noto Sans KR·Inter·IBM Plex Sans·Source Sans 3·Public Sans·Figtree 중 하나를 받습니다. 모두 SIL Open Font License 1.1이고 npm 공식 패키지의 파일을 고치지 않고 씁니다.',
    creditsMarkBody: '가게 웹사이트 데모의 가게 이름은 Hahmlet Bold입니다. 같은 라이선스이고, 이름에 쓰는 글자만 남긴 뒤 한글과 라틴 글자를 한 파일로 합쳤습니다. 소프트웨어 소개 데모의 명세서는 Nanum Pen Script·Nanum Myeongjo·Galmuri에서 종이에 적는 글자만 남긴 것이고, 이름을 Soban Pen·Form·Dot·Receipt로 바꿨습니다.',
    creditsFontsLicense: '저작권 표시와 라이선스 전문',
    creditsSource: '원본',
  },
  en: {
    tagline: 'Pattern demos for the suta agent skill',
    langToggle: '한국어',
    langToggleLabel: 'View in Korean',
    menu: (count: number) => `Patterns (${count})`,
    navLabel: 'Patterns',
    homeIntro: (count: number) =>
      `suta is a skill that Claude Code and Codex read when they build or fix React screens. Usability problems come first. A new screen with no design standard starts from one of 3 tone presets. You can try all ${count} patterns here.`,
    values: [
      { title: 'Usability comes first', body: 'Keyboard access, focus return, no sideways scroll at 320px and reduced motion come before looks. If the project already has a design, suta follows it and changes only the values that make it hard to use.' },
      { title: '24 core · 34 specialty patterns', body: 'Core is what most screens need: modals, sheets, toasts, forms. Specialty is for when you ask: gestures and expressive motion. The code needs nothing beyond React, so you copy it and change it.' },
      { title: 'A check after every edit', body: 'Installed as a plugin, suta checks each UI file the agent edits and sends errors and usability problems back to it with the file and line.' },
    ],
    installTitle: 'Install and send a first request',
    installStep: 'Run these in the Claude Code chat.',
    firstRequestLabel: 'A first request',
    firstRequest: 'Use suta to build a login screen with email, password, a sign-in button and a password reset link. Make it usable with a keyboard.',
    installNote: 'Codex and other agents are covered in the README. Check the result in a browser with the keyboard and at a narrow width.',
    patternsTitle: (count: number) => `${count} patterns`,
    tierFilterLabel: 'Filter patterns by tier',
    tierAll: (n: number) => `All ${n}`,
    tierCore: (n: number) => `Core ${n}`,
    tierSpecialty: (n: number) => `Specialty ${n}`,
    tierCoreBadge: 'Core',
    tierHint: 'Core patterns cover everyday UI and principles; specialty patterns are picked only when a request specifically calls for them.',
    readmeFile: 'README.md',
    github: 'GitHub',
    readme: 'README',
    searchPlaceholder: 'Search by name, description or slug',
    searchLabel: 'Search patterns',
    matches: (n: number) => `${n} match${n === 1 ? '' : 'es'}`,
    noMatch: (query: string) => `No pattern matches "${query}".`,
    usage: 'Usage',
    copy: 'Copy code',
    copied: 'Copied',
    skillDoc: 'Pattern doc →',
    auditNote: 'Audit messages in this demo are in Korean.',
    creditsLink: 'Photo & icon credits',
    creditsTitle: 'Photo & icon credits',
    creditsIntro: 'Every photo in the demos was released under CC0 or CC BY. The rooms of the noodle house and the kitchen counter are 3D renders made for this site, not photos.',
    creditsPhotos: 'Food photos',
    creditsPhotosBody: 'Used in the app screen demos. They come from Wikimedia Commons. Each one was cropped to 4:3, resized and converted to WebP. Eleven dark photos were also brightened and color-corrected.',
    creditsSite: 'Photos in the website demos',
    creditsSiteBody: 'Each one was cropped and resized for its place, adjusted for color, brightness and sharpness, and converted to WebP. The large feast noodles photo was also mirrored.',
    creditsNoAuthor: 'No author named at the source',
    creditsRenderBody: '3D renders made for this site, not photos of a real restaurant. The materials, props and backdrops are CC0 assets from Poly Haven and ambientCG.',
    creditsIcons: 'Line icons',
    creditsIconsBody: 'Line icons come from the suta icon set (layout-principles/assets/icons.ts), with paths from Lucide v0.469.0 (ISC License, Copyright (c) Lucide Contributors 2022; portions from Feather are MIT, Copyright (c) 2013-2022 Cole Bemis).',
    creditsFonts: 'Fonts',
    creditsFontsBody: 'Picking a service shape in the screen-kit demo loads one of Pretendard, SUIT, Wanted Sans, IBM Plex Sans KR, Noto Sans KR, Inter, IBM Plex Sans, Source Sans 3, Public Sans or Figtree. All are under the SIL Open Font License 1.1 and are served unmodified from their npm packages.',
    creditsMarkBody: 'The shop name in the restaurant website demo is set in Hahmlet Bold, under the same license. It was reduced to the letters of the name, with the Hangul and Latin files merged into one. The delivery notes in the software landing demo use Nanum Pen Script, Nanum Myeongjo and Galmuri, reduced to the letters on the paper and renamed Soban Pen, Form, Dot and Receipt.',
    creditsFontsLicense: 'Copyright notices and license text',
    creditsSource: 'Original',
  },
} as const

export const CATEGORY_LABEL: Record<Lang, Record<DemoCategory, string>> = {
  ko: {
    '등장과 전환': '등장과 전환',
    '로딩과 진행': '로딩과 진행',
    피드백: '피드백',
    내비게이션: '내비게이션',
    제스처: '제스처',
    컨트롤: '컨트롤',
    '표면과 스타일': '표면과 스타일',
    '원칙과 검토': '원칙과 검토',
  },
  en: {
    '등장과 전환': 'Enter & transition',
    '로딩과 진행': 'Loading & progress',
    피드백: 'Feedback',
    내비게이션: 'Navigation',
    제스처: 'Gestures',
    컨트롤: 'Controls',
    '표면과 스타일': 'Surface & style',
    '원칙과 검토': 'Principles & review',
  },
}
