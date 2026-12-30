import { cleanup, render, screen, within } from '@testing-library/react'
import { fitLines, peakCopy, peakDigits, peakFigure, peakMarks, peakMax, peakNameLines, peakPlaces, peakShare, peakSizes, peakTail, peakText, peakTitle, splitLines } from '@skills/screen-kit/assets/mediaPeak'
import { longestEm, textEm } from '@skills/screen-kit/assets/fitText'
import { ArticleLegs } from '@skills/screen-kit/assets/ScreenKitMediaArticle'
import { PeakHead, PeakRecord, PeakScene, PeakStand, PeakSteps } from '@skills/screen-kit/assets/ScreenKitMediaPeak'

/** 등산 기사 — 구간의 높이(m). 마지막 칸은 비워 둔다 */
const CLIMB = [120, 340, 610, 905, 1420, undefined]
const pic = (id: string) => ({ src: `/${id}.webp`, width: 440, height: 900, alt: '' })

afterEach(cleanup)

describe('기사의 값 줄 — 축척', () => {
  it('가장 큰 값이 축척의 끝이고, 빈칸은 세지 않는다', () => {
    expect(peakMax(CLIMB)).toBe(1420)
    expect(peakMax([undefined, undefined])).toBe(0)
    expect(peakMax([])).toBe(0)
  })

  it('막대의 높이는 값의 비 그대로다 — 0과 빈칸은 서지 않고, 축척을 넘거나 0 밑인 값은 끝에서 멈춘다', () => {
    expect(peakShare({ value: 710, max: 1420 })).toBe(0.5)
    expect(peakShare({ value: 0, max: 1420 })).toBe(0)
    expect(peakShare({ value: undefined, max: 1420 })).toBe(0)
    expect(peakShare({ value: 5, max: 0 })).toBe(0)
    expect(peakShare({ value: -3, max: 10 })).toBe(0)
    expect(peakShare({ value: 12, max: 10 })).toBe(1)
  })

  it('두 줄을 같은 축척으로 재면 높이의 차가 값의 차다', () => {
    const [mine, other] = [104, 88].map((value) => peakShare({ value, max: 104 }))
    expect((mine - other) * 104).toBeCloseTo(16, 1)
  })
})

describe('기사의 값 줄 — 앞글이 앉는 쪽', () => {
  it('앞쪽 막대가 낮으면 앞글이 그 위 빈자리에, 뒤쪽이 낮으면 뒤에 앉는다', () => {
    expect(peakCopy([0, 9, 14, 15, 18, 31, 67, 104, undefined])).toEqual({ side: 'start', under: peakShare({ value: 15, max: 104 }) })
    expect(peakCopy([900, 640, 410, 200, 90, 40]).side).toBe('end')
  })

  it('양쪽이 다 높으면 막대 위로 올라간다', () => {
    expect(peakCopy([80, 20, 10, 20, 90]).side).toBe('above')
    expect(peakCopy([50, 50, 50, 50]).side).toBe('above')
  })

  it('앞글이 덮는 칸의 가장 높은 막대를 돌려준다 — 앞글은 그 위에 선다', () => {
    const { side, under } = peakCopy(CLIMB)
    expect(side).toBe('start')
    expect(under).toBe(peakShare({ value: 610, max: 1420 }))
  })

  it('값이 하나도 없으면 막대 위로 올라간다', () => {
    expect(peakCopy([])).toEqual({ side: 'above', under: 0 })
    expect(peakCopy([undefined])).toEqual({ side: 'above', under: 0 })
  })
})

describe('기사의 구간 — 값만큼 커지는 숫자', () => {
  it('가장 작은 값이 작은 크기, 가장 큰 값이 큰 크기이고 그 사이는 값의 차만큼 벌어진다', () => {
    const sizes = peakSizes({ values: [15, 18, 31, 67, 104] })
    expect(sizes[0]).toBe(48)
    expect(sizes[4]).toBe(168)
    expect([...sizes].sort((a, b) => a - b)).toEqual(sizes)
    expect((sizes[3] - sizes[0]) / (sizes[4] - sizes[0])).toBeCloseTo((67 - 15) / (104 - 15), 1)
  })

  it('줄었다 느는 값은 숫자도 줄었다 는다', () => {
    const [first, low, last] = peakSizes({ values: [40, 10, 60] })
    expect(low).toBeLessThan(first)
    expect(last).toBeGreaterThan(first)
  })

  it('값이 모두 같거나 하나뿐이면 한 크기다', () => {
    expect(new Set(peakSizes({ values: [7, 7, 7] })).size).toBe(1)
    expect(peakSizes({ values: [7] })).toHaveLength(1)
    expect(peakSizes({ values: [] })).toEqual([])
  })

  it('자릿수가 긴 값은 여백 열을 넘지 않게 작아진다', () => {
    const [size] = peakSizes({ values: [12480, 3], room: 330 })
    expect(textEm({ text: peakText(12480), tracking: -0.05 }) * size).toBeLessThanOrEqual(330)
  })
})

