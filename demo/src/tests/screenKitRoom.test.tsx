import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useRef, useState } from 'react'
import {
  RoomAlbum,
  RoomBar,
  RoomDays,
  RoomDone,
  RoomOthers,
  RoomPanel,
  RoomPeople,
  RoomPhotos,
  RoomSlots,
  RoomTabs,
  RoomVisit,
  slotRuns,
  usePassed,
} from '@skills/screen-kit/assets/ScreenKitRoom'
import type { SlotRange } from '@skills/screen-kit/assets/slotRange'

const css = readFileSync(resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets/screen-kit-room.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

/* ---------------- 시간 칸 ---------------- */

describe('slotRuns — 고른 구간을 줄마다 한 덩어리로', () => {
  it('한 줄 안이면 덩어리 하나', () => {
    // 18·19시 = 7·8번째 칸(0부터), 세 칸씩 놓으면 셋째 줄의 둘째 칸부터 두 칸
    expect(slotRuns({ range: { start: 7, end: 8 }, columns: 3 })).toEqual([{ start: 7, end: 8, row: 3, column: 2, span: 2 }])
  })

  it('줄이 바뀌면 줄마다 나눈다', () => {
    expect(slotRuns({ range: { start: 2, end: 6 }, columns: 3 })).toEqual([
      { start: 2, end: 2, row: 1, column: 3, span: 1 },
      { start: 3, end: 5, row: 2, column: 1, span: 3 },
      { start: 6, end: 6, row: 3, column: 1, span: 1 },
    ])
  })

  it('고른 것이 없으면 없다', () => {
    expect(slotRuns({ range: null, columns: 3 })).toEqual([])
  })
})

const HOURS = ['11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00']

const Slots = ({ start = null, maxLength }: { start?: SlotRange; maxLength?: number }) => {
  const [range, setRange] = useState<SlotRange>(start)
  return <RoomSlots label="시간" slots={HOURS} range={range} onChange={setRange} blocked={new Set([1, 2])} maxLength={maxLength} stepMinutes={60} />
}

const slot = (time: string) => screen.getByRole('button', { name: new RegExp(`^${time}`) })
const pressed = () =>
  within(screen.getByRole('group', { name: '시간' }))
    .getAllByRole('button', { pressed: true })
    .map((button) => button.textContent)

describe('RoomSlots — 이어서 누르면 한 덩어리', () => {
  it('두 칸을 차례로 누르면 사이가 이어지고, 덩어리에 시작과 끝·길이를 적는다', () => {
    const { container } = render(<Slots />)
    fireEvent.click(slot('18:00'))
    expect(container.querySelector('.kit-room-run')).toHaveTextContent('18:00')
    fireEvent.click(slot('19:00'))
    expect(pressed()).toEqual(['18:00', '19:00'])
    const runs = container.querySelectorAll('.kit-room-run')
    expect(runs).toHaveLength(1)
    expect(runs[0]).toHaveTextContent('18:00–20:00, 2시간')
    expect(screen.getByRole('status')).toHaveTextContent('18:00–20:00, 2시간')
  })

  it('줄이 바뀌면 앞 덩어리에 시작, 뒤 덩어리에 끝을 적는다', () => {
    const { container } = render(<Slots start={{ start: 5, end: 7 }} />)
    const texts = [...container.querySelectorAll('.kit-room-run')].map((run) => run.textContent)
    expect(texts).toEqual(['16:00부터', '19:00까지, 3시간'])
  })

  it('이은 뒤에도 누른 칸이 그대로 남아 초점을 잃지 않는다', () => {
    render(<Slots />)
    fireEvent.click(slot('18:00'))
    slot('19:00').focus()
    fireEvent.click(slot('19:00'))
    expect(slot('19:00')).toHaveFocus()
  })

  it('찬 칸은 눌리지 않고, 까닭을 읽는다', () => {
    render(<Slots />)
    expect(slot('12:00')).toBeDisabled()
    expect(slot('12:00')).toHaveAccessibleName('12:00 예약됨')
  })

  it('고를 수 있는 길이를 넘으면 누른 칸에서 새로 시작한다', () => {
    render(<Slots maxLength={4} />)
    fireEvent.click(slot('14:00'))
    fireEvent.click(slot('19:00'))
    expect(pressed()).toEqual(['19:00'])
  })
})

/* ---------------- 날짜 — 달력과 폰 날짜 띠 ---------------- */

const Days = ({ start = '2027-01-09' as string | null, onPick }: { start?: string | null; onPick?: (date: string) => void }) => {
  const [value, setValue] = useState<string | null>(start)
  return (
    <RoomDays
      value={value}
      onChange={(date) => {
        setValue(date)
        onPick?.(date)
      }}
      min="2026-12-26"
      max="2027-02-28"
      isClosed={({ weekday, date }) => weekday === 0 || date === '2027-01-01'}
      isFull={({ date }) => date === '2027-01-16'}
    />
  )
}

const grid = () => screen.getByRole('grid')
const day = (name: string) => within(grid()).getByRole('button', { name })

describe('RoomDays — 한 달 달력', () => {
  it('날마다 달·날·요일을 읽고, 못 고르는 까닭도 읽는다', () => {
    render(<Days />)
    expect(grid()).toHaveAccessibleName('2027년 1월')
    expect(day('1월 9 일 토요일')).toHaveAttribute('aria-pressed', 'true')
    expect(day('1월 16 일 토요일, 예약이 찼어요')).toHaveAttribute('aria-disabled', 'true')
    expect(day('1월 10 일 일요일, 쉬는 날')).toHaveAttribute('aria-disabled', 'true')
    expect(within(grid()).getAllByRole('columnheader')).toHaveLength(7)
  })

  it('고를 수 없는 날은 눌러도 바뀌지 않는다', () => {
    const onPick = vi.fn()
    render(<Days onPick={onPick} />)
    fireEvent.click(day('1월 16 일 토요일, 예약이 찼어요'))
    fireEvent.click(day('1월 10 일 일요일, 쉬는 날'))
    expect(onPick).not.toHaveBeenCalled()
    fireEvent.click(day('1월 11 일 월요일'))
    expect(onPick).toHaveBeenCalledExactlyOnceWith('2027-01-11')
  })

  it('Tab은 한 날에만 서고, 방향키로 옮긴다', () => {
    render(<Days />)
    const stops = within(grid()).getAllByRole('button').filter((button) => button.tabIndex === 0)
    expect(stops).toEqual([day('1월 9 일 토요일')])
    stops[0].focus()
    fireEvent.keyDown(stops[0], { key: 'ArrowRight' })
    expect(day('1월 10 일 일요일, 쉬는 날')).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'End' })
    expect(day('1월 16 일 토요일, 예약이 찼어요')).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
    expect(day('1월 9 일 토요일')).toHaveFocus()
  })

  it('달을 넘어가면 달력이 따라 넘어가고 초점이 그 날에 선다', () => {
    render(<Days />)
    day('1월 9 일 토요일').focus()
    fireEvent.keyDown(document.activeElement!, { key: 'PageDown' })
    expect(grid()).toHaveAccessibleName('2027년 2월')
    expect(day('2월 9 일 화요일')).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'PageDown' })
    expect(day('2월 28 일 일요일, 쉬는 날')).toHaveFocus()
  })

  it('예약을 받는 첫날·마지막 날에서 방향키를 더 눌러도, 다음에 누른 칸에서 초점을 뺏지 않는다', () => {
    const Both = () => {
      const [range, setRange] = useState<SlotRange>(null)
      const [value, setValue] = useState('2026-12-26')
      return (
        <>
          <RoomDays value={value} onChange={setValue} min="2026-12-26" max="2027-01-09" />
          <RoomSlots label="시간" slots={HOURS} range={range} onChange={setRange} />
        </>
      )
    }
    render(<Both />)
    day('12월 26 일 토요일').focus()
    // 옮길 날이 없으면 다시 그리지 않는다 — 옮기라는 표시만 남으면 다음 렌더가 초점을 달력으로 데려간다
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' })
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' })
    slot('14:00').focus()
    fireEvent.click(slot('14:00'))
    expect(slot('14:00')).toHaveFocus()

    day('12월 26 일 토요일').focus()
    fireEvent.keyDown(document.activeElement!, { key: 'PageDown' })
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
    expect(day('1월 9 일 토요일')).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' })
    slot('15:00').focus()
    fireEvent.click(slot('15:00'))
    expect(slot('15:00')).toHaveFocus()
  })

  it('달 넘기기 버튼은 예약을 받는 달에서 멈추되, 초점은 잃지 않는다', () => {
    render(<Days />)
    const next = screen.getByRole('button', { name: '다음 달' })
    next.focus()
    fireEvent.click(next)
    expect(grid()).toHaveAccessibleName('2027년 2월')
    expect(next).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(next)
    expect(grid()).toHaveAccessibleName('2027년 2월')
    expect(next).toHaveFocus()
  })

  it('고른 날이 없으면 예약을 받는 첫 달을 보인다', () => {
    render(<Days start={null} />)
    expect(grid()).toHaveAccessibleName('2026년 12월')
    expect(screen.getByRole('button', { name: '이전 달' })).toHaveAttribute('aria-disabled', 'true')
  })
})

