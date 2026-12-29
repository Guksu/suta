import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentType } from 'react'
import { CustomersScreen } from '../demos/screen-kit/CustomersScreen'
import { JobsScreen } from '../demos/screen-kit/JobsScreen'
import { TasksScreen } from '../demos/screen-kit/TasksScreen'

/* 고객·작업·채용 — 열자마자 첫 처리가 골라져 있고, 하고 나면 다음 것이 골라지며, 되돌리기는 도구 줄에 늘 있다.
 * 표의 기본기(탭·찾기·정렬·여러 줄 고르기·쪽 넘김)도 함께 본다. 직원 계정은 screenKitMembers.test.tsx */

const picked = () => document.querySelector('.kit-pick-name')?.textContent ?? ''
const main = () => document.querySelector('.kit-act-main > .kit-button') as HTMLButtonElement
// 되돌리기는 두 자리다 — 늘 있는 도구 줄의 버튼과, 처리한 직후 결과 문장 뒤의 글자 버튼
const undo = () => document.querySelector('.kit-work-end [aria-keyshortcuts="Control+Z"]') as HTMLButtonElement
const undoHere = () => document.querySelector('.kit-act-after button') as HTMLButtonElement | null
const names = () => [...document.querySelectorAll('.kit-desk-open')].map((item) => item.textContent)

let clock = 0
beforeEach(() => {
  clock = 1000
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  document.addEventListener('click', holdCall)
})
afterEach(() => {
  document.removeEventListener('click', holdCall)
  vi.restoreAllMocks()
})
// "전화하기"는 tel: 링크다 — jsdom은 전화 앱을 열 수 없으니 기본 동작만 막는다
const holdCall = (event: MouseEvent) => (event.target as Element).closest('a[href^="tel:"]') && event.preventDefault()

/* 고객만 두 단계다 — 전화하고, 결과를 고르고, 적는다. 결과는 사람이 고르기 전까지 비어 있다 */
const callAndPick = () => {
  fireEvent.click(main())
  clock += 1000
  fireEvent.click(screen.getByRole('radio', { name: '주문 받음' }))
}
const nothing = () => {}

const SCREENS: { name: string; Screen: ComponentType; first: string; next: string; button: string; ready: () => void }[] = [
  { name: '고객', Screen: CustomersScreen, first: '한정임', next: '윤채원', button: '결과 적기', ready: callAndPick },
  { name: '작업', Screen: TasksScreen, first: '팥칼국수 시식 의견 반영하기', next: '망원점 육수 원가표 정리하기', button: '끝냈어요', ready: nothing },
  { name: '채용', Screen: JobsScreen, first: '문소라', next: '표승우', button: '전화할 사람으로', ready: nothing },
]

describe.each(SCREENS)('$name — 처리 하나', ({ Screen, first, next, button, ready }) => {
  it('처리하면 다음 것이 골라지고, 0.4초 안의 두 번째 누름은 다음 것을 처리하지 않는다', () => {
    render(<Screen />)
    expect(picked()).toContain(first)
    ready()
    expect(main()).toHaveAccessibleName(button)
    fireEvent.click(main())
    expect(picked()).toContain(next)
    clock += 90
    fireEvent.click(main())
    expect(picked()).toContain(next)
    clock += 1000
    ready()
    fireEvent.click(main())
    expect(picked()).not.toContain(next)
  })

  it('결과를 버튼 아래에 말하고, 되돌리면 그것이 다시 골라진다', () => {
    render(<Screen />)
    expect(undo()).toHaveAttribute('aria-disabled', 'true')
    expect(undoHere()).toBeNull()
    ready()
    fireEvent.click(main())
    expect(document.querySelector('.kit-act-after')).toHaveTextContent(first)
    fireEvent.click(undoHere() as HTMLButtonElement)
    expect(picked()).toContain(first)
    expect(undoHere()).toBeNull()
    expect(undo()).toHaveAttribute('aria-disabled', 'true')
  })
})

describe('CustomersScreen — 전화하지 않은 통화는 적히지 않는다', () => {
  const enter = () => {
    clock += 1000
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Enter' })
  }
  const calls = () => [...document.querySelectorAll('.kit-work-note')].map((item) => item.textContent).join(' ')

  it('열자마자 결과 셋은 모두 비어 있고, Enter를 여섯 번 눌러도 기록이 생기지 않는다', () => {
    render(<CustomersScreen />)
    expect(screen.getAllByRole('radio').filter((item) => (item as HTMLInputElement).name && (item as HTMLInputElement).checked && item.closest('.kit-desk-fill'))).toEqual([])
    expect(main()).toHaveAccessibleName('전화하기')
    const before = calls()
    for (let at = 0; at < 6; at += 1) enter()
    expect(picked()).toContain('한정임')
    expect(calls()).toBe(before)
    expect(undo()).toHaveAttribute('aria-disabled', 'true')
    // 결과를 고르지 않은 Enter는 저장하지 않고 고를 자리로 데려간다
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: '주문 받음' }))
    expect(document.querySelector('.kit-act-after')).toHaveTextContent('통화 결과를 먼저 골라 주세요')
  })

  it('받을 날과 인분은 "주문 받음"을 고른 뒤에만 찬다', () => {
    render(<CustomersScreen />)
    const fields = () => [...document.querySelectorAll('.kit-desk-fill-row .kit-desk-select')].map((item) => item.textContent?.replace(/\s+/g, ' '))
    expect(fields()).toEqual(['받을 날', '몇 인분'])
    callAndPick()
    expect(fields()[0]).toContain('12월 6일')
    expect(fields()[1]).toContain('28인분')
  })

  it('적은 통화는 바꾼 것이 없으면 다시 적히지 않는다', () => {
    render(<CustomersScreen />)
    fireEvent.click(screen.getByRole('button', { name: '김서연' }))
    expect(main()).toHaveAccessibleName('다시 적기')
    const before = calls()
    enter()
    expect(calls()).toBe(before)
    expect(picked()).toContain('김서연')
  })

  it('전화하지 않고 적은 메모는 통화로 세지 않는다', () => {
    render(<CustomersScreen />)
    const before = calls()
    const memo = screen.getByPlaceholderText('한 줄 메모')
    fireEvent.change(memo, { target: { value: '오후에 다시 전화 달라고 함' } })
    fireEvent.click(screen.getByRole('button', { name: '남기기' }))
    expect(calls()).toBe(before)
    expect(document.querySelector('.kit-work-side')).toHaveTextContent('오후에 다시 전화 달라고 함')
  })
})

