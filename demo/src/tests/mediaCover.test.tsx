import { cleanup, render, screen, within } from '@testing-library/react'
import { IssueCover, IssuePages } from '@skills/screen-kit/assets/ScreenKitMediaCover'
import { MASTHEAD_FIT, mastheadFit, mastheadLines, mastheadSizes, textEm } from '@skills/screen-kit/assets/fitText'

const pic = { src: '/pot.webp', width: 2000, height: 1250, alt: '김이 오르는 냄비' }

afterEach(cleanup)

describe('제호가 표지인 홈 — 이름의 줄과 크기', () => {
  it('짧은 이름은 폰에서도 한 줄이다', () => {
    expect(mastheadLines('탐조일지')).toEqual(['탐조일지'])
    expect(mastheadLines('면 삶는 동안')).toEqual(['면 삶는 동안'])
  })

  it('긴 이름은 두 줄의 폭이 가장 비슷해지는 띄어쓰기에서 나눈다', () => {
    expect(mastheadLines('오래된 동네의 부엌')).toEqual(['오래된', '동네의 부엌'])
    expect(mastheadLines('While It Boils')).toEqual(['While', 'It Boils'])
  })

  it('한 줄로 정하면 긴 이름도 나누지 않고 한 줄에 맞게 작아진다', () => {
    expect(mastheadLines('While It Boils', 1)).toEqual(['While It Boils'])
    const { phone } = mastheadSizes('While It Boils', 1)
    expect(phone).toBeLessThan(mastheadSizes('While It Boils').phone)
    expect(textEm({ text: 'While It Boils' }) * phone).toBeLessThanOrEqual(MASTHEAD_FIT.phone.inline + 0.1)
  })

  it('띄어쓰기가 없는 긴 이름은 스스로 자르지 않고, 두 줄로 정했을 때만 가운데에서 나눈다', () => {
    expect(mastheadLines('도시농부의작은텃밭일기')).toEqual(['도시농부의작은텃밭일기'])
    expect(mastheadLines('탐조일지', 2)).toEqual(['탐조', '일지'])
    expect(mastheadLines('면 삶는 동안', 2)).toEqual(['면 삶는', '동안'])
    expect(mastheadLines('숲', 2)).toEqual(['숲'])
  })

  it('두 줄이면 폰에서 더 커지고, 넓은 화면의 크기와 글자 사이는 그대로다', () => {
    const one = mastheadSizes('탐조일지', 1)
    const two = mastheadSizes('탐조일지', 2)
    expect(two.phone).toBeGreaterThan(one.phone * 1.5)
    expect(two.phone).toBeLessThanOrEqual(mastheadFit(['탐조', '일지']).phone.max)
    expect({ wide: two.wide, spread: two.spread }).toEqual({ wide: one.wide, spread: one.spread })
  })

  it('넓은 화면과 폰의 크기가 이름을 본문 폭 안에 채운다', () => {
    for (const name of ['탐조일지', '면 삶는 동안', 'While It Boils', '숲', '그믐']) {
      const { wide, phone, spread } = mastheadSizes(name)
      const lines = mastheadLines(name)
      expect(textEm({ text: lines.join(' ') }) * wide, name).toBeLessThanOrEqual(MASTHEAD_FIT.wide.inline + 0.1)
      for (const line of lines) expect(textEm({ text: line }) * phone, name).toBeLessThanOrEqual(MASTHEAD_FIT.phone.inline + 0.1)
      expect(wide).toBeLessThanOrEqual(mastheadFit(lines).wide.max)
      expect(spread).toBeGreaterThanOrEqual(0)
    }
  })

  it('가장 큰 크기로도 폭이 남는 이름은 남은 폭을 글자 사이에 나누고, 너무 벌어지기 전에 멈춘다', () => {
    const short = mastheadSizes('탐조일지')
    expect(short.wide).toBe(MASTHEAD_FIT.wide.max)
    const filled = textEm({ text: '탐조일지' }) * short.wide + 3 * short.spread * short.wide
    expect(filled).toBeCloseTo(MASTHEAD_FIT.wide.inline, 0)
    expect(mastheadSizes('숲길').spread).toBeLessThanOrEqual(0.3)
    expect(mastheadSizes('숲').spread).toBe(0)
    expect(mastheadSizes('면 삶는 동안').spread).toBe(0)
  })

  it('두 글자 제호는 더 크게 서서 화면 폭의 7할을 넘긴다', () => {
    const { wide, phone, spread } = mastheadSizes('그믐')
    expect(textEm({ text: '그믐' }) * wide + spread * wide).toBeGreaterThan(70)
    expect(textEm({ text: '그믐' }) * phone).toBeGreaterThan(70)
    // 세 글자부터는 지금까지의 크기다
    expect(mastheadFit(['솥뚜껑'])).toEqual(MASTHEAD_FIT)
  })
})

