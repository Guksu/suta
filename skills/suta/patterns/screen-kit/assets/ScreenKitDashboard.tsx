import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-app.css'
import './screen-kit-dashboard.css'

/* screen-kit 대시보드 부품의 얇은 React 래퍼 — 마크업과 접근성 연결만 한다. 모양은 CSS가 정한다.
 * 표·상태 표시·순위 목록·두 열 판은 마크업이 짧고 데이터 모양이 프로젝트마다 달라 래퍼 없이 클래스로 쓴다(PATTERN.md).
 * 막대는 둘이다 — 시간대별처럼 한 계열이면 BarChart(값 글자 두 곳), 앞 기간과 견주면 CompareBars(축·범례·칸마다 설명·낭독 표).
 * 계열이 셋 이상이거나 선 그래프·확대가 필요하면 차트 라이브러리를 쓴다. */

/* ---------------- 답 머리 ---------------- */

type AnswerHeadProps = {
  /** 무엇의 값인가 — 화면의 제목(h1)이 된다. "오늘 매출 · 11월 27일 금요일" */
  label: ReactNode
  /** 화면이 답하는 값 하나 — 30/600(넓은 화면 40) */
  value: ReactNode
  /** 비교 한 줄 — 무엇과 비교했는지 + 차이(<Trend>). "지난주 금요일 같은 시각보다 ▲ 96,000원" */
  compare?: ReactNode
  /** 오른쪽 — 기간 고르기(Periods) 등 */
  aside?: ReactNode
  /** 사이트 머리 안에 h1이 이미 있으면 2 */
  level?: 1 | 2
  className?: string
}

export const AnswerHead = ({ label, value, compare, aside, level = 1, className }: AnswerHeadProps) => {
  const Heading = level === 1 ? 'h1' : 'h2'
  return (
    <div className={className ? `kit-answer ${className}` : 'kit-answer'}>
      <div className="kit-answer-main">
        <Heading className="kit-answer-label">{label}</Heading>
        <p className="kit-answer-value">{value}</p>
        {compare && <p className="kit-answer-compare">{compare}</p>}
      </div>
      {aside}
    </div>
  )
}

/* ---------------- 기간 고르기 ---------------- */

type PeriodsProps = {
  /** 묶음 이름 — "기간" */
  label: string
  options: { value: string; label: ReactNode }[]
  value: string
  onChange: (value: string) => void
  /** line — 상자 없는 작은 글자 탭(14, 고른 것만 600 + 밑줄). 큰 답 숫자의 라벨 줄 오른쪽 끝(FirstAnswer의 aside)에 둔다. 앱의 첫 화면은 이것이다
   * tabs — 폭을 똑같이 나눈 탭 줄(screen-kit.css .kit-tabs). 한 줄을 다 쓰므로 답 아래의 내용이 72만큼 내려간다 */
  look?: 'line' | 'tabs'
  className?: string
}

/** 채운 칩 줄 — 고른 것은 aria-pressed + 강조색 채움(screen-kit-app.css .kit-chip) */
export const Periods = ({ label, options, value, onChange, look, className }: PeriodsProps) => look === 'line' ? (
  <div className={className ? `kit-period-line ${className}` : 'kit-period-line'} role="group" aria-label={label}>
    {options.map((option) => (
      <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
        {option.label}
      </button>
    ))}
  </div>
) : look === 'tabs' ? (
  <div className={className ? `kit-tabs ${className}` : 'kit-tabs'} data-fill="" role="group" aria-label={label}>
    {options.map((option) => (
      <button key={option.value} type="button" className="kit-tab" aria-current={value === option.value ? 'true' : undefined} onClick={() => onChange(option.value)}>
        {option.label}
      </button>
    ))}
  </div>
) : (
  <div className={className ? `kit-chips kit-periods ${className}` : 'kit-chips kit-periods'} role="group" aria-label={label}>
    {options.map((option) => (
      <button key={option.value} type="button" className="kit-chip kit-period" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
        {option.label}
      </button>
    ))}
  </div>
)

/* ---------------- 지금 할 일 ---------------- */

type TodoRowsProps = {
  /** 목록 이름 — "지금 할 일" */
  label: string
  /** 급한 차례로 하나나 둘 — 셋부터는 주문 화면의 몫이다 */
  items: {
    /** 무엇인가 — "잔치국수 2, 손만두 1" */
    name: ReactNode
    /** 왜 지금인가 — "18:42 새 주문" */
    sub: ReactNode
    /** 여기서 바로 끝나는 일이면 버튼 하나(.kit-button.kit-todo-action) */
    action?: ReactNode
    /** 다른 화면에서 이어지는 일이면 주소 — 행 전체가 링크가 되고 오른쪽에 꺾쇠가 선다 */
    href?: string
    /** 넘긴 값 — "6분째 기다림". 빨강 15/600 */
    late?: ReactNode
  }[]
  className?: string
}

