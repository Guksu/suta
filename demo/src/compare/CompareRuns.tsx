import { useLayoutEffect, useRef, useState } from 'react'
import { SegmentedControl } from '@skills/segmented-control/assets/SegmentedControl'
import '@skills/segmented-control/assets/segmented-control.css'
import type { Lang } from '../i18n'
import { CASES, CONDITIONS, runFileName, type CaseId, type Condition } from './cases'
import { COMPARE_COPY } from './compareCopy'
import { FACTS } from './facts'
import { canShowDesktop, DESKTOP_HEIGHT, DESKTOP_WIDTH, paneLayout, type View } from './paneLayout'
import './compare.css'

/* 같은 요청을 suta 없이와 suta로 만든 화면을 직접 눌러 비교한다.
 * 미리 만들어 둔 결과만 보인다 — 이 사이트는 모델을 부르지 않는다(사용자 결정). 그 사실을 화면에도 적는다.
 * 만든 화면은 sandbox iframe에 가둔다: allow-same-origin을 주지 않아 이 사이트의 저장소·주소에 손대지 못한다.
 * allow-forms는 폼의 제출 이벤트가, allow-modals는 alert·confirm이 막히지 않게 한다(막으면 만든 화면의 결함처럼 보인다) */
const SANDBOX = 'allow-scripts allow-forms allow-modals'

const pageUrl = ({ id, condition }: { id: CaseId; condition: Condition }) => `${import.meta.env.BASE_URL}${runFileName({ id, condition })}`

/** 칸이 놓일 자리의 폭 — 그리기 전에 재서 배치가 한 번 바뀌는 깜빡임이 없다 */
const useWidth = () => {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(784)
  useLayoutEffect(function trackWidth() {
    const element = ref.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const update = () => setWidth(element.clientWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return { ref, width }
}

export const CompareRuns = ({ lang }: { lang: Lang }) => {
  const t = COMPARE_COPY[lang]
  const { ref, width } = useWidth()
  const factsTitle = useRef<HTMLHeadingElement>(null)
  const [caseId, setCaseId] = useState<CaseId>(CASES[0].id)
  const [viewChoice, setViewChoice] = useState<View>('phone')
  const [side, setSide] = useState<Condition>('baseline')
  // 지우고 주문한 뒤 처음으로 돌리는 횟수 — key에 넣어 화면을 새로 연다
  const [round, setRound] = useState(0)

  const item = CASES.find((entry) => entry.id === caseId) ?? CASES[0]
  const text = t.cases[item.id]
  const facts = FACTS[item.id]
  const layout = paneLayout({ width, desktop: item.desktop, view: viewChoice })
  const label: Record<Condition, string> = { baseline: t.baseline, suta: t.suta }

  return (
    <section className="compare" aria-labelledby="compare-title">
      <h2 id="compare-title">{t.title}</h2>
      <p className="compare-lead">{t.lead}</p>

      <div className="compare-cases" role="group" aria-label={t.casesLabel}>
        {CASES.map((entry) => (
          <button key={entry.id} type="button" className="home-tier-btn" aria-pressed={entry.id === item.id} onClick={() => setCaseId(entry.id)}>
            {t.cases[entry.id].name}
          </button>
        ))}
      </div>

      <figure className="compare-request">
        <figcaption>{t.requestLabel}</figcaption>
        <blockquote>{text.request}</blockquote>
        {text.rest && (
          <details>
            <summary>{t.restLabel}</summary>
            <p>{text.rest}</p>
            <p>{text.common ?? t.common}</p>
          </details>
        )}
      </figure>

      <div className="compare-tries">
        <h3>{t.tryTitle}</h3>
        <ul className="compare-try">
          {text.tries.filter((line) => !line.desktop || canShowDesktop({ width, desktop: item.desktop })).map((line) => (
            <li key={line.text}>
              {line.text}
              {line.ko && (
                <>
                  {' '}
                  <span lang="ko">({line.ko})</span>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="compare-stage" ref={ref}>
        <div className="compare-tools">
          {canShowDesktop({ width, desktop: item.desktop }) && (
            <SegmentedControl
              name="compare-view"
              label={t.viewLabel}
              value={layout.view}
              onChange={setViewChoice}
              options={[
                { value: 'phone', label: t.phone },
                { value: 'desktop', label: t.desktop },
              ]}
            />
          )}
          {!layout.sideBySide && (
            <SegmentedControl
              name="compare-side"
              label={t.sideLabel}
              value={side}
              onChange={setSide}
              options={CONDITIONS.map((condition) => ({ value: condition, label: label[condition] }))}
            />
          )}
          <button type="button" className="compare-reset" onClick={() => setRound((n) => n + 1)}>
            {t.reset}
          </button>
          {layout.scale < 1 && <p className="compare-scaled">{t.scaled(Math.round(layout.scale * 100))}</p>}
          <button type="button" className="compare-reset compare-skip" onClick={() => factsTitle.current?.focus()}>
            {t.skip}
          </button>
        </div>

        <div className="compare-panes" data-side-by-side={layout.sideBySide ? 'true' : 'false'}>
          {CONDITIONS.map((condition) => (
            // 하나씩 볼 때도 둘 다 열어 둔다 — 바꿔 보는 동안 누르던 상태가 사라지지 않는다
            <figure key={condition} className="compare-pane" hidden={!layout.sideBySide && side !== condition}>
              <figcaption>
                <strong>{label[condition]}</strong>
                <a href={pageUrl({ id: item.id, condition })} target="_blank" rel="noreferrer" aria-label={t.openLabel(label[condition])}>
                  {t.open}
                </a>
              </figcaption>
              <div
                className="compare-screen"
                data-view={layout.view}
                style={layout.view === 'desktop' ? { height: Math.round(DESKTOP_HEIGHT * layout.scale) } : undefined}
              >
                <iframe
                  key={`${item.id}-${round}`}
                  src={pageUrl({ id: item.id, condition })}
                  title={t.frameTitle({ name: text.name, side: label[condition] })}
                  sandbox={SANDBOX}
                  loading="lazy"
                  style={layout.view === 'desktop' ? { width: DESKTOP_WIDTH, height: DESKTOP_HEIGHT, transform: `scale(${layout.scale})` } : undefined}
                />
              </div>
            </figure>
          ))}
        </div>
      </div>

      <div className="compare-notes">
        <div>
          <h3 ref={factsTitle} tabIndex={-1}>
            {t.factsTitle}
          </h3>
          <table className="compare-facts">
            <thead>
              <tr>
                <td />
                <th scope="col">{t.baseline}</th>
                <th scope="col">{t.suta}</th>
              </tr>
            </thead>
            <tbody>
              {t.rows(facts).map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>{row.baseline}</td>
                  <td>{row.suta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="compare-about">
          {facts.baseline.checks && <p>{t.checksNote}</p>}
          {CONDITIONS.map((condition) => {
            const missed = text.missed?.[condition]
            return missed ? (
              <div key={condition}>
                <p>{t.missedLabel[condition]}</p>
                <ul>
                  {missed.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ) : null
          })}
          <p>{t.limits(t.versions[item.archives.suta])}</p>
          {t.remade[item.archives.suta] && <p>{t.remade[item.archives.suta]}</p>}
          <p>
            <a href={t.sourceHref} target="_blank" rel="noreferrer">
              {t.sourceLink}
            </a>
          </p>
        </div>
      </div>
    </section>
  )
}
