import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { DeskActions, DeskDeck, DeskFrame, DeskLine, DeskNow, DeskWork, Kbd, UndoButton, useHotkeys, usePressGate, useUndo } from '@skills/screen-kit/assets/ScreenKitDeskFrame'
import { CaseBoard, LanesBoard, QueueBoard, QueueHead, ReplyBox, StagesBoard, Talk, TicketsBoard } from '@skills/screen-kit/assets/ScreenKitDeskBoard'
import type { LaneItem } from '@skills/screen-kit/assets/ScreenKitDeskBoard'
import { RouteBoard, SeatsBoard, SpanBar, SpanBoard, SpanDays } from '@skills/screen-kit/assets/ScreenKitDeskBoardMap'
import { dayMarks, minutesOf } from '@skills/screen-kit/assets/deskBoard'
import { DeskPanel } from '@skills/screen-kit/assets/ScreenKitDesk'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
const FILES = ['screen-kit-desk-frame.css', 'screen-kit-desk-board.css', 'screen-kit-desk-board-map.css']
const read = (file: string) => readFileSync(resolve(assetsDir, file), 'utf8')
const bare = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

/* ---------------- CSS ---------------- */

describe('판 부품의 CSS', () => {
  const all = FILES.map((file) => bare(read(file))).join('\n')

  it.each(FILES)('%s는 46,080바이트 이하이고 화면 폭을 묻지 않는다', (file) => {
    expect(Buffer.byteLength(read(file))).toBeLessThanOrEqual(46_080)
    const css = bare(read(file))
    expect(css).not.toMatch(/@media[^{]*(width|height)/)
    expect(css).not.toMatch(/\d(vw|svw|dvw)\b/)
    if (/\b(transition|animation):/.test(css)) expect(css).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('판 여덟 꼴과 바깥 틀 네 가지가 있다', () => {
    for (const layout of ['lanes', 'stages', 'tickets', 'queue', 'case', 'seats', 'span', 'route']) expect(all).toContain(`[data-layout='${layout}']`)
    for (const frame of ['side', 'top', 'rail', 'dark-top']) expect(`${all}${frame === 'top' ? `[data-frame='top']` : ''}`).toContain(`[data-frame='${frame}']`)
  })

  it('지금 선은 막대 위로 지나지 않는다 — 막대의 글자가 취소선 그은 것처럼 읽힌다', () => {
    expect(all).toMatch(/\.kit-lanes-rules::after \{[^}]*--kit-board-now/)
    expect(all).not.toContain('.kit-lanes-now')
  })

  it('빨강은 한 줄에 하나 — 넘긴 줄의 아래 글과 고른 경로의 시간 띠는 물들이지 않는다', () => {
    expect(all).not.toMatch(/\[data-over\] \.kit-queue-wait small/)
    expect(all).toMatch(/\.kit-route-track:not\(\[data-picked\]\) \.kit-route-tick\[data-late\]/)
  })

  it('움직이는 것은 자리와 투명도뿐이다', () => {
    for (const [, body] of all.matchAll(/@keyframes [\w-]+ \{([\s\S]*?\n)\}/g)) {
      const props = [...body.matchAll(/^\s{4}([\w-]+):/gm)].map((found) => found[1])
      expect(props.filter((prop) => !['opacity', 'transform'].includes(prop))).toEqual([])
    }
  })
})

/* ---------------- 되돌리기·두 번 누름·단축키 ---------------- */

type Job = { id: string; done: boolean }
const Shop = () => {
  const shop = useUndo<Job[]>([{ id: 'a', done: false }, { id: 'b', done: false }])
  const press = usePressGate()
  const [note, setNote] = useState('')
  const [text, setText] = useState('')
  const first = shop.state.find((job) => !job.done)
  const finish = () => first && press(() => shop.act(`${first.id} 끝내기`, (jobs) => jobs.map((job) => (job.id === first.id ? { ...job, done: true } : job)), first.id))
  const undo = () => {
    const back = shop.undo()
    if (back) setNote(`${back.label} ${back.id}`)
  }
  useHotkeys({ Enter: finish, 'Ctrl+Z': undo })
  return (
    <>
      <p data-testid="left">{shop.state.filter((job) => !job.done).length}</p>
      <p data-testid="note">{note}</p>
      <button type="button" onClick={finish}>
        끝내기<Kbd>Enter</Kbd>
      </button>
      <button type="button">다른 버튼</button>
      <input aria-label="찾기" value={text} onChange={(event) => setText(event.target.value)} />
      <UndoButton onUndo={undo} count={shop.count} last={shop.last} />
    </>
  )
}

describe('useUndo · usePressGate · useHotkeys', () => {
  let clock = 0
  beforeEach(() => {
    clock = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => clock)
  })
  afterEach(() => vi.restoreAllMocks())
  const left = () => screen.getByTestId('left').textContent

  it('화면을 열자마자 Enter를 듣고, 400ms 안의 두 번째 누름은 다음 것을 처리하지 않는다', () => {
    render(<Shop />)
    fireEvent.keyDown(document.body, { key: 'Enter', code: 'Enter' })
    expect(left()).toBe('1')
    clock += 120
    fireEvent.click(screen.getByRole('button', { name: '끝내기' }))
    expect(left()).toBe('1')
    clock += 400
    fireEvent.click(screen.getByRole('button', { name: '끝내기' }))
    expect(left()).toBe('0')
  })

  it('Ctrl+Z는 되돌린 일의 이름과 그 줄의 id를 돌려준다', () => {
    render(<Shop />)
    fireEvent.keyDown(document.body, { key: 'Enter', code: 'Enter' })
    expect(screen.getByRole('button', { name: '되돌리기 a 끝내기' })).toHaveAttribute('aria-disabled', 'false')
    fireEvent.keyDown(document.body, { key: 'z', code: 'KeyZ', ctrlKey: true })
    expect(left()).toBe('2')
    expect(screen.getByTestId('note')).toHaveTextContent('a 끝내기 a')
    expect(screen.getByRole('button', { name: '되돌리기' })).toHaveAttribute('aria-disabled', 'true')
  })

  it('글자 칸·다른 버튼 위의 Enter와 누르고 있는 Enter는 처리하지 않는다', () => {
    render(<Shop />)
    fireEvent.keyDown(screen.getByRole('textbox', { name: '찾기' }), { key: 'Enter', code: 'Enter' })
    fireEvent.keyDown(screen.getByRole('button', { name: '다른 버튼' }), { key: 'Enter', code: 'Enter' })
    fireEvent.keyDown(document.body, { key: 'Enter', code: 'Enter', repeat: true })
    expect(left()).toBe('2')
  })
})

/* ---------------- 바깥 틀 ---------------- */

const nav = [{ label: '오늘', current: true, count: 3 }, { label: '예약', count: 0 }]
const frame = (kind: 'side' | 'top' | 'rail' | 'dark-top', extra = {}) => (
  <DeskFrame kind={kind} brand="모루 정비소" nav={nav} user={{ seat: '접수대', name: '노은결' }} settings={{ label: '설정', icon: '*' }} menu={{ label: '메뉴 열기', icon: '=' }} clock={{ time: '10:14' }} {...extra}>
    <DeskWork title="리프트" count="19대" now={<DeskNow label="2번이 비었어요" title="64도 3958" />}>
      판
    </DeskWork>
  </DeskFrame>
)

describe('DeskFrame', () => {
  it.each(['side', 'top', 'rail', 'dark-top'] as const)('%s — 메뉴·쓰는 사람·설정·본문이 있고 지금 메뉴를 알린다', (kind) => {
    const { container } = render(frame(kind))
    expect(container.querySelector('.kit-desk-frame')).toHaveAttribute('data-frame', kind)
    const menu = screen.getByRole('navigation', { name: '메뉴' })
    expect(menu.querySelector('[aria-current="page"]')).toHaveTextContent('오늘')
    expect(screen.getByRole('main')).toHaveTextContent('판')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('리프트 19대')
    expect(screen.getAllByRole('button', { name: '설정' }).length).toBeGreaterThan(0)
    expect(screen.getAllByText('노은결').length).toBeGreaterThan(0)
  })

  it('메뉴 버튼이 열고, Esc가 닫으며 초점을 돌려준다', () => {
    const { container } = render(frame('rail'))
    const button = screen.getByRole('button', { name: '메뉴 열기' })
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(container.querySelector('[data-nav-open]')).not.toBeNull()
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(document.activeElement).toBe(button)
  })

  it('아이콘 메뉴는 0건을 적지 않는다', () => {
    const { container } = render(frame('rail'))
    expect([...container.querySelectorAll('.kit-desk-nav-count')].map((one) => one.textContent)).toEqual(['3'])
  })
})

describe('DeskActions · DeskLine', () => {
  it('결과가 없으면 쇠 안내, 처리하면 같은 줄에 결과를 낭독한다', () => {
    const { rerender } = render(<DeskActions main={<button type="button">넣기</button>} hint="빈 때를 눌러요" result={null} />)
    expect(screen.getByRole('status')).toHaveTextContent('빈 때를 눌러요')
    rerender(<DeskActions main={<button type="button">넣기</button>} hint="빈 때를 눌러요" result="2번에 넣었어요" />)
    expect(screen.getByRole('status')).toHaveTextContent('2번에 넣었어요')
  })

  it('아래 띠도 처리 버튼 아래 한 줄이 늘 자리를 잡고, 처리하면 그 줄에 결과를 낭독한다', () => {
    const deck = (result: string | null) => (
      <DeskDeck name="31 보리" facts={[{ label: '몸무게', value: '9.8kg' }]} hint="카드에서 Shift+← →로도 옮겨요" result={result}>
        <button type="button">진찰로 보내기</button>
      </DeskDeck>
    )
    const { rerender } = render(deck(null))
    expect(screen.getByRole('status')).toHaveTextContent('카드에서 Shift+← →로도 옮겨요')
    rerender(deck('31 보리를 진찰로 보냈어요'))
    expect(screen.getByRole('status')).toHaveTextContent('31 보리를 진찰로 보냈어요')
    expect(screen.getByRole('button', { name: '진찰로 보내기' }).parentElement).toHaveClass('kit-deck-acts')
  })

  it('고를 수 있는 줄만 버튼이고 지금 줄을 알린다', () => {
    render(
      <ul>
        <DeskLine id="a" anchor="16수 7730" name="타이어" current onSelect={() => {}} />
        <DeskLine anchor="07머 2291" name="차민호" />
      </ul>,
    )
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByRole('button')).toHaveAttribute('aria-current', 'true')
  })
})

/* ---------------- lanes ---------------- */

const at = minutesOf
const items: LaneItem[] = [
  { id: 'a', lane: '1', start: at('09:00'), end: at('10:30'), state: 'now', code: '52가 1834', what: '앞 브레이크' },
  { id: 'b', lane: '1', start: at('11:00'), end: at('12:00'), state: 'booked', code: '08무 5571', what: '타이어', movable: true },
  { id: 'c', lane: '2', start: at('09:00'), end: at('10:00'), state: 'late', code: '29오 8815', what: '미션오일', late: '14분 넘김' },
  { id: 'd', lane: '2', start: at('13:00'), end: at('14:00'), state: 'shut', what: '장비 점검' },
]
const lanes = [{ id: '1', no: '1', name: '2주식' }, { id: '2', no: '2', name: '4주식' }]

describe('LanesBoard', () => {
  const board = (extra = {}) => <LanesBoard label="리프트 시간표" lanes={lanes} items={items} from={at('09:00')} to={at('19:00')} now={at('10:14')} onPick={() => {}} {...extra} />

  it('막대의 이름에 보이는 글자가 차례대로 들고, 색으로만 보이던 상태가 붙는다', () => {
    render(board())
    expect(screen.getByRole('button', { name: '52가 1834 앞 브레이크 09:00–10:30 안에 있음' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '29오 8815 14분 넘김 09:00–10:00 미션오일' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /장비 점검/ })).toBeNull()
  })

  it('Shift+화살표로 옮기고, 겹치는 자리와 지난 때에는 옮기지 않고 까닭을 준다', () => {
    const onMove = vi.fn()
    const onBlocked = vi.fn()
    render(board({ onMove, onBlocked }))
    const bar = screen.getByRole('button', { name: /08무 5571/ })
    expect(bar).toHaveAttribute('data-movable', 'true')
    fireEvent.keyDown(bar, { key: 'ArrowDown', shiftKey: true })
    expect(onMove).toHaveBeenCalledWith({ id: 'b', lane: '1', start: at('11:15') })
    fireEvent.keyDown(bar, { key: 'ArrowRight', shiftKey: true })
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'b', lane: '2' }))
    expect(screen.getByRole('button', { name: /52가 1834/ })).not.toHaveAttribute('data-movable')
  })

  it('들어가는 빈 때만 누를 수 있다', () => {
    const onPlace = vi.fn()
    render(board({ gaps: { least: 30, need: 60, text: (minutes: number) => `${minutes}분 비어요`, placeText: () => '여기에 넣기', onPlace } }))
    fireEvent.click(screen.getAllByRole('button', { name: '여기에 넣기' })[0])
    expect(onPlace).toHaveBeenCalledWith({ lane: '1', start: at('12:00') })
    expect(screen.getByText('30분 비어요').closest('button')).toBeNull()
  })

  it('좁은 화면의 첫 자원은 넣을 자리가 있는 쪽이고, 탭으로 바꾼다', () => {
    const want: LaneItem = { id: 'want', lane: '2', start: at('15:00'), end: at('16:00'), state: 'want', code: '90허 2417' }
    const { container } = render(board({ items: [...items, want] }))
    const shown = () => container.querySelector('.kit-lane[data-shown]')?.getAttribute('aria-label')
    expect(shown()).toBe('2 4주식')
    fireEvent.click(within(screen.getByRole('group', { name: '볼 자리' })).getByRole('button', { name: '1' }))
    expect(shown()).toBe('1 2주식')
  })

  it('손가락으로는 끌리지 않는다 — 판을 넘겨야 한다', () => {
    const onMove = vi.fn()
    const { container } = render(board({ onMove }))
    const bar = screen.getByRole('button', { name: /08무 5571/ })
    const capture = vi.fn()
    bar.setPointerCapture = capture
    fireEvent(bar, new MouseEvent('pointerdown', { bubbles: true, button: 0 }) as PointerEvent)
    expect(capture).toHaveBeenCalledTimes(1)
    const touch = new MouseEvent('pointerdown', { bubbles: true, button: 0 })
    Object.defineProperty(touch, 'pointerType', { value: 'touch' })
    fireEvent(bar, touch)
    expect(capture).toHaveBeenCalledTimes(1)
    expect(container.querySelector('[data-dragging]')).toBeNull()
  })
})