describe('제호가 표지인 홈 — 짜임', () => {
  it('띄어쓰기 없는 이름을 두 줄로 나눠도 이름에 빈칸이 끼지 않는다', () => {
    render(<IssueCover name="탐조일지" phoneLines={2} issue="1월호" photo={pic} ground="#1e2222" lead={{ href: '/a', title: '기러기를 기다린 하루' }} />)
    const name = screen.getByRole('heading', { level: 1 })
    expect(name.textContent).toBe('탐조일지')
    expect(name.children).toHaveLength(2)
  })

  it('제호가 쪽의 제목이고, 대표 글과 나머지 글이 표지 안의 링크다', () => {
    render(
      <IssueCover
        name="면 삶는 동안"
        issue="2026년 별책"
        photo={pic}
        front={{ src: '/pot-front.webp' }}
        ink="light"
        ground="#1e2222"
        links={[{ label: '이번 호', href: '/journal' }]}
        linksLabel="주 메뉴"
        lead={{ href: '/a', title: '같은 면인데 집에서는 왜 다를까', lead: '여섯 집의 부엌에 갔다' }}
        leadMore="대표 글 읽기"
        stories={[{ href: '#broth', title: '멸치는 찬물에 넣는다' }, { href: '#dough', title: '새벽 네 시의 반죽' }]}
        storiesLabel="이번 호의 다른 글"
      />,
    )
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('면 삶는 동안')
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('같은 면인데 집에서는 왜 다를까')
    expect(within(screen.getByRole('list', { name: '이번 호의 다른 글' })).getAllByRole('link')).toHaveLength(2)
    expect(within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('link', { name: '이번 호' })).toBeInTheDocument()
    // 글자를 가리는 앞 사진은 뒤 사진과 같은 그림이라 두 번 낭독하지 않는다
    const images = [...document.querySelectorAll('img')]
    expect(images).toHaveLength(2)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(images[1].closest('.kit-cover-front')).toHaveAttribute('aria-hidden', 'true')
    expect(document.querySelector<HTMLElement>('.kit-issue')!.dataset).toMatchObject({ layout: 'cover', ink: 'light', foot: 'light' })
  })

  it('앞에 설 사진이 없으면 그리지 않고, 위와 아래의 글자색을 따로 줄 수 있다', () => {
    render(<IssueCover name="탐조일지" issue="1월호" photo={pic} ink="dark" footInk="light" ground="#333" lead={{ href: '/a', title: '기러기는 해가 지고 왔다' }} />)
    expect(document.querySelector('.kit-cover-front')).toBeNull()
    expect(document.querySelector('.kit-cover-lines')).toBeNull()
    expect(document.querySelector<HTMLElement>('.kit-issue')!.dataset).toMatchObject({ ink: 'dark', foot: 'light' })
  })
})

describe('글마다 다른 지면', () => {
  it('지면마다 제목이 링크이고, 재료에 맞는 꼴로 선다', () => {
    render(
      <IssuePages
        pages={[
          { kind: 'photo', id: 'broth', href: '/broth', title: '멸치는 찬물에 넣는다', photo: pic, body: ['처음부터 함께 끓인다.'] },
          { kind: 'set', href: '/top', title: '고명은 네 가지면 된다', items: [{ photo: pic, name: '대파', note: '흰 쪽만' }, { photo: pic, name: '애호박', note: '소금에 십 분' }] },
          { kind: 'quote', href: '/dough', title: '새벽 네 시의 반죽', photo: pic, quote: '손이 먼저 알아요.', who: '한지우, 주방' },
          { kind: 'figure', href: '/water', title: '면과 물의 비', value: '1 : 10', facts: [{ name: '면 100그램', text: '한 사람 몫' }, { name: '물 1리터', text: '붙지 않는 양' }] },
          { kind: 'list', href: '/home', title: '곁에 둘 것', photo: pic, items: ['냄비', '체', '얼음물'], ground: '#1e2222', ink: 'light' },
        ]}
      />,
    )
    const pages = [...document.querySelectorAll<HTMLElement>('.kit-page')]
    expect(pages.map(({ dataset }) => dataset.page)).toEqual(['photo', 'set', 'quote', 'figure', 'list'])
    expect(screen.getAllByRole('heading', { level: 2 }).map((node) => within(node).getByRole('link').getAttribute('href'))).toEqual(['/broth', '/top', '/dough', '/water', '/home'])
    expect(pages[0].id).toBe('broth')
    expect(screen.getByText('손이 먼저 알아요.').closest('blockquote')).toBeTruthy()
    expect(document.querySelectorAll('.kit-page-set > li')).toHaveLength(2)
    expect(document.querySelectorAll('.kit-page-list > li')).toHaveLength(3)
    // 값은 풀이와 함께 읽힌다
    expect([...document.querySelectorAll('.kit-page-facts dt')].map((node) => node.textContent)).toEqual(['면 100그램', '물 1리터'])
  })

  it('사진 지면은 좌우를 번갈아 앉고, 정해 준 쪽이 있으면 그대로다', () => {
    const page = (href: string, side?: 'start' | 'end') => ({ kind: 'photo' as const, href, title: href, photo: pic, side })
    render(<IssuePages pages={[page('/a'), page('/b'), page('/c', 'end'), page('/d')]} />)
    expect([...document.querySelectorAll<HTMLElement>('.kit-page')].map(({ dataset }) => dataset.side)).toEqual(['end', 'start', 'end', 'start'])
  })

  it('묶음에 이름이 있으면 그 이름이 구역의 제목이 되고 지면의 제목은 한 단계 내려간다', () => {
    render(
      <IssuePages
        title="물이 끓으면"
        ground="#1d2222"
        ink="light"
        pages={[{ kind: 'photo', href: '/a', title: '소면은 삼 분', photo: pic }]}
      />,
    )
    const part = screen.getByRole('region', { name: '물이 끓으면' })
    expect(within(part).getByRole('heading', { level: 2 }).textContent).toBe('물이 끓으면')
    expect(within(part).getByRole('heading', { level: 3 }).textContent).toBe('소면은 삼 분')
    expect(part.dataset.ink).toBe('light')
    expect(part.style.getPropertyValue('--kit-pages-ground')).toBe('#1d2222')
  })
})
