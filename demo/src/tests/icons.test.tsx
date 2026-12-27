import { render } from '@testing-library/react'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { hasSolid, ICONS, iconSvg, SOLID_ICONS, type IconName } from '@skills/layout-principles/assets/icons'

describe('layout-principles 아이콘 한 벌', () => {
  it('모든 아이콘이 24 격자의 도형을 하나 이상 갖는다', () => {
    for (const [name, nodes] of Object.entries(ICONS)) {
      expect(nodes.length, name).toBeGreaterThan(0)
      for (const [tag, attrs] of nodes) expect(Object.keys(attrs).length, `${name} ${tag}`).toBeGreaterThan(0)
    }
  })

  it('커머스 앱의 하단 탭·머리·상품 행에 필요한 이름을 모두 갖는다', () => {
    const needed = ['home', 'category', 'search', 'heart', 'user', 'cart', 'bell', 'settings', 'chevron-left', 'chevron-right', 'close', 'plus', 'minus', 'star', 'share', 'trash']
    for (const name of needed) expect(ICONS).toHaveProperty(name)
  })

  it('게이미피케이션 앱의 순위·배지·출석·연속 기록에 필요한 이름을 모두 갖는다 — 이모지 메달·불꽃 대신', () => {
    const needed = ['trophy', 'medal', 'lock', 'flame', 'calendar-check', 'footprints', 'chart', 'gift', 'point', 'check']
    for (const name of needed) expect(ICONS).toHaveProperty(name)
  })

  it('학습 홈·커뮤니티의 연속 기록·재생·잠김·글쓰기·반응·저장·공유·아바타 자리에 필요한 이름을 모두 갖는다', () => {
    const needed = ['flame', 'play', 'lock', 'check', 'pencil', 'message', 'heart', 'bookmark', 'share', 'user', 'more']
    for (const name of needed) expect(ICONS).toHaveProperty(name)
  })

  it('은행 거래 행의 분류(교통·카드·이체·장보기·통신·저축·입금·은행)마다 다른 모양을 갖는다 — 모든 행에 같은 아이콘을 두지 않게', () => {
    const needed = ['bus', 'credit-card', 'arrow-left-right', 'shopping-basket', 'smartphone', 'piggy-bank', 'wallet', 'landmark', 'coffee', 'utensils']
    for (const name of needed) expect(ICONS).toHaveProperty(name)
  })

  it('뜻이 있으면 role="img"와 이름, 장식이면 aria-hidden — 채움은 fill만 바꾼다', () => {
    const labelled = iconSvg({ name: 'cart', label: '장바구니 "3"' })
    expect(labelled).toContain('role="img"')
    expect(labelled).toContain('aria-label="장바구니 &quot;3&quot;"')
    expect(labelled).toContain('fill="none"')
    const decorative = iconSvg({ name: 'heart', filled: true, size: 20 })
    expect(decorative).toContain('aria-hidden="true"')
    expect(decorative).toContain('fill="currentColor"')
    expect(decorative).toContain('width="20"')
    expect(decorative).toContain('stroke-width="1.75"')
  })

  it('채운 모양에서 안쪽 선(가방 손잡이)과 구멍(집 문)은 바탕색으로 남겨 덩어리로 보이지 않는다', () => {
    // 채움이 같은 색이면 안쪽 선이 묻혀 가방이 검은 사각형이 된다(증권 웹 점검에서 하단 탭 "내 자산"이 그렇게 보였다)
    const cut = (svg: string) => svg.split('stroke:var(--icon-cutout').length - 1
    const hole = (svg: string) => svg.split('fill:var(--icon-cutout').length - 1
    expect(cut(iconSvg({ name: 'bag', filled: true }))).toBe(2)
    expect(hole(iconSvg({ name: 'home', filled: true }))).toBe(1)
    expect(cut(iconSvg({ name: 'heart', filled: true })) + hole(iconSvg({ name: 'heart', filled: true }))).toBe(0)
    expect(cut(iconSvg({ name: 'bag' })) + hole(iconSvg({ name: 'home' }))).toBe(0)
    // 바탕색으로 뚫는 것은 채운 면보다 나중에 그려야 덮이지 않는다
    for (const [name, parts] of Object.entries(SOLID_ICONS)) {
      const draws = parts.map(([, , draw = 'fill']) => draw)
      const firstCut = draws.findIndex((draw) => draw === 'cut' || draw === 'hole')
      // 트럭의 바퀴처럼 뚫은 자리 안에 다시 그리는 것은 있다 — 맨 앞이 뚫기이면 뚫을 면이 없다
      expect(firstCut, name).not.toBe(0)
    }
  })

  it('React 래퍼도 채울 때만 안쪽 선을 바탕색으로 그린다', () => {
    const filled = render(<Icon name="bag" filled />).container.querySelectorAll('path')
    expect([...filled].map((path) => path.style.stroke)).toEqual(['', 'var(--icon-cutout, #fff)', 'var(--icon-cutout, #fff)'])
    const home = render(<Icon name="home" filled />).container.querySelectorAll('path')
    expect(home[home.length - 1].style.fill).toBe('var(--icon-cutout, #fff)')
    const line = render(<Icon name="bag" />).container.querySelectorAll('path')
    expect([...line].every((path) => path.style.stroke === '')).toBe(true)
  })
})

