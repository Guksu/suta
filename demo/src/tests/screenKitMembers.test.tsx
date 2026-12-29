import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MembersScreen } from '../demos/screen-kit/MembersScreen'

/* 직원 계정 화면 — 하루에 가장 많이 하는 처리는 막힌 일 풀어 주기다. 열자마자 첫 것이 골라져 있고, 하고 나면 다음 것이 골라진다.
 * 역할 바꾸기·행 메뉴·초대·되돌리기도 그대로 움직인다 */

const rowOf = (name: string) => {
  const row = screen.getAllByRole('row').find((item) => item.querySelector('.kit-desk-open')?.textContent?.includes(name))
  if (!row) throw new Error(`${name} 행이 없다`)
  return row
}
const picked = () => document.querySelector('.kit-pick-name')?.textContent ?? ''
const allTab = () => screen.getByRole('tab', { name: /^전체/ })
const chooseMenu = ({ row, item }: { row: string; item: string }) => {
  fireEvent.click(screen.getByRole('button', { name: `${row} 더 보기` }))
  fireEvent.click(screen.getByRole('menuitem', { name: item }))
}

describe('MembersScreen — 직원 계정', () => {
  let clock = 0
  const later = () => (clock += 1000) // 처리 뒤 0.4초 동안은 두 번째 누름을 받지 않는다
  beforeEach(() => {
    clock = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => clock)
  })
  afterEach(() => vi.restoreAllMocks())

  it('열은 이름·역할·할 수 있는 일 여섯·마지막 접속·더 보기, 사람은 열여덟, 초대 버튼은 하나', () => {
    render(<MembersScreen />)
    expect(allTab()).toHaveTextContent('전체 18')
    const heads = screen.getAllByRole('columnheader').map((cell) => cell.textContent ?? '')
    expect(heads[0]).toContain('이름')
    expect(heads).toHaveLength(10)
    expect(heads.at(-1)).toContain('더 보기')
    expect(screen.getAllByRole('button', { name: '직원 초대' })).toHaveLength(1)
  })

  it('첫 할 일이 골라져 있고, 처리하면 다음 것이 골라진다. 곧바로 한 번 더 눌러도 다음 것은 처리되지 않는다', () => {
    render(<MembersScreen />)
    expect(picked()).toContain('서민철')
    const run = () => screen.getByRole('button', { name: /열어 주기$/ })
    fireEvent.click(run())
    expect(picked()).toContain('고재인')
    expect(screen.getByRole('status')).toHaveTextContent('서민철, 환불 한 번 열어 줌')
    clock += 90
    fireEvent.click(run())
    expect(picked()).toContain('고재인')
    later()
    fireEvent.click(run())
    expect(picked()).toContain('dabin.jung')
  })

  it('되돌리면 그 사람이 다시 골라지고 할 일의 수도 돌아온다', () => {
    render(<MembersScreen />)
    const todo = () => screen.getByRole('tab', { name: /^해 줄 것/ })
    expect(todo()).toHaveTextContent('4')
    fireEvent.click(screen.getByRole('button', { name: /열어 주기$/ }))
    expect(todo()).toHaveTextContent('3')
    fireEvent.click(document.querySelector('.kit-act-after button') as HTMLButtonElement)
    expect(todo()).toHaveTextContent('4')
    expect(picked()).toContain('서민철')
  })

  it('한 번만 연 권한은 표에 "한 번"으로 서고, 누르면 닫히며 한 일이 요즘 바꾼 것에 남는다', () => {
    render(<MembersScreen />)
    fireEvent.click(screen.getByRole('button', { name: /열어 주기$/ }))
    const cell = () => within(rowOf('서민철')).getByRole('button', { name: /^서민철, 환불/ })
    expect(cell()).toHaveAttribute('data-can', 'brief')
    expect(cell()).toHaveTextContent('한 번')
    expect(document.querySelector('.kit-work-side')).toHaveTextContent('서민철에게 환불 열어 줌')
    later()
    // 열리지 않은 줄의 칸은 그 사람을 열 뿐이다 — 지나가다 누른 칸이 권한을 바꾸지 않게
    fireEvent.click(cell())
    expect(picked()).toContain('서민철')
    expect(cell()).toHaveAttribute('data-can', 'brief')
    fireEvent.click(cell())
    expect(cell()).toHaveAttribute('data-can', 'no')
    expect(document.querySelector('.kit-work-side')).toHaveTextContent('서민철의 환불 닫음')
  })

  it('그만둔 사람의 계정은 확인을 켜야 지울 수 있다', () => {
    render(<MembersScreen />)
    fireEvent.click(rowOf('배진우').querySelector('.kit-desk-open') as HTMLElement)
    const erase = screen.getByRole('button', { name: '계정 삭제' })
    expect(erase).toBeDisabled()
    fireEvent.click(document.querySelector('.kit-act-confirm input') as HTMLInputElement)
    fireEvent.click(erase)
    expect(allTab()).toHaveTextContent('전체 17')
  })

  it('초대만 받은 사람은 이메일로 서고, 메뉴는 초대 다시 보내기·초대 취소', () => {
    render(<MembersScreen />)
    const email = 'haneul.ryu@example.com'
    expect(within(rowOf(email)).getByText('3일 전 초대')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: `${email} 더 보기` }))
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['초대 다시 보내기', '초대 취소'])
  })

  it('이름과 "나" 표시는 두 낱말로 읽힌다', () => {
    render(<MembersScreen />)
    expect(within(rowOf('윤미경')).getAllByRole('cell')[0].textContent).toMatch(/윤미경 나/)
  })

  it('내 역할은 바꿀 수 없는 글자, 다른 사람의 역할은 메뉴로 바뀌고 초점은 그 자리에 남는다', () => {
    render(<MembersScreen />)
    expect(within(rowOf('윤미경')).queryByRole('button', { name: /역할/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '권미숙 역할 매니저' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: '직원' }))
    const changed = screen.getByRole('button', { name: '권미숙 역할 직원' })
    expect(document.activeElement).toBe(changed)
  })

  it('역할 메뉴에서 지금 값을 다시 고르면 되돌릴 일이 생기지 않는다', () => {
    render(<MembersScreen />)
    fireEvent.click(screen.getByRole('button', { name: '권미숙 역할 매니저' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: '매니저' }))
    expect(screen.getByRole('button', { name: /^되돌리기/ })).toHaveAttribute('aria-disabled', 'true')
  })

  it('행 메뉴의 계정 삭제는 행을 빼고 수를 줄이며, 되돌리면 같은 자리로 돌아온다', () => {
    render(<MembersScreen />)
    const order = () => [...document.querySelectorAll('.kit-desk-open')].map((item) => item.textContent)
    const before = order()
    chooseMenu({ row: '신동훈', item: '계정 삭제' })
    expect(order()).toHaveLength(before.length - 1)
    expect(allTab()).toHaveTextContent('전체 17')
    const undo = document.activeElement as HTMLButtonElement
    expect(undo).toHaveAccessibleName(/^되돌리기/)
    act(() => undo.click())
    expect(order()).toEqual(before)
  })

  it('직원 초대는 첫 칸에 초점이 가고, Esc면 초대하지 않고 그 버튼으로 돌아온다', () => {
    render(<MembersScreen />)
    const button = screen.getByRole('button', { name: '직원 초대' })
    button.focus()
    fireEvent.click(button)
    const email = document.activeElement as HTMLInputElement
    expect(email).toHaveAttribute('name', 'email')
    fireEvent.keyDown(email, { key: 'Escape' })
    expect(document.activeElement).toBe(button)
    expect(allTab()).toHaveTextContent('전체 18')
  })

  it('이름 첫 글자 원·글자 앞 색 점을 두지 않는다', () => {
    const { container } = render(<MembersScreen />)
    expect(container.querySelector('[class*="avatar"], [class*="dot"]')).toBeNull()
  })
})
