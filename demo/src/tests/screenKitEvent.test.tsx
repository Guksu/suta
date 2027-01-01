import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EventWay, LongLine, PlaceProgram } from '@skills/screen-kit/assets/ScreenKitEvent'
import { EventScreen } from '../demos/screen-kit/EventScreen'
import { SHOPS, SHOP_IDS, SLOTS, SPOTS, leftAt, timeOf } from '../demos/screen-kit/tableEvent'

const css = readFileSync(resolve(__dirname, '../../../skills/suta/patterns/screen-kit/assets/screen-kit-event.css'), 'utf8')
const PUBLIC = resolve(__dirname, '../../public')

const stops = ['a', 'b', 'c'].map((id) => ({ id, at: `${id} m`, name: `이름 ${id}`, note: '국수', src: `${id}.webp` }))
const line = { stops, label: '늘어선 차례', size: { width: 600, height: 820 }, moveLabels: { start: '앞으로', end: '뒤로' } }

describe('LongLine', () => {
  it('고를 수 있으면 칸이 버튼이고 고른 칸이 눌려 있다', () => {
    const onPick = vi.fn()
    render(<LongLine {...line} value="b" onPick={onPick} />)
    const picks = within(screen.getByRole('list', { name: '늘어선 차례' })).getAllByRole('button')
    expect(picks.map((pick) => pick.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false'])
    expect(picks[0]).toHaveAccessibleName('a m 이름 a 국수')
    fireEvent.click(picks[2])
    expect(onPick).toHaveBeenCalledWith('c')
  })

  it('고를 수 없으면 버튼이 없고, 넘기는 칸이 키보드 초점을 받는다', () => {
    render(<LongLine {...line} />)
    const list = screen.getByRole('list', { name: '늘어선 차례' })
    expect(within(list).queryByRole('button')).toBeNull()
    expect(list).toHaveAttribute('tabindex', '0')
  })

  it('넘길 것이 남은 쪽의 버튼만 보인다', () => {
    const { container } = render(<LongLine {...line} />)
    const track = container.querySelector('ol')!
    Object.defineProperties(track, { clientWidth: { value: 400 }, scrollWidth: { value: 1000 } })
    const shown = () => [...container.querySelectorAll<HTMLButtonElement>('.kit-longline-move')].map((button) => !button.hidden)
    track.scrollLeft = 0
    fireEvent.scroll(track)
    expect(shown()).toEqual([false, true])
    track.scrollLeft = 300
    fireEvent.scroll(track)
    expect(shown()).toEqual([true, true])
    track.scrollLeft = 600
    fireEvent.scroll(track)
    expect(shown()).toEqual([true, false])
  })
})

describe('PlaceProgram · EventWay', () => {
  it('지난 것과 지금 하는 것을 글자로 말한다', () => {
    const session = { time: '12:50', note: '안내' }
    render(<PlaceProgram nowText="지금 해요" overText="끝남" places={[{ id: 'x', name: '앞자리', sessions: [{ ...session, id: '1', title: '반죽', state: 'over' }, { ...session, id: '2', title: '썰기', state: 'now' }, { ...session, id: '3', title: '맛보기', state: 'open' }] }]} />)
    expect(screen.getAllByRole('heading', { level: 4 }).map((title) => title.textContent)).toEqual(['반죽, 끝남', '썰기', '맛보기'])
    expect(screen.getAllByText('지금 해요')).toHaveLength(1)
  })

  it('점은 실제 거리의 비에 선다', () => {
    render(<EventWay label="길" points={[{ at: 0, mark: '0 m', name: '입구' }, { at: 0.5, mark: '60 m', name: '물' }]} />)
    expect(screen.getAllByRole('listitem').map((point) => point.style.getPropertyValue('--at'))).toEqual(['0', '0.5'])
  })

  it('점의 이름은 다음 점까지의 폭을 넘지 않고, 마지막 둘은 사이를 나눠 갖는다', () => {
    render(<EventWay label="길" points={[0, 0.2, 0.6, 1].map((at) => ({ at, mark: `${at}`, name: '곳' }))} />)
    expect(screen.getAllByRole('listitem').map((point) => Number(point.style.getPropertyValue('--room')))).toEqual([0.2, 0.4, 0.2, 0.2].map((room) => expect.closeTo(room)))
  })
})

describe('긴 상 데모', () => {
  it('그림 열두 조각이 있고 한 조각은 40KB 이하다', () => {
    expect(SHOPS).toHaveLength(12)
    for (const { src } of SHOPS) {
      const file = resolve(PUBLIC, src.replace(/^\/(suta\/)?/, ''))
      expect(existsSync(file), src).toBe(true)
      expect(readFileSync(file).length).toBeLessThanOrEqual(40_000)
    }
  })

  it('남은 수는 가게마다 여덟 회차 모두 있고 스무 자리를 넘지 않는다', () => {
    for (const shop of SHOP_IDS) for (const { id } of SLOTS) expect(leftAt({ shop, slot: id })).toBeLessThanOrEqual(20)
  })

  it('한 자리에서 여는 것끼리는 시각이 겹치지 않는다', () => {
    for (const { sessions } of SPOTS)
      for (const [day, list] of Object.entries(sessions) as ['16' | '17', readonly (readonly [string, string, string])[]][])
        list.forEach(([, from, to], index) => {
          expect(timeOf(day, to) > timeOf(day, from)).toBe(true)
          if (index) expect(timeOf(day, from) >= timeOf(day, list[index - 1][2])).toBe(true)
        })
  })

  it('가게 → 시간 → 사람 수를 고르면 낼 돈이 적히고, 잡으면 그 자리에서 알린다', () => {
    const { container } = render(<EventScreen />)
    fireEvent.click(screen.getByRole('button', { name: /들깨 한 말/ }))
    const order = within(screen.getByRole('group', { name: '자리 잡기' }))
    expect(order.getByRole('button', { name: '시간을 골라 주세요' })).toBeDisabled()
    fireEvent.click(order.getAllByRole('button', { name: /^17:00/ })[0])
    fireEvent.click(order.getByRole('button', { name: '어린이 늘리기' }))
    fireEvent.click(order.getByRole('button', { name: '45,000원 결제하기' }))
    expect(order.getByRole('status')).toHaveTextContent('16일 토 17:00, 어른 2명, 어린이 1명')
    expect(container.querySelector('.skd-event-order')).toHaveFocus()
  })

  it('고른 시간이 매진인 집으로 옮기면 시간을 다시 묻는다', () => {
    render(<EventScreen />)
    const order = within(screen.getByRole('group', { name: '자리 잡기' }))
    fireEvent.click(order.getAllByRole('button', { name: /^17:00/ })[0])
    expect(order.getByRole('button', { name: '36,000원 결제하기' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: /고추밭집/ }))
    expect(order.getByRole('button', { name: '시간을 골라 주세요' })).toBeDisabled()
  })

  it('여는 날에는 지금과 다음을, 끝난 뒤에는 표 버튼 없이 기록을 보인다', () => {
    const { rerender } = render(<EventScreen moment="running" />)
    expect(screen.getByText('두 번째 상')).toBeInTheDocument()
    expect(screen.getByText('지금 하고 있어요')).toBeInTheDocument()
    rerender(<EventScreen moment="over" />)
    expect(screen.queryByRole('link', { name: '자리 잡기' })).toBeNull()
    expect(screen.getByText('내년에 만나요')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: '자리 잡기' })).toBeNull()
  })
})

describe('screen-kit-event.css', () => {
  it('머리의 표 버튼은 폰에서도 사라지지 않는다 — 접히는 것은 메뉴뿐이다', () => {
    const base = css.slice(0, css.indexOf('@container'))
    expect(base).toMatch(/\.kit-event-nav \{\s*display: none;/)
    expect(base).not.toMatch(/\.kit-event-buy \{[^}]*display: none/)
  })
})
