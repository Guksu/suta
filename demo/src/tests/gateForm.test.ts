import { describe, expect, it } from 'vitest'
import { agreeState, cardDigits, checkFields, expiryState, formatCard, formatExpiry, nextPayDate, payTotals, retype, toggleAll } from '@skills/screen-kit/assets/gateForm'

describe('checkFields — 빈칸으로 누른 주 버튼', () => {
  const rules = {
    email: (value: string) => (value.includes('@') ? null : '이메일을 적어 주세요'),
    password: (value: string) => (value.length >= 8 ? null : '여덟 자 이상 적어 주세요'),
  }

  it('어긋난 칸마다 오류를 주고, 초점을 옮길 첫 칸은 규칙을 적은 차례를 따른다', () => {
    expect(checkFields({ values: { password: '', email: '' }, rules })).toEqual({
      errors: { email: '이메일을 적어 주세요', password: '여덟 자 이상 적어 주세요' },
      first: 'email',
    })
  })

  it('맞은 칸은 오류에서 빠지고, 다 맞으면 first가 null이다', () => {
    expect(checkFields({ values: { email: 'a@b.kr', password: '1' }, rules }).first).toBe('password')
    expect(checkFields({ values: { email: 'a@b.kr', password: '12345678' }, rules })).toEqual({ errors: {}, first: null })
  })
})

describe('약관 모두 동의', () => {
  const items = [
    { value: 'terms', required: true },
    { value: 'privacy', required: true },
    { value: 'news', required: false },
  ]

  it('다 켜야 모두 동의가 켜지고, 일부면 섞임이다. 빠진 첫 필수 항목은 따로 알려 준다', () => {
    expect(agreeState({ items, values: [] })).toEqual({ all: 'off', missing: 'terms' })
    expect(agreeState({ items, values: ['terms'] })).toEqual({ all: 'mixed', missing: 'privacy' })
    expect(agreeState({ items, values: ['terms', 'privacy'] })).toEqual({ all: 'mixed', missing: null })
    expect(agreeState({ items, values: ['news', 'terms', 'privacy'] })).toEqual({ all: 'on', missing: null })
  })

  it('섞여 있을 때 누르면 모두 켜고, 다 켜졌을 때 누르면 모두 끈다', () => {
    expect(toggleAll({ items, values: ['terms'] })).toEqual(['terms', 'privacy', 'news'])
    expect(toggleAll({ items, values: ['terms', 'privacy', 'news'] })).toEqual([])
  })
})

describe('카드 칸', () => {
  it('붙여 넣은 번호에서 숫자만 남겨 네 자리씩 띄운다', () => {
    expect(formatCard('1234-5678 9012abc3456')).toBe('1234 5678 9012 3456')
    expect(formatCard('12345')).toBe('1234 5')
    expect(cardDigits('1234 5678 9012 3456 7890 99')).toHaveLength(19)
  })

  it('유효기간은 두 자리 뒤에 빗금을 넣고, 2~9로 시작하면 앞에 0을 채운다', () => {
    expect(formatExpiry('1')).toBe('1')
    expect(formatExpiry('5')).toBe('05')
    expect(formatExpiry('1228')).toBe('12 / 28')
    expect(formatExpiry('12 / 2028')).toBe('12 / 28')
  })

  it('한 자리 달과 네 자리 해를 적어도 맞게 읽는다', () => {
    expect(formatExpiry('1/28')).toBe('01 / 28')
    expect(formatExpiry('12 / 202')).toBe('12 / 202')
    expect(formatExpiry('12 / 2028')).toBe('12 / 28')
    expect(formatExpiry('012 / 28')).toBe('12 / 28')
    expect(expiryState({ value: '12 / 202', now: new Date(2026, 11, 30) })).toBe('incomplete')
  })

  it('가운데를 고쳐도 커서가 제자리다', () => {
    const previous = '1234 5678 1234 5678'
    // 12번째 뒤에서 지우면 그 자리에 남는다
    const cut = retype({ value: '1234 5678 134 5678', caret: 11, previous, format: formatCard })
    expect(cut).toEqual({ value: '1234 5678 1345 678', caret: 11 })
    const typed = retype({ value: '1234 5678 19345 678', caret: 12, previous: cut.value, format: formatCard })
    expect(typed).toEqual({ value: '1234 5678 1934 5678', caret: 12 })
  })

  it('띄어쓰기만 지워지면 곁의 숫자를 지운다', () => {
    const previous = '1234 5678'
    expect(retype({ value: '12345678', caret: 4, previous, format: formatCard })).toEqual({ value: '1235 678', caret: 3 })
    expect(retype({ value: '12345678', caret: 4, previous, forward: true, format: formatCard })).toEqual({ value: '1234 678', caret: 4 })
  })

  it('끝에서 이어 적으면 커서도 끝이다', () => {
    expect(retype({ value: '12345', caret: 5, previous: '1234', format: formatCard })).toEqual({ value: '1234 5', caret: 6 })
    expect(retype({ value: '5', caret: 1, previous: '', format: formatExpiry })).toEqual({ value: '05', caret: 2 })
  })

  it('빗금 뒤에서 지우면 빗금에 막히지 않는다', () => {
    expect(formatExpiry('12 / ')).toBe('12')
  })

  it('이번 달까지는 쓸 수 있고, 지난달과 없는 달은 아니다', () => {
    const now = new Date(2026, 11, 30)
    expect(expiryState({ value: '12 / 26', now })).toBe('ok')
    expect(expiryState({ value: '11 / 26', now })).toBe('past')
    expect(expiryState({ value: '13 / 28', now })).toBe('incomplete')
    expect(expiryState({ value: '12 / 2', now })).toBe('incomplete')
  })
})

describe('payTotals — 버튼·요약·내역의 금액이 한 셈에서 나온다', () => {
  it('매달은 한 달 값, 할인 없음', () => {
    expect(payTotals({ monthly: 168000, annual: 151200, billing: 'monthly' })).toEqual({ months: 1, base: 168000, discount: 0, total: 168000 })
  })

  it('매년은 열두 달 값에서 할인을 뺀 것이고, 내역의 합이 결제 금액과 같다', () => {
    const pay = payTotals({ monthly: 168000, annual: 151200, billing: 'annual' })
    expect(pay).toEqual({ months: 12, base: 2016000, discount: 201600, total: 1814400 })
    expect(pay.base - pay.discount).toBe(pay.total)
  })

  it('연간 값이 없거나 더 비싸면 할인을 음수로 적지 않는다', () => {
    expect(payTotals({ monthly: 1000, billing: 'annual' })).toEqual({ months: 12, base: 12000, discount: 0, total: 12000 })
    expect(payTotals({ monthly: 1000, annual: 1200, billing: 'annual' }).discount).toBe(0)
  })
})

describe('nextPayDate — 다음 결제일', () => {
  it('없는 날은 그 달의 마지막 날이다', () => {
    expect(nextPayDate({ from: new Date(2026, 11, 30), months: 1 })).toEqual(new Date(2027, 0, 30))
    expect(nextPayDate({ from: new Date(2027, 0, 31), months: 1 })).toEqual(new Date(2027, 1, 28))
    expect(nextPayDate({ from: new Date(2028, 1, 29), months: 12 })).toEqual(new Date(2029, 1, 28))
  })
})
