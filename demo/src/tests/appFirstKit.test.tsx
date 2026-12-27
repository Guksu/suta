import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import {
  FirstAnswer,
  FirstBands,
  FirstDone,
  FirstMap,
  FirstNow,
  FirstResume,
  FirstShelf,
  FirstSlots,
  FirstStatus,
  FirstStatusNone,
  FirstThing,
  type TimeItem,
} from '@skills/screen-kit/assets/ScreenKitAppFirst'
import { NextRows, NextSection, NextStrip } from '@skills/screen-kit/assets/ScreenKitAppNext'

const read = (name: string) => readFileSync(resolve(process.cwd(), `../skills/suta/patterns/screen-kit/assets/${name}.css`), 'utf8')
const FILES = ['screen-kit-app-first', 'screen-kit-app-first-map', 'screen-kit-app-first-wide', 'screen-kit-app-next'] as const
const withoutNotes = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

describe('FirstAnswer', () => {
  it('라벨이 영역의 이름이고, 값은 글자 폭(--kit-first-em)을 함께 싣는다', () => {
    render(<FirstAnswer label="지금까지 모은 돈" value="3,420,000원" sub="지난달보다 320,000원 많아요" actions={<button type="button">넣기</button>} />)
    const region = screen.getByRole('region', { name: '지금까지 모은 돈' })
    expect(region).toHaveAttribute('data-layout', 'answer')
    const value = within(region).getByText('3,420,000원')
    expect(Number(value.style.getPropertyValue('--kit-first-em'))).toBeGreaterThan(5)
  })

  it('값이 없는 날은 문장이 답이다 — 숫자 자리에 0을 세우지 않는다', () => {
    const { container } = render(<FirstAnswer label="지금까지 모은 돈" sentence="첫 달에 얼마를 넣을까요?" actions={<button type="button">넣기</button>} />)
    expect(container.querySelector('.kit-first-value')).toBeNull()
    expect(screen.getByText('첫 달에 얼마를 넣을까요?')).toHaveClass('kit-first-line')
  })
})

describe('FirstStatus', () => {
  it('언제 끝나는지가 제목이자 상세로 가는 링크다. 사진이 남은 수를 보이면 선을 더하지 않는다', () => {
    const { container } = render(
      <FirstStatus doing="지금 다리는 중" when="내일 아침 7시 전에 걸어 둘게요" href="/orders/31" photo={{ src: '/rack.webp', alt: '걸린 옷 8벌과 빈 옷걸이 2개' }} done={8} total={10} left="8점 다림, 2점 남음" />,
    )
    const heading = screen.getByRole('heading', { level: 2, name: '내일 아침 7시 전에 걸어 둘게요' })
    expect(within(heading).getByRole('link')).toHaveAttribute('href', '/orders/31')
    expect(container.querySelector('.kit-first-progress')).toBeNull()
  })

  it('사진이 없으면 3px 선이 선다. 선은 읽지 않는다(글자가 이미 말한다)', () => {
    const { container } = render(<FirstStatus doing="지금 다리는 중" when="내일 아침 7시 전에 걸어 둘게요" href="/orders/31" done={8} total={10} left="8점 다림, 2점 남음" />)
    const line = container.querySelector('.kit-first-progress') as HTMLElement
    expect(line).toHaveAttribute('aria-hidden', 'true')
    expect(line.style.getPropertyValue('--kit-first-ratio')).toBe('0.8')
  })

  it('사진과 셀 것이 없으면 그 자리도 없다', () => {
    const { container } = render(<FirstStatus doing="가지러 가는 중이에요" when="밤 11시 전에 문 앞에서 가져가요" href="/o" />)
    expect(container.querySelector('img, .kit-first-progress, .kit-first-left')).toBeNull()
  })

  it('맡긴 것이 없는 날은 같은 자리가 고르는 칸이다', () => {
    const Case = () => {
      const [picked, setPicked] = useState<string[]>([])
      return (
        <FirstStatusNone
          title="무엇을 맡길까요?"
          choices={[{ id: 'shirt', name: '셔츠', sub: '2,900원', photo: { src: '/s.webp' } }, { id: 'quilt', name: '이불', sub: '15,000원' }]}
          picked={picked}
          onPick={(id) => setPicked((ids) => (ids.includes(id) ? ids.filter((one) => one !== id) : [...ids, id]))}
          action={<button type="button">맡기기</button>}
        />
      )
    }
    render(<Case />)
    const shirt = screen.getByRole('button', { name: /셔츠/ })
    expect(shirt).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(shirt)
    expect(shirt).toHaveAttribute('aria-pressed', 'true')
  })

  it('끝난 일은 한 줄 링크로 준다', () => {
    render(<FirstDone href="/orders/30" title="셔츠 5점을 걸어 뒀어요" sub="오늘 아침 6:40" photo={{ src: '/s.webp' }} />)
    expect(screen.getByRole('link', { name: /셔츠 5점을 걸어 뒀어요/ })).toHaveClass('kit-first-done')
  })
})

