import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { ChatBar, ChatComposer, ChatPicks, ChatSide } from '@skills/screen-kit/assets/ScreenKitChat'
import { ChatScreen } from '../demos/screen-kit/ChatScreen'
import { cookPlan, coinWord, readNoodle, readPeople } from '../demos/screen-kit/chatData'
import { END_GRAMS } from '../shared/chatPhotos'

const composer = (more: Partial<Parameters<typeof ChatComposer>[0]> = {}) => {
  const calls = { onSend: vi.fn(), onStop: vi.fn(), onChange: vi.fn() }
  render(<ChatComposer value="두 명" busy={false} label="물어볼 말" placeholder="예" send={{ label: '보내기', icon: '↑' }} stopLabel="멈추기" {...calls} {...more} />)
  return { ...calls, input: screen.getByRole('textbox', { name: '물어볼 말' }) }
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('ChatComposer', () => {
  it('Enter는 보내고, 한글을 조합하는 Enter와 Shift+Enter는 보내지 않는다', () => {
    const { input, onSend } = composer()
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true })
    expect(onSend).not.toHaveBeenCalled()
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 13 })
    expect(onSend).toHaveBeenCalledTimes(1)
  })

  it('답을 만드는 동안 단추는 멈추기가 되고, Enter는 아무 일도 하지 않는다', () => {
    const { input, onSend, onStop } = composer({ busy: true })
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 13 })
    expect(onSend).not.toHaveBeenCalled()
    expect(onStop).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '멈추기' }))
    expect(onStop).toHaveBeenCalledTimes(1)
  })

  it('빈칸뿐이면 보내기가 잠긴다', () => {
    const { onSend } = composer({ value: '  ' })
    expect(screen.getByRole('button', { name: '보내기' })).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(screen.getByRole('button', { name: '보내기' }))
    expect(onSend).not.toHaveBeenCalled()
  })
})

describe('ChatPicks·ChatBar·ChatSide', () => {
  it('그림이 하나라도 없으면 글자 줄로 그린다', () => {
    render(<ChatPicks label="고를 것" picks={[{ id: 'a', name: '하나', art: { src: 'a.webp', width: 1, height: 1 } }, { id: 'b', name: '둘' }]} onPick={() => {}} />)
    expect(screen.getByRole('list', { name: '고를 것' })).toHaveAttribute('data-kind', 'text')
  })

  it('막대에 들어가지 않은 조각의 이름도 낭독된다', () => {
    render(<ChatBar label="시간" parts={[{ label: '삶기 3분', value: 3 }, { label: '헹구기 1분', value: 1 }]} />)
    expect(screen.getAllByRole('listitem').map((part) => part.textContent)).toEqual(['삶기 3분', '헹구기 1분'])
  })

  it('지난 대화가 없으면 한 줄만 적는다', () => {
    render(<ChatSide label="지난 대화" brand="한 줌" newChat="새 대화" onNew={() => {}} groups={[]} groupTitle={() => ''} onOpen={() => {}} empty="아직 없어요" />)
    expect(screen.getByText('아직 없어요')).toBeInTheDocument()
    expect(screen.queryByRole('list')).toBeNull()
  })
})

describe('한 줌 — 답의 셈', () => {
  it('적은 말에서 사람 수와 면을 읽는다', () => {
    expect(['소면으로 2명이 먹어요', '세 명이요', '혼자 먹어요', '3 people', '안녕하세요'].map(readPeople)).toEqual([2, 3, 1, 3, null])
    expect(['칼국수 두 그릇', '중면', '국수'].map(readNoodle)).toEqual(['kal', 'jung', null])
  })

  it('막대의 합이 제목의 시간과 같고, 고를 수 있는 양마다 그림이 있다', () => {
    for (const people of [1, 2, 3, 4])
      for (const portion of ['less', 'usual', 'more'] as const) {
        const plan = cookPlan({ people, portion, noodle: 'somyeon' })
        expect(plan.heat + plan.boil + plan.rinse).toBe(plan.total)
        expect(END_GRAMS).toContain(plan.grams)
      }
  })

  it('동전에 견준 말이 굵기를 따라 바뀐다', () => {
    expect([80, 100, 200, 300, 500].map((grams) => coinWord({ grams, lang: 'ko' }))).toEqual([
      '500원 동전보다 조금 가는',
      '500원 동전만 한',
      '500원 동전보다 조금 굵은',
      '500원 동전의 한 배 반쯤 되는',
      '500원 동전의 두 배쯤 되는',
    ])
  })
})

