import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type RefObject } from 'react'
import { CompareRuns } from '../compare/CompareRuns'
import { CASES } from '../compare/cases'
import { demos } from '../demos'
import { STRINGS, type Lang } from '../i18n'
import { CopyButton } from './CopyButton'
import { Hero } from './Hero'
import { HOME_COPY, REPO_BLOB, REPO_URL } from './homeCopy'
import { isHomeHash, keepHome, markHome, recallHome, sectionOf, type HomeMemory } from './homeMemory'
import { Install } from './Install'
import { Patterns } from './Patterns'
import { RichText } from './RichText'
import { Works } from './Works'
import pretendard from 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css?url'
import './home.css'

/* 데모 사이트의 첫 화면. 순서: 적은 말과 나온 화면 → 적은 말이 간 자리 → 같은 요청의 두 결과 → 설치 → 패턴 색인.
 * 왼쪽 메뉴가 없고 폭을 다 쓴다. 패턴·출처 페이지는 App.tsx의 셸이 맡는다 */

/** 화면에 쓰인 글자의 조각만 내려온다. 첫 화면을 떠나면 떼어 패턴 페이지의 글꼴은 그대로 둔다 */
const useHomeFont = () =>
  useEffect(function loadHomeFont() {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: pretendard })
    document.head.append(link)
    return () => link.remove()
  }, [])

/** 위에 붙는 메뉴 — 결과 화면을 지난 뒤에만 내려오고, 지금 보는 구역을 밝힌다 */
const useBar = (stage: { current: HTMLElement | null }) => {
  const [on, setOn] = useState(false)
  const [here, setHere] = useState('')
  useEffect(
    function followReading() {
      if (!stage.current || typeof IntersectionObserver === 'undefined') return
      const passed = new IntersectionObserver(([entry]) => setOn(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0))
      passed.observe(stage.current)
      const reading = new IntersectionObserver((entries) => entries.forEach((entry) => entry.isIntersecting && setHere(entry.target.id)), { rootMargin: '-30% 0px -65%' })
      document.querySelectorAll('.home section[id]').forEach((section) => reading.observe(section))
      return () => {
        passed.disconnect()
        reading.disconnect()
      }
    },
    [stage],
  )
  return { on, here }
}

/** 글꼴이 실리는 동안 글의 높이가 달라진다. 이만큼은 자리를 다시 맞춘다 */
const SETTLE = 1500

/** 보던 자리로 돌아온다. 구역 주소(#patterns)로 처음 들어왔으면 그 구역에서 시작한다 — 브라우저가 찾을 때는 구역이 아직 그려지지 않았다.
 * 사람이 먼저 움직이면 바로 그만둔다 */
const useReturn = ({ page, seen }: { page: RefObject<HTMLElement | null>; seen: HomeMemory | null }) =>
  useLayoutEffect(
    function returnToPlace() {
      const section = seen ? null : document.getElementById(sectionOf(window.location.hash))
      if (!page.current || (!seen && !section)) return
      const place = () => (seen ? window.scrollTo?.({ top: seen.y, behavior: 'instant' }) : section?.scrollIntoView?.({ behavior: 'instant' }))
      place()
      if (seen?.gone) page.current.querySelector<HTMLElement>(`.pat-index [href="#/${CSS.escape(seen.gone)}"]`)?.focus({ preventScroll: true })
      if (typeof ResizeObserver === 'undefined') return
      const observer = new ResizeObserver(place)
      observer.observe(page.current)
      const stop = () => observer.disconnect()
      const timer = setTimeout(stop, SETTLE)
      const moves = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
      moves.forEach((move) => window.addEventListener(move, stop, { once: true, passive: true }))
      return () => {
        stop()
        clearTimeout(timer)
        moves.forEach((move) => window.removeEventListener(move, stop))
      }
    },
    [page, seen],
  )

/** 언어를 바꾸면 글의 높이가 달라진다. 붙든 것을 화면의 같은 높이에 둔다 */
const useHold = (lang: Lang) => {
  const held = useRef<{ target: Element; top: number } | null>(null)
  useLayoutEffect(
    function holdPlace() {
      const kept = held.current
      held.current = null
      if (kept?.target.isConnected) window.scrollBy?.({ top: kept.target.getBoundingClientRect().top - kept.top, behavior: 'instant' })
    },
    [lang],
  )
  return (target: Element) => {
    held.current = { target, top: target.getBoundingClientRect().top }
  }
}

/** 위에 붙은 메뉴 바로 아래 */
const READING_LINE = 120
/** 그 높이에서 읽고 있는 덩어리 */
const readingBlock = (page: HTMLElement | null) => {
  const far = (block: Element) => Math.abs(block.getBoundingClientRect().top - READING_LINE)
  return [...(page?.querySelectorAll('main :is(h2, h3, article, .desk-view, .two-body, .mine, .pat-body)') ?? [])].reduce<Element | null>((near, block) => (near && far(near) <= far(block) ? near : block), null)
}

/** 이름은 보이는 글자로 시작한다 — 소리로 조작하는 사람은 보이는 글자("English")로 부른다 */
const LangButton = ({ lang, onClick }: { lang: Lang; onClick: (event: MouseEvent<HTMLButtonElement>) => void }) => (
  <button type="button" className="lang" onClick={onClick}>
    <span lang={lang === 'ko' ? 'en' : 'ko'}>{STRINGS[lang].langToggle}</span> <span className="sr">{STRINGS[lang].langToggleLabel}</span>
  </button>
)

