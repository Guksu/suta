import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { fitSize, longestEm, nameLines, refineFit, sideBearings, textEm, wordmarkSizes, WORDMARK_FIT } from '@skills/screen-kit/assets/fitText'
import { SiteHeroBooking, SiteHeroHeader, SiteHeroObject, SiteHeroWordmark, panelColors, passBarVisible } from '@skills/screen-kit/assets/ScreenKitSiteHeroes'
import {
  SiteAnswer,
  SiteClosing,
  SiteDates,
  SiteEndFooter,
  SiteNames,
  SitePlace,
  SiteRack,
  SiteRates,
  clockMark,
  onlyZerosBehind,
  sharedScale,
  siteMapView,
  siteNameEm,
  siteRackSizes,
  siteValueSizes,
} from '@skills/screen-kit/assets/ScreenKitSiteSections'
import { auditAll } from '../../../skills/suta/scripts/auditAll'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
const read = (file: string) => readFileSync(resolve(assetsDir, file), 'utf8')
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const photo = { src: 'kal.webp', alt: '' }
/** "min(18.4cqi, 276px)"에서 앞 수 */
const cqi = (length: string) => Number(/min\(([\d.]+)cqi/.exec(length)?.[1])

describe('fitText — 폭을 채우는 글자 크기', () => {
  it('한글 다섯 자는 한글 세 자보다 넓고, 띄어쓰기는 글자보다 좁다', () => {
    expect(textEm({ text: '성수국수집' })).toBeGreaterThan(textEm({ text: '국수집' }))
    expect(textEm({ text: '국 수' }) - textEm({ text: '국수' })).toBeLessThan(textEm({ text: '국' }))
  })

  it('자간은 글자마다 한 번씩 더해진다', () => {
    expect(textEm({ text: '국수', tracking: -0.05 })).toBeCloseTo(textEm({ text: '국수' }) - 0.1)
  })

  it('가장 긴 줄이 폭을 채운다 — 소수 자리는 내려 끊어 폭을 넘지 않는다', () => {
    const lines = ['성수', '국수집']
    const size = fitSize({ lines, inline: 87.5 })
    expect(size * longestEm({ lines })).toBeLessThanOrEqual(87.5)
    expect(size * longestEm({ lines })).toBeGreaterThan(86.5)
  })

  it('짧은 이름은 상한에 걸리고, 빈 이름은 0이다', () => {
    expect(wordmarkSizes(['페달']).wide).toBe(WORDMARK_FIT.wide.max)
    expect(fitSize({ lines: [''], inline: 95 })).toBe(0)
  })

  it('이름이 길수록 넓은 화면의 글자가 작아진다', () => {
    const sizes = ['성수 국수집', '한강 바퀴방 본점', '을지로 자전거 수리점'].map((name) => wordmarkSizes(nameLines(name)).wide)
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a))
  })

  it('그려 본 폭이 모자라면 키우고, 거의 맞으면 그대로 두고, 잴 수 없으면 받은 크기다', () => {
    expect(refineFit({ size: 100, measured: 800, available: 1000 })).toBe(125)
    expect(refineFit({ size: 100, measured: 998, available: 1000 })).toBe(100)
    expect(refineFit({ size: 100, measured: 0, available: 1000 })).toBe(100)
    expect(refineFit({ size: 100, measured: 500, available: 1000, max: 150 })).toBe(150)
  })

  it('첫 글자 앞과 끝 글자 뒤의 빈 자리를 글자 크기의 비로 돌려준다', () => {
    expect(sideBearings({ advance: 500, left: -4, right: 480, size: 100 })).toEqual({ start: 0.04, end: 0.2 })
  })
})

