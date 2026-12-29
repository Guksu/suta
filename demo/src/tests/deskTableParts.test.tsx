import { act, fireEvent, render, screen } from '@testing-library/react'
import { ignoresHotkey, keepOrder, nextInLine } from '@skills/screen-kit/assets/deskKeys'
import { ActAfter } from '@skills/screen-kit/assets/ScreenKitDeskFrame'
import { CanCell, DayPick, DeskChoice, LoadWeek, Tally, WhenStrip } from '@skills/screen-kit/assets/ScreenKitDeskTable'

/* 표가 판인 업무 화면의 조각 — 비평에서 나온 것: 일어나지 않은 일을 미리 고르지 않는다, 처리하는 동안 줄이 움직이지 않는다,
 * 잠깐 연 것은 계속 연 것과 달리 보인다, 늦은 줄에만 상자를 세운다 */

describe('keepOrder — 처리하는 동안 줄의 차례', () => {
  it('세워 둔 차례를 지키고, 없어진 줄은 빠지고, 새 줄은 끝에 선다', () => {
    const items = [{ id: 'a' }, { id: 'new' }, { id: 'b' }, { id: 'c' }]
    expect(keepOrder({ items, order: ['c', 'gone', 'a', 'b'] }).map((item) => item.id)).toEqual(['c', 'a', 'b', 'new'])
  })
})

describe('nextInLine — 처리한 다음 것', () => {
  const line = ['oldest', 'second', 'third']
  it('중간의 것을 처리해도 줄의 맨 앞으로 간다', () => {
    expect(nextInLine({ line, from: 'third' })).toBe('oldest')
    expect(nextInLine({ line, from: 'oldest' })).toBe('second')
  })

  it('나중에 보기로 한 것은 건너뛰고, 모두 미뤘으면 그 가운데 맨 앞이다', () => {
    expect(nextInLine({ line, from: 'second', later: ['oldest'] })).toBe('third')
    expect(nextInLine({ line, from: 'third', later: ['oldest', 'second'] })).toBe('oldest')
    expect(nextInLine({ line: ['only'], from: 'only' })).toBeNull()
  })
})

describe('DeskChoice — 이미 일어난 일은 비워 둔다', () => {
  const options = [
    { value: 'ordered', label: '주문 받음' },
    { value: 'missed', label: '안 받음' },
  ]
  it('값이 null이면 아무것도 고르지 않은 채 선다', () => {
    const picked = vi.fn()
    render(<DeskChoice label="통화 결과" value={null} options={options} onChange={picked} />)
    expect(screen.getAllByRole('radio').some((item) => (item as HTMLInputElement).checked)).toBe(false)
    fireEvent.click(screen.getByRole('radio', { name: '안 받음' }))
    expect(picked).toHaveBeenCalledWith('missed')
  })

  it('라디오에 초점이 있을 때 화살표는 갈래를 옮긴다 — 판이 다음 줄로 가져가지 않는다', () => {
    expect(ignoresHotkey({ name: 'ArrowDown', tag: 'INPUT', type: 'radio' })).toBe(true)
    expect(ignoresHotkey({ name: 'Enter', tag: 'INPUT', type: 'radio' })).toBe(false)
    expect(ignoresHotkey({ name: 'ArrowDown', tag: 'INPUT', type: 'checkbox' })).toBe(false)
  })
})

