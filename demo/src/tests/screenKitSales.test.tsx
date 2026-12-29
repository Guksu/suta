import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { CompareBars, CompareLegend, DashHead, Metrics, Panel, Trend, axisScale, chartKey } from '@skills/screen-kit/assets/ScreenKitDashboard'
import { KitchenScreen } from '../demos/screen-kit/KitchenScreen'
import { RoomsScreen } from '../demos/screen-kit/RoomsScreen'
import { SalesScreen } from '../demos/screen-kit/SalesScreen'
import { daySums, salesStart, settle } from '../demos/screen-kit/salesData'
import { ORDERS, amountOf, discountOf, inKitchen, listAmount, openOrders } from '../demos/screen-kit/serviceDay'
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

/* ---------------- 데모 — 영업 중에 켜 두는 주문 화면 ---------------- */

describe('daySums — 하루 셈', () => {
  it('오늘 매출은 한 건 한 건의 합이고, 시간대 막대의 합과 같다', () => {
    const sums = daySums(salesStart())
    expect(sums.total).toBe(sum(ORDERS.map(amountOf)))
    expect(sums.total).toBe(sum(sums.hours.map((hour) => hour.amount ?? 0)))
    expect(sums.count).toBe(ORDERS.length)
  })

  it('환불한 주문은 매출에서도 건수에서도 빠지고, 건넨 주문은 그대로 센다', () => {
    const start = salesStart()
    const before = daySums(start)
    const cancel = start.rows.find((row) => row.why === 'cancel')!
    const ready = start.rows.find((row) => row.why === 'ready')!
    const refunded = daySums(settle({ desk: start, no: cancel.no, did: 'refunded' }))
    expect(refunded.total).toBe(before.total - amountOf(ORDERS.find((order) => order.no === cancel.no)!))
    expect(refunded.count).toBe(before.count - 1)
    expect(daySums(settle({ desk: start, no: ready.no, did: 'handed' })).total).toBe(before.total)
  })
})