describe('RoomDays — 폰 날짜 띠', () => {
  const strip = () => screen.getByRole('group', { name: '날짜' })

  it('지난 날은 빼고, 쉬는 날·찬 날은 잠근다', () => {
    render(<Days start={null} />)
    const names = within(strip()).getAllByRole('button').map((button) => button.textContent)
    expect(names[0]).toContain('26')
    expect(within(strip()).getByRole('button', { name: /27/ })).toBeDisabled()
  })

  it('달의 끝에서 다음 달로 이어 가고, 초점은 다음 달의 첫 날에 선다', () => {
    render(<Days start={null} />)
    fireEvent.click(within(strip()).getByRole('button', { name: '1월 보기' }))
    expect(grid()).toHaveAccessibleName('2027년 1월')
    expect(within(strip()).getByRole('button', { name: '토 2' })).toHaveFocus()
  })

  it('달력을 펼쳐 날을 고르면 접히고, 초점은 띠의 그 날로 간다', () => {
    const { container } = render(<Days />)
    const toggle = screen.getByRole('button', { name: '달력' })
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(day('1월 12 일 화요일'))
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(container.querySelector('.kit-room-strip [aria-pressed="true"]')).toHaveFocus()
  })
})

/* ---------------- 방·인원·패널 ---------------- */