/* ---------------- stages · tickets · queue · case ---------------- */

describe('StagesBoard', () => {
  it('단계의 이름과 수를 알리고, 카드에서 Shift+화살표가 단계를 옮긴다', () => {
    const onStep = vi.fn()
    const onFold = vi.fn()
    render(
      <StagesBoard
        label="단계별 환자"
        countUnit="마리"
        picked="31"
        onPick={() => {}}
        onStep={onStep}
        onFold={onFold}
        stages={[
          { id: 'wait', name: '접수 대기', cards: [{ id: '31', no: '31', name: '보리', wait: '42분', over: true }] },
          { id: 'home', name: '퇴원', cards: [], folded: true, total: 14 },
        ]}
      />,
    )
    const stage = screen.getByRole('group', { name: '접수 대기 1마리' })
    const card = within(stage).getByRole('button', { name: /31\s*보리/ })
    expect(card).toHaveAttribute('data-over')
    fireEvent.keyDown(card, { key: 'ArrowRight', shiftKey: true })
    expect(onStep).toHaveBeenCalledWith({ id: '31', by: 1 })
    fireEvent.click(screen.getByRole('button', { name: /퇴원 14/ }))
    expect(onFold).toHaveBeenCalledWith('home')
  })
})

describe('TicketsBoard', () => {
  const ticket = (id: string, extra = {}) => ({ id, no: id, where: '홀 7', wait: '17분', lines: [{ name: '라볶이', qty: 2, change: '− 어묵 빼고' }], ...extra })

  it('완료 버튼마다 전표 번호가 이름에 들고, 채운 버튼은 첫 전표 하나다', () => {
    const onDone = vi.fn()
    const onRecall = vi.fn()
    render(<TicketsBoard label="전표" tickets={[ticket('57', { state: 'done' }), ticket('58', { first: true, state: 'late' }), ticket('60')]} onLine={() => {}} onDone={onDone} onRecall={onRecall} doneKey={<Kbd>Enter</Kbd>} result="57번 완료" />)
    const first = screen.getByRole('button', { name: '58 완료' })
    expect(document.querySelectorAll('.kit-ticket-end .kit-button:not(.kit-button-outline)')).toHaveLength(1)
    fireEvent.click(first)
    fireEvent.click(screen.getByRole('button', { name: '57 되부르기' }))
    expect(onDone).toHaveBeenCalledWith('58')
    expect(onRecall).toHaveBeenCalledWith('57')
    expect(screen.getByRole('status')).toHaveTextContent('57번 완료')
  })

  it('줄마다 따로 끝내고, 열린 전표가 없어도 옆 띠가 남는다', () => {
    const onLine = vi.fn()
    const { rerender } = render(<TicketsBoard label="전표" tickets={[ticket('58')]} onLine={onLine} onDone={() => {}} onRecall={() => {}} rail={<p>나간 전표</p>} />)
    fireEvent.click(screen.getByRole('button', { name: /라볶이/ }))
    expect(onLine).toHaveBeenCalledWith({ id: '58', index: 0 })
    rerender(<TicketsBoard label="전표" tickets={[]} onLine={onLine} onDone={() => {}} onRecall={() => {}} rail={<p>나간 전표</p>} none="열린 전표가 없어요" />)
    expect(screen.getByText('열린 전표가 없어요')).toBeInTheDocument()
    expect(screen.getByText('나간 전표')).toBeInTheDocument()
  })
})