describe('SalesScreen — 멈춘 주문을 푼다', () => {
  let clock = 0
  beforeEach(() => {
    clock = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => clock)
  })
  afterEach(() => vi.restoreAllMocks())

  const open = () => {
    const { container } = render(<SalesScreen />)
    const todo = () => [...container.querySelectorAll('.kit-work-stack .kit-lines > li')].map((row) => row.textContent ?? '')
    const total = () => container.querySelector('.kit-work-sums dd')?.textContent
    const press = (key: string, more = {}) => {
      clock += 500 // 앞 누름과 떨어진 누름 — 두 번 연달아 누르는 것은 아래에서 따로 본다
      fireEvent.keyDown(document.activeElement ?? document.body, { key, code: key === 'z' ? 'KeyZ' : key, ...more })
    }
    return { container, todo, total, press }
  }
  const start = daySums(salesStart())

  it('손댈 줄은 오래 멈춘 차례이고, 하루 셈과 시간표가 같은 자료를 본다', () => {
    const { container, todo, total } = open()
    expect(todo().map((row) => Number(row.match(/(\d+)분째/)![1]))).toEqual([19, 3, 2])
    expect(total()).toBe(won(start.total))
    expect(container.querySelectorAll('.kit-lane')).toHaveLength(openOrders(ORDERS).length)
  })

  it('시간표의 줄은 약속이 가까운 차례이고, 줄 머리가 남은 때를 말한다', () => {
    const { container } = open()
    const left = [...container.querySelectorAll('.kit-lane-head')].map((head) => head.textContent ?? '')
    const minutes = left.flatMap((text) => (/분 지남/.test(text) ? [-Number(text.match(/(\d+)분 지남/)![1])] : /분 남음/.test(text) ? [Number(text.match(/(\d+)분 남음/)![1])] : []))
    expect(minutes).toEqual([...minutes].sort((a, b) => a - b))
    expect(left.filter((text) => text.includes('다 됐어요'))).toHaveLength(1)
  })

  it('빨간 글자는 한 줄에 하나 — 막대는 넘긴 만큼의 빗금으로만 말한다', () => {
    const { container } = open()
    expect(container.querySelectorAll('.kit-over')).toHaveLength(1)
    expect(container.querySelector('.kit-lane-late')).toBeNull()
    expect(container.querySelectorAll('.kit-lane-over')).toHaveLength(1)
  })

  it('Enter가 고른 줄을 끝내고 다음 줄로 간다. 바로 이은 두 번째 Enter는 다음 줄을 끝내지 않는다', () => {
    const { todo, press } = open()
    press('Enter')
    fireEvent.keyDown(document.body, { key: 'Enter', code: 'Enter' })
    expect(todo()[0]).toContain('주방에 부탁했어요')
    expect(todo()[1]).toContain('안 가져갔어요')
    press('Enter')
    expect(todo()[1]).toContain('손님에게 건넸어요')
  })

  it('줄의 처리 버튼을 연달아 두 번 눌러도 끝난 줄이 다시 골라지지 않는다 — 버튼이 사라진 자리의 줄은 400ms 동안 누름을 받지 않는다', () => {
    const { container, todo } = open()
    const row = () => container.querySelectorAll<HTMLElement>('.kit-work-stack .kit-lines > li')[0].querySelector<HTMLElement>('button.kit-line')!
    const picked = () => container.querySelector('.kit-pick-name')?.textContent
    clock += 500
    fireEvent.click(screen.getByRole('button', { name: /주방에 부탁하기/ }))
    clock += 120
    fireEvent.click(row())
    expect(todo()[0]).toContain('주방에 부탁했어요')
    expect(picked()).toContain(String(ORDERS.find((order) => order.out !== undefined && !order.handed)!.no))
    clock += 500
    fireEvent.click(row())
    expect(picked()).toContain('27')
  })

  it('Enter는 늘 채운 버튼의 것 — 끝난 줄이나 시간표의 다른 주문을 골라도 듣고, 끝난 줄은 고른 색으로 칠하지 않는다', () => {
    const { container, todo, press } = open()
    const filled = () => [...container.querySelectorAll('.kit-line-acts .kit-button:not(.kit-button-outline)')]
    press('Enter')
    clock += 500
    fireEvent.click(container.querySelectorAll('.kit-work-stack button.kit-line')[0])
    expect(container.querySelector('.kit-work-stack .kit-line[aria-current="true"]')).toBeNull()
    expect(filled()).toHaveLength(1)
    expect(filled()[0]).toHaveTextContent(/건넸어요.*Enter/)
    press('Enter')
    expect(todo()[1]).toContain('손님에게 건넸어요')
    clock += 500
    fireEvent.click(container.querySelector('.kit-lane-item[data-id="33"]')!)
    expect(filled()[0]).toHaveTextContent(/승인하기.*Enter/)
    press('Enter')
    expect(todo()[2]).toContain('돌려줄까요?')
  })

  it('초점이 시간표의 막대나 끝난 줄에 있어도 Enter는 이어서 듣는다 — 처리하면 초점이 다음 손댈 줄로 간다', () => {
    const { container, todo } = open()
    const enter = () => {
      clock += 500
      fireEvent.keyDown(document.activeElement!, { key: 'Enter' })
    }
    const bar = container.querySelector<HTMLElement>('.kit-lane-item[data-id="33"]')!
    bar.focus()
    fireEvent.click(bar)
    enter()
    expect(todo()[0]).toContain('주방에 부탁했어요')
    expect(document.activeElement).toBe(container.querySelectorAll('.kit-work-stack button.kit-line')[1])
    enter()
    expect(todo()[1]).toContain('손님에게 건넸어요')
    const done = container.querySelectorAll<HTMLElement>('.kit-work-stack button.kit-line')[0]
    done.focus()
    enter()
    expect(todo()[2]).toContain('돌려줄까요?')
  })

  it('포장은 메뉴 값과 깎은 값을 따로 적는다 — 줄의 합에서 할인을 빼면 합계다', () => {
    const { container } = open()
    const order = ORDERS.find((one) => one.no === 30)!
    fireEvent.click(container.querySelector('.kit-lane-item[data-id="30"]')!)
    const receipt = [...container.querySelectorAll('.kit-work-side .kit-lines > li')].map((row) => row.textContent ?? '')
    expect(receipt[0]).toContain('18,000원')
    expect(receipt.find((row) => row.includes('포장 할인'))).toContain('−3,600원')
    expect(receipt.at(-1)).toContain(won(amountOf(order)))
    expect(sum(order.lines.map((line) => listAmount(line))) - discountOf(order)).toBe(amountOf(order))
    // 깎인 것이 없는 주문에는 할인 줄이 없다
    clock += 500
    fireEvent.click(container.querySelector('.kit-lane-item[data-id="33"]')!)
    expect(container.querySelector('.kit-work-side')).not.toHaveTextContent('포장 할인')
  })

  it('시간대 막대는 지금부터 두 시간 뒤까지만 — 아직 멀리 있는 저녁은 그리지 않는다', () => {
    const { container } = open()
    expect([...container.querySelectorAll('.kit-compare-label')].map((label) => label.textContent)).toEqual(['11', '12', '13', '14'])
  })

  it('환불은 한 번 더 묻고, Ctrl+Enter에만 나간다. 되돌리면 셈까지 처음으로 돌아온다', () => {
    const { todo, total, press } = open()
    press('Enter')
    press('Enter')
    press('Enter')
    expect(todo()[2]).toContain('돌려줄까요?')
    expect(total()).toBe(won(start.total))
    press('Enter', { ctrlKey: true })
    expect(todo()[2]).toContain('취소했어요')
    expect(total()).not.toBe(won(start.total))
    for (let step = 0; step < 3; step++) press('z', { ctrlKey: true })
    expect(total()).toBe(won(start.total))
    expect(todo()[0]).toContain('약속보다 늦었어요')
  })

  it('영어 화면은 같은 숫자를 영어 꼴로 보인다', () => {
    const { container } = render(
      <DemoLangContext.Provider value="en">
        <SalesScreen />
      </DemoLangContext.Provider>,
    )
    expect(container.querySelector('.kit-work-sums dd')).toHaveTextContent(`₩${start.total.toLocaleString('en-US')}`)
    expect(screen.getByText('Needs you now 3')).toBeInTheDocument()
  })
})