describe('RoomTabs — 하나 고르기', () => {
  it('기본 라디오라 이름과 인원을 읽고 하나만 고른다', () => {
    const onChange = vi.fn()
    render(
      <RoomTabs
        label="방"
        name="room"
        value="window"
        onChange={onChange}
        rooms={[
          { value: 'window', name: '창가방', meta: '4인' },
          { value: 'inner', name: '안쪽방', meta: '8인' },
        ]}
      />,
    )
    expect(screen.getByRole('radio', { name: '창가방 4인' })).toBeChecked()
    fireEvent.click(screen.getByRole('radio', { name: '안쪽방 8인' }))
    expect(onChange).toHaveBeenCalledWith('inner')
  })
})

describe('RoomPeople — 인원', () => {
  const People = () => {
    const [value, setValue] = useState(3)
    return <RoomPeople label="인원" value={value} onChange={setValue} max={4} />
  }

  it('끝에 닿으면 잠기되 초점은 남고, 값은 넘지 않는다', () => {
    render(<People />)
    const more = screen.getByRole('button', { name: '한 명 늘리기' })
    more.focus()
    fireEvent.click(more)
    expect(screen.getByRole('status')).toHaveTextContent('4명')
    expect(more).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(more)
    expect(screen.getByRole('status')).toHaveTextContent('4명')
    expect(more).toHaveFocus()
  })
})

describe('RoomPanel — 예약 내용', () => {
  it('아직 고르지 않은 값은 할 일을 적고, 합계 줄을 두지 않는다', () => {
    const { container } = render(
      <RoomPanel label="예약 내용" name="창가방" rate="1시간 10,000원" fields={[{ label: '시간', value: null, placeholder: '아직 고르지 않았어요', href: '#when', wide: true }]} action={<button disabled>시간을 골라 주세요</button>} />,
    )
    const panel = screen.getByRole('complementary', { name: '예약 내용' })
    expect(within(panel).getByRole('link', { name: '시간 아직 고르지 않았어요' })).toHaveAttribute('href', '#when')
    expect(container.querySelector('.kit-room-total')).toBeNull()
  })

  it('합계는 셈과 함께 적는다', () => {
    render(<RoomPanel label="예약 내용" name="창가방" fields={[]} total={{ label: '합계', calc: '10,000원 × 2시간', value: '20,000원' }} action={null} />)
    expect(screen.getByText('20,000원').closest('p')).toHaveTextContent('합계 10,000원 × 2시간 20,000원')
  })
})

/* ---------------- 사진·다른 방·예약 완료 ---------------- */

const PHOTOS = ['a', 'b', 'c', 'd', 'e'].map((name) => ({ src: `${name}.webp`, alt: `${name} 사진` }))

describe('RoomPhotos · RoomAlbum', () => {
  it('사진 수를 적은 버튼이 사진 창을 연다', () => {
    const onOpenAll = vi.fn()
    render(<RoomPhotos label="창가방 사진" photos={PHOTOS} onOpenAll={onOpenAll} />)
    fireEvent.click(screen.getByRole('button', { name: '사진 5장 모두 보기' }))
    expect(onOpenAll).toHaveBeenCalledOnce()
    expect(screen.getAllByRole('img')).toHaveLength(5)
  })

  it('사진 창은 이름과 닫기 버튼을 갖는다', () => {
    const onClose = vi.fn()
    render(<RoomAlbum titleId="album" title="창가방 사진" photos={PHOTOS} onClose={onClose} />)
    expect(screen.getByRole('heading', { name: '창가방 사진' })).toHaveAttribute('id', 'album')
    fireEvent.click(screen.getByRole('button', { name: '닫기' }))
    expect(onClose).toHaveBeenCalledOnce()
  })
})

