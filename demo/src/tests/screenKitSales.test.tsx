import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { CompareBars, CompareLegend, DashHead, Metrics, Panel, Trend, axisScale, chartKey } from '@skills/screen-kit/assets/ScreenKitDashboard'
import { SalesScreen } from '../demos/screen-kit/SalesScreen'
import { DAYS, ORDERS, PRICE, TODAY, TODAY_ORDERS, TODAY_UNTIL, orderAmount, salesSummary } from '../demos/screen-kit/salesData'
import { DemoLangContext } from '../demoLang'

const css = readFileSync(resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets/screen-kit-dashboard.css'), 'utf8')
const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

/* ---------------- 축 눈금 ---------------- */

describe('axisScale — 축의 위 끝과 눈금', () => {
  it('가장 큰 값을 덮는 깔끔한 단계(1·2·2.5·5 × 10ⁿ)로, 위에서 0까지 내려온다', () => {
    expect(axisScale({ values: [1745000, 2861000, null] })).toEqual({ top: 3000000, ticks: [3000000, 2000000, 1000000, 0] })
    expect(axisScale({ values: [98, 236, 350] })).toEqual({ top: 400, ticks: [400, 300, 200, 100, 0] })
  })

  it('눈금은 3~5개 — 값이 작거나 소수여도 같다', () => {
    for (const max of [0.7, 1.5, 3, 7, 9.9, 12, 49, 101, 999, 86400]) {
      const { top, ticks } = axisScale({ values: [max] })
      expect(top, String(max)).toBeGreaterThanOrEqual(max)
      expect(ticks.length, String(max)).toBeGreaterThanOrEqual(3)
      expect(ticks.length, String(max)).toBeLessThanOrEqual(5)
      expect(ticks.at(-1)).toBe(0)
    }
  })

  it('값이 모두 정수면(주문 수) 눈금도 정수다 — 0.5건 같은 눈금이 없다', () => {
    expect(axisScale({ values: [1, 0] }).ticks).toEqual([1, 0])
    expect(axisScale({ values: [2, 3] }).ticks).toEqual([3, 2, 1, 0])
    expect(axisScale({ values: [9] }).ticks).toEqual([10, 5, 0])
  })

  it('부동소수 찌꺼기를 남기지 않는다', () => {
    expect(axisScale({ values: [0.7] }).ticks).toEqual([0.8, 0.6, 0.4, 0.2, 0])
  })

  it('모두 0이거나 비었으면 0 하나다(0으로 나누지 않는다)', () => {
    expect(axisScale({ values: [0, 0, null] })).toEqual({ top: 0, ticks: [0] })
    expect(axisScale({ values: [] })).toEqual({ top: 0, ticks: [0] })
  })
})

/* ---------------- 키보드 ---------------- */

describe('chartKey — 막대 칸 사이를 화살표로', () => {
  it('좌우로 한 칸, Home·End로 끝까지, 끝에서는 멈춘다', () => {
    expect(chartKey({ key: 'ArrowRight', index: 1, count: 7 })).toBe(2)
    expect(chartKey({ key: 'ArrowLeft', index: 1, count: 7 })).toBe(0)
    expect(chartKey({ key: 'ArrowLeft', index: 0, count: 7 })).toBe(0)
    expect(chartKey({ key: 'ArrowRight', index: 6, count: 7 })).toBe(6)
    expect(chartKey({ key: 'Home', index: 4, count: 7 })).toBe(0)
    expect(chartKey({ key: 'End', index: 4, count: 7 })).toBe(6)
  })

  it('오른쪽에서 왼쪽으로 쓰는 화면(dir="rtl")은 좌우가 바뀐다 — 화살표는 보이는 방향으로 간다', () => {
    expect(chartKey({ key: 'ArrowLeft', index: 1, count: 7, rtl: true })).toBe(2)
    expect(chartKey({ key: 'ArrowRight', index: 1, count: 7, rtl: true })).toBe(0)
  })

  it('모르는 키는 null이다(브라우저 기본 동작을 막지 않게)', () => {
    expect(chartKey({ key: 'Tab', index: 1, count: 7 })).toBeNull()
    expect(chartKey({ key: 'ArrowRight', index: 0, count: 0 })).toBeNull()
  })
})

/* ---------------- 부품 ---------------- */

describe('Trend — 앞 기간 대비', () => {
  it('화살표는 그림이라 숨기고, 늘었는지 줄었는지는 낭독 글자로 말한다', () => {
    const { container } = render(
      <Trend dir="up" spoken="늘어남">
        5.3%
      </Trend>,
    )
    const trend = container.querySelector('.kit-trend')
    expect(trend).toHaveAttribute('data-trend', 'up')
    expect(trend).toHaveTextContent('▲늘어남 5.3%')
    expect(trend?.querySelector('[aria-hidden="true"]')).toHaveTextContent('▲')
    expect(trend?.querySelector('.kit-sr')).toHaveTextContent('늘어남')
  })

  it('줄어든 것이 좋은 지표(취소·환불)는 화살표는 아래, 색은 좋은 쪽이다', () => {
    const { container } = render(
      <Trend dir="down" good spoken="줄어듦">
        5건
      </Trend>,
    )
    expect(container.querySelector('.kit-trend')).toHaveTextContent('▼줄어듦 5건')
    expect(container.querySelector('.kit-trend')).toHaveAttribute('data-trend', 'up')
  })
})

describe('DashHead·Panel·CompareLegend', () => {
  it('제목 줄은 제목과 비교 기준 한 줄이다', () => {
    const { container } = render(<DashHead title="이번 주 판매 현황" basis="지난주 월~목요일과 비교" />)
    expect(screen.getByRole('heading', { level: 1, name: '이번 주 판매 현황' })).toHaveClass('kit-dash-title')
    expect(container.querySelector('.kit-dash-basis')).toHaveTextContent('지난주 월~목요일과 비교')
  })

  it('제목이 있으면 그 이름의 구역, 없으면 이름 없는 칸이다(지표 한 줄)', () => {
    const { container } = render(
      <>
        <Panel title="요일별 매출" sub="오늘 지금까지 1,504,000원" aside={<CompareLegend names={{ base: '지난주', now: '이번 주', partial: '오늘(14:30까지)' }} />}>
          <p>그래프</p>
        </Panel>
        <Panel>
          <Metrics items={[{ label: '매출', value: '8,300,000원' }]} />
        </Panel>
      </>,
    )
    const region = screen.getByRole('region', { name: '요일별 매출' })
    expect(region).toHaveClass('kit-panel')
    expect(within(region).getByRole('heading', { level: 2 })).toHaveClass('kit-panel-title')
    expect([...region.querySelectorAll('.kit-legend li')].map((item) => [item.getAttribute('data-series'), item.textContent])).toEqual([
      ['base', '지난주'],
      ['now', '이번 주'],
      ['partial', '오늘(14:30까지)'],
    ])
    expect(screen.getAllByRole('region')).toHaveLength(1)
    expect(container.querySelector('.kit-panel > dl.kit-metrics')).not.toBeNull()
  })
})

describe('CompareBars — 앞 기간과 견주는 막대', () => {
  const DATA = [
    { label: '월', name: '월요일', now: 1872000, base: 1745000 },
    { label: '오늘', name: '오늘(14:30까지)', now: 1504000, base: 2437000 },
    { label: '토', name: '토요일', now: null, base: 2861000 },
  ]
  const chart = () =>
    render(
      <CompareBars
        label="요일별 매출 막대 그래프"
        data={DATA}
        partial={1}
        names={{ base: '지난주', now: '이번 주' }}
        format={won}
        axisFormat={(value) => (value ? `${value / 10000}만` : '0')}
        table={{ caption: '요일별 매출 표', head: '요일', none: '아직 없음' }}
      />,
    )

  it('축은 위에서 0까지, 두 막대는 같은 축의 비율이다', () => {
    const { container } = chart()
    expect([...container.querySelectorAll('.kit-compare-axis span')].map((tick) => tick.textContent)).toEqual(['300만', '200만', '100만', '0'])
    expect(container.querySelector('.kit-compare-axis')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelectorAll('.kit-compare-lines > *')).toHaveLength(4)
    const first = container.querySelectorAll('.kit-compare-col')[0]
    const share = (series: string) => first.querySelector<HTMLElement>(`.kit-compare-bar[data-series="${series}"]`)?.style.getPropertyValue('--kit-chart-value')
    expect(share('base')).toBe(String(1745000 / 3000000))
    expect(share('now')).toBe(String(1872000 / 3000000))
  })

  it('끝나지 않은 칸은 data-partial, 아직 오지 않은 칸은 앞 기간 막대만 있다', () => {
    const { container } = chart()
    const columns = container.querySelectorAll('.kit-compare-col')
    expect([...columns].map((column) => column.hasAttribute('data-partial'))).toEqual([false, true, false])
    expect(columns[1].querySelector('.kit-compare-bar[data-series="partial"]')).not.toBeNull()
    expect(columns[2].querySelector<HTMLElement>('.kit-compare-bar[data-series="now"]')?.style.getPropertyValue('--kit-chart-value')).toBe('0')
  })

  it('칸마다 이름이 두 값을 말하고, 같은 값이 설명 상자에도 있다', () => {
    const { container } = chart()
    expect(screen.getByRole('group', { name: '요일별 매출 막대 그래프' })).toHaveClass('kit-compare-plot')
    expect(screen.getByRole('img', { name: '월요일, 이번 주 1,872,000원, 지난주 1,745,000원' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '토요일, 이번 주 아직 없음, 지난주 2,861,000원' })).toBeInTheDocument()
    expect(container.querySelector('.kit-compare-tip')).toHaveTextContent('월요일이번 주1,872,000원지난주1,745,000원')
  })

  it('모든 값이 0이어도 그려진다 — 눈금은 0 하나, 막대 비율은 0이다', () => {
    const { container } = render(
      <CompareBars label="매출" data={[{ label: '월', name: '월요일', now: 0, base: 0 }]} names={{ base: '지난주', now: '이번 주' }} format={won} axisFormat={String} table={{ caption: '매출 표', head: '요일', none: '아직 없음' }} />,
    )
    expect([...container.querySelectorAll('.kit-compare-axis span')].map((tick) => tick.textContent)).toEqual(['0'])
    for (const bar of container.querySelectorAll<HTMLElement>('.kit-compare-bar')) expect(bar.style.getPropertyValue('--kit-chart-value')).toBe('0')
  })

  it('낭독 표에 같은 값이 있고, 자리를 잡은 칸(.kit-compare) 안의 숨김 상자에 든다', () => {
    const { container } = chart()
    const table = screen.getByRole('table', { name: '요일별 매출 표' })
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['요일', '이번 주', '지난주'])
    expect(within(table).getByRole('row', { name: '토요일 아직 없음 2,861,000원' })).toBeInTheDocument()
    expect(table.parentElement).toHaveClass('kit-sr')
    expect(table.closest('.kit-compare')).toBe(container.querySelector('.kit-compare'))
    expect(bare).toMatch(/\.kit-compare \{[^}]*position: relative/)
  })

  it('탭 정지점은 하나(끝나지 않은 칸)이고, 화살표로 칸을 옮긴다', () => {
    const { container } = chart()
    const columns = [...container.querySelectorAll<HTMLElement>('.kit-compare-col')]
    expect(columns.map((column) => column.tabIndex)).toEqual([-1, 0, -1])
    columns[1].focus()
    fireEvent.keyDown(columns[1], { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(columns[0])
    expect(columns.map((column) => column.tabIndex)).toEqual([0, -1, -1])
    fireEvent.keyDown(columns[0], { key: 'End' })
    expect(document.activeElement).toBe(columns[2])
  })

  it('Esc는 포커스를 두고 설명만 닫고, 다른 칸으로 가면 다시 뜬다(WCAG 1.4.13)', () => {
    const { container } = chart()
    const plot = container.querySelector('.kit-compare-plot')
    const columns = [...container.querySelectorAll<HTMLElement>('.kit-compare-col')]
    columns[1].focus()
    expect(plot).not.toHaveAttribute('data-tip-closed')
    fireEvent.keyDown(columns[1], { key: 'Escape' })
    expect(plot).toHaveAttribute('data-tip-closed')
    expect(document.activeElement).toBe(columns[1])
    fireEvent.keyDown(columns[1], { key: 'ArrowRight' })
    expect(plot).not.toHaveAttribute('data-tip-closed')
  })
})

/* ---------------- CSS ---------------- */

describe('웹 판매 현황 CSS', () => {
  it('흰 칸은 1px 옅은 테두리·모서리 8이고, 폰 폭에서는 테두리 없이 폭 가득한 구역이 된다', () => {
    expect(bare).toMatch(/\.kit-panel \{[^}]*border: 1px solid var\(--color-line[^}]*border-radius: var\(--radius-panel, var\(--radius-control, 8px\)\)/)
    const narrow = bare.slice(bare.indexOf('@container kit (width < 600px)'))
    expect(narrow).toMatch(/\.kit-panel \{[^}]*border: 0[^}]*border-radius: 0/)
  })

  it('지표는 흰 칸 하나 안에서 1px 선으로 나눈다 — 띄운 카드 넷이 아니다', () => {
    expect(bare).toMatch(/\.kit-panel > \.kit-metrics \{[^}]*background: none/)
    expect(bare).toMatch(/\.kit-panel > \.kit-metrics > \.kit-metric \+ \.kit-metric \{[^}]*border-inline-start: 1px solid var\(--color-line/)
  })

  it('설명 상자는 마우스(hover)와 키보드(focus)로 뜨고, 동작 줄이기에서 전환을 끈다', () => {
    expect(bare).toMatch(/\.kit-compare-col:is\(:hover, :focus\) \.kit-compare-tip/)
    expect(bare).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.kit-compare-tip[\s\S]*?transition: none/)
  })

  it('머리 주석만 보고 두 화면(폰 대시보드·웹 판매 현황)을 조립할 수 있다', () => {
    const head = css.slice(0, css.indexOf('*/'))
    for (const part of ['kit-answer-value', 'kit-goal-bar', 'kit-metrics', 'kit-board', 'kit-desk-shell', 'kit-dash-title', 'kit-dash-basis', 'kit-panel', 'kit-legend', 'kit-compare-axis', 'kit-compare-col', 'kit-compare-tip', 'kit-table'])
      expect(head, part).toContain(part)
  })
})

/* ---------------- 데모 — 견본 숫자가 서로 맞는다 ---------------- */

describe('국수집 본점 판매 현황 — 견본 숫자', () => {
  const done = DAYS.slice(0, TODAY)
  const summary = salesSummary()

  it('일별 합이 매출 지표와 같고, 비교 기준도 같은 요일(월~목)끼리다', () => {
    expect(done).toHaveLength(4)
    expect(summary.sales.now).toBe(sum(done.map((day) => day.now ?? NaN)))
    expect(summary.sales.base).toBe(sum(done.map((day) => day.base)))
  })

  it('주문당 금액 × 주문 = 매출(반올림 안), 포장 주문은 주문보다 많을 수 없다', () => {
    for (const side of ['now', 'base'] as const) {
      expect(Math.abs(summary.average[side] * summary.orders[side] - summary.sales[side])).toBeLessThan(summary.orders[side])
      expect(summary.pickup[side]).toBeLessThan(summary.orders[side])
    }
  })

  it('늘고 준 비율은 두 값에서 계산한다', () => {
    for (const metric of Object.values(summary)) expect(metric.percent).toBeCloseTo((metric.now / metric.base - 1) * 100, 10)
  })

  it('오늘 뒤의 요일은 아직 값이 없다(0이 아니라 null)', () => {
    expect(DAYS[TODAY].now).toBeGreaterThan(0)
    expect(DAYS.slice(TODAY + 1).map((day) => day.now)).toEqual([null, null])
  })

  it('최근 주문은 오늘 주문의 맨 뒤 여덟 건이다 — 번호는 하나씩 줄고, 시각은 거꾸로, 합은 오늘 매출 안', () => {
    expect(ORDERS).toHaveLength(8)
    expect(ORDERS.map((order) => order.number)).toEqual(ORDERS.map((_, index) => TODAY_ORDERS - index))
    const times = ORDERS.map((order) => order.time)
    expect([...times].sort().reverse()).toEqual(times)
    expect(new Set(times).size).toBe(times.length)
    expect(times[0] <= TODAY_UNTIL).toBe(true)
    expect(sum(ORDERS.map(orderAmount))).toBeLessThan(DAYS[TODAY].now ?? 0)
    // 남은 주문(표에 없는 86건)의 평균도 메뉴 가격 안에 든다
    const rest = ((DAYS[TODAY].now ?? 0) - sum(ORDERS.map(orderAmount))) / (TODAY_ORDERS - ORDERS.length)
    expect(rest).toBeGreaterThan(Math.min(...Object.values(PRICE)))
    expect(rest).toBeLessThan(summary.average.now * 1.2)
  })
})

describe('SalesScreen — 화면에 그 숫자가 그대로 보인다', () => {
  it('매출 지표·그래프 표·주문 표가 같은 값을 보이고, 비교 기준은 한 번만 적는다', () => {
    const { container } = render(<SalesScreen />)
    const summary = salesSummary()
    const values = [...container.querySelectorAll('.kit-metric-value')].map((value) => value.textContent)
    expect(values).toEqual([won(summary.sales.now), `${summary.orders.now}건`, won(summary.average.now), `${summary.pickup.now}건`])
    const cells = [...container.querySelectorAll('.kit-compare table tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => cell.textContent))
    expect(cells.map(([, base]) => base)).toEqual(DAYS.map((day) => won(day.base)))
    expect(cells.slice(0, TODAY + 1).map(([now]) => now)).toEqual(DAYS.slice(0, TODAY + 1).map((day) => won(day.now ?? 0)))
    expect(container.textContent?.match(/지난주 월~목요일/g)).toHaveLength(1)
    expect(container.querySelectorAll('.kit-panel .kit-table tbody tr')).toHaveLength(ORDERS.length)
  })

  it('취소 요청만 칩이고 나머지 상태는 글자다', () => {
    const { container } = render(<SalesScreen />)
    const chips = [...container.querySelectorAll('.kit-status[data-attention]')].map((chip) => chip.textContent)
    expect(chips).toEqual(['취소 요청'])
  })

  it('영어 화면은 같은 숫자를 영어 꼴로 보인다', () => {
    render(
      <DemoLangContext.Provider value="en">
        <SalesScreen />
      </DemoLangContext.Provider>,
    )
    expect(screen.getByText(`₩${salesSummary().sales.now.toLocaleString('en-US')}`)).toBeInTheDocument()
    expect(screen.getByText(/compared with Mon–Thu last week/)).toBeInTheDocument()
  })
})