describe('FirstShelf', () => {
  const fruits = [
    { id: 'p', name: '천도복숭아', price: '12,900원', photo: '/p.webp', href: '/p' },
    { id: 'c', name: '체리', price: '14,800원', photo: '/c.webp', href: '/c' },
    { id: 'g', name: '포도', soldOut: true, reason: '비가 와서 못 땄어요', href: '/g' },
  ]

  it('통사진이 있는 첫 항목이 화면 폭으로 서고, 없으면 물건 사진이 선다', () => {
    const { container, rerender } = render(<FirstShelf label="오늘 과일" items={[{ ...fruits[0], scene: '/box.webp' }, fruits[1]]} />)
    expect(container.querySelector('.kit-first-lead > .kit-first-scene')).toHaveAttribute('src', '/box.webp')
    rerender(<FirstShelf label="오늘 과일" items={fruits} />)
    expect(container.querySelector('.kit-first-lead > .kit-first-stand > img')).toHaveAttribute('src', '/p.webp')
  })

  it('담으면 그 자리에서 수량 조절이 열리고, 초점이 더하기로 간다. 0이 되면 담기로 돌아온다', () => {
    const Case = () => {
      const [counts, setCounts] = useState<Record<string, number>>({})
      const change = (by: number) => (id: string) => setCounts((all) => ({ ...all, [id]: (all[id] ?? 0) + by }))
      return <FirstShelf label="오늘 과일" items={fruits} counts={counts} onAdd={change(1)} onRemove={change(-1)} />
    }
    render(<Case />)
    fireEvent.click(screen.getByRole('button', { name: '체리 담기' }))
    const group = screen.getByRole('group', { name: '체리 수량' })
    expect(within(group).getByRole('status')).toHaveTextContent('1')
    expect(within(group).getByRole('button', { name: '하나 더' })).toHaveFocus()
    fireEvent.click(within(group).getByRole('button', { name: '하나 더' }))
    expect(within(group).getByRole('status')).toHaveTextContent('2')
    fireEvent.click(within(group).getByRole('button', { name: '하나 빼기' }))
    fireEvent.click(within(group).getByRole('button', { name: '하나 빼기' }))
    expect(screen.getByRole('button', { name: '체리 담기' })).toHaveFocus()
  })

  it('다른 칸을 담으면 앞의 칸은 담은 수만 남기고 접힌다. 접힌 수를 누르면 다시 열린다', () => {
    const onAdd = vi.fn()
    render(<FirstShelf label="오늘 과일" items={fruits} counts={{ p: 1, c: 2 }} onAdd={onAdd} onRemove={() => {}} />)
    expect(screen.queryByRole('group')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '체리 2개 담음, 수량 바꾸기' }))
    expect(screen.getByRole('group', { name: '체리 수량' })).toBeInTheDocument()
    expect(onAdd).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '천도복숭아 1개 담음, 수량 바꾸기' }))
    expect(screen.getAllByRole('group')).toHaveLength(1)
    expect(screen.getByRole('button', { name: '체리 2개 담음, 수량 바꾸기' })).toBeInTheDocument()
  })

  it('첫 항목이 크게 서고, 다 팔린 자리는 선반을 비운 채 이름 밑에 까닭을 적는다', () => {
    const { container } = render(<FirstShelf label="오늘 과일" items={fruits} onAdd={() => {}} />)
    const lead = container.querySelector('.kit-first-lead') as HTMLElement
    expect(within(lead).getByRole('heading', { level: 2, name: '천도복숭아' })).toBeInTheDocument()
    const empty = container.querySelector('[data-empty]') as HTMLElement
    expect(empty.querySelector('.kit-first-tag-note')).toHaveTextContent('비가 와서 못 땄어요')
    expect(empty.querySelector('.kit-first-stand')).toBeEmptyDOMElement()
    expect(empty.querySelector('button')).toBeNull()
  })

  it('다 팔린 날은 까닭을 한 번만 적고, 선반은 이름만 남긴 채 빈다', () => {
    const gone = fruits.map((fruit) => ({ ...fruit, soldOut: true, reason: '내일 아침에 다시 와요' }))
    const { container } = render(<FirstShelf label="오늘 과일" items={gone} outTitle="오늘 과일은 다 팔렸어요" outSub="내일 아침 7시에 다시 채워요" onAdd={() => {}} />)
    expect(screen.getByRole('heading', { level: 2, name: '오늘 과일은 다 팔렸어요' })).toBeInTheDocument()
    expect(screen.queryByText('내일 아침에 다시 와요')).toBeNull()
    expect(container.querySelectorAll('[data-empty]')).toHaveLength(3)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('담기 버튼의 이름에 무엇을 담는지가 든다', () => {
    const onAdd = vi.fn()
    render(<FirstShelf label="오늘 과일" items={fruits} onAdd={onAdd} />)
    fireEvent.click(screen.getByRole('button', { name: '천도복숭아 담기' }))
    expect(onAdd).toHaveBeenCalledWith('p')
  })

  it('여섯 자리 값은 알린다 — 셋이 선 좁은 칸에서 값과 담기가 겹치지 않게 CSS가 담기를 물건 위로 올린다', () => {
    const { container } = render(<FirstShelf label="오늘 과일" items={[fruits[0], { ...fruits[1], price: '124,800원' }, { id: 'a', name: '살구', price: '7,900원', photo: '/a.webp' }]} onAdd={() => {}} />)
    expect([...container.querySelectorAll('.kit-first-item')].map((item) => item.hasAttribute('data-long'))).toEqual([true, false])
  })

  it('여섯을 넘으면 넘겨받은 격자로 물러선다', () => {
    const many = Array.from({ length: 7 }, (_, i) => ({ id: String(i), name: `과일 ${i}`, price: '1원', photo: '/x.webp' }))
    render(<FirstShelf label="오늘 과일" items={many} fallback={(kind) => <p>{kind} 목록</p>} />)
    expect(screen.getByText('grid 목록')).toBeInTheDocument()
  })
})