describe('CanCell — 할 수 있음은 체크, 잠깐 연 것은 언제까지인지', () => {
  it('할 수 있는 칸에만 체크가 있다', () => {
    const { container, rerender } = render(<CanCell can="yes" label="서민철, 재고, 할 수 있음" />)
    expect(container.querySelector('svg')).not.toBeNull()
    rerender(<CanCell can="no" label="서민철, 환불, 할 수 없음" />)
    expect(container.querySelector('svg')).toBeNull()
  })

  it('잠깐 연 칸은 그 말을 칸에 적고 눌린 것으로 알린다', () => {
    render(<CanCell can="brief" term="한 번" label="서민철, 환불, 한 번 열어 줌" />)
    const cell = screen.getByRole('button', { name: '서민철, 환불, 한 번 열어 줌' })
    expect(cell).toHaveTextContent('한 번')
    expect(cell).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('WhenStrip — 다음 때', () => {
  const strip = (next: string | null, extra: string[] = []) =>
    render(<WhenStrip from="2026-06-15" to="2026-12-14" today="2026-11-30" next={next} label="띠" marks={['2026-05-01', '2026-10-18', '2026-11-01', ...extra].map((date) => ({ date, size: 0.5 }))} />).container

  it('때가 지난 줄에만 점선 상자와 늦은 만큼의 면, 아직이면 눈금 하나', () => {
    const late = strip('2026-11-15')
    expect(late.querySelector('[data-next][data-late]')).not.toBeNull()
    expect((late.querySelector('[data-over]') as HTMLElement).style.getPropertyValue('--kit-span')).toBe(String(168 / 182 - 153 / 182))
    const later = strip('2026-12-10')
    expect(later.querySelector('[data-next]')).not.toHaveAttribute('data-late')
    expect(later.querySelector('[data-over]')).toBeNull()
  })

  it('축보다 앞선 때는 그리지 않고, 오늘 뒤에 받아 둔 것은 마지막 한 번으로 세지 않는다', () => {
    const container = strip(null, ['2026-12-06'])
    const marks = [...container.querySelectorAll<HTMLElement>('.kit-when > i:not([data-gone], [data-now])')]
    expect(marks).toHaveLength(3)
    expect(marks.map((mark) => mark.hasAttribute('data-last'))).toEqual([false, true, false])
    expect(marks[2]).toHaveAttribute('data-ahead')
    expect((container.querySelector('[data-gone]') as HTMLElement).style.getPropertyValue('--kit-span')).toBe(String(168 / 182 - 139 / 182))
  })
})

describe('Tally — 표 머리가 없는 폭의 단계 이름', () => {
  it('이름이 칸 안에 글자로 있다(넓은 폭에서는 CSS가 숨긴다)', () => {
    const { container } = render(<Tally label="망원점 홀 매니저" reachable steps={[{ id: 'new', label: '새 지원', count: 2, sub: '4일째' }]} />)
    expect(container.querySelector('.kit-tally-name')).toHaveTextContent('새 지원')
    expect(screen.getByRole('button', { name: '새 지원 2 4일째' })).toBeInTheDocument()
  })
})

describe('LoadWeek · DayPick — 찬 시간과 옮길 날', () => {
  it('짧은 조각에도 이름을 적고, 그날의 합을 띠에 넘겨 키운 조각만큼 다른 조각이 줄어든다', () => {
    const item = { id: 'a', name: '회의록', minutes: 30, time: '30분', label: '지난주 회의록 올리기, 30분' }
    const { container } = render(<LoadWeek label="이번 주" limit={6} onSelect={() => {}} days={[{ id: 'mon', title: '월 30', sum: '4시간 30분 남음', items: [item, { ...item, id: 'b', name: '메뉴판 인쇄', minutes: 60 }] }]} />)
    expect(container.querySelector('.kit-load-item .kit-sr')).not.toHaveTextContent('회의록')
    expect((container.querySelector('.kit-load-stack') as HTMLElement).style.getPropertyValue('--kit-load-sum')).toBe('1.5')
  })

  it('날마다 버튼 하나 — 지금 날은 눌린 것으로 알리고, 못 들어가는 날도 고를 수 있다', () => {
    const picked = vi.fn()
    render(
      <DayPick
        label="다른 날로 옮기기"
        current="mon"
        onSelect={picked}
        days={[
          { id: 'mon', title: '오늘', room: '1시간', said: '넘침', over: true },
          { id: 'thu', title: '목 3', room: '30분', said: '남음', tight: true },
        ]}
      />,
    )
    expect(screen.getByRole('button', { name: '오늘 1시간 넘침' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: '목 3 30분 남음' }))
    expect(picked).toHaveBeenCalledWith('thu')
  })
})

describe('ActAfter — 처리한 자리의 되돌리기', () => {
  it('결과가 있을 때만 그 뒤에 되돌리기가 서고, 결과가 물러나면 함께 사라진다', () => {
    vi.useFakeTimers()
    try {
      const undo = vi.fn()
      const line = (result: string | null) => <ActAfter result={result} onUndo={undo} undoLabel="되돌리기" />
      const { rerender } = render(line(null))
      expect(screen.queryByRole('button')).toBeNull()
      rerender(line('서민철, 환불 열어 줌'))
      expect(screen.getByRole('status')).toHaveTextContent('서민철, 환불 열어 줌')
      fireEvent.click(screen.getByRole('button', { name: '되돌리기' }))
      expect(undo).toHaveBeenCalledTimes(1)
      act(() => void vi.advanceTimersByTime(5100))
      expect(screen.queryByRole('button')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})