describe('QueueBoard · ReplyBox', () => {
  it('새 건은 줄을 밀지 않고 띠로 모이며, 지금 줄을 알린다', () => {
    const onShow = vi.fn()
    const onPick = vi.fn()
    render(
      <QueueBoard label="받은 문의" listLabel="문의" current="a" onPick={onPick} arrived={{ text: '새로 온 문의 2건 보기', onShow }} view="list" back={<button type="button">목록</button>} openLabel="고른 문의" groups={[{ key: 'late', title: '답할 시간이 지났어요', items: [{ id: 'a', wait: '1시간', what: '타는 냄새', why: '차은솔', over: true }] }]}>
        <QueueHead title="타는 냄새" />
        <Talk label="주고받은 말" lines={[{ id: '1', from: 'them', who: '차은솔', when: '08:51', text: '냄새가 나요' }]} />
      </QueueBoard>,
    )
    fireEvent.click(screen.getByRole('button', { name: '새로 온 문의 2건 보기' }))
    expect(onShow).toHaveBeenCalled()
    const row = screen.getByRole('button', { name: /타는 냄새/ })
    expect(row).toHaveAttribute('aria-current', 'true')
    fireEvent.click(row)
    expect(onPick).toHaveBeenCalledWith('a')
    expect(screen.getByRole('region', { name: '받은 문의' })).toHaveAttribute('data-view', 'list')
  })

  it('Ctrl+Enter로 보내고, 그냥 Enter는 줄바꿈이다', () => {
    const onSend = vi.fn()
    render(
      <ReplyBox label="답장" value="네" onChange={() => {}} onSend={onSend}>
        <button type="submit">보내기</button>
      </ReplyBox>,
    )
    const box = screen.getByRole('textbox', { name: '답장' })
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(onSend).not.toHaveBeenCalled()
    fireEvent.keyDown(box, { key: 'Enter', ctrlKey: true })
    expect(onSend).toHaveBeenCalledTimes(1)
  })
})

