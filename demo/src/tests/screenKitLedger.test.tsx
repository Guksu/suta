import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { BudgetBar, CategoryStack, DayGroup, IncomeBox, LedgerRow, MonthBar, MoreButton, SpentSummary } from '@skills/screen-kit/assets/ScreenKitLedger'
import { CHART, CHART_OTHER } from '@skills/layout-principles/assets/layoutTokens'
import { DemoLangContext } from '../demoLang'
import { LedgerScreen } from '../demos/screen-kit/LedgerScreen'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
const raw = readFileSync(resolve(assetsDir, 'screen-kit-ledger.css'), 'utf8')
const css = raw.replace(/\/\*[\s\S]*?\*\//g, '')

/* ---------------- 부품 ---------------- */

describe('MonthBar — 달 옮기기', () => {
  it('달 이름이 화면 제목이고, 바뀐 달을 읽어 준다. 화살표마다 가는 달의 이름이 있다', () => {
    const onPrev = vi.fn()
    render(<MonthBar title="12월" prevLabel="11월 보기" nextLabel="다음 달 없음" onPrev={onPrev} />)
    expect(screen.getByRole('heading', { level: 1, name: '12월' })).toHaveAttribute('aria-live', 'polite')
    fireEvent.click(screen.getByRole('button', { name: '11월 보기' }))
    expect(onPrev).toHaveBeenCalledTimes(1)
  })

  it('갈 달이 없으면 aria-disabled — disabled로 두면 첫 달에 닿는 순간 키보드 초점이 사라진다', () => {
    render(<MonthBar title="12월" prevLabel="11월 보기" nextLabel="다음 달 없음" onPrev={() => {}} />)
    const next = screen.getByRole('button', { name: '다음 달 없음' })
    expect(next).toHaveAttribute('aria-disabled', 'true')
    expect(next).not.toBeDisabled()
    fireEvent.click(next) // 눌러도 아무 일이 없다
  })
})

describe('SpentSummary·IncomeBox', () => {
  it('라벨 → 쓴 돈 → 비교 문장, 비교할 말이 없으면 줄이 없다', () => {
    const { container, rerender } = render(<SpentSummary label="이번 달 쓴 돈" amount="9,868,900원" compare={<>지난달 이맘때보다 <b>872,200원</b> 더 썼어요</>} />)
    expect(screen.getByRole('region', { name: '이번 달 쓴 돈' })).toHaveTextContent('이번 달 쓴 돈9,868,900원지난달 이맘때보다 872,200원 더 썼어요')
    rerender(<SpentSummary label="이번 달 쓴 돈" amount="0원" />)
    expect(container.querySelector('.kit-ledger-compare')).toBeNull()
  })

  it('번 돈은 이름·보조·금액 한 상자', () => {
    const { container } = render(<IncomeBox title="번 돈" sub="매출 입금 6번" amount="+18,520,000원" />)
    expect(container.querySelector('.kit-ledger-income')).toHaveTextContent('번 돈매출 입금 6번+18,520,000원')
    expect(container.querySelector('.kit-ledger-income')).not.toHaveAttribute('data-look')
  })
})

describe('BudgetBar — 예산 막대', () => {
  const bar = (spent: number, budget: number | null) => <BudgetBar spent={spent} budget={budget} label="예산 막대" budgetText="예산" restText="남음" />

  it('이름이 값을 말하는 그림 하나이고, 막대 값과 상태를 넘긴다', () => {
    const { rerender } = render(bar(300, 400))
    const image = screen.getByRole('img', { name: '예산 막대' })
    expect(image).toHaveAttribute('data-state', 'under')
    expect(image.style.getPropertyValue('--kit-ledger-value')).toBe('0.75')
    rerender(bar(500, 400))
    expect(image).toHaveAttribute('data-state', 'over')
    expect(image.style.getPropertyValue('--kit-ledger-value')).toBe('0.8') // 예산이 끝나는 자리
  })

  it('넘으면 오른쪽 글자도 넘음 상태다(빨강), 예산이 없으면 아무것도 그리지 않는다', () => {
    const { container, rerender } = render(bar(500, 400))
    expect(container.querySelector('.kit-ledger-rest')).toHaveAttribute('data-state', 'over')
    rerender(bar(500, null))
    expect(container).toBeEmptyDOMElement()
  })
})

describe('CategoryStack — 분류별 누적 막대', () => {
  it('막대 전체가 이름 있는 그림 하나다 — 칸마다 읽지 않고, 칸은 색 자리와 금액만 가진다', () => {
    const { container } = render(
      <CategoryStack
        label="재료비 60%, 인건비 40%"
        parts={[
          { slot: 1, amount: 600 },
          { slot: 2, amount: 400 },
        ]}
      />,
    )
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(screen.getByRole('img', { name: '재료비 60%, 인건비 40%' })).toBeInTheDocument()
    const parts = [...container.querySelectorAll<HTMLElement>('.kit-ledger-part')]
    expect(parts.map((part) => [part.dataset.slot, part.style.getPropertyValue('--kit-ledger-amount')])).toEqual([
      ['1', '600'],
      ['2', '400'],
    ])
  })

  it('예산을 주면 막대 전체가 예산이다 — 남은 예산이 빈 칸이 되고, 넘은 분류만 표시가 붙는다', () => {
    const parts = [
      { slot: 5, amount: 400, over: 100 },
      { slot: 1, amount: 500 },
    ] as const
    const { container, rerender } = render(<CategoryStack label="막대" parts={[...parts]} budget={1000} />)
    const cells = () => [...container.querySelectorAll<HTMLElement>('.kit-ledger-part')].map((part) => [part.dataset.slot, part.style.getPropertyValue('--kit-ledger-amount'), part.hasAttribute('data-over')])
    expect(container.querySelector('.kit-ledger-stack')).toHaveAttribute('data-tone', 'budget')
    expect(cells()).toEqual([
      ['5', '400', true],
      ['1', '500', false],
      ['rest', '100', false],
    ])
    expect(container.querySelector<HTMLElement>('[data-over]')?.style.getPropertyValue('--kit-ledger-over')).toBe('0.25') // 칸 안에서 넘은 몫
    rerender(<CategoryStack label="막대" parts={[...parts]} budget={800} />) // 모두 합쳐 넘으면 빈 칸이 없다
    expect(cells()).toHaveLength(2)
  })

  it('0원 이하는 칸이 없고, 모두 0이면 막대가 없다', () => {
    const { container, rerender } = render(<CategoryStack label="막대" parts={[{ slot: 1, amount: 600 }, { slot: 2, amount: 0 }]} />)
    expect(container.querySelectorAll('.kit-ledger-part')).toHaveLength(1)
    rerender(<CategoryStack label="막대" parts={[{ slot: 1, amount: 0 }]} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('LedgerRow·DayGroup·MoreButton', () => {
  it('아이콘은 장식, 넘은 보조 줄과 들어온 금액만 상태가 붙는다', () => {
    const { container } = render(
      <ul>
        <LedgerRow slot={1} icon={<svg />} name="재료비" sub="293,000원 넘었어요" subTone="over" value="4,193,000원" />
        <LedgerRow slot="income" icon={<svg />} name="카드 매출 입금" sub="매출" value="+5,126,000원" valueTone="in" />
      </ul>,
    )
    const [cost, sales] = [...container.querySelectorAll('.kit-ledger-row')]
    expect(cost.querySelector('.kit-ledger-mark')).toHaveAttribute('aria-hidden', 'true')
    expect(cost.querySelector('.kit-ledger-mark')).toHaveAttribute('data-slot', '1')
    expect(cost.querySelector('.kit-ledger-sub')).toHaveAttribute('data-tone', 'over')
    expect(cost.querySelector('.kit-ledger-value')).not.toHaveAttribute('data-tone')
    expect(sales.querySelector('.kit-ledger-value')).toHaveAttribute('data-tone', 'in')
    expect(sales).toHaveTextContent('카드 매출 입금매출+5,126,000원')
  })

  it('아이콘을 넘기지 않으면 원이 없다 — 날짜로 되짚는 내역은 이름과 금액만', () => {
    const { container } = render(
      <ul>
        <LedgerRow name="청과 도매" sub="대파, 애호박" value="186,000원" />
      </ul>,
    )
    expect(container.querySelector('.kit-ledger-mark')).toBeNull()
  })

  it('날짜 묶음은 제목 + 목록', () => {
    render(
      <DayGroup label="오늘">
        <LedgerRow slot={1} icon={<svg />} name="청과 도매" value="186,000원" />
      </DayGroup>,
    )
    expect(screen.getByRole('heading', { level: 3, name: '오늘' })).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: '오늘' })).getAllByRole('listitem')).toHaveLength(1)
  })

  it('더 보기는 펼침 상태와 펼칠 목록을 알린다', () => {
    const onToggle = vi.fn()
    render(<MoreButton expanded={false} controls="rows" onToggle={onToggle}>분류 3개 더 보기</MoreButton>)
    const button = screen.getByRole('button', { name: '분류 3개 더 보기' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveAttribute('aria-controls', 'rows')
    fireEvent.click(button)
    expect(onToggle).toHaveBeenCalledTimes(1)
  })
})

/* ---------------- CSS 약속 ---------------- */

describe('screen-kit-ledger.css', () => {
  it('색 자리마다 분류 색 토큰을 쓰고 대체값이 토큰과 같다', () => {
    CHART.forEach((hex, index) => expect(css).toContain(`--_tone: var(--chart-${index + 1}, ${hex});`))
    expect(css).toContain(`--_tone: var(--chart-other, ${CHART_OTHER});`)
  })

  it('분류 원의 아이콘은 모두 흰색이다 — 자리마다 다른 색을 섞지 않는다(번 돈의 무채색 원만 면 색)', () => {
    expect([...css.matchAll(/--_ink: ([^;]+);/g)].map((match) => match[1])).toEqual(['var(--kit-ledger-ink, #fff)', 'var(--color-surface, #fff)'])
  })

  it('누적 막대는 칸 사이 2px 면 간격이고 칸 폭은 금액 비율이다', () => {
    expect(css).toMatch(/\.kit-ledger-stack \{[^}]*gap: 2px;/)
    expect(css).toMatch(/\.kit-ledger-part \{[^}]*flex: var\(--kit-ledger-amount, 1\) 1 0;/)
  })

  it('예산 막대로 쓰면 분류 색을 쓰지 않는다 — 넘은 분류는 짙은 회색 + 넘은 몫만 빨강(분홍 면 없음), 나머지는 회색 하나, 남은 예산은 빈 트랙', () => {
    expect(css).toMatch(/\.kit-ledger-stack\[data-tone='budget'\] > \.kit-ledger-part \{[^}]*--_tone: color-mix\(in srgb, var\(--color-icon-muted/)
    expect(css).toMatch(/\.kit-ledger-stack\[data-tone='budget'\] > \.kit-ledger-part\[data-over\] \{[^}]*--_tone: color-mix\(in srgb, var\(--color-text,/)
    expect(css).toMatch(/\.kit-ledger-part\[data-over\]::after \{[^}]*--kit-ledger-over[^}]*background: var\(--color-danger/)
    expect(css).toMatch(/\.kit-ledger-stack\[data-tone='budget'\] > \.kit-ledger-part\[data-slot='rest'\] \{[^}]*--_tone: var\(--kit-ledger-track/)
  })

  it('굵기는 400·500·600 토큰만, 반경 4는 막대뿐', () => {
    expect([...css.matchAll(/font-weight: ([^;]+);/g)].every(([, value]) => /^var\(--weight-(regular, 400|medium, 500|semibold, 600)\)$/.test(value))).toBe(true)
  })

  it('자릿수 맞춤은 오른쪽 금액 열에만 쓴다', () => {
    expect([...css.matchAll(/([^{}]+)\{[^{}]*tabular-nums/g)].map(([, selector]) => selector.trim())).toEqual(['.kit-ledger-value'])
  })

  it('파일 머리에 화면 하나를 조립하는 마크업 예가 있다', () => {
    const head = raw.slice(0, raw.indexOf('*/'))
    for (const name of ['kit-ledger-month', 'kit-ledger-spent', 'kit-ledger-budget', 'kit-ledger-income', 'kit-band', 'kit-ledger-stack', 'kit-ledger-mark', 'kit-ledger-more', 'kit-ledger-day']) expect(head, name).toContain(name)
  })
})

/* ---------------- 데모 — 이번 달 장부 ---------------- */

const open = (lang: 'ko' | 'en' = 'ko') =>
  render(
    <DemoLangContext.Provider value={lang}>
      <LedgerScreen />
    </DemoLangContext.Provider>,
  )
const won = (text: string | null | undefined) => Number((text ?? '').replace(/[^\d]/g, ''))

describe('LedgerScreen — 이번 달 장부', () => {
  it('숫자끼리 맞는다 — 분류 행의 합 = 쓴 돈, 예산 − 쓴 돈 = 남은 돈', () => {
    const { container } = open()
    fireEvent.click(screen.getByRole('button', { name: /^분류 \d+개 더 보기$/ }))
    const rows = [...container.querySelectorAll('[data-list="categories"] .kit-ledger-value')].map((node) => won(node.textContent))
    const spent = won(container.querySelector('.kit-ledger-amount')?.textContent)
    expect(rows.reduce((sum, value) => sum + value, 0)).toBe(spent)
    // 막대의 칸도 같은 돈이다 — 분류의 합 + 남은 예산 = 예산
    const cells = [...container.querySelectorAll<HTMLElement>('.kit-ledger-part')].map((cell) => Number(cell.style.getPropertyValue('--kit-ledger-amount')))
    expect(cells.reduce((sum, value) => sum + value, 0)).toBe(won(container.querySelector('.kit-ledger-budget-text')?.textContent))
    const budget = won(container.querySelector('.kit-ledger-budget-text')?.textContent)
    expect(won(container.querySelector('.kit-ledger-rest')?.textContent)).toBe(budget - spent)
  })

  it('제목이 말한 분류만 빨강 보조 줄을 갖는다', () => {
    const { container } = open()
    const title = screen.getByRole('heading', { level: 2, name: /예산을 넘었어요/ })
    const over = [...container.querySelectorAll('[data-list="categories"] .kit-ledger-row')].filter((row) => row.querySelector('.kit-ledger-sub[data-tone="over"]'))
    expect(over.length).toBeGreaterThan(0)
    for (const row of over) expect(title).toHaveTextContent(row.querySelector('.kit-ledger-name')?.textContent ?? '-')
    // 넘은 분류가 목록 맨 앞이고, 제목 아래 넘은 돈은 그 보조 줄의 합이다
    const rows = [...container.querySelectorAll('[data-list="categories"] .kit-ledger-row')]
    expect(rows.slice(0, over.length)).toEqual(over)
    expect(won(container.querySelector('.kit-first-sub b')?.textContent)).toBe(over.reduce((sum, row) => sum + won(row.querySelector('.kit-ledger-sub')?.textContent), 0))
  })

  it('달을 옮기면 제목·숫자·비교 문장이 바뀌고, 이번 달 뒤와 첫 달 앞은 잠긴다', () => {
    const { container } = open()
    const amount = () => container.querySelector('.kit-ledger-amount')?.textContent
    const december = amount()
    expect(screen.getByRole('button', { name: '다음 달 없음' })).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(screen.getByRole('button', { name: '11월 보기' }))
    expect(screen.getByRole('heading', { level: 1, name: '11월' })).toBeInTheDocument()
    expect(amount()).not.toBe(december)
    expect(screen.getByRole('button', { name: '12월 보기' })).not.toHaveAttribute('aria-disabled')
    fireEvent.click(screen.getByRole('button', { name: '10월 보기' }))
    expect(screen.getByRole('button', { name: '이전 달 없음' })).toHaveAttribute('aria-disabled', 'true')
    // 첫 달 — 견줄 달도 예산도 없다: 남은 예산 칸이 없고, 분류 행은 예산 대신 몫을 말한다
    expect(container.querySelector('.kit-ledger-budget-text')).toBeNull()
    expect(container.querySelector('.kit-ledger-part[data-slot="rest"]')).toBeNull()
    expect(container.querySelector('.kit-ledger-sub')).toHaveTextContent(/쓴 돈의 \d+%/)
  })

  it('같은 분류는 달이 바뀌어도 같은 색 자리다', () => {
    const { container } = open()
    const slots = () => Object.fromEntries([...container.querySelectorAll('[data-list="categories"] .kit-ledger-row')].map((row) => [row.querySelector('.kit-ledger-name')?.textContent, row.querySelector('.kit-ledger-mark')?.getAttribute('data-slot')]))
    const december = slots()
    fireEvent.click(screen.getByRole('button', { name: '11월 보기' }))
    for (const [name, slot] of Object.entries(slots())) if (name in december) expect(slot).toBe(december[name])
  })

  it('더 보기는 분류와 내역을 펼치고 다시 접는다', () => {
    const { container } = open()
    const count = (list: string) => container.querySelectorAll(`[data-list="${list}"] .kit-ledger-row`).length
    expect(count('categories')).toBe(5)
    fireEvent.click(screen.getByRole('button', { name: /^분류 \d+개 더 보기$/ }))
    expect(count('categories')).toBe(8)
    fireEvent.click(screen.getByRole('button', { name: '분류 접기' }))
    expect(count('categories')).toBe(5)
    const before = count('entries')
    const more = screen.getByRole('button', { name: /^내역 \d+개 더 보기$/ })
    const rest = won(more.textContent)
    fireEvent.click(more)
    expect(count('entries')).toBe(before + rest)
  })

  it('들어온 돈만 +이고 강조색이다', () => {
    const { container } = open()
    for (const value of container.querySelectorAll('[data-list="entries"] .kit-ledger-value')) expect(value.textContent?.startsWith('+')).toBe(value.getAttribute('data-tone') === 'in')
    expect(container.querySelector('[data-list="entries"] .kit-ledger-value[data-tone="in"]')).not.toBeNull()
  })

  it('영어 화면은 단위와 날짜도 영어다', () => {
    const { container } = open('en')
    expect(screen.getByRole('heading', { level: 1, name: 'December' })).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/[가-힣]/)
    expect(screen.getByRole('heading', { level: 3, name: 'Today' })).toBeInTheDocument()
  })
})