describe('ChatScreen', () => {
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

  it('고른 묶음이 말이 되고, 보내면 답이 온다', () => {
    vi.useFakeTimers()
    render(<ChatScreen />)
    fireEvent.click(screen.getByRole('button', { name: /^2명/ }))
    expect(screen.getByRole('textbox')).toHaveValue('소면으로 2명이 먹을 거예요')
    fireEvent.click(screen.getByRole('button', { name: '보내기' }))
    expect(screen.getByRole('button', { name: '답 멈추기' })).toBeInTheDocument()
    wait(900)
    wait(500)
    expect(screen.getByRole('heading', { name: /소면 200g/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: '넉넉히 125g' }))
    expect(screen.getByRole('heading', { name: /소면 250g/ })).toBeInTheDocument()
  })

  it('멈추면 거기까지 남고 다시 답하게 할 수 있다', () => {
    vi.useFakeTimers()
    render(<ChatScreen first="talk" />)
    fireEvent.click(screen.getByRole('button', { name: '멸치국물도 알려 줘' }))
    fireEvent.click(screen.getByRole('button', { name: '답 멈추기' }))
    wait(3000)
    expect(screen.getByText('여기서 멈췄어요')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: '다시 답하기' }).at(-1)!)
    wait(900)
    wait(500)
    // 앞에서 말한 두 명을 이어 쓴다
    expect(screen.getByRole('heading', { name: '국물은 물 1.2L에 멸치 20마리면 돼요.' })).toBeInTheDocument()
  })

  it('끊긴 답은 다시 시도로 살아난다', () => {
    vi.useFakeTimers()
    render(<ChatScreen />)
    fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: /냉면사리/ }))
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
    wait(900)
    wait(500)
    expect(screen.getByRole('heading', { name: '끓는 물에 1분이면 돼요.' })).toBeInTheDocument()
  })

  it('보내기를 두 번 눌러도 멈추지 않고, 보낸 뒤 초점은 입력창에 있다', () => {
    vi.useFakeTimers()
    render(<ChatScreen first="talk" />)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '세 명이요' } })
    fireEvent.click(screen.getByRole('button', { name: '보내기' }))
    fireEvent.click(screen.getByRole('button', { name: '답 멈추기' }))
    expect(screen.queryByText('여기서 멈췄어요')).toBeNull()
    expect(screen.getByRole('textbox')).toHaveFocus()
  })

  it('첫 말을 보내 입력창이 바닥으로 옮겨 가도, 이어서 할 말을 눌러도 초점은 입력창에 있다', () => {
    vi.useFakeTimers()
    render(<ChatScreen />)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '두 명' } })
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', keyCode: 13 })
    expect(screen.getByRole('textbox')).toHaveFocus()
    wait(900)
    wait(500)
    fireEvent.click(screen.getByRole('button', { name: '멸치국물도 알려 줘' }))
    expect(screen.getByRole('textbox')).toHaveFocus()
  })

  it('앞의 답도 다시 하게 할 수 있다', () => {
    vi.useFakeTimers()
    render(<ChatScreen first="talk" />)
    fireEvent.click(screen.getByRole('button', { name: '멸치국물도 알려 줘' }))
    wait(900)
    wait(500)
    fireEvent.click(screen.getAllByRole('button', { name: '다시 답하기' })[0])
    expect(screen.queryByRole('heading', { name: /소면 200g/ })).toBeNull()
    wait(900)
    wait(500)
    expect(screen.getByRole('heading', { name: /소면 200g/ })).toBeInTheDocument()
  })

  it('답을 만드는 동안 다른 대화를 열어도 새 대화는 목록에 남고 답은 이어진다', () => {
    vi.useFakeTimers()
    render(<ChatScreen />)
    fireEvent.click(screen.getByRole('button', { name: /^4명/ }))
    fireEvent.click(screen.getByRole('button', { name: '보내기' }))
    const list = within(screen.getByRole('navigation'))
    fireEvent.click(list.getByRole('button', { name: /비빔국수/ }))
    wait(900)
    wait(500)
    fireEvent.click(list.getByRole('button', { name: /4명이 먹을/ }))
    expect(screen.getByRole('heading', { name: /소면 400g/ })).toBeInTheDocument()
  })
})
