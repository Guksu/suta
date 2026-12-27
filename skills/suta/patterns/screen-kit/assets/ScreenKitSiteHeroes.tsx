import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-site.css'
import './screen-kit-site-heroes.css'

import { longestEm, nameLines, refineFit, sideBearings, textEm, WORDMARK_FIT, WORDMARK_TRACKING, wordmarkSizes } from './fitText'
import { SiteHeader, type SiteAction, type SiteEdges, type SiteFact, type SiteLink, type SitePhoto } from './ScreenKitSite'

/* screen-kit 웹사이트 첫 화면 아홉 가지의 얇은 React 래퍼 — 마크업과 접근성 연결, 글자 폭 재기, 붙는 머리의 판정만 한다.
 * 모양과 "언제 이 꼴인가"는 screen-kit-site-heroes.css의 머리 주석에 있다. 문구는 모두 prop이고 낭독 문구의 기본은 한국어다.
 *
 * 조립 순서
 *   <div className="kit-screen" id="top" style={panelColors({ panel: '#84190f', ink: '#ffffff' })}>   색 바닥(wordmark·object)일 때만 색을 준다
 *     <SiteHeroHeader brand="성수 국수집" links={…} action={{ label: '포장 주문', href: '/order' }} />   사진·색 바닥에 얹히는 머리 + 지나면 붙는 머리
 *     <main><SiteHeroObject … />다음 구역</main>
 *   </div>
 * 흰 머리 아래에서 시작하는 꼴(statement·column·card·shelf·frame)은 SiteHeroHeader over={false}나 SiteHeader를 쓴다. 그 머리는 스스로 붙어 있다. */

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

/** 크기 변수는 style로 넘긴다 — style={{ '--kit-site-hero-height': '720px' }} */
type HeroStyle = CSSProperties & Partial<Record<`--${string}`, string | number>>

type HeroBase = {
  id?: string
  className?: string
  style?: HeroStyle
}

/** 사진 위 글자의 색 — light(흰 글자, 기본) · dark(짙은 글자). 얹힌 머리도 같은 색을 따라간다 */
type HeroInk = 'light' | 'dark'

/** 위는 밝은 하늘, 아래는 어두운 바다처럼 사진의 위쪽만 밝기가 다를 때 얹힌 머리의 글자색을 따로 정한다 */
type HeroHeadInk = { headInk?: HeroInk }

/** 색 바닥 한 쌍 — 첫 화면이 아니라 화면 틀(.kit-screen)에 준다. 얹힌 머리와 닫는 장면이 같은 값을 읽는다 */
export const panelColors = ({ panel, ink = '#ffffff' }: { panel: string; ink?: string }): HeroStyle => ({
  '--kit-site-panel': panel,
  '--kit-site-on-panel': ink,
})

/* ================ 공통 조각 ================ */

/** 글자열의 줄바꿈(\n)을 그대로 줄로 — 큰 글자는 끊는 자리를 쓰는 사람이 정한다. webOnly면 폰에서는 끊지 않고 흐른다 */
const lined = (text: ReactNode, webOnly = false): ReactNode =>
  typeof text === 'string' && text.includes('\n')
    ? text.split('\n').map((line, index) => (
        <span key={index}>
          {index > 0 && <br className={webOnly ? 'kit-site-web' : undefined} />}
          {index > 0 && ' '}
          {line}
        </span>
      ))
    : text

type HeroCutout = 'top' | 'stand' | 'reach'

const HeroPicture = ({ photo, className = 'kit-site-photo', cutout }: { photo: SitePhoto; className?: string; cutout?: HeroCutout }) => {
  const focus: HeroStyle = {
    ...(photo.position && { '--kit-site-focus': photo.position }),
    ...(photo.phonePosition && { '--kit-site-focus-phone': photo.phonePosition }),
  }
  return (
    <picture className={className} data-cutout={cutout} style={focus}>
      {/* 600을 넘으면 사진 칸이 이미 가로로 길다 — 폰의 세로 사진을 늘이지 않는다 */}
      {photo.phoneSrc && <source media="(max-width: 600px)" srcSet={photo.phoneSrc} />}
      <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="eager" fetchPriority="high" decoding="async" />
    </picture>
  )
}

/** 주소가 있으면 링크, 없으면 버튼 */
const Act = ({ action, className }: { action: SiteAction; className: string }) =>
  action.href ? (
    <a className={className} href={action.href} onClick={action.onClick}>
      {action.label}
    </a>
  ) : (
    <button type="button" className={className} onClick={action.onClick}>
      {action.label}
    </button>
  )