describe('CustomersScreen — 표의 기본기', () => {
  it('한 쪽에 스무 명, 정렬 머리와 좁은 폭의 정렬 고르기는 같은 값을 쓴다', () => {
    render(<CustomersScreen />)
    expect(names()).toHaveLength(20)
    fireEvent.click(screen.getByRole('button', { name: /^1년 금액/ }))
    expect(names()[0]).toBe('박지아')
    const narrow = screen.getByRole('combobox', { name: '정렬' })
    expect(narrow).toHaveValue('amount')
    fireEvent.change(narrow, { target: { value: 'name' } })
    expect(names()[0]).toBe('강도현')
  })

  it('여럿을 고르면 머리 줄이 처리 줄로 바뀌고, 풀면 돌아온다', () => {
    render(<CustomersScreen />)
    const boxes = [...document.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]')]
    fireEvent.click(boxes[0])
    fireEvent.click(boxes[2])
    expect(document.querySelector('thead')).toHaveTextContent('2명 고름')
    fireEvent.click(screen.getByRole('button', { name: '고르기 풀기' }))
    expect(document.querySelector('thead')).not.toHaveTextContent('고름')
  })

  it('찾는 말에 맞는 사람만 남고, 없으면 바꿔 볼 것을 말한다', () => {
    render(<CustomersScreen />)
    const find = document.querySelector('input[type="search"]') as HTMLInputElement
    fireEvent.change(find, { target: { value: '정임네' } })
    expect(names()).toEqual(['한정임'])
    fireEvent.change(find, { target: { value: '없는 이름' } })
    expect(names()).toEqual([])
  })
})

describe('TasksScreen — 날 옮기기와 새 작업', () => {
  it('다른 날로 옮기면 그 일이 골라진 채 남고, 두 날의 시간이 함께 바뀐다', () => {
    render(<TasksScreen />)
    const day = (at: number) => document.querySelectorAll('.kit-load-head')[at].textContent
    const before = [day(0), day(1)]
    fireEvent.click(screen.getByRole('button', { name: /^화 1 2\.5시간 남음/ }))
    expect(picked()).toContain('팥칼국수')
    expect(day(0)).not.toBe(before[0])
    expect(day(1)).not.toBe(before[1])
    fireEvent.click(undo())
    expect([day(0), day(1)]).toEqual(before)
  })

  it('새 작업은 이름 칸에 초점이 가고, 더하면 그 일이 골라진다. Esc는 그만두기', () => {
    render(<TasksScreen />)
    const open = screen.getByRole('button', { name: '새 작업' })
    open.focus()
    fireEvent.click(open)
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Escape' })
    expect(document.activeElement).toBe(open)
    fireEvent.click(open)
    const name = document.activeElement as HTMLInputElement
    fireEvent.change(name, { target: { value: '간장 병 라벨 고르기' } })
    fireEvent.submit(name.form as HTMLFormElement)
    expect(picked()).toContain('간장 병 라벨 고르기')
    expect(screen.getByRole('tab', { name: /^전체/ })).toHaveTextContent('21')
  })
})

describe('JobsScreen — 지점과 단계', () => {
  it('고른 지점을 빼면 공고가 늘고, 바닥 줄의 새 지원 수가 표의 합과 같다', () => {
    render(<JobsScreen />)
    const rows = () => document.querySelectorAll('.kit-desk-row')
    expect(rows()).toHaveLength(10)
    const sum = [...rows()].reduce((total, row) => total + Number(row.querySelector('.kit-tally-name + span')?.textContent ?? 0), 0)
    expect(document.querySelector('.kit-totals')).toHaveTextContent(`새 지원 ${sum} / 전체 16`)
    fireEvent.click(screen.getAllByRole('button', { name: '모두 풀기' })[0])
    // 한 쪽에 열 — 나머지 여섯은 다음 쪽에
    fireEvent.click(document.querySelectorAll('.kit-desk-page')[1])
    expect(rows()).toHaveLength(6)
  })

  it('처리하는 동안 줄은 제자리고, 정렬을 다시 누를 때만 새로 선다', () => {
    render(<JobsScreen />)
    const titles = () => [...document.querySelectorAll('.kit-desk-row-title')].map((item) => item.textContent)
    const before = titles()
    fireEvent.click(main())
    expect(titles()).toEqual(before)
    fireEvent.click(screen.getAllByRole('radio', { name: '오래 기다린 순' })[0])
    expect(titles()).not.toEqual(before)
    expect(titles()[0]).toContain('성수 본점 주방 보조')
  })

  it('"나중에"는 그 사람을 뒤로 미룰 뿐 기록하지 않는다', () => {
    render(<JobsScreen />)
    fireEvent.click(screen.getByRole('button', { name: '나중에' }))
    expect(picked()).toContain('표승우')
    expect(undo()).toHaveAttribute('aria-disabled', 'true')
  })
})
