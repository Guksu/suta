import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PlanColumns, planLines, type Plan } from '@skills/screen-kit/assets/ScreenKitPlans'
import { BenchScreen } from '../demos/screen-kit/BenchScreen'

const css = readFileSync(resolve(__dirname, '../../../skills/suta/patterns/screen-kit/assets/screen-kit-plans.css'), 'utf8')

const plan = ({ id, lines }: { id: string; lines: Plan['lines'] }): Plan => ({ id, name: `이름 ${id}`, fit: '한 줄', price: '10,000원', unit: '/ 달', action: <a href="#go">{id} 고르기</a>, lines })

describe('planLines — 요금제마다 같은 항목을 같은 차례로', () => {
  it('첫 요금제에 없는 항목도 모두의 줄에 서고, 없는 값은 비워 둔다', () => {
    const plans = [
      plan({ id: 'a', lines: [{ label: '시간', value: '낮' }] }),
      plan({ id: 'b', lines: [{ label: '보관', value: '서랍' }, { label: '시간', value: '밤' }] }),
    ]
    expect(planLines(plans)).toEqual([
      [{ label: '시간', value: '낮' }, { label: '보관' }],
      [{ label: '시간', value: '밤' }, { label: '보관', value: '서랍' }],
    ])
  })
})

describe('PlanColumns', () => {
  const plans = [plan({ id: 'a', lines: [{ label: '시간', value: '낮' }] }), plan({ id: 'b', lines: [{ label: '보관', value: '서랍' }] }), plan({ id: 'c', lines: [] })]

  it('권하는 요금제가 폰에서 먼저 열려 있고, 이름을 고르면 바뀐다', () => {
    render(<PlanColumns plans={plans} pick="b" pickLabel="추천" noneText="없음" tabsLabel="요금제 고르기" />)
    const tabs = within(screen.getByRole('radiogroup', { name: '요금제 고르기' })).getAllByRole('radio')
    expect(tabs.map((tab) => (tab as HTMLInputElement).checked)).toEqual([false, true, false])
    fireEvent.click(tabs[2])
    expect(tabs[2]).toBeChecked()
    expect(screen.getByRole('heading', { name: '이름 b 추천' })).toBeInTheDocument()
  })

  it('없는 항목은 "없음"으로 적고, 줄의 수를 CSS에 알려 바닥을 맞춘다', () => {
    const { container } = render(<PlanColumns plans={plans} pick="b" noneText="없음" tabsLabel="요금제" />)
    const columns = [...container.querySelectorAll('.kit-plan')]
    expect(columns.map((column) => [...column.querySelectorAll('dt')].map((term) => term.textContent))).toEqual([['시간', '보관'], ['시간', '보관'], ['시간', '보관']])
    expect(columns[2].querySelectorAll('dd[data-none]')).toHaveLength(2)
    expect(container.querySelector<HTMLElement>('.kit-plans')?.style.getPropertyValue('--kit-plans-lines')).toBe('2')
  })

  it('넓으면 줄을 subgrid로 맞추고, 폰에서는 고른 열만 남는다. 동작 줄이기를 지킨다', () => {
    expect(css).toMatch(/grid-template-rows: subgrid/)
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/)
    expect(Buffer.byteLength(css)).toBeLessThanOrEqual(46_080)
  })
})

describe('밀대방 요금제 데모', () => {
  it('매년으로 바꾸면 달 값이 내려가고 1년에 낼 돈이 적힌다', () => {
    render(<BenchScreen />)
    const own = screen.getByRole('heading', { name: /^내 자리/ }).closest('li') as HTMLElement
    expect(own).toHaveTextContent('240,000원')
    fireEvent.click(screen.getByRole('button', { name: /매년/ }))
    expect(own).toHaveTextContent('216,000원')
    expect(own).toHaveTextContent('1년 2,592,000원')
  })
})