describe('RoomOthers · RoomDone', () => {
  it('방 카드는 이름 링크 하나이고, 값과 설명이 이어 읽힌다', () => {
    render(<RoomOthers title="더 여럿이 오신다면" rooms={[{ name: '다락방', meta: '12인', price: '1시간 30,000원', note: '위층 방이에요.', href: '#attic', photo: { src: 'attic.webp', alt: '' } }]} />)
    expect(screen.getByRole('link')).toHaveAccessibleName('다락방 12인 1시간 30,000원 위층 방이에요.')
  })

  it('예약 완료는 날짜가 h1이고, 사실은 이름과 값의 짝이다', () => {
    render(<RoomDone status="예약했어요" title="1월 9일 토요일" facts={[{ label: '예약번호', value: '0109-1842' }]} photo={{ src: 'c.webp', alt: '예약한 방' }} />)
    expect(screen.getByRole('heading', { level: 1, name: '1월 9일 토요일' })).toBeInTheDocument()
    expect(screen.getByText('예약번호').tagName).toBe('DT')
    expect(screen.getByText('0109-1842').tagName).toBe('DD')
  })
})

/* ---------------- 모양의 약속 ---------------- */

describe('usePassed — 패널이 머리 위로 지나갔는가', () => {
  const entry = ({ top, height, seen = false }: { top: number; height: number; seen?: boolean }) =>
    ({ isIntersecting: seen, boundingClientRect: { top, height } }) as IntersectionObserverEntry

  const Probe = () => {
    const ref = useRef<HTMLDivElement>(null)
    return (
      <div ref={ref}>{usePassed({ ref }) ? '지나감' : '보임'}</div>
    )
  }

  afterEach(() => vi.unstubAllGlobals())

  it('위로 지나갔을 때만 참이다 — 아직 아래에 있거나 폰처럼 그려지지 않으면 거짓', () => {
    let notify: (entries: IntersectionObserverEntry[]) => void = () => {}
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: (entries: IntersectionObserverEntry[]) => void) {
          notify = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    render(<Probe />)
    act(() => notify([entry({ top: -400, height: 300 })]))
    expect(screen.getByText('지나감')).toBeInTheDocument()
    act(() => notify([entry({ top: 1200, height: 300 })]))
    expect(screen.getByText('보임')).toBeInTheDocument()
    act(() => notify([entry({ top: -400, height: 300 }), entry({ top: 0, height: 0 })]))
    expect(screen.getByText('보임')).toBeInTheDocument()
  })
})

describe('RoomBar · RoomVisit', () => {
  it('본문 밖의 하단 바는 이름을 가진 영역이다', () => {
    render(<RoomBar total="20,000원" note="1월 9일 (토) 18:00–20:00" action={<button type="button">예약하기</button>} />)
    const bar = screen.getByRole('region', { name: '예약 내용' })
    expect(within(bar).getByRole('button', { name: '예약하기' })).toBeInTheDocument()
  })

  it('지도 그림은 이름 하나로 읽고, 폰 그림이 있으면 둘을 갈라 싣는다', () => {
    const { container } = render(<RoomVisit title="오시는 길" address="서울 성동구 연무장길 48, 1층" map={<svg />} mapPhone={<svg />} mapLabel="성수역에서 가게까지 가는 지도" />)
    expect(screen.getByRole('img', { name: '성수역에서 가게까지 가는 지도' })).toBeInTheDocument()
    expect([...container.querySelectorAll('[data-for]')].map((map) => map.getAttribute('data-for'))).toEqual(['wide', 'phone'])
  })
})

describe('screen-kit-room.css', () => {
  it('폭은 화면이 아니라 화면 틀을 본다 — vw도 화면 폭 쿼리도 쓰지 않는다', () => {
    expect(css).not.toMatch(/\d(?:vw|vh|dvh)\b/)
    expect(css).not.toMatch(/@media[^{]*width/)
    expect(css).toMatch(/@container kit \(min-width: 901px\)/)
  })

  it('동작 줄이기에서 전이를 끈다', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/)
  })

  it('좌우 여백은 사이트 부품과 같은 변수를 읽는다', () => {
    expect(css).toMatch(/var\(--kit-site-gutter, 20px\)/)
  })
})
