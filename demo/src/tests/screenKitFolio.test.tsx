import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FolioIndex, FolioWall } from '@skills/screen-kit/assets/ScreenKitFolio'
import { StudioScreen } from '../demos/screen-kit/StudioScreen'
import { NINE_SHOTS, SEAT_ART } from '../shared/seatArt'

const picture = { src: 'a.webp', width: 400, height: 300, alt: '의자 사진' }

/** 손실 압축 + 투명(VP8X)이나 VP8 webp의 크기 */
const sizeOf = (name: string) => {
  const file = readFileSync(resolve(__dirname, '../../public/photos/seats', name))
  if (file.toString('latin1', 12, 16) === 'VP8X') return [file.readUIntLE(24, 3) + 1, file.readUIntLE(27, 3) + 1]
  return [file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff]
}

describe('FolioWall', () => {
  it('작품마다 제 길이를 칸에 적고, 누르면 그 작품을 알린다', () => {
    const onOpen = vi.fn(({ event }: { event: { preventDefault: () => void } }) => event.preventDefault())
    render(<FolioWall label="작품" pad={1} onOpen={onOpen} items={[{ id: 'chair', name: '낮은 의자', note: '느티나무, 2026', href: '/chair', span: 7, picture }]} />)
    const item = within(screen.getByRole('list', { name: '작품' })).getByRole('listitem')
    expect(item.style.getPropertyValue('--span')).toBe('7')
    expect(item.style.getPropertyValue('--pad')).toBe('1')
    fireEvent.click(within(item).getByRole('link'))
    expect(onOpen.mock.calls[0][0]).toMatchObject({ id: 'chair' })
  })

  it('상세가 없는 작품은 링크가 아니다', () => {
    render(<FolioWall label="작품" items={[{ id: 'chair', name: '낮은 의자', note: '느티나무, 2026', span: 7, picture }]} />)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText('낮은 의자')).toBeInTheDocument()
  })
})

describe('FolioIndex', () => {
  it('해는 기계가 읽는 시각으로 적는다', () => {
    render(<FolioIndex label="이력" rows={[{ year: '2019', name: '여덟 자리', facts: ['속초'] }]} />)
    expect(screen.getByText('2019')).toHaveAttribute('datetime', '2019')
  })
})

describe('몇 자리(작업실) 데모', () => {
  it('적은 그림 크기가 파일과 같다 — 다르면 모형의 축척이 어긋난다', () => {
    for (const { src, width, height } of [...Object.values(SEAT_ART), ...Object.values(NINE_SHOTS)]) expect(sizeOf(src.split('/').pop()!), src).toEqual([width, height])
  })

  it('누르면 그 집의 제목으로 초점이 가고, 설계비는 자리 수에서 나온다', () => {
    render(<StudioScreen />)
    fireEvent.click(screen.getByRole('link', { name: /아홉 자리/ }))
    expect(screen.getByRole('heading', { level: 1, name: '아홉 자리' })).toHaveFocus()
    expect(screen.getByText('810만 원')).toBeInTheDocument()
    expect(screen.getByText('3.6㎡')).toBeInTheDocument()
    const near = screen.getByRole('list', { name: '바로 작은 집과 바로 큰 집' })
    expect(within(near).getAllByRole('link').map((link) => link.querySelector('strong')?.textContent)).toEqual(['여섯 자리', '열네 자리'])
  })

  it('가장 큰 집과 가장 작은 집에는 이웃이 하나다', () => {
    render(<StudioScreen />)
    fireEvent.click(screen.getByRole('link', { name: /마흔 자리/ }))
    expect(within(screen.getByRole('list', { name: '바로 옆 크기의 집' })).getAllByRole('link')).toHaveLength(1)
    fireEvent.click(screen.getByRole('link', { name: '지은 집' }))
    expect(screen.getByRole('list', { name: '지은 국숫집 일곱 채' })).toBeInTheDocument()
  })
})