describe('구역 부품의 셈', () => {
  it('큰 값은 글자가 적을수록 크다', () => {
    const short = siteValueSizes({ value: '3', unit: '분', setting: 'sums' })
    const long = siteValueSizes({ value: '19,000', unit: '원', setting: 'sums' })
    expect(cqi(short.wide)).toBeGreaterThan(cqi(long.wide))
    expect(cqi(short.phone)).toBeGreaterThan(cqi(long.phone))
  })

  it('선반 숫자는 폭을 넘지 않는다', () => {
    for (const mark of ['5:30', '10:30', '12.28']) {
      const { wide, phone } = siteRackSizes({ mark, em: mark.length * 0.6 })
      expect(wide * mark.length * 0.6).toBeLessThanOrEqual(0.96)
      expect(phone * mark.length * 0.6).toBeLessThanOrEqual(0.97)
    }
  })

  it('물건 뒤가 0뿐일 때만 키 큰 물건을 허락한다 — 3이나 5가 가려지면 몇 시인지 읽히지 않는다', () => {
    const emOf = () => 0.6
    const seat = { size: 30, left: 60, width: 30, emOf }
    expect(onlyZerosBehind({ mark: '11:00', ...seat })).toBe(true)
    expect(onlyZerosBehind({ mark: '11:35', ...seat })).toBe(false)
  })

  it('한 줄의 물건은 가장 키가 큰 것에 맞춰 함께 줄어든다', () => {
    const tall = { width: 20, photo: { ...photo, width: 100, height: 300 }, limit: 30 }
    const low = { width: 20, photo: { ...photo, width: 300, height: 100 }, limit: 30 }
    expect(sharedScale([low])).toBe(1)
    expect(sharedScale([tall, low])).toBe(0.5)
    expect(sharedScale([{ ...tall, photo }])).toBe(1)
  })

  it('출발 역이 멀수록 폰 지도를 덜 키우고, 역을 모르면 CSS에 맡긴다', () => {
    const here = { x: 60, y: 50 }
    const near = siteMapView({ here, from: { x: 40, y: 45 } })
    const far = siteMapView({ here, from: { x: 5, y: 45 } })
    expect(near && far && near.zoom > far.zoom).toBe(true)
    expect(far?.zoom).toBeGreaterThanOrEqual(1)
    expect(siteMapView({ here })).toBeUndefined()
  })

  it('역이 오른쪽이면 가게 점을 왼쪽에 둔다', () => {
    expect(siteMapView({ here: { x: 30, y: 50 }, from: { x: 70, y: 50 } })?.at).toBeLessThan(50)
    expect(siteMapView({ here: { x: 60, y: 50 }, from: { x: 30, y: 50 } })?.at).toBeGreaterThan(50)
  })

  it('두 글자 이름이 바닥글을 뒤덮지 않게 폭의 아래 끝을 둔다', () => {
    expect(siteNameEm({ advance: 1.6, end: 0.05 })).toBe(3)
    expect(siteNameEm({ advance: 5, end: 0.05 })).toBeGreaterThan(4.5)
  })

  it('시각은 앞의 0 없이 보인다', () => {
    expect(clockMark('06:00')).toBe('6:00')
    expect(clockMark('10:30')).toBe('10:30')
  })
})