/** 앱 머리 바로 아래 — 금액보다 먼저 손이 갈 일. 지금 누를 수 있는 것이 위, 기다리는 것이 아래다. 둘을 합쳐 128 안 */
export const TodoRows = ({ label, items, className }: TodoRowsProps) => (
  <ul className={className ? `kit-todo ${className}` : 'kit-todo'} aria-label={label}>
    {items.map((item, index) => {
      const body = (
        <>
          <span className="kit-todo-text">
            <span className="kit-todo-name">{item.name}</span> <span className="kit-todo-sub">{item.sub}</span>
          </span>{' '}
          {item.late && <span className="kit-todo-late">{item.late}</span>}
        </>
      )
      return (
        <li key={index}>
          {item.href ? (
            <a className="kit-todo-row" href={item.href}>
              {body}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </a>
          ) : (
            <div className="kit-todo-row">
              {body}
              {item.action}
            </div>
          )}
        </li>
      )
    })}
  </ul>
)

/* ---------------- 목표 막대 ---------------- */

type GoalProps = {
  /** 막대 위 왼쪽 한 줄 — "목표까지 216,000원 남았어요" */
  label: ReactNode
  /** 오른쪽 굵은 값 — "86%" */
  value: ReactNode
  /** 채움 비율(0~1, 넘으면 자른다) */
  ratio: number
  /** 막대 그림의 이름 — 값을 말하는 문장("목표 1,500,000원의 86%") */
  name: string
  className?: string
}

export const Goal = ({ label, value, ratio, name, className }: GoalProps) => (
  <div className={className ? `kit-goal ${className}` : 'kit-goal'}>
    <p className="kit-goal-line">
      <span>{label}</span>
      <b>{value}</b>
    </p>
    <div className="kit-goal-bar" role="img" aria-label={name} style={{ '--kit-goal-value': String(Math.min(1, Math.max(0, ratio))) } as CSSProperties} />
  </div>
)

/* ---------------- 앞 기간 대비 — ▲ 5.3% ---------------- */

type TrendProps = {
  /** 화살표 방향 — 늘었으면 up. 0이면 이 부품 대신 "지난주와 같아요"처럼 글자로 쓴다 */
  dir: 'up' | 'down'
  /** 좋은 변화인가 — 기본은 늘면 좋다. 취소·환불처럼 줄어야 좋은 지표는 good을 준다(색만 바뀌고 화살표는 그대로) */
  good?: boolean
  /** 화살표 대신 읽을 말 — "늘어남"·"줄어듦" */
  spoken: string
  children: ReactNode
}

/** 업무 숫자의 증감 — 좋아지면 완료 초록, 나빠지면 빨강. 시세의 등락 색(--color-rise·fall)이 아니다 */
export const Trend = ({ dir, good = dir === 'up', spoken, children }: TrendProps) => (
  <span className="kit-trend" data-trend={good ? 'up' : 'down'}>
    <span aria-hidden="true">{dir === 'up' ? '▲' : '▼'}</span>
    <span className="kit-sr">{spoken}</span> {children}
  </span>
)

/* ---------------- 지표 ---------------- */

type MetricsProps = {
  /** sub — 앞 기간 값이나 <Trend>. tone="danger"는 손봐야 할 보조 줄만 빨강(대기 초과 등) */
  items: { label: ReactNode; value: ReactNode; sub?: ReactNode; tone?: 'danger' }[]
  /** rows — 상자 없이 48 높이의 행. 큰 답 숫자(FirstAnswer) 아래에 둔다(회색 상자는 답을 둘로 가른다) */
  layout?: 'rows'
  className?: string
}

/** 정의 목록 — 칸마다 라벨(dt) → 값 → 보조(dd 둘). 그대로 두면 회색 상자 하나, rows면 행, <Panel> 안에 두면 흰 칸 하나를 1px 선으로 나눈 한 줄 */
export const Metrics = ({ items, layout, className }: MetricsProps) => (
  <dl className={className ? `kit-metrics ${className}` : 'kit-metrics'} data-layout={layout}>
    {items.map((item, index) => (
      <div key={index} className="kit-metric">
        <dt>{item.label}</dt>
        <dd className="kit-metric-value">{item.value}</dd>
        {item.sub && (
          <dd className="kit-metric-sub" data-tone={item.tone}>
            {item.sub}
          </dd>
        )}
      </div>
    ))}
  </dl>
)