describe('CaseBoard', () => {
  it('줄·본문·처리 세 칸에 이름이 있다', () => {
    render(
      <CaseBoard label="청구 심사" list="줄" listLabel="청구" bodyLabel="진료비 영수증" side="처리" sideLabel="고른 청구" current="a">
        본문
      </CaseBoard>,
    )
    expect(screen.getByRole('group', { name: '청구' })).toHaveTextContent('줄')
    expect(screen.getByRole('article', { name: '진료비 영수증' })).toHaveTextContent('본문')
    expect(screen.getByRole('group', { name: '고른 청구' })).toHaveTextContent('처리')
  })
})

/* ---------------- seats · span · route ---------------- */

describe('SeatsBoard', () => {
  const rows = [
    { name: '가', seats: ['가1', '가2', '가3', null, '가4'] },
    { name: '나', seats: ['나1', '나2', '나3', null, '나4'] },
  ]
  const board = (extra = {}) => <SeatsBoard label="자리" front="무대" rows={rows} holderOf={(seat) => (['가2', '가3'].includes(seat) ? 'x' : undefined)} holder={() => ({ name: '민서윤' })} stateOf={(seat) => (seat === '나4' ? 'shut' : undefined)} mine="x" want={['나1']} onSeat={() => {}} {...extra} />

  it('예매 한 건은 한 덩어리이고, 이름에 자리를 함께 부른다', () => {
    const onHolder = vi.fn()
    render(board({ onHolder }))
    fireEvent.click(screen.getByRole('button', { name: '민서윤 2, 가 2–3' }))
    expect(onHolder).toHaveBeenCalledWith('x')
    expect(screen.getByRole('button', { name: '나 1 앉힐 자리' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: /나 4/ })).toBeNull()
  })

  it('Tab은 판에 한 번만 멈추고 화살표로 옮겨 다닌다', () => {
    const { container } = render(board())
    expect(container.querySelectorAll('.kit-seats [tabindex="0"]')).toHaveLength(1)
    const start = screen.getByRole('button', { name: '나 1 앉힐 자리' })
    act(() => start.focus())
    fireEvent.keyDown(start, { key: 'ArrowRight' })
    expect(document.activeElement).toHaveAccessibleName('나 2 빈자리')
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
    expect(document.activeElement).toHaveAccessibleName('민서윤 2, 가 2–3')
  })
})

