import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { BookingCard, BookingEmpty, BookingTabs, clockParts, dateParts, daysLeftLabel, type BookingLabels } from '@skills/screen-kit/assets/ScreenKitBooking'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
const read = (file: string) => readFileSync(resolve(assetsDir, file), 'utf8')
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')
/** 그 선택자 하나만 있는 첫 규칙의 본문 */
const ruleOf = ({ css, selector }: { css: string; selector: string }) => {
  const escaped = selector.replace(/[.[\]='"()*+?^$|\\]/g, '\\$&')
  return stripComments(css).match(new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`))?.[1] ?? ''
}

/* ---------------- 날짜 칸·남은 날 문구 — 날짜 글자를 UTC로 풀지 않는다 ---------------- */

describe('dateParts — 날짜 칸의 월·일·요일', () => {
  it('글자에 적힌 날짜 그대로다', () => {
    expect(dateParts('2026-12-26')).toEqual({ month: 12, date: 26, weekday: 6 })
    expect(dateParts('2027-01-02')).toEqual({ month: 1, date: 2, weekday: 6 })
    expect(dateParts('2026-12-24')).toEqual({ month: 12, date: 24, weekday: 4 })
  })

  it('시각이 붙은 값도 날짜 부분만 본다 — 시간대가 하루를 밀지 않는다', () => {
    expect(dateParts('2027-01-02T00:10:00+09:00')).toEqual({ month: 1, date: 2, weekday: 6 })
    expect(dateParts('2026-12-31T23:50:00-08:00')).toEqual({ month: 12, date: 31, weekday: 4 })
  })

  it('윤년 2월 29일', () => {
    expect(dateParts('2028-02-29')).toEqual({ month: 2, date: 29, weekday: 2 })
  })
})

describe('clockParts — 오전·오후 12시간 표기', () => {
  it('오후는 12를 빼고, 분은 두 자리 그대로다', () => {
    expect(clockParts('14:30')).toEqual({ period: 'pm', hour: 2, minute: '30' })
    expect(clockParts('11:00')).toEqual({ period: 'am', hour: 11, minute: '00' })
  })

  it('자정은 오전 12시, 정오는 오후 12시다', () => {
    expect(clockParts('00:05')).toEqual({ period: 'am', hour: 12, minute: '05' })
    expect(clockParts('12:00')).toEqual({ period: 'pm', hour: 12, minute: '00' })
  })
})

describe('daysLeftLabel — 남은 날 문구', () => {
  const today = '2026-12-24'

  it('오늘·내일·모레, 그 뒤는 N일 뒤', () => {
    expect(daysLeftLabel({ date: '2026-12-24', today })).toBe('오늘')
    expect(daysLeftLabel({ date: '2026-12-25', today })).toBe('내일')
    expect(daysLeftLabel({ date: '2026-12-26', today })).toBe('모레')
    expect(daysLeftLabel({ date: '2026-12-27', today })).toBe('3일 뒤')
  })

  it('달과 해를 넘겨 센다', () => {
    expect(daysLeftLabel({ date: '2027-01-02', today })).toBe('9일 뒤')
  })

  it('지난 날은 문구가 없다', () => {
    expect(daysLeftLabel({ date: '2026-12-23', today })).toBeNull()
  })

  it('다른 언어의 문구로 바꾼다', () => {
    const labels = { today: 'Today', tomorrow: 'Tomorrow', dayAfter: 'In 2 days', later: (days: number) => `In ${days} days` }
    expect(daysLeftLabel({ date: '2026-12-26', today, labels })).toBe('In 2 days')
    expect(daysLeftLabel({ date: '2027-01-02', today, labels })).toBe('In 9 days')
  })
})

/* ---------------- 예약 하나 ---------------- */

const BASE = { date: '2026-12-26', time: '14:30', today: '2026-12-24', place: '성수 국수집', content: '손칼국수 면 뽑기 수업, 2명', person: '한소면 강사', price: '90,000원' }

describe('BookingCard — 예약 하나는 폭 가득한 흰 구역 하나', () => {
  it('날짜와 시간이 제목이고, 장소·내용·담당·금액이 이어진다', () => {
    const { container } = render(<BookingCard {...BASE} />)
    const card = screen.getByRole('article', { name: '12월 26일 토요일 오후 2:30 모레' })
    expect(card).toHaveClass('kit-card', 'kit-booking')
    expect(card).toHaveAttribute('data-state', 'upcoming')
    expect(screen.getByRole('heading', { level: 2, name: '12월 26일 토요일 오후 2:30 모레' })).toHaveClass('kit-booking-when')
    expect(container.querySelector('.kit-booking-place')).toHaveTextContent('성수 국수집')
    expect(container.querySelector('.kit-booking-content')).toHaveTextContent('손칼국수 면 뽑기 수업, 2명')
    expect(container.querySelector('.kit-booking-person')).toHaveTextContent('한소면 강사')
    expect(container.querySelector('.kit-booking-price')).toHaveTextContent('90,000원')
  })

  it('날짜 칸은 월과 일이고 장식이다 — 같은 날짜를 두 번 읽지 않는다', () => {
    const { container } = render(<BookingCard {...BASE} />)
    const tile = container.querySelector('.kit-booking-date')
    expect(tile).toHaveAttribute('aria-hidden', 'true')
    expect(tile?.querySelector('.kit-booking-month')).toHaveTextContent('12월')
    expect(tile?.querySelector('.kit-booking-day')).toHaveTextContent('26')
  })

  it('행동은 윤곽선 버튼이고, tone을 준 하나만 강조 글자색이다. 어느 예약의 버튼인지 설명으로 잇는다', () => {
    const onChange = vi.fn()
    render(<BookingCard {...BASE} actions={[{ label: '시간 변경', tone: 'accent', onClick: onChange }, { label: '예약 취소', href: '#/cancel' }]} />)
    const change = screen.getByRole('button', { name: '시간 변경' })
    expect(change).toHaveClass('kit-button', 'kit-button-outline', 'kit-button-small')
    expect(change).toHaveAttribute('data-tone', 'accent')
    expect(change).toHaveAccessibleDescription('12월 26일 토요일 오후 2:30 모레')
    fireEvent.click(change)
    expect(onChange).toHaveBeenCalledTimes(1)
    const cancel = screen.getByRole('link', { name: '예약 취소' })
    expect(cancel).not.toHaveAttribute('data-tone')
  })

  it('지난 예약은 남은 날 문구가 없고 data-state가 past다(날짜 칸이 회색)', () => {
    const { container } = render(<BookingCard {...BASE} date="2026-12-12" />)
    expect(screen.getByRole('article', { name: '12월 12일 토요일 오후 2:30' })).toHaveAttribute('data-state', 'past')
    expect(container.querySelector('.kit-booking-left')).toBeNull()
  })

  it('취소된 예약은 "취소됨" 칩 하나와 환불 한 줄이고, 금액 줄 자리를 환불 문장이 대신한다', () => {
    const { container } = render(<BookingCard {...BASE} state="canceled" price={undefined} note="가게 사정으로 취소돼 90,000원을 환불했어요" />)
    expect(screen.getByRole('article', { name: '12월 26일 토요일 오후 2:30 취소됨' })).toHaveAttribute('data-state', 'canceled')
    expect(container.querySelectorAll('.kit-state[data-tone="danger"]')).toHaveLength(1)
    expect(container.querySelector('.kit-booking-left')).toBeNull()
    expect(container.querySelector('.kit-booking-price')).toBeNull()
    expect(container.querySelector('.kit-booking-note')).toHaveTextContent('가게 사정으로 취소돼 90,000원을 환불했어요')
  })

  it('담당·금액·행동이 없으면 그 줄을 두지 않는다', () => {
    const { container } = render(<BookingCard date="2026-12-26" time="14:30" today="2026-12-24" place="성수 국수집" />)
    expect(container.querySelector('.kit-booking-meta')).toBeNull()
    expect(container.querySelector('.kit-booking-content')).toBeNull()
    expect(container.querySelector('.kit-actions')).toBeNull()
  })

  it('다른 언어의 문구로 바꾼다', () => {
    const labels: BookingLabels = {
      month: () => 'Dec',
      day: ({ date }) => `Dec ${date}, `,
      when: ({ hour, minute, period }) => `Saturday ${hour}:${minute} ${period.toUpperCase()}`,
      left: { today: 'Today', tomorrow: 'Tomorrow', dayAfter: 'In 2 days', later: (days) => `In ${days} days` },
      canceled: 'Canceled',
    }
    render(<BookingCard {...BASE} labels={labels} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Dec 26, Saturday 2:30 PM In 2 days' })).toBeInTheDocument()
  })
})

/* ---------------- 탭 — 다가오는·지난 ---------------- */

const TABS = [
  { value: 'next', label: '다가오는 예약 2' },
  { value: 'past', label: '지난 예약 4' },
]

const Tabs = () => {
  const [value, setValue] = useState('next')
  return (
    <BookingTabs label="예약" tabs={TABS} value={value} onChange={setValue}>
      <p>{value === 'next' ? '다가오는 것' : '지난 것'}</p>
    </BookingTabs>
  )
}

describe('BookingTabs — 폭 똑같은 탭 두 칸과 그 목록', () => {
  it('탭 줄은 data-fill이고, 고른 탭이 목록의 이름이다', () => {
    render(<Tabs />)
    const list = screen.getByRole('tablist', { name: '예약' })
    expect(list).toHaveClass('kit-tabs')
    expect(list).toHaveAttribute('data-fill')
    expect(within(list).getByRole('tab', { name: '다가오는 예약 2' })).toHaveAttribute('aria-selected', 'true')
    const panel = screen.getByRole('tabpanel', { name: '다가오는 예약 2' })
    expect(panel).toHaveClass('kit-bookings')
    expect(within(list).getByRole('tab', { name: '다가오는 예약 2' })).toHaveAttribute('aria-controls', panel.id)
  })

  it('누르면 목록이 바뀐다', () => {
    render(<Tabs />)
    fireEvent.click(screen.getByRole('tab', { name: '지난 예약 4' }))
    expect(screen.getByRole('tabpanel', { name: '지난 예약 4' })).toHaveTextContent('지난 것')
  })

  it('Tab 키로는 고른 탭 하나에만 서고, 좌우 화살표·Home·End로 옮기면 바로 고른다(끝에서 돌아온다)', () => {
    render(<Tabs />)
    const [next, past] = screen.getAllByRole('tab')
    expect(next).toHaveAttribute('tabindex', '0')
    expect(past).toHaveAttribute('tabindex', '-1')
    next.focus()
    fireEvent.keyDown(next, { key: 'ArrowRight' })
    expect(past).toHaveFocus()
    expect(past).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(past, { key: 'ArrowRight' })
    expect(next).toHaveFocus()
    fireEvent.keyDown(next, { key: 'End' })
    expect(past).toHaveFocus()
    fireEvent.keyDown(past, { key: 'Home' })
    expect(next).toHaveAttribute('aria-selected', 'true')
  })

  it('Alt·Ctrl·Cmd와 함께 누른 화살표는 받지 않는다 — Alt+왼쪽은 브라우저의 뒤로 가기다', () => {
    render(<Tabs />)
    const [next] = screen.getAllByRole('tab')
    next.focus()
    for (const modifier of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }]) {
      // fireEvent는 기본 동작을 막았으면 false를 돌려준다
      expect(fireEvent.keyDown(next, { key: 'ArrowLeft', ...modifier })).toBe(true)
      expect(next).toHaveAttribute('aria-selected', 'true')
    }
  })
})

describe('BookingEmpty — 예약 없음', () => {
  it('제목 한 줄, 설명 한 줄, 버튼은 0~1개다', () => {
    const { container } = render(<BookingEmpty title="다가오는 예약이 없어요" sub="예약하면 날짜와 시간이 여기에 보여요" action={<a href="#/book">예약하기</a>} />)
    expect(container.querySelector('.kit-bookings-empty')).not.toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: '다가오는 예약이 없어요' })).toHaveClass('kit-bookings-empty-title')
    expect(screen.getByRole('link', { name: '예약하기' })).toBeInTheDocument()
  })
})

/* ---------------- CSS — 승인된 초안(2026-12-24)의 값 ---------------- */

describe('screen-kit-booking.css — 승인된 초안의 값', () => {
  const css = read('screen-kit-booking.css')

  it('날짜 칸은 56×64, 모서리 12, 옅은 강조 바탕 + 강조 글자색이고, 지난·취소된 예약은 회색이다', () => {
    const tile = ruleOf({ css, selector: '.kit-booking-date' })
    expect(tile).toMatch(/block-size:\s*var\(--kit-booking-date-height, 64px\)/)
    expect(tile).toMatch(/border-radius:\s*var\(--radius-card, 12px\)/)
    expect(tile).toMatch(/--color-accent-soft/)
    expect(tile).toMatch(/--color-accent-text/)
    expect(stripComments(css)).toMatch(/\.kit-booking\[data-state='past'\] \.kit-booking-date,\s*\.kit-booking\[data-state='canceled'\] \.kit-booking-date \{[^}]*--color-surface-subtle[^}]*--color-text-secondary/)
  })

  it('앞줄은 17/600, 장소·내용·담당은 굵기를 올리지 않고, 금액은 15/500이다', () => {
    expect(ruleOf({ css, selector: '.kit-booking-when' })).toMatch(/font-size:\s*var\(--text-price, 17px\);\s*font-weight:\s*var\(--weight-semibold, 600\)/)
    expect(ruleOf({ css, selector: '.kit-booking-place' })).not.toMatch(/font-weight/)
    expect(ruleOf({ css, selector: '.kit-booking-price' })).toMatch(/font-size:\s*var\(--text-name, 15px\);[\s\S]*font-weight:\s*var\(--weight-medium, 500\)/)
  })

  it('굵기는 400·500·600만, 빨강과 카드 상자를 새로 그리지 않는다', () => {
    const plain = stripComments(css)
    expect(plain).not.toMatch(/--weight-(?:bold|extrabold)|\b[78]00\b/)
    expect(plain).not.toMatch(/--color-danger|box-shadow/)
  })

  it('파일 머리 주석에 화면 하나를 통째로 조립하는 마크업이 있다 — 한 파일 HTML을 만들 때 이 주석만 보고 옮긴다', () => {
    const head = css.slice(0, css.indexOf('*/'))
    for (const part of ['kit-canvas', 'kit-topbar', 'kit-topbar-title', 'kit-tabs', 'data-fill', 'kit-bookings', 'kit-booking-date', 'kit-booking-when', 'kit-actions', 'data-tone="accent"']) {
      expect(head, part).toContain(part)
    }
  })
})

/* ---------------- 예약 폼 — 굵기는 새 단계(400·500·600)로 ---------------- */

describe('screen-kit-form.css — 새 값(2026-12-24)', () => {
  const css = read('screen-kit-form.css')
  const weight = (selector: string) => ruleOf({ css, selector }).match(/font-weight:\s*var\([^,]+,\s*(\d+)\)/)?.[1] ?? '400'

  it('700·800을 쓰지 않는다', () => {
    expect(stripComments(css)).not.toMatch(/--weight-(?:bold|extrabold)/)
  })

  it('구역 제목은 18/600, 라벨은 14/500, 값은 16/400이다', () => {
    expect(ruleOf({ css, selector: '.kit-section-title' })).toMatch(/font-size:\s*var\(--text-section, 18px\);\s*font-weight:\s*var\(--weight-semibold, 600\)/)
    expect(ruleOf({ css, selector: '.kit-field-label' })).toMatch(/font-size:\s*var\(--text-small, 14px\);\s*font-weight:\s*var\(--weight-medium, 500\)/)
    expect(ruleOf({ css, selector: '.kit-field-input' })).toMatch(/font-size:\s*var\(--text-body, 16px\)/)
    expect(weight('.kit-field-input')).toBe('400')
  })

  it('고르지 않은 날짜·시간·사진 카드는 굵지 않고, 고른 것만 600이다 — 모두 굵으면 고른 것이 보이지 않는다', () => {
    expect(weight('.kit-day-date')).toBe('400')
    expect(weight('.kit-slot')).toBe('400')
    expect(weight('.kit-choice-name')).toBe('500')
    const plain = stripComments(css)
    expect(plain).toMatch(/\.kit-day\[aria-pressed='true'\] \.kit-day-date,\s*\.kit-day\[aria-checked='true'\] \.kit-day-date \{[^}]*--weight-semibold/)
    expect(plain).toMatch(/\.kit-slot\[aria-pressed='true'\],\s*\.kit-slot\[aria-checked='true'\] \{[^}]*--weight-semibold/)
    expect(plain).toMatch(/\.kit-choice-input:checked ~ \.kit-choice-name \{[^}]*--weight-semibold/)
  })

  it('요약 패널 — 답(날짜·시간)과 합계는 20/600, 자릿수 맞춤은 오른쪽 정렬 금액(내역·합계)에만 쓴다', () => {
    expect(ruleOf({ css, selector: '.kit-summary-answer' })).toMatch(/font-size:\s*var\(--text-heading, 20px\);\s*font-weight:\s*var\(--weight-semibold, 600\)/)
    const plain = stripComments(css)
    expect(plain).toMatch(/\.kit-summary-total output,\s*\.kit-summary-total b \{[^}]*--text-heading, 20px[^}]*tabular-nums/)
    for (const selector of ['.kit-summary-answer', '.kit-day-date', '.kit-slot', '.kit-choice-meta']) expect(ruleOf({ css, selector }), selector).not.toMatch(/tabular-nums/)
  })

  it('여러 줄 칸은 라벨과 첫 줄이 나란하다 — 가운데 맞춤이면 넓은 화면에서 라벨이 글자와 어긋난다', () => {
    const plain = stripComments(css)
    expect(plain).toMatch(/\.kit-field:has\(textarea\) \{[^}]*align-items:\s*start/)
    expect(ruleOf({ css, selector: 'textarea.kit-field-input' })).toMatch(/padding-block:/)
  })

  it('데스크톱 입력칸의 테두리는 그대로 있다', () => {
    expect(ruleOf({ css, selector: '.kit-fields' })).toMatch(/border:\s*1px solid/)
  })

  it('회색 바탕(.kit-canvas) 화면에서는 구역이 폭 가득한 흰 구역이 되고 8 띠로 갈린다 — 선을 또 긋지 않는다', () => {
    const plain = stripComments(css)
    expect(plain).toMatch(/\.kit-canvas \.kit-section \{[^}]*margin:\s*0 0 var\(--kit-card-gap, var\(--band, 8px\)\)[^}]*border:\s*0[^}]*background:\s*var\(--color-surface, #fff\)/)
  })

  it('파일 머리 주석에 하위 화면의 예약 폼 하나를 통째로 조립하는 마크업이 있다(상단 바 + 하단 바)', () => {
    const head = css.slice(0, css.indexOf('*/'))
    for (const part of ['kit-canvas', 'kit-topbar', 'kit-topbar-title', 'kit-section', 'kit-days', 'kit-slots', 'kit-fields', 'kit-field-label', 'kit-actionbar']) {
      expect(head, part).toContain(part)
    }
  })
})
