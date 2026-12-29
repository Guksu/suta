import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Lang } from '../i18n'
import { useNear } from '../home/useNear'
import { CALM, useMedia, WIDE } from '../home/useMedia'
import { bringToView } from '../home/bringToView'
import { CASES, CONDITIONS, runFileName, type CaseId, type Condition } from './cases'
import { COMPARE_COPY } from './compareCopy'
import { FACTS } from './facts'
import { desktopFit, DESKTOP_WIDTH } from './paneLayout'
import './compare.css'

/* 같은 요청을 suta 없이와 suta로 만든 화면. 처음에는 캡처를 보이고, 누르면 두 화면이 함께 살아난다.
 * 미리 만들어 둔 결과만 보인다 — 이 사이트는 모델을 부르지 않는다(사용자 결정). 그 사실을 화면에도 적는다.
 * 만든 화면은 sandbox iframe에 가둔다: allow-same-origin을 주지 않아 이 사이트의 저장소·주소에 손대지 못한다.
 * allow-forms는 폼의 제출 이벤트가, allow-modals는 alert·confirm이 막히지 않게 한다(막으면 만든 화면의 결함처럼 보인다) */
const SANDBOX = 'allow-scripts allow-forms allow-modals'

const pageUrl = ({ id, condition }: { id: CaseId; condition: Condition }) => `${import.meta.env.BASE_URL}${runFileName({ id, condition })}`
const shotUrl = ({ id, condition, desktop }: { id: CaseId; condition: Condition; desktop: boolean }) => `${import.meta.env.BASE_URL}home/${desktop ? 'wide' : 'run'}-${id}-${condition}.webp`

/** 살아 있는 데스크톱 화면이 놓일 자리의 폭 — 그리기 전에 재서 크기가 한 번 바뀌는 깜빡임이 없다 */
const useRoom = (active: boolean) => {
  const ref = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(DESKTOP_WIDTH)
  useLayoutEffect(
    function trackRoom() {
      const box = ref.current
      if (!active || !box || typeof ResizeObserver === 'undefined') return
      const update = () => setRoom(box.clientWidth)
      update()
      const observer = new ResizeObserver(update)
      observer.observe(box)
      return () => observer.disconnect()
    },
    [active],
  )
  return { ref, room }
}