/** 줄이 값의 목록이 아니라 누르는 것임을 알린다 */
const GoIcon = () => (
  <svg className="kit-site-lane-go" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>
)

/** 폼 제출은 화면을 새로 여는 대신 고른 값과 함께 넘긴다 */
const submitTo = (onSubmit?: (data: FormData) => void) => (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault()
  onSubmit?.(new FormData(event.currentTarget))
}

/* ================ 머리 ================ */

/** 첫 화면이 지나갔는가 — 첫 화면의 아래 끝이 붙는 머리의 높이보다 위로 올라가면 지나간 것이다 */
export const passBarVisible = ({ hero, view, height = 64 }: { hero: SiteEdges; view: SiteEdges; height?: number }) => hero.bottom < view.top + height

/** 이만큼(px)은 움직여야 방향으로 본다 — 손끝의 떨림으로 줄이 펴졌다 접히지 않게 */
const FOLD_SLACK = 6

/** 폰의 픽업 줄을 접을까 — 첫 화면을 지나 내려가면 접고(음식이 보일 자리를 44px 돌려준다), 위로 올리면 편다. moved는 내려간 만큼이 양수 */
export const pickupFolds = ({ passed, moved, folded }: { passed: boolean; moved: number; folded: boolean }) => {
  if (!passed) return false
  return Math.abs(moved) < FOLD_SLACK ? folded : moved > 0
}

/** 바가 붙어 있는 스크롤 칸의 위아래 끝. 미리보기 틀처럼 안에서 스크롤되면 그 칸, 아니면 창이다 */
const viewEdges = (element: HTMLElement): SiteEdges => {
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (parent.scrollHeight > parent.clientHeight && /auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent.getBoundingClientRect()
  }
  return { top: 0, bottom: window.innerHeight }
}

/** 첫 화면을 지났는지 지켜본다. null은 아직 한 번도 지나지 않은 때다 — 그동안은 전이를 걸지 않아 쪽을 열 때 머리가 스쳐 지나가지 않는다 */
const usePassed = ({ afterId, height }: { afterId?: string; height?: number }) => {
  const markRef = useRef<HTMLDivElement>(null)
  const [passed, setPassed] = useState<boolean | null>(null)
  const [folded, setFolded] = useState(false)

  useEffect(
    function 첫화면을지났는지보기() {
      let last: number | null = null
      const read = () => {
        const mark = markRef.current
        const hero = afterId ? document.getElementById(afterId) : mark?.closest('.kit-screen')?.querySelector('.kit-site-hero')
        if (!mark || !hero) return
        const view = viewEdges(mark)
        const edges = hero.getBoundingClientRect()
        const next = passBarVisible({ hero: edges, view, height })
        setPassed((now) => (now === null && !next ? null : next))
        // 첫 화면의 아래 끝이 올라간 만큼이 내려간 거리다. 방향이 될 만큼 움직였을 때만 기준을 옮긴다 — 천천히 넘겨도 쌓인다
        const at = view.top - edges.bottom
        const moved = last === null ? 0 : at - last
        if (last === null || Math.abs(moved) >= FOLD_SLACK) last = at
        setFolded((now) => pickupFolds({ passed: next, moved, folded: now }))
      }
      read()
      // 안쪽 스크롤 칸의 scroll은 위로 번지지 않는다 — 내려오는 길(capture)에서 듣는다
      document.addEventListener('scroll', read, { capture: true, passive: true })
      window.addEventListener('resize', read)
      return () => {
        document.removeEventListener('scroll', read, { capture: true })
        window.removeEventListener('resize', read)
      }
    },
    [afterId, height],
  )

  return { markRef, passed, folded }
}

type SitePassBarProps = {
  brand: ReactNode
  /** 기본은 쪽의 맨 위 — 화면 틀에 id="top"을 준다 */
  brandHref?: string
  links?: SiteLink[]
  /** 이 쪽의 주 행동 하나 */
  action?: SiteAction
  /** 이 요소를 지나면 나온다. 없으면 같은 화면 틀 안의 첫 화면(.kit-site-hero) */
  afterId?: string
  labels?: { region?: string; nav?: string }
  className?: string
}

