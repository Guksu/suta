import { describe, expect, it } from 'vitest'
import { atEnd, barLabels, canStop, chatBuckets, composerState, enterAction, needsRows, outsideAlign, questionOffset, textWidth } from '@skills/screen-kit/assets/chatLog'

describe('enterAction — Enter가 하는 일', () => {
  const enter = { key: 'Enter', shiftKey: false, isComposing: false, keyCode: 13, touch: false }

  it('Enter는 보내고, Shift+Enter는 줄을 바꾼다', () => {
    expect(enterAction(enter)).toBe('send')
    expect(enterAction({ ...enter, shiftKey: true })).toBe('newline')
  })

  it('한글을 조합하는 동안의 Enter는 글자를 확정할 뿐 보내지 않는다', () => {
    expect(enterAction({ ...enter, isComposing: true })).toBe('none')
    // 사파리는 조합을 끝내는 Enter에서 isComposing이 이미 false이고 keyCode만 229다
    expect(enterAction({ ...enter, keyCode: 229 })).toBe('none')
  })

  it('화면 자판에는 Shift가 불편하므로 폰의 Enter는 줄을 바꾼다', () => {
    expect(enterAction({ ...enter, touch: true })).toBe('newline')
  })

  it('다른 키는 건드리지 않는다', () => {
    expect(enterAction({ ...enter, key: 'a', keyCode: 65 })).toBe('none')
  })
})

describe('composerState — 보내기 자리', () => {
  it('빈칸뿐이면 잠기고, 글이나 붙인 것이 있으면 보낸다', () => {
    expect(composerState({ text: ' \n ', attached: 0, busy: false })).toBe('empty')
    expect(composerState({ text: '2명', attached: 0, busy: false })).toBe('send')
    expect(composerState({ text: '', attached: 1, busy: false })).toBe('send')
  })

  it('답을 만드는 동안에는 다음 말을 적고 있어도 멈추기다', () => {
    expect(composerState({ text: '다음 말', attached: 0, busy: true })).toBe('stop')
  })
})

describe('chatBuckets — 지난 대화를 날짜로 묶기', () => {
  const now = new Date(2026, 11, 30, 9)
  const chat = (id: string, ...at: [number, number, number, number?]) => ({ id, at: new Date(at[0], at[1], at[2], at[3] ?? 12) })

  it('오늘, 지난 7일, 달 차례로 묶고 안에서는 새것이 위다', () => {
    const groups = chatBuckets({
      chats: [chat('nov', 2026, 10, 3), chat('week', 2026, 11, 24), chat('early', 2026, 11, 30, 7), chat('late', 2026, 11, 30, 8), chat('dec', 2026, 11, 2), chat('old', 2025, 11, 9)],
      now,
    })
    expect(groups.map(({ kind, month, chats }) => [kind, month, chats.map(({ id }) => id)])).toEqual([
      ['today', undefined, ['late', 'early']],
      ['week', undefined, ['week']],
      ['month', '2026-12', ['dec']],
      ['month', '2026-11', ['nov']],
      ['month', '2025-12', ['old']],
    ])
  })

  it('시각이 아니라 날짜로 센다 — 어젯밤 것은 오늘이 아니다', () => {
    expect(chatBuckets({ chats: [chat('night', 2026, 11, 29, 23)], now })[0].kind).toBe('week')
    expect(chatBuckets({ chats: [chat('seven', 2026, 11, 23, 0)], now })[0].kind).toBe('week')
    expect(chatBuckets({ chats: [chat('eight', 2026, 11, 22, 23)], now })[0].kind).toBe('month')
  })

  it('빈 묶음은 만들지 않는다', () => {
    expect(chatBuckets({ chats: [], now })).toEqual([])
  })
})

describe('atEnd — 맨 아래에 있는가', () => {
  it('조금 떠 있어도 맨 아래로 본다', () => {
    expect(atEnd({ scrollTop: 600, clientHeight: 400, scrollHeight: 1000 })).toBe(true)
    expect(atEnd({ scrollTop: 560, clientHeight: 400, scrollHeight: 1000 })).toBe(true)
    expect(atEnd({ scrollTop: 400, clientHeight: 400, scrollHeight: 1000 })).toBe(false)
  })
})

describe('barLabels — 막대 조각에 글자가 들어가는가', () => {
  it('들어가는 조각만 안에 적는다', () => {
    const parts = [
      { label: '물 끓이기 8분', value: 8 },
      { label: '삶기 3분', value: 3 },
      { label: '헹구기 1분', value: 1 },
    ]
    expect(barLabels({ parts, width: 720 })).toEqual([true, true, false])
    expect(barLabels({ parts, width: 300 })).toEqual([true, false, false])
  })

  it('폭을 아직 모르면 모두 밖에 적는다', () => {
    expect(barLabels({ parts: [{ label: '삶기', value: 1 }], width: 0 })).toEqual([false])
  })

  it('한글은 한 칸, 로마자와 숫자는 그보다 좁게 센다', () => {
    expect(textWidth({ text: '삶기', size: 14 })).toBeGreaterThan(textWidth({ text: 'ab', size: 14 }))
  })
})

describe('누르고 읽는 동안의 자리', () => {
  it('짧은 질문은 창 맨 위에, 창의 절반을 넘는 질문은 끝이 가운데에 온다', () => {
    expect(questionOffset({ question: 100, view: 600 })).toBe(0)
    expect(questionOffset({ question: 700, view: 600 })).toBe(400)
  })

  it('보낸 직후의 멈추기는 흘려보낸다', () => {
    expect(canStop({ sentAt: 1000, now: 1150 })).toBe(false)
    expect(canStop({ sentAt: 1000, now: 1500 })).toBe(true)
    expect(canStop({ sentAt: null, now: 10 })).toBe(true)
  })

  it('막대 밖의 이름은 자기 조각 쪽에 선다', () => {
    expect(outsideAlign([false, true, true])).toBe('start')
    expect(outsideAlign([true, true, false])).toBe('end')
    expect(outsideAlign([false, true, false])).toBe('between')
  })
})

describe('needsRows — 막대를 줄로 세울 때', () => {
  it('밖에 적을 이름이 셋부터면 어느 조각의 이름인지 알 수 없다', () => {
    expect(needsRows([true, false, false, false])).toBe(true)
    expect(needsRows([false, false, false])).toBe(true)
  })
  it('둘까지는 막대 아래에 적는다', () => {
    expect(needsRows([false, true, false])).toBe(false)
    expect(needsRows([true, true])).toBe(false)
    expect(needsRows([])).toBe(false)
  })
})
