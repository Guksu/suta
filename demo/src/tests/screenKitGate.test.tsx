import { fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { AgreeList, PayFrame, PayPicks } from '@skills/screen-kit/assets/ScreenKitGate'
import { GateScreen } from '../demos/screen-kit/GateScreen'
import { PayScreen } from '../demos/screen-kit/PayScreen'
import { PlansScreen } from '../demos/screen-kit/PlansScreen'
import { MillProvider, tagLines } from '../demos/screen-kit/millShop'

const items = [
  { value: 'terms', required: true, label: '(필수) 이용약관', href: '#terms' },
  { value: 'news', required: false, label: '(선택) 소식' },
]

const Agree = () => {
  const [values, setValues] = useState<string[]>([])
  return <AgreeList label="약관 동의" allLabel="모두 동의" items={items} values={values} onChange={setValues} />
}

describe('AgreeList', () => {
  it('항목을 다 켜면 모두 동의가 켜지고, 하나를 끄면 섞임이 된다', () => {
    render(<Agree />)
    const all = screen.getByRole<HTMLInputElement>('checkbox', { name: '모두 동의' })
    fireEvent.click(screen.getByRole('checkbox', { name: '(필수) 이용약관' }))
    expect(all.indeterminate).toBe(true)
    fireEvent.click(screen.getByRole('checkbox', { name: '(선택) 소식' }))
    expect(all).toBeChecked()
    expect(all.indeterminate).toBe(false)
    fireEvent.click(all)
    expect(screen.getByRole('checkbox', { name: '(선택) 소식' })).not.toBeChecked()
  })

  it('"보기" 링크는 무슨 약관인지 함께 읽힌다', () => {
    render(<Agree />)
    expect(screen.getByRole('link', { name: '(필수) 이용약관 보기' })).toBeInTheDocument()
  })
})

describe('PayFrame·PayPicks', () => {
  it('접은 줄을 누르면 내역이 열리고 글자가 바뀐다', () => {
    const { container } = render(
      <PayFrame logo="로고" back="뒤로" what="한 달" amount="1,000원" lines={[]} fold={{ line: '한 달 1,000원', open: '내역 보기', close: '접기' }}>
        폼
      </PayFrame>,
    )
    const fold = container.querySelector('details')
    expect(fold).not.toHaveAttribute('open')
    fireEvent.click(screen.getByText('내역 보기'))
    expect(fold).toHaveAttribute('open')
    expect(screen.getByText('접기')).toBeInTheDocument()
  })

  it('고르는 줄의 이름에 값이 들어 있다', () => {
    const onChange = vi.fn()
    render(
      <>
        <h2 id="cycle">결제 주기</h2>
        <PayPicks name="cycle" labelledBy="cycle" value="monthly" onChange={onChange} options={[{ value: 'monthly', label: '매달', price: '100원' }, { value: 'annual', label: '매년', price: '1,000원' }]} />
      </>,
    )
    fireEvent.click(within(screen.getByRole('radiogroup', { name: '결제 주기' })).getByRole('radio', { name: /매년.*1,000원/ }))
    expect(onChange).toHaveBeenCalledWith('annual')
  })
})

describe('두밤 제면소 데모', () => {
  it('빈칸으로 가입을 누르면 첫 칸으로 가고, 적기 시작하면 그 칸의 오류만 사라진다', () => {
    render(<GateScreen first="join" />, { wrapper: MillProvider })
    fireEvent.click(screen.getByRole('button', { name: '가입하기' }))
    const shop = screen.getByRole('textbox', { name: '가게 이름' })
    expect(shop).toHaveFocus()
    expect(screen.getByRole('alert')).toHaveTextContent('필수 약관')
    fireEvent.change(shop, { target: { value: '성수 국수집' } })
    expect(shop).not.toHaveAttribute('aria-invalid')
    expect(screen.getByRole('textbox', { name: '이메일' })).toHaveAttribute('aria-invalid', 'true')
  })

  it('요금제에서 고른 막대 수와 주기가 결제 버튼의 금액까지 이어진다', () => {
    render(
      <MillProvider>
        <PlansScreen />
        <PayScreen />
      </MillProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: /매년/ }))
    fireEvent.click(screen.getByRole('button', { name: '40개 맡기' }))
    expect(screen.getByRole('button', { name: '5,616,000원 결제하기' })).toBeInTheDocument()
    expect(screen.getByText('막대 40개 · 1년')).toBeInTheDocument()
  })

  it('긴 이름도 이름표의 폭을 넘지 않는다', () => {
    expect(tagLines('성수 국수집').lines).toEqual(['성수', '국수집'])
    for (const name of ['성수 국수집', '우리동네할머니손칼국수집', 'Seongsu Noodles', 'A']) {
      const { lines, size } = tagLines(name)
      expect(lines.length).toBeLessThanOrEqual(4)
      for (const line of lines) expect([...line].length * size * (/[가-힣]/.test(line) ? 1 : 0.58)).toBeLessThanOrEqual(263)
    }
  })
})

describe('검토에서 찾은 결함', () => {
  it('켜지 않은 필수 약관으로 초점이 가고, 오류 문장이 그 상자와 이어진다', () => {
    render(<GateScreen first="join" />, { wrapper: MillProvider })
    fireEvent.change(screen.getByRole('textbox', { name: '가게 이름' }), { target: { value: '성수 국수집' } })
    fireEvent.change(screen.getByRole('textbox', { name: '이메일' }), { target: { value: 'a@b.kr' } })
    fireEvent.change(screen.getByLabelText('비밀번호'), { target: { value: '12345678' } })
    fireEvent.click(screen.getByRole('checkbox', { name: '(필수) 이용약관' }))
    fireEvent.click(screen.getByRole('button', { name: '가입하기' }))
    const privacy = screen.getByRole('checkbox', { name: '(필수) 개인정보 수집과 이용' })
    expect(privacy).toHaveFocus()
    expect(privacy).toHaveAccessibleDescription('필수 약관에 동의해 주세요.')
  })

  it('결제를 누른 뒤에는 요금제 화면에서 주기를 바꿔도 금액이 그대로다', () => {
    render(
      <MillProvider>
        <PlansScreen />
        <PayScreen />
      </MillProvider>,
    )
    const write = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
    write('카드 번호', '1234567890123456')
    write('유효기간', '1/28')
    write('비밀번호', '12')
    write('사업자등록번호', '1234567890')
    write('영수증 이메일', 'a@b.kr')
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: '168,000원 결제하기' }))
    fireEvent.click(screen.getByRole('button', { name: /매년/ }))
    expect(screen.getByText('막대 12개 · 한 달')).toBeInTheDocument()
  })
})