describe('큰 글자의 줄과 크기', () => {
  it('줄을 나누면 가장 긴 줄이 가장 짧아지는 띄어쓰기에서 나눈다', () => {
    expect(splitLines({ text: '밟지 않은 두 줄', count: 2 })).toEqual(['밟지 않은', '두 줄'])
    expect(splitLines({ text: '정상까지 가지 않은 날의 기록', count: 3 })).toEqual(['정상까지', '가지 않은', '날의 기록'])
    expect(splitLines({ text: '등반', count: 3 })).toEqual(['등반'])
  })

  it('폰의 줄은 글쓴이가 줄바꿈으로 정할 수 있고, 넓은 화면에서는 이어진다', () => {
    const { wide, phone } = peakTitle('Two rows\nleft standing')
    expect(wide.lines).toEqual(['Two rows left standing'])
    expect(phone.lines).toEqual(['Two rows', 'left standing'])
    expect(longestEm({ lines: phone.lines, tracking: -0.045 }) * phone.size).toBeLessThanOrEqual(82.1)
    render(<PeakHead title={'Two rows\nleft standing'} name="키" values={CLIMB.map((value, index) => ({ value, when: `${index}월` }))} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Two rows left standing')
  })

  it('긴 제목은 폰에서 네 줄까지 나눠 크게 서고, 넓은 화면의 두 줄은 막대를 첫 화면 밖으로 밀지 않게 작아진다', () => {
    const long = peakTitle('What a nib remembers after ten years in the same hand')
    expect(long.phone.lines).toHaveLength(4)
    expect(long.wide.lines).toHaveLength(2)
    expect(long.wide.max).toBeLessThan(peakTitle('꺼진 날').wide.max)
    expect(peakTitle('정상까지 간 날').phone.lines.length).toBeLessThanOrEqual(3)
  })

  it('넉넉히 크게 서는 가장 적은 줄 수를 고른다', () => {
    const room = { inline: 86, max: 12.2, enough: 8, most: 2 }
    expect(fitLines({ text: '밟지 않은 두 줄', ...room }).lines).toHaveLength(1)
    const long = fitLines({ text: '정상까지 가지 않기로 한 사람들의 겨울 능선', ...room })
    expect(long.lines).toHaveLength(2)
    for (const line of long.lines) expect(textEm({ text: line }) * long.size).toBeLessThanOrEqual(86 + 0.2)
  })

  it('짧은 말은 정해 둔 가장 큰 크기에서 멈춘다', () => {
    expect(fitLines({ text: '둘', inline: 86, max: 12.2, enough: 8, most: 2 }).size).toBe(12.2)
  })
})

describe('절정의 값', () => {
  it('두 자리 값은 가장 큰 크기로, 다섯 자리 값은 단위까지 폭 안에 들게 작아진다', () => {
    const short = peakFigure({ value: '31', unit: 'cm' })
    const long = peakFigure({ value: '12,480', unit: 'km' })
    expect(long.wide).toBeLessThan(short.wide)
    expect(long.phone).toBeLessThan(short.phone)
    expect(textEm({ text: '12,480' }) * long.phone).toBeLessThan(90)
  })

  it('값은 천 단위마다 쉼표를 찍고 소수는 그대로 둔다', () => {
    expect(peakText(1420)).toBe('1,420')
    expect(peakText(0.4)).toBe('0.4')
  })

  it('소수 자리는 한 줄 안에서 가장 긴 값에 맞춘다 — 0.6이 0.55 옆에 서지 않게', () => {
    expect(peakPlaces([0.6, 0.55, undefined, 1])).toBe(2)
    expect(peakPlaces(CLIMB)).toBe(0)
    expect(peakPlaces([])).toBe(0)
    expect(peakText(0.6, 2)).toBe('0.60')
    expect(peakText(1420, 0)).toBe('1,420')
  })

  it('쉼표와 단위의 꼬리만큼 아래를 비운다 — 숫자와 단위에 꼬리가 없으면 사진을 바로 딛는다', () => {
    expect(peakTail({ value: '31', unit: 'cm' })).toBe(0)
    expect(peakTail({ value: '0' })).toBe(0)
    const unit = peakTail({ value: '0', unit: 'kg' })
    const comma = peakTail({ value: '12,480', unit: 'cm' })
    expect(unit).toBeGreaterThan(0)
    expect(comma).toBeGreaterThan(unit)
    expect(peakTail({ value: '12,480', unit: 'kg' })).toBe(comma)
  })

  it('값 줄의 숫자는 칸이 많거나 자릿수가 길수록 작아진다 — 옆 칸과 붙지 않는다', () => {
    const few = peakDigits({ values: [3, 9, 20], columns: 3 })
    const many = peakDigits({ values: CLIMB, columns: 9 })
    expect(many).toBeLessThan(few)
    expect(textEm({ text: '1,420' }) * many).toBeLessThanOrEqual(100 / 9)
  })
})

describe('폰의 이름표', () => {
  it('칸에 다 들면 모두 보인다', () => {
    expect(peakMarks(['10월', '11월', '12월', '1월', '2월', '3월', '4월', '5월', '6월'])).toEqual(Array(9).fill(true))
    expect(peakMarks([])).toEqual([])
  })

  it('칸이 많으면 건너뛰며 보이되 첫 칸과 결말의 칸은 늘 보이고, 보이는 둘은 붙지 않는다', () => {
    const shown = peakMarks(Array.from({ length: 12 }, (_, index) => `${2014 + index}`))
    expect(shown[0]).toBe(true)
    expect(shown[11]).toBe(true)
    const at = shown.flatMap((show, index) => (show ? [index] : []))
    expect(at.length).toBeGreaterThan(3)
    for (const [index, place] of at.slice(1).entries()) expect(place - at[index]).toBeGreaterThanOrEqual(2)
  })

  it('막대의 이름이 길면 줄 수만큼 자리를 벌린다', () => {
    expect(peakNameLines(['남긴 줄', '밟은 줄'])).toBe(1)
    expect(peakNameLines(['우리'])).toBe(1)
    expect(peakNameLines(['His pen', 'A new one from the box'])).toBeGreaterThan(1)
  })
})

describe('기사의 값 줄과 절정 — 화면', () => {
  const values = CLIMB.map((value, index) => ({ value, when: `${index + 7}시`, detail: '00분', dateTime: `0${index + 7}:00`, photo: pic(`leg-${index}`) }))

  it('값이 있는 칸은 숫자와 사진이, 결말의 칸은 때만 서고 비었다고 읽힌다', () => {
    render(<PeakHead title="정상 앞에서 돌아선 날" say="능선에서 여섯 번 높이를 쟀다." name="지난 자리의 높이" unit="m" values={values} />)
    expect(screen.getByRole('heading', { level: 1, name: '정상 앞에서 돌아선 날' })).toBeInTheDocument()
    const line = screen.getByRole('figure')
    expect(line.querySelector('figcaption')).toHaveTextContent('지난 자리의 높이 m')
    const cells = within(line).getAllByRole('listitem')
    expect(cells).toHaveLength(6)
    expect(cells[4]).toHaveTextContent('1,420')
    expect(cells[4].querySelector('img')).not.toBeNull()
    expect(cells[5].querySelector('img')).toBeNull()
    expect(cells[5]).toHaveTextContent('아직 비어 있음')
    expect(cells[5].querySelector('time')).toHaveAttribute('datetime', '012:00')
  })

  it('0인 값은 숫자만 서고 사진이 없다', () => {
    render(<PeakHead title="물이 들어온 밤" name="물의 높이" unit="cm" values={[{ value: 0, when: '21시', photo: pic('a') }, { value: 30, when: '22시' }]} />)
    const [zero, bar] = screen.getAllByRole('listitem')
    expect(zero).toHaveTextContent('0')
    expect(zero.querySelector('img')).toBeNull()
    expect(bar.querySelector('.kit-peak-bar')).not.toBeNull() // 사진이 없는 자료는 칠한 막대로 선다
  })

  it('구간의 막대 둘은 머리와 같은 축척이고, 이름표는 첫 구간과 끝 구간에만 붙는다', () => {
    render(
      <PeakSteps
        names={['남긴 것', '손댄 것']}
        max={104}
        steps={[
          { when: '1월', value: 15, rival: 7, photo: pic('a'), rivalPhoto: pic('b'), text: '첫 달' },
          { when: '3월', value: 31, rival: 26, photo: pic('a'), rivalPhoto: pic('b'), text: '셋째 달' },
          { when: '5월', value: 104, rival: 88, photo: pic('a'), rivalPhoto: pic('b'), text: '다섯째 달' },
        ]}
      />,
    )
    const steps = document.querySelectorAll<HTMLElement>('.kit-peak-step')
    expect(steps).toHaveLength(3)
    expect([...steps].map((step) => step.querySelectorAll('.kit-peak-pair-name').length)).toEqual([2, 0, 2])
    const heights = [...steps[2].querySelectorAll<HTMLElement>('.kit-peak-pair > li')].map((bar) => bar.style.getPropertyValue('--share'))
    expect(heights).toEqual(['1', String(peakShare({ value: 88, max: 104 }))])
    expect(steps[1]).toHaveTextContent('손댄 것 26')
  })

  it('견줄 값이 없는 글은 막대 하나로 선다', () => {
    render(<PeakSteps names={['무게']} steps={[{ when: '첫 자루', value: 2, text: '가볍다' }, { when: '둘째 자루', value: 5, text: '무겁다' }]} />)
    const steps = document.querySelectorAll<HTMLElement>('.kit-peak-step')
    expect([...steps].map((step) => step.querySelectorAll('.kit-peak-pair > li').length)).toEqual([1, 1])
    expect(steps[1].querySelector<HTMLElement>('.kit-peak-pair > li')!.style.getPropertyValue('--share')).toBe('1')
  })

  it('절정은 값으로도 한마디로도 선다', () => {
    const { rerender } = render(<PeakScene photo={pic('peak')} value="31" unit="cm" when="6월 11일" dateTime="2026-06-11" note="남긴 줄의 키" />)
    expect(document.querySelector('.kit-peak-scene')).toHaveTextContent('31cm')
    expect(document.querySelector('.kit-peak-scene time')).toHaveAttribute('datetime', '2026-06-11')
    rerender(<PeakScene photo={pic('peak')} say="문은 잠겨 있지 않았다" />)
    expect(document.querySelector('.kit-peak-scene')).toHaveTextContent('문은 잠겨 있지 않았다')
    expect(document.querySelector('.kit-peak-figure')).toBeNull()
  })

  it('절정은 사진이 없어도 선다 — 막대와 같은 색의 면이 자리를 맡는다', () => {
    render(<PeakScene value="1,592" unit="m" when="12시 20분" />)
    const scene = document.querySelector('.kit-peak-scene')
    expect(scene).toHaveTextContent('1,592m')
    expect(scene).toHaveAttribute('data-bare')
    expect(scene?.querySelector('img')).toBeNull()
  })

  it('가려진 때도 낭독에는 남는다', () => {
    render(<PeakHead title="열두 해" name="획의 폭" unit="mm" values={Array.from({ length: 12 }, (_, index) => ({ value: index === 0 ? 0.6 : 0.55, when: `${2014 + index}` }))} />)
    const cells = screen.getAllByRole('listitem')
    expect(cells[0]).toHaveTextContent('0.60')
    expect(cells[1]).toHaveAttribute('data-skip')
    expect(cells[1]).toHaveTextContent('2015')
    expect(cells[11]).not.toHaveAttribute('data-skip')
  })

  it('둘째 값은 사진이 없어도 선다', () => {
    render(<PeakStand value="91" unit="cm" note="같은 날, 바로 옆" />)
    expect(document.querySelector('.kit-peak-stand')).toHaveTextContent('91cm')
    expect(document.querySelector('.kit-peak-stand img')).toBeNull()
  })

  it('기록은 제목이 표의 이름이 되고, 표는 자료 그대로다', () => {
    render(
      <PeakRecord title="산의 기록" note="높이는 지도에서 읽었다.">
        <ArticleLegs caption="구간마다의 높이" head={['때', '높이, m']} rows={[['7시', '120'], ['8시', 1420]]} />
      </PeakRecord>,
    )
    const record = screen.getByRole('region', { name: '산의 기록' })
    expect(within(record).getByRole('table', { name: '구간마다의 높이' })).toBeInTheDocument()
    expect(within(record).getAllByRole('row')).toHaveLength(3)
    expect(within(record).getByRole('cell', { name: '1,420' })).toBeInTheDocument() // 숫자로 넣으면 본문과 같은 쉼표가 붙는다
  })
})