export const Home = ({ lang, toggle }: { lang: Lang; toggle: () => void }) => {
  const t = HOME_COPY[lang]
  const [seen] = useState(recallHome)
  const [asked, setAsked] = useState(seen?.asked ?? 'flower')
  const [query, setQuery] = useState(seen?.query ?? '')
  const [tier, setTier] = useState(seen?.tier ?? 'all')
  const [open, setOpen] = useState(seen?.open ?? false)
  const memory = useRef<HomeMemory>({ asked, caseId: seen?.caseId ?? CASES[0].id, query, tier, open, gone: '', y: 0 })
  const page = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const commands = useRef<HTMLElement>(null)
  const { on, here } = useBar(stage)
  const hold = useHold(lang)
  useHomeFont()

  useEffect(
    function rememberChoices() {
      Object.assign(memory.current, { asked, query, tier, open })
    },
    [asked, query, tier, open],
  )

  useReturn({ page, seen })

  useLayoutEffect(function keepPlaceOnLeave() {
    const kept = memory.current
    let entry = markHome()
    const keep = () => keepHome({ entry, memory: { ...kept, y: window.scrollY } })
    // 구역으로 건너간 칸(#works)도 첫 화면이다. 거기서 떠났다 돌아와도 자리를 되살린다
    const mark = () => {
      if (isHomeHash(window.location.hash)) entry = markHome()
    }
    window.addEventListener('hashchange', mark)
    window.addEventListener('pagehide', keep)
    return () => {
      keep()
      window.removeEventListener('hashchange', mark)
      window.removeEventListener('pagehide', keep)
      // 길게 내려온 자리에서 이름을 눌러도 다음 페이지는 맨 위에서 시작한다
      window.scrollTo?.({ top: 0, behavior: 'instant' })
    }
  }, [])

  const toTop = () => window.scrollTo?.({ top: 0 })
  const switchLang = (target: Element | null) => {
    if (target) hold(target)
    toggle()
  }
  const copyInstall = { target: commands, label: t.copyInstall, copied: t.copied, failed: t.copyFail }

  return (
    <div className="home" lang={lang} ref={page}>
      <a className="skip" href="#works">
        {t.skip}
      </a>
      <header className="top">
        <p className="top-say">
          <a className="logo" href="#/" onClick={toTop}>
            suta
          </a>
          <span className="say-join">{t.sayJoin}</span>{' '}
          <span className="say">
            <RichText text={t.say} />
          </span>
        </p>
        <nav className="top-nav" aria-label={t.navLabel}>
          <a href="#works">{t.navWorks}</a>
          <a href="#two">{t.navTwo}</a>
          <a href="#patterns">{t.patternsTitle(demos.length)}</a>
          <a href={REPO_URL}>GitHub</a>
          <LangButton lang={lang} onClick={toggle} />
          <CopyButton {...copyInstall} className="btn btn-fill top-copy" />
          <a className="btn btn-fill top-go" href="#install">
            {t.navInstall}
          </a>
        </nav>
      </header>

      <nav className={`bar${on ? ' is-on' : ''}`} aria-label={t.barLabel} inert={!on}>
        <a className="logo" href="#/" onClick={toTop}>
          suta
        </a>
        <div className="bar-links">
          {(
            [
              ['works', t.navWorks],
              ['two', t.navTwo],
              ['install', t.navInstall],
              ['patterns', t.navPatterns],
            ] as const
          ).map(([id, name]) => (
            <a key={id} href={`#${id}`} aria-current={here === id ? 'true' : undefined}>
              {name}
            </a>
          ))}
          <a href={REPO_URL}>GitHub</a>
        </div>
        <LangButton lang={lang} onClick={() => switchLang(readingBlock(page.current))} />
        <CopyButton {...copyInstall} className="btn" />
      </nav>

      <main>
        <Hero lang={lang} asked={asked} onAsk={setAsked} stage={stage} />
        <Works lang={lang} />
        <CompareRuns
          lang={lang}
          initial={seen?.caseId}
          onPick={(caseId) => {
            memory.current.caseId = caseId
          }}
        />
        <Install lang={lang} commands={commands} />
        <Patterns
          lang={lang}
          query={query}
          onQuery={setQuery}
          tier={tier}
          onTier={setTier}
          open={open}
          onOpen={() => setOpen(true)}
          onLeave={(slug) => {
            memory.current.gone = slug
          }}
        />
      </main>

      <footer className="foot">
        <a className="logo" href="#/" onClick={toTop}>
          suta
        </a>
        <ul>
          <li>
            <LangButton lang={lang} onClick={(event) => switchLang(event.currentTarget)} />
          </li>
          <li>
            <a href={REPO_URL}>GitHub</a>
          </li>
          <li>
            <a href={`${REPO_BLOB}/${t.readmeFile}`}>README</a>
          </li>
          <li>
            <a href="#/credits">{t.credits}</a>
          </li>
          <li>
            <a href={`${REPO_BLOB}/LICENSE`}>MIT License</a>
          </li>
        </ul>
      </footer>
    </div>
  )
}