/** 첫 화면을 지나면 붙는 머리 — 화면 틀의 첫 자식으로 둔다. 숨은 동안에는 Tab도 서지 않는다 */
export const SitePassBar = ({ brand, brandHref = '#top', links = [], action, afterId, labels, className }: SitePassBarProps) => {
  const { markRef, passed: on } = usePassed({ afterId })

  return (
    <div ref={markRef} className={cx('kit-site-pass', className)} data-on={on ? '' : undefined} data-off={on === false ? '' : undefined}>
      <div className="kit-site-pass-in" role="region" aria-label={labels?.region ?? '빠른 메뉴'}>
        <a className="kit-site-brand" href={brandHref}>
          {brand}
        </a>
        {links.length > 0 && (
          <nav className="kit-site-pass-nav" aria-label={labels?.nav ?? '메뉴 바로 가기'}>
            <ul>
              {links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} aria-current={link.current ? 'page' : undefined} onClick={link.onClick}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {action && <Act action={action} className="kit-button" />}
      </div>
    </div>
  )
}

type SiteHeroHeaderProps = Omit<Parameters<typeof SiteHeader>[0], 'back' | 'line' | 'links'> & {
  links?: SiteLink[]
  /** 첫 화면에 투명하게 얹는다(기본). false면 붙어 있는 흰 머리 */
  over?: boolean
  /** 메뉴 | 이름 | 행동 — 이름을 가운데에 */
  center?: boolean
  /** 이름이 그림인 첫 화면에서 로고 자리에 두는 지역 — 이름은 지나면 붙는 머리에 보인다 */
  place?: ReactNode
  placeHref?: string
  /** 머리 오른쪽 끝의 채운 버튼이자 붙는 머리의 버튼 */
  action?: SiteAction
  /** 붙는 머리의 버튼을 다르게 — "성수점에서 주문" */
  passAction?: SiteAction
  passLabels?: SitePassBarProps['labels']
  /** 얹힌 머리가 통째로 따라온다 — 픽업 칩·장바구니처럼 끝까지 손에 있어야 하는 것이 머리에 있는 가게. 첫 화면을 지나면 흰 머리로 바뀌고, 붙는 머리는 두지 않는다 */
  stick?: boolean
  afterId?: string
}

/** 첫 화면의 머리 — 기존 머리(SiteHeader)를 얹고, 얹힌 머리는 붙지 않으므로 지나면 붙는 머리를 함께 둔다 */
export const SiteHeroHeader = ({ over = true, center = false, stick = false, place, placeHref = '#visit', action, passAction, passLabels, afterId, brand, brandHref, links = [], tools, className, ...rest }: SiteHeroHeaderProps) => {
  const { markRef, passed, folded } = usePassed({ afterId, height: 60 })
  const follows = over && stick
  return (
    <>
      {over && !stick && <SitePassBar brand={brand} links={links} action={passAction ?? action} afterId={afterId} labels={passLabels} />}
      {follows && <div ref={markRef} hidden />}
      <SiteHeader
        {...rest}
        brand={place ? <span className="kit-site-place">{place}</span> : brand}
        brandHref={place ? placeHref : brandHref}
        links={links}
        tools={
          action || tools ? (
            <>
              {tools}
              {action && <Act action={action} className="kit-button kit-site-head-act" />}
            </>
          ) : undefined
        }
        className={cx(over && 'kit-site-head-over', follows && 'kit-site-head-stick', follows && Boolean(passed) && 'kit-site-head-passed', follows && folded && 'kit-site-head-folded', center && 'kit-site-head-center', className)}
      />
    </>
  )
}

/* ================ 이름이 그림 ================ */

/** 첫 글자를 당기는 만큼(em)의 처음 값 — CSS의 기본과 같다 */
const PULL = 0.045
/** 캔버스에 잡는 글자 크기 — 획의 끝이 정수 px로 돌아오는 브라우저가 있어 크게 잡는다 */
const PEN = 400

/** 글자 하나의 양옆 여백(em). 화면에 그리지 않고 캔버스로 잰다 */
const bearingsOf = ({ char, font }: { char: string; font: string }) => {
  const pen = document.createElement('canvas').getContext('2d')
  if (!pen) return { start: PULL, end: PULL }
  pen.font = font
  const { width, actualBoundingBoxLeft, actualBoundingBoxRight } = pen.measureText(char)
  return sideBearings({ advance: width, left: actualBoundingBoxLeft, right: actualBoundingBoxRight, size: PEN })
}

type Wordmark = { name: string; wide: number; phone: number; pull: number }

const guessWordmark = (name: string): Wordmark => ({ name, ...wordmarkSizes(nameLines(name)), pull: PULL })

/** 이름의 크기 — 처음에는 글자 수로 어림하고, 글꼴이 뜬 뒤와 폭이 바뀔 때 획의 양 끝을 재어 여백 선에 맞춘다 */
const useWordmark = (name: string) => {
  const nameRef = useRef<HTMLHeadingElement>(null)
  const [fitted, setFitted] = useState(() => guessWordmark(name))
  const current = fitted.name === name ? fitted : guessWordmark(name)

  useLayoutEffect(
    function 이름을화면폭에맞추기() {
      const heading = nameRef.current
      const hero = heading?.closest('.kit-site-hero')
      if (!heading || !hero) return
      let alive = true
      const fit = () => {
        // 테스트 환경에는 폭을 재는 기능이 없다 — 어림값을 그대로 쓴다
        if (!alive || !hero.clientWidth) return
        const style = getComputedStyle(heading)
        const size = parseFloat(style.fontSize)
        const font = `${style.fontWeight} ${PEN}px ${style.fontFamily}`
        const spans = [...heading.children] as HTMLElement[]
        // 폰은 낱말마다 한 줄(블록), 넓은 화면은 한 줄로 잇는다
        const wide = getComputedStyle(spans[0]).display === 'inline'
        const widest = spans.reduce((a, b) => (b.offsetWidth > a.offsetWidth ? b : a))
        const first = wide ? spans.slice(0, 1) : spans
        const last = wide ? spans[spans.length - 1] : widest
        const measured = wide ? last.offsetLeft + last.offsetWidth - spans[0].offsetLeft : widest.offsetWidth
        const pull = Math.min(...first.map((line) => bearingsOf({ char: [...line.innerText][0], font }).start))
        const end = bearingsOf({ char: [...last.innerText].at(-1) ?? '', font }).end
        const start = wide ? pull : bearingsOf({ char: [...widest.innerText][0], font }).start
        const at = wide ? 'wide' : 'phone'
        // 끝 글자 뒤에는 자간이 남는다(음수라 그만큼 획이 상자 밖으로 나간다)
        const ink = measured - (WORDMARK_TRACKING + start + end) * size
        const room = heading.clientWidth - parseFloat(style.getPropertyValue('--kit-site-wordmark-pull') || `${PULL}`) * size
        const now = (size / hero.clientWidth) * 100
        const next = refineFit({ size: now, measured: ink, available: room, max: WORDMARK_FIT[at].max })
        // 이미 맞으면 그대로 둔다 — 고친 크기를 다시 재며 맴돌지 않게
        setFitted((before) => {
          const base = before.name === name ? before : guessWordmark(name)
          const moved = Math.abs(base.pull - pull) > 0.002
          return next === now && !moved ? before : { ...base, [at]: next, pull: moved ? Math.round(pull * 1000) / 1000 : base.pull }
        })
      }
      fit()
      document.fonts?.ready.then(fit)
      const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(fit)
      observer?.observe(heading)
      return () => {
        alive = false
        observer?.disconnect()
      }
    },
    [name],
  )

  return { nameRef, ...current }
}

type SiteHeroWordmarkProps = HeroBase & {
  /** 가게 이름. 띄어쓰기마다 폰의 한 줄이 된다 */
  name: string
  /** 배경을 딴 물건 사진. 위의 빈 곳을 잘라 물건의 꼭대기가 파일의 위 끝에 닿게 한다 */
  object: SitePhoto
  /** 이름 아래 왼쪽의 짧은 문단들 — 모두 합쳐 세 줄까지 */
  say?: ReactNode[]
  /** 크기를 직접 정할 때(cqi). 없으면 재어서 맞춘다 */
  size?: number
  phoneSize?: number
}

export const SiteHeroWordmark = ({ id, name, object, say = [], size, phoneSize, className, style }: SiteHeroWordmarkProps) => {
  const titleId = useId()
  const { nameRef, wide, phone, pull } = useWordmark(name)
  // 짧은 이름은 가장 큰 크기로도 폭을 채우지 못한다 — 남은 오른쪽에 문장이 선다. 재기 전의 어림값으로 정해 그린 뒤 자리가 바뀌지 않게 한다
  const short = wordmarkSizes(nameLines(name)).wide >= WORDMARK_FIT.wide.max
  const fit: HeroStyle = { '--kit-site-wordmark-size': `${size ?? wide}cqi`, '--kit-site-wordmark-size-phone': `${phoneSize ?? phone}cqi`, '--kit-site-wordmark-pull': pull }
  return (
    <section id={id} className={cx('kit-site-hero', className)} data-layout="wordmark" data-name={short ? 'short' : undefined} aria-labelledby={titleId} style={{ ...fit, ...style }}>
      <h1 ref={nameRef} id={titleId} className="kit-site-wordmark">
        {nameLines(name).map((line, index) => [index > 0 && ' ', <span key={line + index}>{line}</span>])}
      </h1>
      <HeroPicture photo={object} className="kit-site-cutout" />
      {say.length > 0 && (
        <div className="kit-site-say">
          {say.map((line, index) => (
            <p key={index}>{lined(line)}</p>
          ))}
        </div>
      )}
    </section>
  )
}

/* ================ 장면과 이름 ================ */

export type SiteLane = {
  name: ReactNode
  /** 형식을 맞춘 값 — "40,000원" */
  value: ReactNode
  /** 값 앞의 단위 — "2시간" */
  unit?: ReactNode
  /** 높이 24의 선 아이콘. 장식이므로 aria-hidden을 단다 */
  icon?: ReactNode
  href?: string
  onClick?: () => void
}

type SiteHeroSceneProps = HeroBase & HeroHeadInk & {
  photo: SitePhoto
  title: ReactNode
  lead?: ReactNode
  ink?: HeroInk
  /** 고를 것의 이름과 값 — 둘에서 넷 */
  lanes?: SiteLane[]
  /** 사진 아래쪽의 밝기가 위쪽과 다를 때 고르는 줄의 글자색 */
  lanesInk?: string
  lanesLabel?: string
  /** 넓은 화면에서 글의 세로 중심 — "34%" */
  at?: string
  /** 폰에서 고르는 줄 아래에 서는 채운 버튼 하나 — 첫 화면에 값만 있고 할 일이 없지 않게. 넓은 화면은 같은 버튼을 머리의 action으로 준다 */
  action?: SiteAction
}

export const SiteHeroScene = ({ id, photo, title, lead, ink = 'light', headInk, lanes = [], lanesInk, lanesLabel = '고를 곳과 값', at, action, className, style }: SiteHeroSceneProps) => {
  const titleId = useId()
  const place: HeroStyle = { ...(at && { '--kit-site-scene-at': at }), ...(lanesInk && { '--kit-site-lanes-ink': lanesInk }) }
  return (
    <section id={id} className={cx('kit-site-hero', className)} data-layout="scene" data-ink={ink} data-head={headInk} aria-labelledby={titleId} style={{ ...place, ...style }}>
      <HeroPicture photo={photo} />
      <div className="kit-site-hero-copy">
        <h1 id={titleId} className="kit-site-hero-title">
          {lined(title)}
        </h1>
        {lead && <p className="kit-site-hero-lead">{lined(lead)}</p>}
      </div>
      {lanes.length > 0 && (
        <ul className="kit-site-lanes" aria-label={lanesLabel}>
          {lanes.map((lane, index) => (
            <li key={index}>
              <Act
                className="kit-site-lane"
                action={{
                  href: lane.href,
                  onClick: lane.onClick,
                  label: (
                    <>
                      {lane.icon}
                      <span className="kit-site-lane-name">{lane.name}</span>{' '}
                      <span className="kit-site-lane-value">
                        {lane.unit && <small>{lane.unit} </small>}
                        {lane.value}
                      </span>
                      <GoIcon />
                    </>
                  ),
                }}
              />
            </li>
          ))}
        </ul>
      )}
      {action && <Act action={action} className="kit-button kit-site-scene-act" />}
    </section>
  )
}

/* ================ 한 색 바닥 위 물건 ================ */

export type SiteStripGroup = {
  /** 폼에 실리는 이름 */
  name: string
  legend: ReactNode
  /** 둘에서 셋. 넷부터는 상세 화면에서 고르게 한다 */
  options: { value: string; label: ReactNode }[]
  /** 밖에서 값을 쥘 때. 없으면 첫 값이 골라진 채로 스스로 움직인다 */
  value?: string
  onChange?: (value: string) => void
}

export type SiteStrip = {
  /** 고르는 줄의 이름 */
  label?: string
  groups: SiteStripGroup[]
  /** 넓은 화면에만 보이는 사실 하나 — 받는 때 */
  fact?: { label: ReactNode; value: ReactNode }
  /** 형식을 맞춘 값 — "8,000원" */
  price: ReactNode
  submit: ReactNode
  onSubmit?: (data: FormData) => void
}

type SiteHeroObjectProps = HeroBase & {
  /** split — 제목을 물건 양옆으로 가른다. stack — 왼쪽에 쌓고 물건은 오른쪽 끝 밖으로 흐른다.
   * reach — 화면 왼쪽 끝에서 들어온 물건이 아주 짧은 제목("3\n분") 사이를 지나간다 */
  copy?: 'split' | 'stack' | 'reach'
  /** 줄바꿈으로 나눈 두 줄. split은 첫 줄이 왼쪽(낱말마다 한 줄), 둘째 줄이 오른쪽이다 — "매운 비빔\n국수". reach는 숫자와 단위다 */
  title: string
  lead?: ReactNode
  object: SitePhoto
  /** 배경을 딴 사진이면 위에서 본 것 top, 서 있는 것 stand(바닥이 파일의 아래 끝에 닿게 자른다). 한 색 장면을 통째로 찍었으면 비운다.
   * stand에 object의 width·height를 함께 주면 납작한 물건(두부 한 모·자전거)에 더 넓은 자리를 준다 */
  cutout?: Exclude<HeroCutout, 'reach'>
  /** reach에서 글자 앞으로 나올 자리 — clip-path 값. 나머지(젓가락처럼 화면 끝까지 이어지는 것)는 글자 뒤로 지나간다 */
  front?: string
  /** 아래 고르는 줄 */
  strip?: SiteStrip
  /** 고르는 줄이 없을 때의 버튼(stack) */
  action?: SiteAction
}

/** 어림한 폭에 더하는 여유(em) — 글꼴이 조금 넓어도 물건에 닿지 않게 */
const EM_SLACK = 0.1

export const SiteHeroObject = ({ id, copy = 'split', title, lead, object, cutout, front, strip, action, className, style }: SiteHeroObjectProps) => {
  const titleId = useId()
  const groupId = useId()
  const lines = title.split('\n')
  const split = copy === 'split'
  const reach = copy === 'reach'
  // reach는 두 변수의 뜻이 다르다 — 앞 글자의 폭과 뒤 글자의 폭
  const wide = reach ? textEm({ text: lines[0], tracking: -0.04 }) : longestEm({ lines: split ? lines.flatMap(nameLines) : lines, tracking: -0.02 }) + EM_SLACK
  const phone = reach ? textEm({ text: lines[1] ?? '', tracking: -0.04 }) : longestEm({ lines, tracking: -0.035 }) + EM_SLACK
  // 높이만큼 넓은 물건을 키 큰 봉투의 칸에 세우면 작아 보인다
  const flat = cutout === 'stand' && !!object.width && !!object.height && object.width > object.height * 0.9
  const room: HeroStyle = {
    '--kit-site-hero-em': wide.toFixed(2),
    '--kit-site-hero-em-phone': phone.toFixed(2),
    ...(front && { '--kit-site-front': front }),
    ...(flat && (split ? { '--kit-site-object-half': 'min(19cqi, 310px)' } : { '--kit-site-object-bleed': '14cqi', '--kit-site-object-bleed-phone': '34cqi' })),
  }
  return (
    <section id={id} className={cx('kit-site-hero', className)} data-layout="object" data-copy={copy} aria-labelledby={titleId} style={{ ...room, ...style }}>
      <h1 id={titleId} className="kit-site-hero-title">
        {copy === 'stack'
          ? lined(title)
          : lines.map((line, index) => [
              index > 0 && ' ',
              <span key={index} className="kit-site-side">
                {reach ? line : nameLines(line).map((word, at) => [at > 0 && ' ', <span key={at}>{word}</span>])}
              </span>,
            ])}
      </h1>
      {lead && <p className="kit-site-hero-lead">{lined(lead)}</p>}
      <HeroPicture photo={object} cutout={reach ? 'reach' : cutout} />
      {/* 같은 사진을 글자 위에 한 번 더 — 글자 앞으로 나올 자리만 남긴다. 파일은 한 번만 받는다 */}
      {reach && front && <HeroPicture photo={{ ...object, alt: '' }} className="kit-site-photo kit-site-front" cutout="reach" />}
      {action && (
        <div className="kit-site-hero-act">
          <Act action={action} className="kit-button kit-site-hero-button" />
        </div>
      )}
      {strip && (
        <form className="kit-site-strip" aria-label={strip.label ?? '주문 고르기'} onSubmit={submitTo(strip.onSubmit)}>
          {strip.groups.map((group) => (
            <fieldset key={group.name} className="kit-site-strip-cell">
              <legend>{group.legend}</legend>
              <div className="kit-site-strip-options">
                {group.options.map((option, index) => (
                  <label key={option.value}>
                    <input
                      type="radio"
                      name={group.name}
                      value={option.value}
                      onChange={() => group.onChange?.(option.value)}
                      {...(group.value === undefined ? { defaultChecked: index === 0 } : { checked: option.value === group.value })}
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {strip.fact && (
            <div className="kit-site-strip-cell kit-site-web" role="group" aria-labelledby={groupId}>
              <span id={groupId} className="kit-site-strip-label">
                {strip.fact.label}
              </span>
              <p className="kit-site-strip-value">{strip.fact.value}</p>
            </div>
          )}
          <button type="submit" className="kit-button">
            <span>{strip.price}</span> <span>{strip.submit}</span>
          </button>
        </form>
      )}
    </section>
  )
}

/* ================ 예약 띠 ================ */

export type SiteBookCell = {
  label: ReactNode
  /** 지금 고른 값. 아직 고르지 않았으면 "날짜 고르기"처럼 할 일을 적는다 */
  value: ReactNode
  /** 달력이나 인원 시트를 연다 */
  onClick?: () => void
}

type SiteHeroBookingProps = HeroBase & HeroHeadInk & {
  photo: SitePhoto
  title: ReactNode
  /** 어디의 어떤 곳인지 한 문장 */
  lead?: ReactNode
  ink?: HeroInk
  /** 글의 자리 — 사진의 왼쪽 아래(end, 기본). 거기가 복잡하고 위가 비었으면 머리 바로 아래(start) */
  at?: 'start' | 'end'
  /** 위도 아래도 복잡한 사진이면 글을 사진 밖 아래로(under) — 머리도 흰 머리(over={false})를 쓴다 */
  copy?: 'over' | 'under'
  /** 날짜와 인원 — 둘까지 */
  cells: [SiteBookCell, SiteBookCell?]
  submit: ReactNode
  onSubmit?: () => void
  /** 띠의 이름 */
  formLabel?: string
}

export const SiteHeroBooking = ({ id, photo, title, lead, ink = 'light', headInk, at = 'end', copy = 'over', cells, submit, onSubmit, formLabel = '빈 날짜 찾기', className, style }: SiteHeroBookingProps) => {
  const titleId = useId()
  return (
    <section id={id} className={cx('kit-site-hero', className)} data-layout="booking" data-copy={copy === 'under' ? copy : undefined} data-at={copy === 'over' && at === 'start' ? at : undefined} data-ink={ink} data-head={headInk} aria-labelledby={titleId} style={style}>
      <HeroPicture photo={photo} />
      <div className="kit-site-hero-copy">
        <h1 id={titleId} className="kit-site-hero-title">
          {lined(title)}
        </h1>
        {lead && <p className="kit-site-hero-lead">{lined(lead)}</p>}
      </div>
      <form className="kit-site-book" aria-label={formLabel} onSubmit={submitTo(onSubmit)}>
        {cells.map(
          (cell, index) =>
            cell && (
              <button key={index} type="button" className="kit-site-book-cell" aria-haspopup="dialog" onClick={cell.onClick}>
                <span className="kit-site-book-label">{cell.label}</span> <span className="kit-site-book-value">{cell.value}</span>
              </button>
            ),
        )}
        <button type="submit" className="kit-button">
          {submit}
        </button>
      </form>
    </section>
  )
}

/* ================ 액자 ================ */

type SiteHeroFrameProps = HeroBase & {
  photo: SitePhoto
  title: ReactNode
  /** 밑줄 링크 하나 */
  link?: SiteAction
  /** 바깥 여백 — narrow 24, wide 104 */
  inset?: 'narrow' | 'wide'
  /** 제목의 자리 — 사진 아래(under) · 사진 위(over). 폰은 늘 아래다 */
  copy?: 'under' | 'over'
  /** over일 때 위쪽(start)인지 아래쪽(end)인지 */
  at?: 'start' | 'end'
  ink?: HeroInk
}

export const SiteHeroFrame = ({ id, photo, title, link, inset = 'narrow', copy = 'under', at = 'start', ink = 'light', className, style }: SiteHeroFrameProps) => {
  const titleId = useId()
  return (
    <section id={id} className={cx('kit-site-hero', className)} data-layout="frame" data-inset={inset} data-copy={copy} data-at={copy === 'over' ? at : undefined} data-ink={ink} aria-labelledby={titleId} style={style}>
      <HeroPicture photo={photo} />
      <div className="kit-site-hero-copy">
        <h1 id={titleId} className="kit-site-hero-title">
          {lined(title)}
        </h1>
        {link && <Act action={link} className="kit-site-link" />}
      </div>
    </section>
  )
}

/* ================ 문장 먼저 ================ */

type SiteHeroStatementProps = HeroBase & {
  photo: SitePhoto
  /** 요일·지명·재료처럼 확인되는 사실이 든 문장. \n은 넓은 화면에서만 줄을 끊는다. 떨어지면 안 되는 말("백 그릇")은 \u00a0으로 잇는다 */
  title: ReactNode
  action?: SiteAction
}

export const SiteHeroStatement = ({ id, photo, title, action, className, style }: SiteHeroStatementProps) => {
  const titleId = useId()
  return (
    <section id={id} className={cx('kit-site-hero', className)} data-layout="statement" aria-labelledby={titleId} style={style}>
      <div className="kit-site-hero-copy">
        <h1 id={titleId} className="kit-site-hero-title">
          {lined(title, true)}
        </h1>
        {action && <Act action={action} className="kit-button kit-site-hero-button" />}
      </div>
      <HeroPicture photo={photo} />
    </section>
  )
}

/* ================ 글 기둥 ================ */

type SiteHeroColumnProps = HeroBase & {
  photo: SitePhoto
  title: ReactNode
  lead?: ReactNode
  /** 라벨과 값 — 넷에서 일곱 */
  facts?: SiteFact[]
  action?: SiteAction
}

export const SiteHeroColumn = ({ id, photo, title, lead, facts = [], action, className, style }: SiteHeroColumnProps) => {
  const titleId = useId()
  return (
    <section id={id} className={cx('kit-site-hero', className)} data-layout="column" aria-labelledby={titleId} style={style}>
      <div className="kit-site-hero-copy">
        <h1 id={titleId} className="kit-site-hero-title">
          {lined(title)}
        </h1>
        {lead && <p className="kit-site-hero-lead">{lined(lead)}</p>}
        {facts.length > 0 && (
          <dl className="kit-site-hero-facts">
            {facts.map((fact, index) => (
              <div key={index}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {action && <Act action={action} className="kit-button kit-site-hero-button" />}
      </div>
      <HeroPicture photo={photo} />
    </section>
  )
}

/* ================ 글 카드 ================ */

type SiteHeroCardProps = HeroBase & {
  photo: SitePhoto
  title: ReactNode
  lead?: ReactNode
  link?: SiteAction
  /** 사진에서 덜 중요한 아래 모서리 — 왼쪽(start) · 오른쪽(end) */
  corner?: 'start' | 'end'
}

export const SiteHeroCard = ({ id, photo, title, lead, link, corner = 'start', className, style }: SiteHeroCardProps) => {
  const titleId = useId()
  return (
    <section id={id} className={cx('kit-site-hero', className)} data-layout="card" data-corner={corner} aria-labelledby={titleId} style={style}>
      <HeroPicture photo={photo} />
      <div className="kit-site-hero-copy">
        <h1 id={titleId} className="kit-site-hero-title">
          {lined(title)}
        </h1>
        {lead && <p className="kit-site-hero-lead">{lined(lead)}</p>}
        {link && <Act action={link} className="kit-site-link" />}
      </div>
    </section>
  )
}

/* ================ 낮은 사진 띠 ================ */

type SiteHeroShelfProps = HeroBase & {
  photo: SitePhoto
  /** 두 줄까지 */
  title: ReactNode
  /** 띠 전체가 이 주소로 가는 링크다 */
  href: string
  onClick?: () => void
  /** 사진의 왼쪽 가운데가 비지 않았으면 under — 글이 사진 아래로 간다. 폰만 겹치면 photo.phonePosition을 먼저 옮긴다 */
  copy?: 'over' | 'under'
  ink?: HeroInk
}

/** 바로 뒤에 메뉴(SiteMenu)를 큰 칸 없이 잇는다 — 이 꼴의 인상은 상품 네 장이 정한다 */
export const SiteHeroShelf = ({ id, photo, title, href, onClick, copy = 'over', ink = 'light', className, style }: SiteHeroShelfProps) => {
  const titleId = useId()
  return (
    <section id={id} className={cx('kit-site-hero', className)} data-layout="shelf" data-copy={copy === 'under' ? copy : undefined} data-ink={ink} aria-labelledby={titleId} style={style}>
      <HeroPicture photo={photo} />
      <h1 id={titleId} className="kit-site-hero-title">
        <a href={href} onClick={onClick}>
          {lined(title)}
        </a>
      </h1>
    </section>
  )
}