const at = (hour: number, minute = 0) => hour * 60 + minute
const TIMES: TimeItem[] = [
  { id: 'am', at: at(8), when: '아침 8:00', what: '혈압약 한 알', done: true, doneText: '8:04', things: [{ name: '혈압약', sub: '한 알' }] },
  { id: 'noon', at: at(12, 30), when: '점심 12:30', what: '혈압약 반 알', done: false, doneText: '12:34', things: [{ name: '혈압약', sub: '반 알', photo: { src: '/h.webp' } }] },
  { id: 'pm', at: at(19), when: '저녁 7:00', what: '위장약 한 알', done: false, doneText: '12:40', things: [{ name: '위장약', sub: '한 알' }] },
]

const NowCase = ({ start = TIMES, undo = false, extras }: { start?: TimeItem[]; undo?: boolean; extras?: { label: string; onClick: (id: string) => void }[] }) => {
  const [times, setTimes] = useState(start)
  const set = ({ id, done }: { id: string; done: boolean }) => setTimes((list) => list.map((time) => (time.id === id ? { ...time, done } : time)))
  return (
    <FirstNow
      label="오늘 약"
      times={times}
      now={at(12, 34)}
      nowText="4분 지났어요"
      action="먹었어요"
      onDone={(id) => set({ id, done: true })}
      onUndo={undo ? (id) => set({ id, done: false }) : undefined}
      extras={extras}
      restTitle="오늘 약은 다 먹었어요"
      restSub="다음은 내일 아침 8:00"
    />
  )
}