/* ---------------- 막대 줄 ---------------- */

/**
 * 막대 높이 — 가장 큰 값에 대한 0~1 비율. 값이 없는 칸(null: 아직 오지 않은 시간·쉬는 날)은 null로 두고 최댓값에서 뺀다.
 * 모두 0이면 0(0으로 나누지 않는다), 음수는 0으로 그린다 — 이 막대 줄은 0에서 위로만 자란다.
 */
export const barShare = ({ values, max: axis = 0 }: { values: (number | null)[]; max?: number }) => {
  // max — 축의 위 끝을 그 값까지 늘린다(학습 홈의 목표선이 가장 큰 막대보다 높을 때). 값보다 작으면 무시한다
  const max = Math.max(0, axis, ...values.map((value) => value ?? 0))
  return values.map((value) => (value === null ? null : max > 0 ? Math.max(0, value) / max : 0))
}

/**
 * 값 글자를 둘 칸 — 가장 높은 칸(같으면 첫 칸)과 강조한 칸(지금·오늘)만. 막대마다 값을 붙이면 어수선하고,
 * 화면이 묻는 것은 "언제가 가장 많았나"와 "지금은 얼마인가"다. 나머지는 축과 막대 높이가 말한다. 값이 없는 칸(null)은 늘 false.
 */
export const chartValueMarks = ({ values, emphasis }: { values: (number | null)[]; emphasis?: number }) => {
  const max = Math.max(0, ...values.map((value) => value ?? 0))
  const top = max > 0 ? values.findIndex((value) => value === max) : -1
  return values.map((value, index) => value !== null && (index === top || index === emphasis))
}

type BarChartProps = {
  /** 그림의 이름 — 값을 말하는 문장. "시간대별 매출, 단위 천 원. 11시 98, 12시 236, …, 18시 350이 가장 많다" */
  label: string
  data: { label: ReactNode; value: number | null }[]
  /** 강조색으로 칠할 칸 하나(지금·오늘·고른 값)의 위치 */
  emphasis?: number
  /** 막대 위 값 글자 — 기본은 숫자 그대로 */
  format?: (value: number) => string
  /** 값 글자를 둘 칸 — 'key'(기본: 가장 높은 칸과 강조한 칸)·'all'(모든 칸, 칸이 5개 이하일 때) */
  values?: 'key' | 'all'
  /** 축의 위 끝 — 기본은 가장 큰 값. 목표선을 함께 그릴 때 목표가 더 크면 그 값(learnProgress.ts goalLineShare의 max) */
  max?: number
  className?: string
}

/** role="img" 하나 — 안쪽 글자(값·축)는 보이는 그림의 일부이고, 낭독은 label이 맡는다(모든 값을 label에 적는다) */
export const BarChart = ({ label, data, emphasis, format = String, values = 'key', max, className }: BarChartProps) => {
  const shares = barShare({ values: data.map((item) => item.value), max })
  const marks = chartValueMarks({ values: data.map((item) => item.value), emphasis })
  return (
    <div className={className ? `kit-chart ${className}` : 'kit-chart'} role="img" aria-label={label}>
      {data.map((item, index) => {
        const share = shares[index]
        return (
          <div
            key={index}
            className="kit-chart-col"
            data-empty={item.value === null ? '' : undefined}
            data-emphasis={index === emphasis ? '' : undefined}
            style={{ '--kit-chart-value': String(share ?? 0) } as CSSProperties}
          >
            {item.value !== null && <span className="kit-chart-value">{values === 'all' || marks[index] ? format(item.value) : ''}</span>}
            <span className="kit-chart-bar" />
            <span className="kit-chart-label">{item.label}</span>
          </div>
        )
      })}
    </div>
  )
}

/* ---------------- 웹 판매 현황 — 제목 줄 · 흰 칸 ---------------- */

type DashHeadProps = {
  title: ReactNode
  /** 집계 범위 + 비교 기준 한 줄. 비교 기준은 화면에서 여기 한 번만 적는다 — 지표마다 되풀이하지 않는다 */
  basis?: ReactNode
  level?: 1 | 2
}

export const DashHead = ({ title, basis, level = 1 }: DashHeadProps) => {
  const Heading = level === 1 ? 'h1' : 'h2'
  return (
    <div className="kit-dash-head">
      <Heading className="kit-dash-title">{title}</Heading>
      {basis && <p className="kit-dash-basis">{basis}</p>}
    </div>
  )
}

