import { isHomeHash, keepHome, markHome, recallHome, sectionOf, type HomeMemory } from '../home/homeMemory'

// 패턴 페이지에서 뒤로 돌아오면 보던 자리로, 로고로 새로 들어오면 맨 위로

const SEEN: HomeMemory = { asked: 'clay', caseId: 'cart-edit', query: '모달', tier: 'core', open: true, gone: 'modal-dialog', y: 5200 }

beforeEach(() => {
  sessionStorage.clear()
  window.history.replaceState(null, '', '/suta/')
})

describe('첫 화면이 기억하는 자리', () => {
  it('떠났던 그 기록 칸(뒤로 가기·새로 고침)에서만 돌려준다', () => {
    const entry = markHome()
    keepHome({ entry, memory: SEEN })
    expect(recallHome()).toEqual(SEEN)
    window.history.replaceState(null, '', '/suta/')
    expect(recallHome()).toBeNull()
  })

  it('첫 화면을 두 번 거쳐도 칸마다 제 자리를 기억한다', () => {
    const first = markHome()
    keepHome({ entry: first, memory: SEEN })
    expect(markHome()).toBe(first)
    window.history.replaceState(null, '', '/suta/')
    const second = markHome()
    expect(second).not.toBe(first)
    keepHome({ entry: second, memory: { ...SEEN, asked: 'flower', query: '', y: 0 } })
    window.history.replaceState({ sutaHome: first }, '', '/suta/')
    expect(recallHome()).toEqual(SEEN)
  })

  it('표식은 그 칸에 있던 다른 상태와 주소를 건드리지 않는다', () => {
    window.history.replaceState({ other: 1 }, '', '/suta/#works')
    markHome()
    expect(window.history.state).toMatchObject({ other: 1 })
    expect(window.location.hash).toBe('#works')
  })

  it('저장된 글이 깨졌거나 모르는 값이면 처음부터 보인다', () => {
    const entry = markHome()
    sessionStorage.setItem(`suta-home:${entry}`, '{')
    expect(recallHome()).toBeNull()
    sessionStorage.setItem(`suta-home:${entry}`, JSON.stringify({ ...SEEN, asked: 'gone', tier: 'x', y: 'a' }))
    expect(recallHome()).toBeNull()
  })

  it('패턴·출처 페이지의 주소와 첫 화면 안 구역의 주소를 가른다', () => {
    expect(['', '#/', '#works', '#patterns'].map(isHomeHash)).toEqual([true, true, true, true])
    expect(['#/modal-dialog', '#/credits'].map(isHomeHash)).toEqual([false, false])
    expect(['', '#/', '#/credits', '#works', '#patterns'].map(sectionOf)).toEqual(['', '', '', 'works', 'patterns'])
  })
})