describe('FirstNow', () => {
  it('지금 때만 펼치고 나머지는 한 줄이다', () => {
    const { container } = render(<NowCase />)
    expect([...container.querySelectorAll('.kit-first-time')].map((row) => row.getAttribute('data-state'))).toEqual(['done', 'now', 'next'])
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 2, name: '점심 12:30' })).toBeInTheDocument()
    // 처음 그린 화면에서는 아무것도 움직이지 않는다
    expect(container.querySelector('[data-moved]')).toBeNull()
  })

  it('끝내면 접히고 다음이 펼쳐지며, 초점이 새로 펼친 때로 간다', () => {
    const { container } = render(<NowCase />)
    act(() => screen.getByRole('button', { name: '먹었어요' }).focus())
    fireEvent.click(screen.getByRole('button', { name: '먹었어요' }))
    const opened = screen.getByRole('heading', { level: 2, name: '저녁 7:00' })
    expect(opened).toHaveFocus()
    expect(opened.closest('.kit-first-time')).toHaveAttribute('data-moved', 'open')
    expect(screen.getByText('점심 12:30').closest('.kit-first-time')).toHaveAttribute('data-moved', 'close')
    expect(container.querySelectorAll('[data-state="done"]')).toHaveLength(2)
    // "4분 지났어요"는 점심의 글이다 — 저녁으로 따라가지 않는다
    expect(within(opened.closest('.kit-first-time') as HTMLElement).queryByText('4분 지났어요')).toBeNull()
  })

  it('다 끝내면 쉬는 글이 서고 초점이 거기로 간다', () => {
    render(<NowCase start={TIMES.map((time) => ({ ...time, done: time.id !== 'pm' }))} />)
    fireEvent.click(screen.getByRole('button', { name: '먹었어요' }))
    expect(screen.getByRole('heading', { level: 2, name: '오늘 약은 다 먹었어요' })).toHaveFocus()
    expect(screen.queryByRole('button', { name: '먹었어요' })).toBeNull()
  })

  it('떠나는 물건과 버튼은 읽히지도 눌리지도 않는 채 사라진다', () => {
    const { container } = render(<NowCase />)
    fireEvent.click(screen.getByRole('button', { name: '먹었어요' }))
    const gone = [...container.querySelectorAll<HTMLElement>('.kit-first-gone')]
    expect(gone.length).toBeGreaterThan(0)
    for (const one of gone) {
      expect(one).toHaveAttribute('aria-hidden', 'true')
      expect(one).toHaveAttribute('inert')
      fireEvent.animationEnd(one)
    }
    expect(container.querySelector('.kit-first-gone')).toBeNull()
  })

  it('미루기와 건너뛰기는 주 버튼 밑의 글자 버튼이다', () => {
    const later = vi.fn()
    render(<NowCase extras={[{ label: '30분 뒤에', onClick: later }, { label: '건너뛰기', onClick: () => {} }]} />)
    fireEvent.click(screen.getByRole('button', { name: '30분 뒤에' }))
    expect(later).toHaveBeenCalledWith('noon')
    expect(screen.getByRole('button', { name: '건너뛰기' })).toHaveClass('kit-first-text')
  })

  it('방금 끝낸 줄에서만 되돌릴 수 있고, 한 때와 되돌리기가 함께 보인다', () => {
    render(<NowCase undo />)
    expect(screen.queryByRole('button', { name: /되돌리기/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '먹었어요' }))
    expect(screen.getByText('12:34')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '점심 12:30 되돌리기' }))
    expect(screen.getByRole('heading', { level: 2, name: '점심 12:30' })).toBeInTheDocument()
  })

  it('할 일이 하나도 없으면 쉬는 글만 선다', () => {
    const { container } = render(<NowCase start={[]} />)
    expect(screen.getByText('오늘 약은 다 먹었어요')).toBeInTheDocument()
    expect(container.querySelector('ol')).toBeNull()
  })
})