describe('SpanBoard', () => {
  it('축은 표의 머리이고 막대가 말하는 것을 글로 읽는다', () => {
    const days = dayMarks({ from: '2026-10-20', days: 14, closed: [0] })
    render(
      <SpanBoard label="재고" days={days} arrive={3}>
        <thead>
          <tr>
            <SpanDays days={days} label="10월 20일부터 14일" />
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="kit-span-cell">
              <SpanBar days={14} label="목요일에 떨어져 하루 비어요" parts={[{ kind: 'have', start: 0, end: 1.5 }, { kind: 'gap', start: 1.5, end: 3 }]} />
            </td>
          </tr>
        </tbody>
      </SpanBoard>,
    )
    expect(screen.getByRole('columnheader', { name: '10월 20일부터 14일' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '목요일에 떨어져 하루 비어요' }).children).toHaveLength(2)
  })
})

describe('RouteBoard', () => {
  it('고른 경로만 펼치고, 차 없는 곳은 지도에서도 고른다', () => {
    const onPick = vi.fn()
    const onStop = vi.fn()
    const stop = (id: string, eta: string, extra = {}) => ({ id, name: `곳 ${id}`, eta: at(eta), x: 0.2, y: 0.3, ...extra })
    render(
      <RouteBoard label="오후 배달" listLabel="차" routes={[{ id: '1', name: '1호차 함도겸', stops: [stop('p', '11:00', { doneAt: at('11:08') }), stop('q', '13:31', { due: at('13:20') })] }, { id: '2', name: '2호차 엄지율', stops: [stop('r', '14:00')] }]} picked="1" onPick={onPick} stop="q" onStop={onStop} map={<svg />} from={at('11:00')} to={at('16:00')} now={at('13:22')} unset={[{ id: 'n', name: '한결대로 41', x: 0.5, y: 0.5 }]} />,
    )
    const list = screen.getByRole('group', { name: '차' })
    expect(within(list).getByRole('button', { name: /1호차 함도겸/ })).toHaveAttribute('aria-expanded', 'true')
    expect(within(list).queryByText('곳 r')).toBeNull()
    fireEvent.click(within(list).getByRole('button', { name: /2호차 엄지율/ }))
    expect(onPick).toHaveBeenCalledWith('2')
    fireEvent.click(screen.getByRole('button', { name: /한결대로 41/ }))
    expect(onStop).toHaveBeenCalledWith('n')
  })
})

/* ---------------- 표 곁의 옆 패널 ---------------- */

describe('DeskPanel — 첫 줄이 골라진 채 시작하는 표', () => {
  const panel = (startsOpen?: boolean) => (
    <DeskPanel title="노은결" closeLabel="닫기" onClose={() => {}} startsOpen={startsOpen}>
      본문
    </DeskPanel>
  )

  it('화면과 함께 열린 패널은 초점을 가져가지 않고, 눌러서 연 패널은 가져간다', () => {
    const { unmount } = render(panel(true))
    expect(document.activeElement).toBe(document.body)
    unmount()
    const { container } = render(panel())
    expect(document.activeElement).toBe(container.querySelector('.kit-desk-panel-body'))
  })
})
