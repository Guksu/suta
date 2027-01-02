import { useEffect, useState } from 'react'
import {
  FONTS,
  identityAttributes,
  identityTokens,
  pickIdentity,
  type Identity,
} from '@skills/layout-principles/assets/identity'
import { defineCopy, useDemoLang } from '../../demoLang'

/* 서비스의 꼴 — 이름을 고르거나 적으면 아래 모든 화면의 모서리·글꼴·탭·하단 탭 바가 한 벌로 바뀐다.
 * 색·글자 크기·간격은 그대로다. 기본값(정하지 않음)에서는 글꼴 파일을 하나도 받지 않는다 */

/** 고른 글꼴만 받는다 — 화면에 쓰인 글자의 조각 파일만 내려온다 */
const FONT_FILES: Record<string, () => Promise<unknown>> = {
  pretendard: () => import('pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'),
  suit: () => import('@sun-typeface/suit/fonts/variable/woff2/SUIT-Variable.css'),
  'wanted-sans': () => import('wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.css'),
  'ibm-plex-sans-kr': () =>
    Promise.all([
      import('@fontsource/ibm-plex-sans-kr/400.css'),
      import('@fontsource/ibm-plex-sans-kr/500.css'),
      import('@fontsource/ibm-plex-sans-kr/600.css'),
      import('@fontsource/ibm-plex-sans-kr/700.css'),
    ]),
  'noto-sans-kr': () => import('@fontsource-variable/noto-sans-kr/index.css'),
  inter: () => import('@fontsource-variable/inter/index.css'),
  'ibm-plex-sans': () =>
    Promise.all([
      import('@fontsource/ibm-plex-sans/400.css'),
      import('@fontsource/ibm-plex-sans/500.css'),
      import('@fontsource/ibm-plex-sans/600.css'),
      import('@fontsource/ibm-plex-sans/700.css'),
    ]),
  'source-sans-3': () => import('@fontsource-variable/source-sans-3/index.css'),
  'public-sans': () => import('@fontsource-variable/public-sans/index.css'),
  figtree: () => import('@fontsource-variable/figtree/index.css'),
}

const COPY = defineCopy({
  ko: {
    label: '서비스의 꼴',
    none: '기본값',
    examples: ['성수 국수집', '합정 손만두', '연남 국수'],
    nameLabel: '서비스 이름',
    apply: '적용',
    corners: { square: '각진 모서리', soft: '중간 모서리', round: '둥근 모서리' },
    tabs: { line: '밑줄 탭', track: '회색 통 탭' },
    navs: { line: '선 아이콘', fill: '고른 칸만 채운 아이콘', solid: '채운 아이콘', pill: '고른 칸 뒤에 옅은 알약' },
    idle: '이름을 고르거나 적으면 모든 화면의 모서리·글꼴·탭·하단 탭 바가 한 벌로 바뀐다. 색과 크기는 그대로다.',
  },
  en: {
    label: 'Service shape',
    none: 'Default',
    examples: ['Mangwon Kitchen', 'Moa Noodles', 'Noodle Lab'],
    nameLabel: 'Service name',
    apply: 'Apply',
    corners: { square: 'Square corners', soft: 'Soft corners', round: 'Round corners' },
    tabs: { line: 'underline tabs', track: 'gray track tabs' },
    navs: { line: 'outline icons', fill: 'selected icon filled', solid: 'filled icons', pill: 'soft pill behind the selected icon' },
    idle: 'Pick or type a name and the corners, font, tabs and bottom bar of every screen change as one set. Colors and sizes stay the same.',
  },
})

/** 이름을 정하지 않은 처음 모습에서도 다른 앱은 다른 꼴이다 — 수업 앱은 그 서비스 이름("성수 면공방")이 정한 둥근 벌을 쓴다.
 * 글꼴은 바꾸지 않는다: 처음 모습에서는 글꼴 파일을 받지 않기로 했다. 이름을 고르면 그 벌이 모든 화면을 덮는다 */
const ownShape = (name: string) => {
  const identity = pickIdentity({ name })
  return {
    style: Object.fromEntries(Object.entries(identityTokens(identity)).filter(([token]) => token.startsWith('--radius-'))),
    ...identityAttributes(identity),
  }
}
export const CLASS_APP_SHAPE = ownShape('성수 면공방')
/** 국수 도우미 — 이름은 "한 줌" */
export const CHAT_APP_SHAPE = ownShape('한 줌')
/** 막대를 맡아 두고 소면을 받는 곳 — 이름은 "두밤 제면소" */
export const MILL_SHAPE = ownShape('두밤 제면소')
/** 면 뽑는 자리를 빌려주는 작업실 — 이름은 "밀대방" */
export const BENCH_SHAPE = ownShape('밀대방')
/** 상 하나에 국숫집 열두 곳이 앉는 이틀 — 이름은 "긴 상" */
export const EVENT_SHAPE = ownShape('긴 상')
/** 국숫집만 짓는 작업실 — 이름은 "몇 자리" */
export const STUDIO_SHAPE = ownShape('몇 자리')

/** 이름 → 화면 틀에 붙일 속성. 이름이 비면 토큰 기본값 그대로다 */
export const useServiceShape = () => {
  const lang = useDemoLang()
  const [service, setService] = useState('')
  const identity = service ? pickIdentity({ name: service, lang }) : null
  const font = identity?.font

  useEffect(
    function loadChosenFont() {
      if (font) void FONT_FILES[font]()
    },
    [font],
  )

  return {
    service,
    setService,
    identity,
    frameProps: identity ? { style: identityTokens(identity), ...identityAttributes(identity) } : {},
  }
}

export const ServiceShapeControl = ({ service, setService, identity }: { service: string; setService: (name: string) => void; identity: Identity | null }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [draft, setDraft] = useState('')

  return (
    <div className="skd-tone-bar" role="group" aria-label={t.label}>
      <span className="skd-tone-label">{t.label}</span>
      <button type="button" className="skd-tone-btn" aria-pressed={!service} onClick={() => setService('')}>
        {t.none}
      </button>
      {t.examples.map((name) => (
        <button key={name} type="button" className="skd-tone-btn" aria-pressed={service === name} onClick={() => setService(name)}>
          {name}
        </button>
      ))}
      <form
        className="skd-shape-form"
        onSubmit={(event) => {
          event.preventDefault()
          setService(draft.trim())
        }}
      >
        <label className="skd-shape-field">
          {t.nameLabel}
          <input value={draft} maxLength={40} onChange={(event) => setDraft(event.target.value)} />
        </label>
        <button type="submit" className="skd-tone-btn">
          {t.apply}
        </button>
      </form>
      <p className="skd-shape-note" role="status">
        {identity ? `${service} — ${t.corners[identity.corner]} · ${FONTS[lang][identity.font].label} · ${t.tabs[identity.tabs]} · ${t.navs[identity.nav]}` : t.idle}
      </p>
    </div>
  )
}