describe('FirstThing', () => {
  it('일은 넷까지, 지금 할 일 하나만 칠한다', () => {
    const tool = (label: string, primary = false) => ({ label, icon: <svg />, primary, onClick: () => {} })
    const { container } = render(<FirstThing name="거실 파키라" condition="흙이 말랐어요" photo={{ src: '/p.webp', alt: '파키라 화분' }} tools={[tool('물 주기', true), tool('사진 찍기', true), tool('자리 옮기기'), tool('기록'), tool('다섯째')]} />)
    expect(screen.getAllByRole('button')).toHaveLength(4)
    expect(container.querySelectorAll('[data-primary]')).toHaveLength(1)
  })

  it('상태(세는 값)와 까닭을 다른 크기로 적고, 두 번째 사진은 상태에 따라 겹쳐 바꾼다', () => {
    const thing = (wet: boolean) => <FirstThing name="거실 파키라" condition={wet ? '오늘 10:05에 물 줌' : '물 준 지 9일'} sub={wet ? undefined : '흙이 말랐어요'} photo={{ src: '/dry.webp', alt: '파키라 화분' }} after={{ src: '/wet.webp', shown: wet }} tools={[]} />
    const { container, rerender } = render(thing(false))
    expect(screen.getByText('물 준 지 9일')).toHaveClass('kit-first-state')
    expect(screen.getByText('흙이 말랐어요')).toHaveClass('kit-first-sub')
    expect(container.querySelector('img[src="/wet.webp"]')).toHaveAttribute('data-off')
    rerender(thing(true))
    expect(container.querySelector('img[src="/wet.webp"]')).not.toHaveAttribute('data-off')
    expect(container.querySelector('.kit-first-object img[src="/wet.webp"]')).toHaveAttribute('alt', '')
  })

  it('누른 뒤 이름이 바뀌어도(물 주기 → 되돌리기) 같은 버튼이라 초점이 남는다', () => {
    const thing = (wet: boolean) => <FirstThing name="거실 파키라" condition="물 준 지 9일" tools={[{ label: wet ? '되돌리기' : '물 주기', icon: <svg />, primary: !wet }]} />
    const { rerender } = render(thing(false))
    screen.getByRole('button', { name: '물 주기' }).focus()
    rerender(thing(true))
    expect(screen.getByRole('button', { name: '되돌리기' })).toHaveFocus()
  })

  it('사진이 없으면 물건 자리를 비우지 않고 없앤다', () => {
    const { container } = render(<FirstThing name="거실 파키라" condition="흙이 말랐어요" tools={[]} />)
    expect(container.querySelector('.kit-first-object')).toBeNull()
    expect(container.querySelector('.kit-first-tools')).toBeNull()
  })
})

describe('FirstBands', () => {
  it('이른 것부터 놓고 칠한 띠는 하나, 값이 없는 띠는 맨 뒤에 글자로 적는다', () => {
    const { container } = render(
      <FirstBands
        label="곧 오는 버스"
        bands={[
          { id: '1', name: '성수02', to: '서울숲', at: '여섯 정류장 전', value: 9, unit: '분', href: '/1' },
          { id: '2', name: '121', to: '화양리', value: null, word: '운행 끝' },
          { id: '3', name: '2224', to: '강변역', at: '두 정류장 전', value: 2, unit: '분', href: '/3' },
        ]}
      />,
    )
    const bands = [...container.querySelectorAll('.kit-first-band')]
    expect(bands.map((band) => band.querySelector('.kit-first-band-name')?.textContent)).toEqual(['2224', '성수02', '121'])
    expect(container.querySelectorAll('[data-first]')).toHaveLength(1)
    expect(bands[2]).toHaveAttribute('data-ended')
    expect(screen.getByRole('link', { name: '2224' })).toHaveAttribute('href', '/3')
  })

  it('끝난 줄에는 방면과 자리를 되풀이하지 않는다. 모두 끝나면 다음이 언제인지가 답이다', () => {
    const { container } = render(<FirstBands label="곧 오는 버스" bands={[{ id: 'n', name: 'N21', to: '방화동', at: '차고지', value: null, word: '23:40부터' }]} restTitle="첫차 5:10" restSub="2224번부터" />)
    expect(screen.getByRole('heading', { level: 2, name: '첫차 5:10' })).toHaveClass('kit-first-next')
    expect(screen.getByText('23:40부터')).toHaveClass('kit-first-band-value')
    expect(screen.queryByText('방화동')).toBeNull()
    expect(container.querySelector('[data-first]')).toBeNull()
  })
})