type PanelProps = {
  /** 구역의 이름 — 없으면 이름 없는 칸이다(지표 한 줄) */
  title?: ReactNode
  /** 제목 아래 한 줄 */
  sub?: ReactNode
  /** 제목 오른쪽 — 범례(CompareLegend)나 "전체 보기" 링크(a.kit-block-aside) */
  aside?: ReactNode
  level?: 2 | 3
  children: ReactNode
  className?: string
}

/** 옅은 바탕 위 흰 칸 — 1px 옅은 테두리·모서리 기본 8(--radius-panel). 폰 폭이면 테두리 없는 폭 가득한 구역이 된다 */
export const Panel = ({ title, sub, aside, level = 2, children, className }: PanelProps) => {
  const id = useId()
  const name = className ? `kit-panel ${className}` : 'kit-panel'
  if (!title) return <div className={name}>{children}</div>
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <section className={name} aria-labelledby={id}>
      <div className="kit-panel-head">
        <Heading id={id} className="kit-panel-title">
          {title}
        </Heading>
        {aside}
        {sub && <p className="kit-panel-sub">{sub}</p>}
      </div>
      {children}
    </section>
  )
}

/* ---------------- 비교 막대 — 앞 기간(얇은 회색) + 이번 기간(굵은 강조색) ---------------- */

/**
 * 축의 위 끝과 눈금(위에서 0까지) — 1·2·2.5·5 × 10ⁿ 단계로 가장 큰 값을 덮는다. 눈금은 3~5개.
 * 값이 모두 정수면(주문 수) 단계도 정수만 고른다 — "0.5건" 같은 눈금이 생기지 않게.
 */
export const axisScale = ({ values }: { values: (number | null)[] }) => {
  const known = values.filter((value): value is number => value !== null)
  const max = Math.max(0, ...known)
  if (max === 0) return { top: 0, ticks: [0] }
  const whole = known.every(Number.isInteger)
  const raw = max / 4
  const unit = 10 ** Math.floor(Math.log10(raw))
  // 곱셈의 부동소수 찌꺼기(0.6000000000000001)를 지운다
  const clean = (value: number) => Number(value.toPrecision(12))
  const steps = [1, 2, 2.5, 5, 10, 20, 50, 100].map((factor) => clean(factor * unit))
  const step = steps.find((value) => value >= clean(raw) && (!whole || Number.isInteger(value))) ?? Math.ceil(raw)
  const count = Math.ceil(clean(max / step))
  return { top: clean(step * count), ticks: Array.from({ length: count + 1 }, (_, index) => clean(step * (count - index))) }
}

/** 막대 칸 사이의 키보드 이동 — 옮겨 갈 칸, 모르는 키면 null. rtl이면 칸이 오른쪽부터 놓여 좌우가 바뀐다 */
export const chartKey = ({ key, index, count, rtl = false }: { key: string; index: number; count: number; rtl?: boolean }) => {
  if (count === 0) return null
  if (key === (rtl ? 'ArrowLeft' : 'ArrowRight')) return Math.min(count - 1, index + 1)
  if (key === (rtl ? 'ArrowRight' : 'ArrowLeft')) return Math.max(0, index - 1)
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return null
}

type SeriesNames = {
  /** 앞 기간 — "지난주" */
  base: string
  /** 이번 기간 — "이번 주" */
  now: string
}

/** 범례 — 그래프 구역 제목 오른쪽에 둔다. 끝나지 않은 칸이 있으면 partial("오늘(14:30까지)")도 적는다 */
export const CompareLegend = ({ names }: { names: SeriesNames & { partial?: string } }) => (
  <ul className="kit-legend">
    <li data-series="base">{names.base}</li>
    <li data-series="now">{names.now}</li>
    {names.partial && <li data-series="partial">{names.partial}</li>}
  </ul>
)

type CompareBarsProps = {
  /** 그래프의 이름 — "요일별 매출 막대 그래프" */
  label: string
  /** label은 축 글자("월"), name은 설명 상자·낭독에 쓸 온전한 이름("월요일"). now가 null이면 아직 오지 않은 칸.
   * 칸이 12개를 넘으면(한 달 30일) label은 몇 칸만 채우고 나머지는 비운다 — 설명 상자와 낭독에는 name이 다 있다 */
  data: { label: ReactNode; name: string; now: number | null; base: number | null }[]
  names: SeriesNames
  /** 아직 끝나지 않은 칸(오늘)의 위치 — 옅은 강조색 + 강조색 테두리 */
  partial?: number
  /** 설명 상자·낭독 표의 값 */
  format: (value: number) => string
  /** 축 눈금 — 짧게("200만") */
  axisFormat: (value: number) => string
  /** 같은 값의 낭독 표 — 표 이름, 첫 열 머리("요일"), 값이 없는 칸의 글자("아직 없음") */
  table: { caption: string; head: string; none: string }
  className?: string
}

