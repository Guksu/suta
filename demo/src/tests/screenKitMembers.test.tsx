import { fireEvent, render, screen, within } from '@testing-library/react'
import { MembersScreen } from '../demos/screen-kit/MembersScreen'

/* 직원 계정 화면 — 역할 바꾸기·행 메뉴가 실제로 움직이고, 초대만 받은 사람은 이메일이 한 번만 나온다 */

const rowOf = (text: string) => {
  const row = screen.getByText(text).closest('tr')
  if (!row) throw new Error(`${text} 행이 없다`)
  return row
}

describe('MembersScreen — 직원 계정', () => {
  it('제목 옆 인원수와 초대 버튼 하나, 열은 이름·이메일·역할·마지막 접속·행 메뉴', () => {
    render(<MembersScreen />)
    expect(screen.getByRole('heading', { name: '직원 계정 12명' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: '직원 초대' })).toHaveLength(1)
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['이름', '이메일', '역할', '마지막 접속', '더 보기'])
  })

  it('초대만 받은 사람은 이메일이 한 번만 — 이름 칸은 "가입 전", 칩은 "초대됨" 하나. 가입한 사람에게는 칩이 없다', () => {
    const { container } = render(<MembersScreen />)
    const email = 'haneul.ryu@example.com'
    expect(screen.getAllByText(email)).toHaveLength(1)
    const invited = within(rowOf(email))
    expect(invited.getByText('가입 전')).toHaveClass('kit-desk-pending')
    expect(invited.getByText('초대됨')).toHaveAttribute('data-attention', 'accent')
    expect(container.querySelectorAll('[data-attention]')).toHaveLength(2)
    expect(within(rowOf('mikyung.yoon@example.com')).queryByText('초대됨')).toBeNull()
  })

  it('이름과 "나" 표시는 두 낱말로 읽힌다', () => {
    render(<MembersScreen />)
    expect(within(rowOf('mikyung.yoon@example.com')).getAllByRole('cell')[0].textContent).toBe('윤미경 나')
  })

  it('내 역할은 바꿀 수 없는 글자, 다른 사람의 역할은 메뉴로 바뀐다', () => {
    render(<MembersScreen />)
    expect(within(rowOf('mikyung.yoon@example.com')).queryByRole('button', { name: /역할/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '권미숙 역할 매니저' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: '직원' }))
    const changed = screen.getByRole('button', { name: '권미숙 역할 직원' })
    expect(changed).toBeInTheDocument()
    expect(document.activeElement).toBe(changed)
    expect(screen.getByRole('status')).toHaveTextContent('권미숙 님의 역할을 직원으로 바꿨어요')
  })

  it('역할 메뉴에서 지금 값을 다시 골라 닫으면 "바꿨어요"라고 읽지 않고, 앞서 지운 계정의 되돌리기도 그대로다', () => {
    render(<MembersScreen />)
    fireEvent.click(screen.getByRole('button', { name: '신동훈 더 보기' }))
    fireEvent.click(screen.getByRole('menuitem', { name: '계정 삭제' }))
    fireEvent.click(screen.getByRole('button', { name: '권미숙 역할 매니저' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: '매니저' }))
    expect(screen.getByRole('status')).toHaveTextContent('신동훈 님의 계정을 삭제했어요')
    expect(screen.getByRole('button', { name: '되돌리기' })).toBeInTheDocument()
  })

  it('행 메뉴의 계정 삭제는 행을 빼고 인원수를 줄인다. 되돌리기에 포커스가 가고, 누르면 같은 자리로 돌아온다', () => {
    render(<MembersScreen />)
    const order = () => screen.getAllByRole('row').map((row) => row.textContent)
    const before = order()
    fireEvent.click(screen.getByRole('button', { name: '신동훈 더 보기' }))
    fireEvent.click(screen.getByRole('menuitem', { name: '계정 삭제' }))
    expect(screen.queryByText('donghoon.shin@example.com')).toBeNull()
    expect(screen.getByRole('heading', { name: '직원 계정 11명' })).toBeInTheDocument()
    const undo = screen.getByRole('button', { name: '되돌리기' })
    expect(document.activeElement).toBe(undo)
    fireEvent.click(undo)
    expect(order()).toEqual(before)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '신동훈 더 보기' }))
  })

  it('초대만 받은 사람의 행 메뉴는 초대 다시 보내기·초대 취소', () => {
    render(<MembersScreen />)
    fireEvent.click(screen.getByRole('button', { name: 'haneul.ryu@example.com 더 보기' }))
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['초대 다시 보내기', '초대 취소'])
    fireEvent.click(screen.getByRole('menuitem', { name: '초대 다시 보내기' }))
    expect(screen.getByRole('status')).toHaveTextContent('haneul.ryu@example.com 주소로 초대를 다시 보냈어요')
  })

  it('이름 첫 글자 원·글자 앞 색 점을 두지 않는다', () => {
    const { container } = render(<MembersScreen />)
    expect(container.querySelector('[class*="avatar"], [class*="dot"]')).toBeNull()
  })
})