describe('채운 아이콘 — 하단 탭 바의 꼴(고른 칸만 채움·늘 채움·알약)', () => {
  const svgOf = (markup: string) => {
    const host = document.createElement('div')
    host.innerHTML = markup
    return host.querySelector('svg') as SVGSVGElement
  }

  it('탭 바에 쓰는 이름은 모두 채운 꼴이 있다 — 하나라도 없으면 그 탭 바는 모두 선으로 그려진다', () => {
    const tabs: IconName[] = [
      ...(['home', 'category', 'search', 'heart', 'user', 'users', 'bag', 'cart', 'bell', 'settings', 'menu', 'star'] as const),
      ...(['receipt', 'message', 'clock', 'map-pin', 'calendar-check', 'chart', 'bowl', 'book', 'bookmark', 'coupon', 'wallet', 'credit-card'] as const),
      ...(['truck', 'package', 'gift', 'camera', 'play', 'plus', 'refresh', 'arrow-left-right', 'flame', 'shirt', 'coffee', 'pencil'] as const),
    ]
    for (const name of tabs) expect(hasSolid(name), name).toBe(true)
    expect(hasSolid('chevron-right')).toBe(false)
  })

  it('withSolid는 선과 채움을 한 SVG에 담고 처음에는 선만 보인다 — 속성 하나로 바꾸려면 둘 다 있어야 한다', () => {
    const svg = svgOf(iconSvg({ name: 'home', withSolid: true }))
    expect(svg.hasAttribute('data-solid')).toBe(true)
    const [line, solid] = [...svg.children]
    expect(svg.children).toHaveLength(2)
    expect(line.getAttribute('display')).toBeNull()
    expect(line.innerHTML).toBe(svgOf(iconSvg({ name: 'home' })).innerHTML)
    // CSS를 불러오지 않은 화면에서 선 위에 채움이 겹쳐 그려지지 않게
    expect(solid.getAttribute('display')).toBe('none')
    expect(solid.getAttribute('fill')).toBe('currentColor')
    expect(solid.innerHTML).toBe(svgOf(iconSvg({ name: 'home', filled: true })).innerHTML)
  })

  it('채운 꼴이 없는 이름에 withSolid를 주면 선만 그리고 표시도 남기지 않는다 — 탭 바가 그것을 보고 모두 선으로 돌아간다', () => {
    expect(iconSvg({ name: 'chevron-right', withSolid: true })).toBe(iconSvg({ name: 'chevron-right' }))
    expect(render(<Icon name="chevron-right" withSolid />).container.innerHTML).toBe(render(<Icon name="chevron-right" />).container.innerHTML)
  })

  it('채운 꼴이 없는 이름을 채우라고 하면 선 그대로 그린다 — 열린 선을 채우면 뜻 없는 덩어리가 된다', () => {
    expect(iconSvg({ name: 'filter', filled: true })).toBe(iconSvg({ name: 'filter' }))
    expect(render(<Icon name="filter" filled />).container.querySelector('svg')).toHaveAttribute('fill', 'none')
  })

  it('React 래퍼와 문자열 함수가 같은 도형을 그린다', () => {
    const shape = (svg: Element) => [...svg.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse')].map((node) => `${node.tagName} ${[...node.attributes].map(({ name, value }) => `${name}=${value.replace(/[\s;]+/g, '')}`).sort().join(' ')}`)
    for (const name of Object.keys(ICONS) as IconName[]) {
      const react = render(<Icon name={name} withSolid />).container.querySelector('svg') as SVGSVGElement
      expect(shape(react), name).toEqual(shape(svgOf(iconSvg({ name, withSolid: true }))))
    }
  })
})
