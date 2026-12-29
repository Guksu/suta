import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { CATEGORIES, demos, type DemoEntry } from '../demos'
import { CATEGORY_LABEL, type Lang } from '../i18n'
import { HOME_COPY } from './homeCopy'
import type { TierFilter } from './homeMemory'
import { PATTERN_SAY } from './patternSay'
import { PatternPreview } from './PatternPreview'
import { PHONE, useMedia } from './useMedia'
import { useNear } from './useNear'

const nameOf = ({ demo, lang }: { demo: DemoEntry; lang: Lang }) => (lang === 'en' ? demo.titleEn : demo.title)

/** 찾기는 두 언어를 모두 뒤진다 — 영어 화면에서 한국어 이름을 기억하는 사람도, 그 반대도 찾을 수 있게 */
const hasWord = ({ demo, word }: { demo: DemoEntry; word: string }) =>
  [demo.title, demo.description, demo.titleEn, demo.descriptionEn, demo.slug, PATTERN_SAY.ko[demo.slug], PATTERN_SAY.en[demo.slug]].some((text) => text?.toLowerCase().includes(word))

/** 화면에 적히는 순서(묶음 → 묶음 안의 순서). 찾은 것의 "첫 이름"이 눈에 보이는 첫 이름과 같아야 한다 */
const ORDERED = CATEGORIES.flatMap((category) => demos.filter((demo) => demo.category === category))
/** 처음 보일 미리 보기. 앞의 것이 걸러져 없으면 다음 것 */
const FIRST = ['card-stack', 'bottom-sheet']

const CORE = demos.filter((demo) => demo.tier === 'core').length
export const PATTERN_COUNT = { all: demos.length, core: CORE, specialty: demos.length - CORE }

type Props = {
  lang: Lang
  query: string
  onQuery: (query: string) => void
  tier: TierFilter
  onTier: (tier: TierFilter) => void
  /** 폰에서 특수 패턴까지 펼쳤는지 */
  open: boolean
  onOpen: () => void
  /** 누르고 나가는 패턴을 알린다 — 돌아왔을 때 그 자리에 초점을 둔다 */
  onLeave: (slug: string) => void
}

/** ④ 패턴 — 이름의 색인. 이름 위에 서면 오른쪽에서 그 부품이 움직인다. 폰에서는 미리 보기 하나와 핵심만 먼저 보인다 */
export const Patterns = ({ lang, query, onQuery, tier, onTier, open, onOpen, onLeave }: Props) => {
  const t = HOME_COPY[lang]
  const phone = useMedia(PHONE)
  const [picked, setPicked] = useState('')
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined)
  const view = useRef<HTMLElement>(null)
  const more = useRef<HTMLHeadingElement>(null)
  const near = useNear({ ref: view, margin: '200px' })

  useEffect(function dropPendingPreview() {
    return () => clearTimeout(wait.current)
  }, [])

  const word = query.trim().toLowerCase()
  const visible = ORDERED.filter((demo) => (tier === 'all' || demo.tier === tier) && (word === '' || hasWord({ demo, word })))
  // 폰에서는 이름 58개가 두 화면을 넘긴다. 핵심을 먼저 보이고 특수는 누르면 아래에 이어진다
  const split = phone && tier === 'all' && word === ''
  const names = split ? visible.filter((demo) => demo.tier === 'core') : visible
  const rest = split ? visible.filter((demo) => demo.tier === 'specialty') : []
  const first = word ? undefined : FIRST.map((slug) => names.find((demo) => demo.slug === slug)).find(Boolean)
  const shown = visible.find((demo) => demo.slug === picked) ?? first ?? names[0]
  const tiers = t.tiers(PATTERN_COUNT)

  const find = (text: string) => {
    clearTimeout(wait.current)
    setPicked('')
    onQuery(text)
  }

  const openRest = () => {
    flushSync(onOpen)
    // 누른 단추가 사라진다. 이어진 자리에서 계속 넘길 수 있게 초점을 옮긴다
    more.current?.focus({ preventScroll: true })
  }

  const link = (demo: DemoEntry) => (
    <a
      key={demo.slug}
      href={`#/${demo.slug}`}
      className={[demo.tier === 'core' && 'is-core', demo === shown && 'is-on'].filter(Boolean).join(' ') || undefined}
      aria-describedby={demo === shown ? 'pat-does' : undefined}
      onPointerEnter={(event) => {
        // 손가락은 지나가는 길에 닿을 뿐이다. 마우스도 이름 위를 훑고 지나갈 때마다 바꾸지 않는다
        if (event.pointerType === 'touch') return
        clearTimeout(wait.current)
        wait.current = setTimeout(() => setPicked(demo.slug), 70)
      }}
      onPointerLeave={() => clearTimeout(wait.current)}
      onFocus={() => setPicked(demo.slug)}
      onClick={() => onLeave(demo.slug)}
    >
      {nameOf({ demo, lang })}
    </a>
  )

  const index = phone ? (
    <div className="pat-index">
      <div className="pat-flat">{names.map(link)}</div>
      {rest.length > 0 &&
        (open ? (
          <>
            <h3 className="pat-rest" ref={more} tabIndex={-1}>
              {t.specialtyHead(rest.length)}
            </h3>
            <div className="pat-flat">{rest.map(link)}</div>
          </>
        ) : (
          <button type="button" className="btn pat-more" onClick={openRest}>
            {t.moreSpecialty(rest.length)}
          </button>
        ))}
    </div>
  ) : (
    <div className="pat-index">
      {CATEGORIES.map((category) => {
        const group = names.filter((demo) => demo.category === category)
        return group.length === 0 ? null : (
          <div key={category} className="pat-group">
            <h3>
              {CATEGORY_LABEL[lang][category]}
              <span>{group.length}</span>
            </h3>
            {group.map(link)}
          </div>
        )
      })}
    </div>
  )

  return (
    <section className="patterns" id="patterns" aria-labelledby="pat-title">
      <div className="pat-head">
        <div>
          <h2 id="pat-title" className="h-sec">
            {t.patternsTitle(demos.length)}
          </h2>
          <p className="pat-say">{t.patSay(PATTERN_COUNT)}</p>
        </div>
        <div className="pat-find">
          <input className="pat-q" type="search" placeholder={t.find} aria-label={t.findLabel} autoComplete="off" value={query} onChange={(event) => find(event.target.value)} />
          <div className="tier" role="group" aria-label={t.tiersLabel}>
            {(['all', 'core', 'specialty'] as const).map((id) => (
              <button key={id} type="button" className="text-tab" aria-pressed={tier === id} onClick={() => onTier(id)}>
                {tiers[id]}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="sr" role="status">
        {word && visible.length > 0 ? t.found(visible.length) : ''}
      </p>
      {shown ? (
        <div className="pat-body">
          {!phone && index}
          <aside className="pat-view" ref={view} aria-label={t.preview}>
            <PatternPreview slug={shown.slug} lang={lang} near={near} name={nameOf({ demo: shown, lang })} pause={t.pause} play={t.play} />
            <p id="pat-does">{PATTERN_SAY[lang][shown.slug]}</p>
          </aside>
          {phone && index}
        </div>
      ) : (
        <p className="pat-none" role="status">
          {t.none(query)}
        </p>
      )}
    </section>
  )
}