describe('FirstSlots', () => {
  it('누르는 판은 칸마다 버튼이고 눌림으로 상태를 말한다', () => {
    const onToggle = vi.fn()
    render(<FirstSlots title="네 알 남았어요" slots={[true, false]} perRow={2} object={() => ({ src: '/c.webp' })} onToggle={onToggle} slotLabel={(index) => `${index + 1}번 칸`} />)
    expect(screen.getByRole('button', { name: '1번 칸' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: '2번 칸' }))
    expect(onToggle).toHaveBeenCalledWith(1)
  })

  it('아직 오지 않은 날의 칸은 눌리지 않고, 열 이름은 판 맨 위 한 줄이다', () => {
    const onToggle = vi.fn()
    const { container } = render(
      <FirstSlots title="오늘 약은 다 먹었어요" slots={[false, true]} perRow={1} colLabels={['아침 8시']} rowLabels={['수', '목']} nowRow={0} shape="pill" locked={(index) => index > 0} object={() => ({ src: '/c.webp' })} onToggle={onToggle} slotLabel={(index) => ['수요일 아침', '목요일 아침'][index]} />,
    )
    const tomorrow = screen.getByRole('button', { name: '목요일 아침' })
    expect(tomorrow).toBeDisabled()
    fireEvent.click(tomorrow)
    expect(onToggle).not.toHaveBeenCalled()
    expect(container.querySelector('.kit-first-slot-cols')).toHaveTextContent('아침 8시')
    expect(container.querySelector('.kit-first-board')).toHaveAttribute('data-shape', 'pill')
  })

  it('칸 밑에 찍은 날짜를 적을 수 있다 — 빈 칸도 같은 자리를 차지한다', () => {
    const { container } = render(<FirstSlots title="한 번만 더" slots={[true, false]} perRow={2} object={() => ({ src: '/c.webp' })} boardLabel="두 칸 중 한 칸" note={(index) => ['12/3'][index]} />)
    const notes = [...container.querySelectorAll('.kit-first-slot-note')]
    expect(notes.map((note) => note.textContent)).toEqual(['12/3', ''])
  })

  it('찍은 날짜가 하나도 없는 새 판은 날짜 줄을 비워 두지 않는다', () => {
    const { container } = render(<FirstSlots title="빵을 10번 사면" slots={[false, false]} perRow={2} object={() => ({ src: '/c.webp' })} boardLabel="빈 판" note={() => undefined} />)
    expect(container.querySelector('.kit-first-slot-note')).toBeNull()
  })

  it('보기만 하는 판은 버튼이 없고 판 전체가 이름 하나인 그림이다', () => {
    const { container } = render(<FirstSlots title="세 번 더" slots={[true, false, false]} perRow={3} object={() => ({ src: '/c.webp' })} boardLabel="세 칸 중 한 칸을 채웠어요" mark={(index) => index + 1} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('img', { name: '세 칸 중 한 칸을 채웠어요' })).toHaveClass('kit-first-board')
    expect(container.querySelectorAll('.kit-first-slot[data-state="empty"] img')).toHaveLength(0)
  })
})

describe('FirstResume', () => {
  it('사진은 꾸밈이고, 버튼은 하나다. 이을 것이 없으면 새로 시작하는 글로 선다', () => {
    const { rerender } = render(<FirstResume name="솔바람길 3코스" sub="가마솥 쉼터까지 걸었어요" photo={{ src: '/sea.webp' }} action={<button type="button">이어 걷기</button>} />)
    expect(screen.getByRole('region', { name: '솔바람길 3코스' }).querySelector('img')).toHaveAttribute('alt', '')
    expect(document.querySelector('.kit-first-amount')).toBeNull()
    rerender(<FirstResume name="솔바람길 3코스" value="5.4km" valueNote="남음" action={<button type="button">이어 걷기</button>} />)
    expect(document.querySelector('.kit-first-amount')).toHaveTextContent('5.4km 남음')
    rerender(<FirstResume name="어디부터 걸을까요?" sub="한 시간이면 끝나는 길이 네 곳 있어요" action={<button type="button">가까운 길 보기</button>} />)
    expect(screen.getByRole('region', { name: '어디부터 걸을까요?' }).querySelector('img')).toBeNull()
  })
})