describe('첫 화면 부품', () => {
  it('붙는 머리는 첫 화면이 머리 높이보다 위로 올라간 뒤에 나온다', () => {
    const view = { top: 0, bottom: 900 }
    expect(passBarVisible({ hero: { top: -700, bottom: 65 }, view })).toBe(false)
    expect(passBarVisible({ hero: { top: -800, bottom: 63 }, view })).toBe(true)
    // 미리보기 틀처럼 안에서 스크롤되면 그 칸의 위 끝이 기준이다
    expect(passBarVisible({ hero: { top: -500, bottom: 260 }, view: { top: 200, bottom: 1000 } })).toBe(true)
  })

  it('색 면은 바탕과 글자색을 함께 정한다', () => {
    expect(panelColors({ panel: '#84190f' })).toEqual({ '--kit-site-panel': '#84190f', '--kit-site-on-panel': '#ffffff' })
  })

  it('이름이 그림인 첫 화면의 이름은 h1 하나이고 낱말마다 한 줄로 나뉜다', () => {
    render(<SiteHeroWordmark name="성수 국수집" object={photo} say={['아침 여섯 시에 끓여요']} />)
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading.textContent?.replace(/\s+/g, ' ').trim()).toBe('성수 국수집')
    expect(heading.querySelectorAll('span')).toHaveLength(2)
  })

  it('물건 하나 첫 화면의 고르는 줄은 폼이고, 고른 값을 넘긴다', () => {
    const onSubmit = vi.fn()
    render(
      <SiteHeroObject
        title={'매운 비빔\n국수'}
        object={photo}
        strip={{ groups: [{ name: 'size', legend: '양', options: [{ value: 's', label: '보통' }, { value: 'l', label: '곱빼기' }] }], price: '8,000원', submit: '담기', onSubmit }}
      />,
    )
    fireEvent.click(screen.getByRole('radio', { name: '곱빼기' }))
    fireEvent.submit(screen.getByRole('button', { name: /담기/ }).closest('form')!)
    expect((onSubmit.mock.calls[0]?.[0] as FormData).get('size')).toBe('l')
  })

  it('예약 띠의 칸은 창을 여는 버튼이다', () => {
    const onClick = vi.fn()
    render(<SiteHeroBooking photo={photo} title="속초점" cells={[{ label: '날짜', value: '1월 9일', onClick }]} submit="빈 시간 보기" />)
    fireEvent.click(screen.getByRole('button', { name: /날짜/ }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('사진 위에 얹은 머리는 붙는 머리를 함께 그린다', () => {
    const { container, rerender } = render(<SiteHeroHeader brand="성수 국수집" links={[{ label: '메뉴', href: '/' }]} />)
    expect(container.querySelector('.kit-site-pass')).not.toBeNull()
    rerender(<SiteHeroHeader over={false} brand="성수 국수집" links={[{ label: '메뉴', href: '/' }]} />)
    expect(container.querySelector('.kit-site-pass')).toBeNull()
  })
})

describe('아래쪽 구역 부품', () => {
  it('답이 달라지는 칸을 고르면 답이 낭독 영역에서 바뀐다', () => {
    render(
      <SiteAnswer
        title="언제 오세요?"
        legend="요일"
        options={[
          { value: 'mon', label: '월', labelRest: '요일', when: '월요일이면', answer: ['쉬는 날이에요'] },
          { value: 'tue', label: '화', labelRest: '요일', when: '화요일이면', answer: ['열한 시부터예요'] },
        ]}
      />,
    )
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('쉬는 날이에요')
    fireEvent.click(screen.getByRole('radio', { name: /화/ }))
    expect(status).toHaveTextContent('열한 시부터예요')
    expect(status).not.toHaveTextContent('쉬는 날이에요')
  })

  it('쉬는 날짜는 줄만 긋지 않고 글자로도 읽힌다', () => {
    render(<SiteDates title="이번 주에 끓이는 날" days={[{ date: '2027-01-05', mark: '1.5', note: '사골' }, { date: '2027-01-06', mark: '1.6', note: '쉬어요', closed: true }]} />)
    const items = screen.getAllByRole('listitem')
    expect(items[0]!.querySelector('s')).toBeNull()
    expect(items[1]!.querySelector('s')).not.toBeNull()
    expect(items[1]).toHaveTextContent('쉬어요')
  })

  it('이름을 고르면 그 사진만 보인다', () => {
    const { container } = render(
      <SiteNames title="세 가지 면" legend="면" items={[{ value: 'a', name: '소면', say: '가늘어요', photo: { src: 'a.webp', alt: '' } }, { value: 'b', name: '칼국수', say: '넓어요', photo: { src: 'b.webp', alt: '' } }]} />,
    )
    fireEvent.click(screen.getByRole('radio', { name: /칼국수/ }))
    const shown = container.querySelectorAll('.kit-site-photo[data-on]')
    expect(shown).toHaveLength(1)
    expect(shown[0]!.querySelector('img')).toHaveAttribute('src', 'b.webp')
  })

  it('선반의 숫자는 낭독할 말을 따로 갖고, 물건 사진은 읽지 않는다', () => {
    render(
      <SiteRack
        title="하루 두 번 삶아요"
        rows={[{ mark: '11:00', label: '오전 열한 시', goods: [{ name: '잔치국수', photo, width: 26, phoneWidth: 56 }, { name: '손만두', photo, width: 22, phoneWidth: 40 }] }]}
      />,
    )
    expect(screen.getByRole('heading', { level: 3 })).toHaveAccessibleName(/오전 열한 시/)
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('값 표는 이름과 값의 짝이다', () => {
    const { container } = render(<SiteRates title="별실" items={[{ name: '두 시간', detail: '여덟 명까지', value: '40,000원' }]} />)
    const row = container.querySelector('dl > div') as HTMLElement
    expect(within(row).getByText('두 시간').tagName).toBe('DT')
    expect(row.querySelectorAll('dd')).toHaveLength(2)
  })

  it('주소가 있을 때만 복사 버튼이 있다', () => {
    const map = <svg viewBox="0 0 1600 1000" />
    const labels = [{ text: '성수 국수집', x: 60, y: 50, kind: 'here' as const }]
    const { rerender } = render(<SitePlace title={'연무장길\n48'} map={map} mapLabel="가게 둘레 지도" labels={labels} address="서울 성동구 연무장길 48" />)
    expect(screen.getByRole('button', { name: /주소 복사/ })).toBeInTheDocument()
    rerender(<SitePlace title={'연무장길\n48'} map={map} mapLabel="가게 둘레 지도" labels={labels} />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('닫는 장면은 채운 버튼을 하나만 두고, 바닥글에는 이름이 링크로 선다', () => {
    const { container } = render(
      <div className="kit-screen">
        <main>
          <SiteClosing title={'내일도\n여섯 시에 끓여요'} action={{ label: '포장 주문', href: '/order' }} links={[{ label: '오시는 길', href: '/way' }]} />
        </main>
        <SiteEndFooter name="성수 국수집" links={[{ label: '메뉴', href: '/' }]} />
      </div>,
    )
    expect(container.querySelectorAll('.kit-site-closing .kit-button')).toHaveLength(1)
    expect(within(screen.getByRole('contentinfo')).getAllByRole('link', { name: '성수 국수집' })).toHaveLength(1)
  })
})

describe('새 부품 파일의 검사', () => {
  const FILES = ['screen-kit-site-heroes.css', 'ScreenKitSiteHeroes.tsx', 'screen-kit-site-sections.css', 'ScreenKitSiteSections.tsx', 'fitText.ts']

  it('레이아웃·모션 검사에 걸리는 것이 없다', () => {
    const findings = auditAll(FILES.map((file) => ({ file, text: read(file) })))
    expect(findings.map((finding) => `${finding.file}:${finding.line} ${finding.rule}`)).toEqual([])
  })

  it('화면 폭 단위와 미디어 폭 쿼리를 쓰지 않는다 — 미리보기 틀 안에서도 폰 꼴이 맞게 나온다', () => {
    for (const file of FILES.filter((name) => name.endsWith('.css'))) {
      const css = stripComments(read(file))
      expect(css, file).not.toMatch(/\d(?:vw)\b/)
      expect(css, file).not.toMatch(/@media[^{]*width/)
      expect(css, file).toMatch(/@media \(prefers-reduced-motion: reduce\)/)
    }
  })

  it('래퍼가 쓰는 클래스가 모두 CSS에 있다', () => {
    const css = ['screen-kit-site.css', ...FILES.filter((name) => name.endsWith('.css'))].map(read).join('\n')
    for (const file of FILES.filter((name) => name.endsWith('.tsx'))) {
      const tsx = read(file).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
      const used = new Set([...tsx.matchAll(/(?<!-)\bkit-site-[a-z-]*[a-z]\b/g)].map(([name]) => name))
      expect([...used].filter((name) => !new RegExp(`\\.${name}(?![\\w-])`).test(css)), file).toEqual([])
    }
  })

  it('첫 화면 버튼의 호버·눌림 색은 채움 색을 정한 꼴에서만 다시 섞는다 — 정하지 않은 꼴은 버튼이 투명해진다', () => {
    const css = read('screen-kit-site.css')
    expect(css).not.toMatch(/\.kit-site-hero\[data-layout\]\s+\.kit-site-hero-button:(hover|active)/)
  })
})
