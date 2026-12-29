import { fireEvent, render, screen, within } from '@testing-library/react'
import { DashboardScreen } from '../demos/screen-kit/DashboardScreen'
import { LedgerScreen } from '../demos/screen-kit/LedgerScreen'
import { SettingsScreen } from '../demos/screen-kit/SettingsScreen'
import { CommunityScreen } from '../demos/screen-kit/CommunityScreen'
import { DemoLangContext } from '../demoLang'

/* 사장 앱(매출·장부·설정)과 커뮤니티의 눌러 본 상태 — 데모의 견본 숫자가 화면끼리 맞는지도 여기서 본다 */

const show = (screenNode: React.ReactNode) => render(<DemoLangContext.Provider value="ko">{screenNode}</DemoLangContext.Provider>)
const won = (text: string | null | undefined) => Number((text ?? '').replace(/[^\d]/g, ''))

describe('DashboardScreen — 매출', () => {
  it('새 주문을 받으면 줄은 그대로 있고 버튼이 결과를 말한다. 표의 상태도 함께 바뀐다', () => {
    show(<DashboardScreen />)
    const todo = screen.getByRole('list', { name: '지금 할 일' })
    fireEvent.click(within(todo).getByRole('button', { name: '받기' }))
    expect(within(todo).getByRole('button', { name: '받았어요' })).toHaveAttribute('aria-disabled', 'true')
    expect(within(todo).getAllByRole('listitem')).toHaveLength(2)
    expect(screen.queryByText('새 주문 · 확인 필요')).toBeNull()
  })

  it('기간을 바꾸면 머리에 남는 답도 같은 값을 말한다', () => {
    const { container } = show(<DashboardScreen />)
    expect(container.querySelector('.kit-appbar-answer')).toHaveTextContent('오늘 1,284,000원')
    fireEvent.click(screen.getByRole('button', { name: '이번 주' }))
    expect(container.querySelector('.kit-appbar-answer')).toHaveTextContent(`이번 주 ${container.querySelector('.kit-first-value')?.textContent}`)
  })

  it('이번 달 매출의 1~21일은 장부의 12월 번 돈과 같다', () => {
    const dashboard = show(<DashboardScreen />)
    fireEvent.click(screen.getByRole('button', { name: '이번 달' }))
    const values = (screen.getByRole('img', { name: /주별 매출/ }).getAttribute('aria-label') ?? '').match(/일 ([\d,]+)/g) ?? []
    const settled = values.slice(0, 3).reduce((sum, value) => sum + won(value.replace('일', '')) * 1000, 0)
    dashboard.unmount()
    const { container } = show(<LedgerScreen />)
    expect(won(container.querySelector('.kit-ledger-income-amount')?.textContent)).toBe(settled)
  })
})

describe('SettingsScreen — 주문 받기', () => {
  it('끄면 주문 방식 세 줄이 잠기고 까닭이 붙으며, 다시 켜면 앞의 값이 그대로 살아난다', () => {
    show(<SettingsScreen />)
    const ways = () => within(screen.getByRole('region', { name: '주문 방식' })).getAllByRole('switch') as HTMLInputElement[]
    const before = ways().map((input) => input.checked)
    fireEvent.click(screen.getByRole('switch', { name: /^주문 받기/ }))
    expect(ways().every((input) => input.disabled)).toBe(true)
    expect(ways().map((input) => input.checked)).toEqual(before)
    expect(screen.getByRole('region', { name: '주문 방식' })).toHaveAccessibleDescription('주문을 받지 않는 동안 멈춤')
    expect(screen.getByRole('status')).toHaveTextContent('주문 받기 꺼짐')
    fireEvent.click(screen.getByRole('switch', { name: /^주문 받기/ }))
    expect(ways().every((input) => !input.disabled)).toBe(true)
    expect(ways().map((input) => input.checked)).toEqual(before)
  })
})

describe('CommunityScreen — 목록', () => {
  it('첫 글과 인기 글은 아래 목록에서 다시 나오지 않고, 글이 적은 분류는 끝을 말한다', () => {
    const { container } = show(<CommunityScreen />)
    const titles = [...container.querySelectorAll('.kit-comm-lead-link, .kit-comm-popular-title, .kit-comm-post-title')].map((node) => node.textContent)
    expect(new Set(titles).size).toBe(titles.length)
    expect(titles.length).toBeGreaterThanOrEqual(6)
    fireEvent.click(screen.getByRole('button', { name: '맛집' }))
    expect(screen.getByText('맛집 글을 처음부터 다 봤어요')).toBeInTheDocument()
  })
})