describe('FirstMap', () => {
  const pins = [
    { id: 'a', x: 20, y: 30, value: '0대', label: '연무장길 주차장, 빈 자리 0대', off: true },
    { id: 'b', x: 60, y: 50, value: '3대', label: '성수 공영주차장, 빈 자리 3대' },
  ]
  const Case = ({ list = pins }: { list?: typeof pins }) => {
    const [picked, setPicked] = useState<string | null>(null)
    return <FirstMap label="가까운 충전소" map={<svg />} pins={list} picked={picked} onPick={setPicked} sheet={(pin) => <h2>{pin.label.split(',')[0]}</h2>} empty={<p>이 근처에는 없어요</p>} />
  }

  it('처음에는 쓸 수 있는 핀이 골라져 있고, 핀을 누르면 시트가 그 자리로 바뀐다', () => {
    render(<Case />)
    expect(screen.getByRole('button', { name: '성수 공영주차장, 빈 자리 3대' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: '연무장길 주차장, 빈 자리 0대' }))
    expect(screen.getByRole('heading', { name: '연무장길 주차장' })).toBeInTheDocument()
  })

  it('겹치는 핀은 묶음으로 서고, 누르면 어느 자리들인지 알린다. 고른 핀은 묶이지 않는다', () => {
    vi.stubGlobal('ResizeObserver', class {
      callback: ResizeObserverCallback
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback
      }
      observe() {
        this.callback([{ contentRect: { width: 390, height: 400 } } as ResizeObserverEntry], this as unknown as ResizeObserver)
      }
      disconnect() {}
    })
    const near = [
      { id: 'a', x: 20, y: 30, value: '1대', label: '가 주차장, 빈 자리 1대' },
      { id: 'b', x: 22, y: 31, value: '2대', label: '나 주차장, 빈 자리 2대' },
      { id: 'c', x: 24, y: 30, value: '4대', label: '다 주차장, 빈 자리 4대' },
    ]
    const onCluster = vi.fn()
    render(<FirstMap label="가까운 충전소" map={<svg />} pins={near} picked="c" onPick={() => {}} onCluster={onCluster} sheet={(pin) => <h2>{pin.value}</h2>} />)
    fireEvent.click(screen.getByRole('button', { name: /2곳/ }))
    expect(onCluster).toHaveBeenCalledWith(['a', 'b'])
    expect(screen.getByRole('button', { name: '다 주차장, 빈 자리 4대' })).toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it('손잡이는 펼칠 내용이 있을 때만 서고, 누르면 펼친다', () => {
    const props = { label: '가까운 충전소', map: <svg />, pins, picked: 'b', onPick: () => {}, sheet: () => <h2>성수 공영주차장</h2> }
    const { rerender } = render(<FirstMap {...props} />)
    expect(screen.queryByRole('button', { name: '자세히' })).toBeNull()
    rerender(<FirstMap {...props} more={() => <p>292원, 급속 4대</p>} />)
    const handle = screen.getByRole('button', { name: '자세히' })
    expect(handle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('292원, 급속 4대')).toBeNull()
    fireEvent.click(handle)
    expect(handle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('292원, 급속 4대')).toBeInTheDocument()
  })

  it('핀이 없으면 시트가 빈 까닭을 적는다', () => {
    render(<Case list={[]} />)
    expect(screen.getByText('이 근처에는 없어요')).toBeInTheDocument()
  })
})

describe('둘째 구역 — 그 목록을 무엇으로 찾는지가 꼴을 정한다', () => {
  it('시각으로 찾는 행은 시각이 맨 앞이고, 지난 시각을 알린다', () => {
    const { container } = render(
      <NextSection title="오늘 나오는 빵">
        <NextRows lead="time" rows={[{ id: 'a', when: '11:00', name: '호밀 씨앗빵', sub: '6개 남음', value: '7,500원', href: '/a', past: true }, { id: 'b', when: '15:00', name: '감자 치아바타' }]} />
      </NextSection>,
    )
    expect(screen.getByRole('region', { name: '오늘 나오는 빵' })).toHaveClass('kit-next')
    expect(container.querySelector('.kit-next-rows')).toHaveAttribute('data-lead', 'time')
    expect(container.querySelector('.kit-next-row')?.firstElementChild).toHaveTextContent('11:00')
    expect(container.querySelectorAll('[data-past]')).toHaveLength(1)
    expect(screen.getByRole('link', { name: '호밀 씨앗빵' })).toHaveAttribute('href', '/a')
  })

  it('눈으로 고르는 줄은 옆으로 넘기고, 다시 담기의 이름에 물건이 든다', () => {
    const onTake = vi.fn()
    render(
      <NextSection title="지난번에 산 과일" edge="band" aside={{ label: '모두 보기', href: '/past' }}>
        <NextStrip label="지난번에 산 과일" width={96} ratio="1" cards={[{ id: 'a', name: '체리', photo: '/c.webp', cut: true }]} take="다시 담기" onTake={onTake} />
      </NextSection>,
    )
    fireEvent.click(screen.getByRole('button', { name: '체리 다시 담기' }))
    expect(onTake).toHaveBeenCalledWith('a')
    expect(screen.getByRole('link', { name: '모두 보기' })).toHaveAttribute('href', '/past')
    expect(screen.getByRole('list', { name: '지난번에 산 과일' }).style.getPropertyValue('--kit-next-card')).toBe('96px')
  })
})

describe('앱 첫 덩어리 CSS', () => {
  it.each(FILES)('%s — 폭은 화면이 아니라 화면 틀을 보고, 46,080바이트를 넘지 않는다', (name) => {
    const rules = withoutNotes(read(name))
    expect(rules).not.toMatch(/\d(?:vw|svw|dvw)\b/)
    expect(rules).not.toMatch(/@media[^{]*width/)
    expect(Buffer.byteLength(read(name))).toBeLessThanOrEqual(46_080)
  })

  it('넓은 화면의 규칙은 한 파일에 모여 있다 — 폰에서만 여는 앱은 빼고 쓴다', () => {
    expect(withoutNotes(read('screen-kit-app-first-wide'))).toMatch(/@container kit \(min-width: 901px\)/)
    expect(withoutNotes(read('screen-kit-app-first'))).not.toMatch(/min-width: 901px/)
  })

  it.each(['screen-kit-app-first', 'screen-kit-app-first-map'])('%s — 동작 줄이기에서 전이와 떠오름을 끈다', (name) => {
    const rules = withoutNotes(read(name))
    const reduced = rules.slice(rules.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(reduced).toMatch(/transition: none/)
    expect(reduced).toMatch(/animation: none/)
  })

  it('선반 칸은 벽·이름·값의 줄을 못박는다 — 담기가 벽 위로 올라오는 좁은 폰에서 벽이 다음 줄로 밀리지 않게', () => {
    const rules = withoutNotes(read('screen-kit-app-first'))
    expect(rules).toMatch(/\.kit-first-item > \.kit-first-stand \{\s*grid-row: 1;/)
    expect(rules).toMatch(/\.kit-first-item > \.kit-first-tag-name \{\s*grid-row: 2;/)
  })

  it('색 면은 bands의 맨 앞 띠 하나뿐이다 — resume에 색 판을 깔지 않는다', () => {
    expect(read('screen-kit-app-first')).not.toContain('kit-first-panel')
  })

  it('아홉 꼴의 이름이 모두 있다', () => {
    const css = read('screen-kit-app-first') + read('screen-kit-app-first-map')
    for (const layout of ['answer', 'status', 'shelf', 'now', 'thing', 'bands', 'slots', 'resume', 'map']) expect(css).toContain(`data-layout="${layout}"`)
  })
})