describe('KitchenScreen · RoomsScreen — 같은 순간을 본다', () => {
  let clock = 0
  beforeEach(() => {
    clock = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => clock)
  })
  afterEach(() => vi.restoreAllMocks())
  const press = (key: string, more = {}) => {
    clock += 500
    fireEvent.keyDown(document.activeElement ?? document.body, { key, code: key === 'z' ? 'KeyZ' : key, ...more })
  }

  it('주방 — 전표 번호가 아직 안 나간 주문이고, Enter가 맨 앞 하나만 끝내며 Ctrl+Z가 되부른다', () => {
    const { container } = render(<KitchenScreen />)
    const doneOnes = () => container.querySelectorAll('.kit-ticket[data-state="done"]').length
    const numbers = new Set([...container.querySelectorAll('.kit-ticket')].map((ticket) => Number(ticket.querySelector('.kit-ticket-head')?.textContent?.match(/\d+/)?.[0])))
    expect(numbers).toEqual(new Set(inKitchen(ORDERS).map((order) => order.no)))
    press('Enter')
    fireEvent.keyDown(document.body, { key: 'Enter', code: 'Enter' })
    expect(doneOnes()).toBe(1)
    press('z', { ctrlKey: true })
    expect(doneOnes()).toBe(0)
  })

  it('별실 — 안에 든 손님의 막대가 같은 주문 번호와 금액을 말하고, Enter가 신청을 넣으며 Ctrl+Z가 돌려놓는다', () => {
    const { container } = render(<RoomsScreen />)
    const inside = ORDERS.find((order) => order.place === 'window')!
    expect(container.querySelector('.kit-desk-board')).toHaveTextContent(`주문 ${inside.no}번, ${won(amountOf(inside))}`)
    const wants = () => container.querySelectorAll('.kit-lane-item[data-state="booked"]').length
    const before = wants()
    press('Enter')
    expect(wants()).toBe(before + 1)
    press('z', { ctrlKey: true })
    expect(wants()).toBe(before)
  })

  const day = (container: HTMLElement) => container.querySelector('.kit-work-tools .kit-chip[aria-pressed="true"]')?.textContent
  const place = (container: HTMLElement) => container.querySelector('.kit-work-side .kit-act-main .kit-button:not(.kit-button-outline)')?.textContent

  it('별실 — 다른 날의 신청 차례가 오면 판이 그날로 가고 점선 자리가 보인다. 버튼은 날짜까지 말한다', () => {
    const { container } = render(<RoomsScreen />)
    expect(day(container)).toBe('오늘 신청 2건')
    expect(place(container)).toBe('안쪽방 14:00에 잡기Enter')
    press('Enter')
    press('Enter')
    expect(day(container)).toBe('19일 토 신청 1건')
    expect(container.querySelectorAll('.kit-lane-item[data-state="want"]')).toHaveLength(1)
    expect(place(container)).toBe('19일 창가방 12:00에 잡기Enter')
    press('Enter')
    expect(day(container)).toBe('22일 화 신청 1건')
    expect(container.querySelectorAll('.kit-lane-item[data-state="want"]')).toHaveLength(1)
  })

  it('별실 — 안 온 손님이 방 머리에 이름으로 서고, 전화와 방 비우기가 그 예약 칸 안에 있다', () => {
    const { container } = render(<RoomsScreen />)
    const attic = container.querySelectorAll<HTMLElement>('.kit-lane')[2]
    expect(attic.querySelector('.kit-lane-head')).toHaveTextContent('기다림최윤호 10명 24분째')
    expect(attic.querySelector('.kit-lane-head .kit-button')).toBeNull()
    expect(container.querySelectorAll('.kit-over')).toHaveLength(1)
    const acts = attic.querySelector<HTMLElement>('.kit-lane-acts')!
    expect([...acts.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['전화하기', '3방 비우기'])
    clock += 500
    fireEvent.click(within(acts).getByRole('button', { name: /방 비우기/ }))
    expect(attic.querySelector('.kit-lane-item[data-state="missing"]')).toBeNull()
    press('z', { ctrlKey: true })
    expect(attic.querySelector('.kit-lane-item[data-state="missing"]')).not.toBeNull()
  })

  it('별실 — 신청을 다 넣으면 안 온 예약이 다음 할 일로 올라온다', () => {
    const { container } = render(<RoomsScreen />)
    for (let step = 0; step < 4; step++) press('Enter')
    expect(day(container)).toBe('오늘')
    expect(container.querySelector('.kit-pick-name')).toHaveTextContent('최윤호 님')
    expect(place(container)).toBe('방 비우기Enter')
    press('Enter')
    expect(container.querySelector('.kit-pick-name')).toHaveTextContent('들어온 신청을 다 넣었어요')
  })

  it('별실 — 쇠 번호는 버튼 앞에 선다. 뒤에 서면 "나갔어요 1"이 한 명으로 읽힌다', () => {
    const { container } = render(<RoomsScreen />)
    expect([...container.querySelectorAll('.kit-lane-head .kit-button')].map((button) => button.textContent)).toEqual(['1나갔어요', '2나갔어요'])
    press('1')
    expect(container.querySelectorAll('.kit-lane-head .kit-button')).toHaveLength(1)
  })

  it('주방 — 손으로 다른 전표를 끝낸 뒤의 Enter는 되부르기가 아니라 맨 앞 전표의 완료다. Tab으로 온 버튼의 Enter는 그 버튼의 것', () => {
    const { container } = render(<KitchenScreen />)
    const end = (no: string) => container.querySelector<HTMLElement>(`article[data-id="${no}"] .kit-ticket-end button`)!
    const target = end('30')
    fireEvent.pointerDown(target)
    target.focus()
    fireEvent.click(target)
    clock += 500
    expect(target).toHaveTextContent('되부르기')
    fireEvent.keyDown(target, { key: 'Enter' })
    expect(target).toHaveTextContent('되부르기')
    expect(end('27')).toHaveTextContent('되부르기')
    target.blur()
    end('31').focus()
    clock += 500
    fireEvent.keyDown(end('31'), { key: 'Enter' })
    expect(end('29')).toHaveTextContent('완료')
  })

  it('주방 — 넣지 않는 것만 꼬리표가 뒤집히고, 솥 칸은 무엇을 몇 개 넣을지가 앞에 선다', () => {
    const { container } = render(<KitchenScreen />)
    expect([...container.querySelectorAll('.kit-ticket-line small[data-skip]')].map((tag) => tag.textContent)).toEqual(['지단 빼고', '파 빼고'])
    const pot = container.querySelectorAll('.kit-desk-frame-pass')[1]
    expect(pot.querySelector('span')?.textContent).toMatch(/^비빔\s\d+, 잔치\s\d+/)
    expect(pot.querySelector('small')?.textContent).toMatch(/그릇$/)
  })
})