export const CompareRuns = ({ lang, initial = CASES[0].id, onPick }: { lang: Lang; initial?: CaseId; onPick?: (id: CaseId) => void }) => {
  const t = COMPARE_COPY[lang]
  const roomy = useMedia(WIDE)
  const calm = useMedia(CALM)
  const tabs = useRef<HTMLDivElement>(null)
  const section = useRef<HTMLElement>(null)
  const near = useNear({ ref: section, margin: '600px' })
  const panes = useRef<HTMLDivElement>(null)
  const facts = useRef<HTMLTableElement>(null)
  const [caseId, setCaseId] = useState<CaseId>(initial)
  const [more, setMore] = useState(false)
  const [side, setSide] = useState<Condition>('suta')
  // 누른 화면 — 두 창은 함께 살아나고, 초점은 누른 쪽의 "화면 건너뛰기"로 간다. 한 번 더 넘기면 그 화면 안이다
  const [live, setLive] = useState<Condition | null>(null)

  const item = CASES.find((entry) => entry.id === caseId) ?? CASES[0]
  const text = t.cases[item.id]
  const measured = FACTS[item.id]
  // 이름표에 판을 적는다. 표의 머리는 좁아 "suta"만 쓴다
  const label: Record<Condition, string> = { baseline: t.baseline, suta: t.names[item.archives.suta] }
  const desktop = item.desktop && roomy
  const { ref: wideBox, room } = useRoom(desktop && live !== null)
  const fit = desktopFit(room)

  useEffect(
    function focusLiveScreen() {
      const box = panes.current
      const pressed = live && box?.querySelector<HTMLElement>(`[data-condition="${live}"]`)
      if (!box || !pressed) return
      // 폰에서는 살아난 화면이 커져 옆으로 넘친다. 누른 쪽이 보이게 한다
      if (box.scrollWidth > box.clientWidth) box.scrollLeft = pressed.offsetLeft - parseFloat(getComputedStyle(box).paddingInlineStart || '0')
      pressed.querySelector<HTMLElement>('.two-skip')?.focus({ preventScroll: true })
    },
    [live],
  )

  useEffect(
    function fetchDesktopShots() {
      // 데스크톱 화면은 이 구역에 다가갈 때 미리 받는다. 이름을 누르면 바로 보인다
      if (!near || !roomy) return
      for (const { id } of CASES.filter((entry) => entry.desktop)) for (const condition of CONDITIONS) new Image().src = shotUrl({ id, condition, desktop: true })
    },
    [near, roomy],
  )

  const pick = ({ id, tab }: { id: CaseId; tab: HTMLElement }) => {
    setCaseId(id)
    bringToView({ row: tabs.current, item: tab, calm })
    setMore(false)
    setLive(null)
    onPick?.(id)
    if (panes.current) panes.current.scrollLeft = 0
  }

  const openLink = (condition: Condition) => (
    <a className="link" href={pageUrl({ id: item.id, condition })} target="_blank" rel="noopener" hrefLang="ko" aria-label={t.openLabel(label[condition])}>
      {t.open}
    </a>
  )

  // 살아난 화면에는 초점을 받는 것이 수십 개다. 화면마다 바로 앞에 지나갈 길을 둔다
  const frame = (condition: Condition) => (
    <>
      <button type="button" className="btn two-skip" onClick={() => facts.current?.focus()}>
        {t.skip}
      </button>
      <iframe
        src={pageUrl({ id: item.id, condition })}
        title={t.frameTitle({ name: text.name, side: label[condition] })}
        sandbox={SANDBOX}
        style={desktop ? { width: fit.width, height: fit.height, transform: `scale(${fit.scale})` } : undefined}
      />
    </>
  )

  const shot = (condition: Condition) => (
    <>
      <img
        src={shotUrl({ id: item.id, condition, desktop })}
        width={desktop ? 2040 : 780}
        height={desktop ? 1200 : 1520}
        loading="lazy"
        alt={t.shotAlt({ name: text.name, side: label[condition] })}
      />
      {/* 마우스를 올리면 뜬다. 같은 말이 그림의 대체 글에 있다 */}
      <span className="shot-try" aria-hidden="true">
        {t.tryHere}
      </span>
    </>
  )

  const phones = (): ReactNode =>
    CONDITIONS.map((condition) => (
      <div key={condition} className="pane" data-condition={condition}>
        <p className="pane-name">{label[condition]}</p>
        {live ? (
          <div className="pane-view">{frame(condition)}</div>
        ) : (
          <button type="button" className="pane-view" onClick={() => setLive(condition)}>
            {shot(condition)}
          </button>
        )}
        {openLink(condition)}
      </div>
    ))

  // 데스크톱 화면은 반으로 줄여 나란히 두면 글자를 읽을 수 없어 하나씩 크게 보인다. 둘 다 열어 두고 가리기만 한다 — 누르던 상태가 남는다
  const wide = (): ReactNode => (
    <>
      <div className="wide-head">
        <div className="sides" role="group" aria-label={t.sideLabel}>
          {CONDITIONS.map((condition) => (
            <button key={condition} type="button" className="text-tab" aria-pressed={side === condition} onClick={() => setSide(condition)}>
              {label[condition]}
            </button>
          ))}
        </div>
        {openLink(side)}
      </div>
      <div className="wide-view" ref={wideBox}>
        {CONDITIONS.map((condition) => (
          <div key={condition} data-condition={condition} hidden={side !== condition}>
            {live ? (
              frame(condition)
            ) : (
              <button type="button" onClick={() => setLive(condition)}>
                {shot(condition)}
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  )

  const version = item.archives.suta
  return (
    <section className="two" id="two" aria-labelledby="two-title" ref={section}>
      <h2 id="two-title" className="h-sec">
        {t.title}
      </h2>
      <p className="two-say">{t.lead}</p>
      <div className="two-picks" role="group" aria-label={t.casesLabel} ref={tabs}>
        {CASES.map(({ id }) => (
          <button key={id} type="button" className="text-tab" aria-pressed={id === item.id} onClick={(event) => pick({ id, tab: event.currentTarget })}>
            {t.cases[id].name}
          </button>
        ))}
      </div>

      <div className={`two-body${desktop ? ' is-wide' : ''}`}>
        <div className="two-ask-side">
          <p className="two-ask">{text.request}</p>
          <button type="button" className="link two-more" aria-expanded={more} aria-controls="two-rest" onClick={() => setMore(!more)}>
            {more ? t.less : t.more}
          </button>
          <p className="two-rest" id="two-rest" hidden={!more}>
            {`${text.rest}\n\n${text.common ?? t.common}`}
          </p>
          <div className="two-go">
            <button type="button" className={live ? 'two-reset' : 'btn two-try'} onClick={() => (live ? setLive(null) : setLive(desktop ? side : CONDITIONS[0]))}>
              {live ? t.reset : t.live}
            </button>
            <p className="two-tip">
              <span className="two-now" role="status">
                {live && `${t.liveNow} `}
              </span>
              {text.tryIt.text}
              {text.tryIt.ko && (
                <>
                  {' '}
                  (<span lang="ko">{text.tryIt.ko}</span>)
                </>
              )}
            </p>
            {live && desktop && fit.scale < 1 && <p className="two-tip">{t.scaled(Math.round(fit.scale * 100))}</p>}
          </div>
        </div>

        <div className={`two-panes${live ? ' is-live' : ''}`} ref={panes}>
          {desktop ? wide() : phones()}
        </div>

        <div className="two-fact-side">
          <table className="facts" ref={facts} tabIndex={-1} aria-label={t.factsTitle}>
            <thead>
              <tr>
                <th scope="col">{t.factsTitle}</th>
                <th scope="col">{t.baseline}</th>
                <th scope="col">{t.suta}</th>
              </tr>
            </thead>
            <tbody>
              {t.rows(measured).map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>{row.baseline}</td>
                  <td>{row.suta}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="facts-say">{t.zeros(measured)}</p>
        </div>

        <div className="two-notes">
          {measured.baseline.checks && (
            // 요청을 바꾸면 접힌 채로 다시 시작한다
            <details className="missed" key={item.id}>
              <summary className="link">{text.missed ? t.missedTitle : t.checkedTitle}</summary>
              <div>
                {CONDITIONS.map((condition) => {
                  const missed = text.missed?.[condition]
                  return missed ? (
                    <div key={condition}>
                      <h3>{t.missedLabel[condition]}</h3>
                      <ul>
                        {missed.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null
                })}
                <p>{t.checksNote}</p>
              </div>
            </details>
          )}
          <p className="two-note">{[t.limits(t.versions[version]), t.remade[version]].filter(Boolean).join(' ')}</p>
          <p className="two-sources">
            <a className="link" href={t.sourceHref}>
              {t.sourceLink}
            </a>
            <a className="link" href={t.walkingHref}>
              {t.walkingLink}
            </a>
          </p>
        </div>
      </div>
    </section>
  )
}