/**
 * 칸마다 마우스·키보드·손가락으로 두 값이 뜬다. 탭 정지점은 하나이고 좌우 화살표로 옮긴다. Esc는 포커스를 두고 설명만 닫는다.
 * 설명 상자를 띄우고 감추는 일은 CSS(:hover·:focus)가 한다 — 스크립트가 없는 HTML이면 칸마다 tabindex="0"으로 둔다.
 */
export const CompareBars = ({ label, data, names, partial, format, axisFormat, table, className }: CompareBarsProps) => {
  const lastKnown = data.reduce((found, item, index) => (item.now === null ? found : index), 0)
  const [current, setCurrent] = useState(partial ?? lastKnown)
  const [tipClosed, setTipClosed] = useState(false)
  const plotRef = useRef<HTMLDivElement>(null)

  useEffect(function 설명닫기() {
    // 마우스로 띄운 설명은 포커스가 그래프 밖에 있다 — 그래서 문서에서 듣는다
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setTipClosed(true)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const { top, ticks } = axisScale({ values: data.flatMap((item) => [item.now, item.base]) })
  const nowShares = barShare({ values: data.map((item) => item.now), max: top })
  const baseShares = barShare({ values: data.map((item) => item.base), max: top })
  const text = (value: number | null) => (value === null ? table.none : format(value))
  // 자료가 줄어 지금 칸이 사라져도 탭으로 들어올 칸은 늘 하나 있다
  const stop = Math.min(current, data.length - 1)

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const rtl = plotRef.current !== null && getComputedStyle(plotRef.current).direction === 'rtl'
    const next = chartKey({ key: event.key, index: stop, count: data.length, rtl })
    if (next === null) return
    event.preventDefault()
    plotRef.current?.querySelectorAll<HTMLElement>('.kit-compare-col')[next]?.focus()
  }

  return (
    <div className={className ? `kit-compare ${className}` : 'kit-compare'}>
      <div className="kit-compare-axis" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick}>{axisFormat(tick)}</span>
        ))}
      </div>
      <div className="kit-compare-lines" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick} />
        ))}
      </div>
      <div ref={plotRef} className="kit-compare-plot" role="group" aria-label={label} data-tip-closed={tipClosed ? '' : undefined} onKeyDown={onKeyDown}>
        {data.map((item, index) => (
          <div
            key={index}
            className="kit-compare-col"
            role="img"
            aria-label={`${item.name}, ${names.now} ${text(item.now)}, ${names.base} ${text(item.base)}`}
            tabIndex={index === stop ? 0 : -1}
            data-partial={index === partial ? '' : undefined}
            // 가운데 칸부터는 왼쪽에 띄운다 — 오른쪽 끝의 칸에서 상자가 화면 밖으로 나가지 않게
            data-tip={index * 2 >= data.length - 1 ? 'start' : undefined}
            onFocus={() => {
              setCurrent(index)
              setTipClosed(false)
            }}
            onPointerEnter={() => setTipClosed(false)}
          >
            <span className="kit-compare-bars">
              <span className="kit-compare-bar" data-series="base" style={{ '--kit-chart-value': String(baseShares[index] ?? 0) } as CSSProperties} />
              <span className="kit-compare-bar" data-series={index === partial ? 'partial' : 'now'} style={{ '--kit-chart-value': String(nowShares[index] ?? 0) } as CSSProperties} />
            </span>
            <span className="kit-compare-label">{item.label}</span>
            <span className="kit-compare-tip" aria-hidden="true">
              <span className="kit-compare-tip-name">{item.name}</span>
              <span>{names.now}</span>
              <b>{text(item.now)}</b>
              <span>{names.base}</span>
              <span>{text(item.base)}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="kit-sr">
        <table>
          <caption>{table.caption}</caption>
          <thead>
            <tr>
              <th scope="col">{table.head}</th>
              <th scope="col">{names.now}</th>
              <th scope="col">{names.base}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item, index) => (
              <tr key={index}>
                <th scope="row">{item.name}</th>
                <td>{text(item.now)}</td>
                <td>{text(item.base)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
