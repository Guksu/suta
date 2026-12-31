import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { FormEvent } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { Field, FieldGroup, FieldPair, NoPhoto, PageHead, PasswordField, PhotoFrame, ProductCell, SummaryPanel } from '@skills/screen-kit/assets/ScreenKit'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')

/** 가장 안쪽 규칙 블록(선택자 { 선언 })만 꺼낸다 — @media·@container 안의 규칙도 안쪽 블록이라 함께 나온다 */
const rulesOf = (css: string) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
    selectors: selector.split(',').map((part) => part.trim()),
    properties: body
      .split(';')
      .map((decl) => decl.split(':')[0].trim())
      .filter(Boolean),
  }))

describe('사진 틀과 콘텐츠 그림(.art)을 같은 요소에 쓴다', () => {
  // .art(content-art.css)가 그리는 데 쓰는 속성 — 틀이 이 속성을 덮으면 접시·그림이 사라지거나 가운데에서 벗어난다
  const ART_OWNED = ['display', 'background', 'background-color', 'background-image', 'aspect-ratio', 'border-radius', 'overflow', 'position']

  it.each(['screen-kit.css', 'screen-kit-app.css', 'screen-kit-list.css', 'screen-kit-form.css', 'screen-kit-detail.css', 'screen-kit-settings.css', 'screen-kit-dashboard.css', 'screen-kit-landing.css', 'screen-kit-cart.css'])('%s — .art에도 걸리는 틀 규칙은 .art가 그리는 속성을 건드리지 않는다', (file) => {
    const css = readFileSync(resolve(assetsDir, file), 'utf8')
    const offenders = rulesOf(css).flatMap(({ selectors, properties }) =>
      selectors
        // 선택자의 마지막 대상이 틀이고 .art를 빼지 않았으면 .art 요소에도 걸린다
        .filter((selector) => /\.kit-frame(?![\w-])[^\s>+~]*$/.test(selector) && !selector.includes(':not(.art)'))
        .flatMap((selector) => properties.filter((property) => ART_OWNED.includes(property)).map((property) => `${selector} → ${property}`)),
    )
    expect(offenders).toEqual([])
  })
})

describe('PhotoFrame·NoPhoto — 사진은 사진, 없으면 회색 칸 + 선 아이콘(그림으로 지어 채우지 않는다)', () => {
  it('PhotoFrame은 비율 틀의 img다', () => {
    render(<PhotoFrame src="/janchi.webp" alt="잔치국수" ratio="4 / 3" />)
    const img = screen.getByRole('img', { name: '잔치국수' })
    expect(img.tagName).toBe('IMG')
    expect(img).toHaveClass('kit-frame')
    expect(img.style.getPropertyValue('--kit-frame-ratio')).toBe('4 / 3')
  })

  it('NoPhoto는 같은 틀의 옅은 회색 칸 + 선 아이콘이고 장식이라 낭독기에서 숨긴다 — 콘텐츠 그림(.art)이 아니다', () => {
    const { container } = render(<NoPhoto icon={<svg data-testid="utensils" />} />)
    const cell = container.querySelector('.kit-cell-none')
    expect(cell).toHaveClass('kit-frame')
    expect(cell).not.toHaveClass('art')
    expect(cell).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByTestId('utensils')).toBeInTheDocument()
    expect(screen.queryByRole('img')).toBeNull()
  })
})

describe('ProductCell — 상자 없는 상품 칸', () => {
  const media = <PhotoFrame src="/bibim.webp" alt="" />

  it('이름·가격을 보이고 담기 버튼의 이름은 상품 이름을 담는다', () => {
    const onAdd = vi.fn()
    render(<ProductCell name="비빔국수" price="8,000원" media={media} onAdd={onAdd} />)
    fireEvent.click(screen.getByRole('button', { name: '비빔국수 담기' }))
    expect(onAdd).toHaveBeenCalledTimes(1)
    expect(screen.getByText('8,000원')).toBeInTheDocument()
  })

  it('할인율은 "할인", 취소선 정가는 "정가"를 붙여 읽힌다', () => {
    const { container } = render(<ProductCell name="잔치국수" price="6,300원" discount="10%" originalPrice="7,000원" media={media} />)
    expect(container.querySelector('.kit-cell-discount')).toHaveTextContent('10% 할인')
    expect(container.querySelector('del.kit-cell-original')).toHaveTextContent('정가 7,000원')
  })

  it('품절이면 담기 버튼이 없고 사진 위에 품절 표시가 있다', () => {
    const { container } = render(<ProductCell name="메밀국수" price="9,000원" media={media} onAdd={() => {}} soldOut />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(container.querySelector('.kit-cell')).toHaveClass('kit-cell-soldout')
    expect(container.querySelector('.kit-cell-flag')).toHaveTextContent('품절')
  })

  it('href가 있으면 이름이 칸 전체를 덮는 링크다', () => {
    render(<ProductCell name="손만두" price="7,500원" media={media} href="#/menu/mandu" />)
    expect(screen.getByRole('link', { name: '손만두' })).toHaveClass('kit-cell-link')
  })

  it('낭독 문구는 바꿀 수 있다(다른 언어)', () => {
    const { container } = render(
      <ProductCell
        name="Dumplings"
        price="₩7,500"
        discount="10%"
        originalPrice="₩8,300"
        media={media}
        soldOut
        labels={{ add: (name) => `Add ${name}`, soldOut: 'Sold out', discount: 'off', original: 'Was' }}
      />,
    )
    expect(container).not.toHaveTextContent(/[가-힣]/)
  })
})

describe('ProductCell layout="rows" — 사진 없는 항목이 많을 때의 행 목록(ul.kit-list)', () => {
  const photo = <PhotoFrame src="/mandu.webp" alt="" />

  it('글자 열(.kit-cell-text)이 먼저이고 사진은 그 뒤 썸네일이다', () => {
    const { container } = render(<ProductCell layout="rows" name="손만두" price="7,500원" media={photo} />)
    const cell = container.querySelector('.kit-cell') as HTMLElement
    expect(cell.children[0]).toHaveClass('kit-cell-text')
    expect(cell.children[1]).toHaveClass('kit-cell-media')
    expect(cell.querySelector('.kit-cell-text .kit-cell-name')).toHaveTextContent('손만두')
  })

  it('사진이 없는 행은 썸네일 자리가 없다', () => {
    const { container } = render(<ProductCell layout="rows" name="김치만두" price="7,500원" />)
    expect(container.querySelector('.kit-cell-media')).toBeNull()
    expect(container.querySelector('.kit-frame')).toBeNull()
  })

  it('순위 칩은 사진 유무와 상관없이 이름 앞이다', () => {
    const { container } = render(<ProductCell layout="rows" name="유자차" price="4,000원" rank={2} />)
    const name = container.querySelector('.kit-cell-name') as HTMLElement
    expect(name.firstElementChild).toHaveClass('kit-cell-rank')
    expect(name).toHaveTextContent('인기 2위유자차')
  })

  it('사진이 있는 행의 품절은 썸네일 위 알약, 사진이 없는 행의 품절은 이름 아래 굵은 꼬리표 하나다(채우지 않는다)', () => {
    const withPhoto = render(<ProductCell layout="rows" name="메밀국수" price="9,000원" media={photo} soldOut note="내일 다시 팔아요" />)
    expect(withPhoto.container.querySelector('.kit-cell-media .kit-cell-flag')).toHaveTextContent('품절')
    expect(withPhoto.container.querySelector('.kit-tag')).toBeNull()
    withPhoto.unmount()
    const { container } = render(<ProductCell layout="rows" name="유자차" price="4,000원" soldOut note="내일 다시 팔아요" />)
    expect(container.querySelector('.kit-cell-flag')).toBeNull()
    const tags = container.querySelectorAll('.kit-tag')
    expect(tags).toHaveLength(1)
    expect(tags[0]).toHaveTextContent('품절')
    expect(tags[0]).toHaveAttribute('data-tone', 'strong')
    expect(container.querySelector('.kit-cell-note')).toHaveTextContent('품절 내일 다시 팔아요')
  })

  it('사진이 없는 행의 담기 버튼은 행의 오른쪽 끝에 그대로 있다', () => {
    const onAdd = vi.fn()
    const { container } = render(<ProductCell layout="rows" name="유자차" price="4,000원" onAdd={onAdd} />)
    const button = screen.getByRole('button', { name: '유자차 담기' })
    expect(container.querySelector('.kit-cell-text')?.contains(button)).toBe(false)
    expect(button.closest('.kit-cell')?.lastElementChild?.contains(button)).toBe(true)
    fireEvent.click(button)
    expect(onAdd).toHaveBeenCalledTimes(1)
  })

  it('격자 칸(기본)은 그대로 — 사진 안의 순위 칩, 글자 열 감싸개 없음', () => {
    const { container } = render(<ProductCell name="잔치국수" price="7,000원" media={photo} rank={1} />)
    expect(container.querySelector('.kit-cell-media .kit-cell-rank')).not.toBeNull()
    expect(container.querySelector('.kit-cell-text')).toBeNull()
  })

  it('행 목록(.kit-list)과 사진 없는 칸(.kit-cell-none)의 모양은 목록 파일 한 곳에만 있다', () => {
    for (const file of ['screen-kit.css', 'screen-kit-app.css', 'screen-kit-form.css', 'screen-kit-detail.css', 'screen-kit-settings.css', 'screen-kit-dashboard.css']) {
      const css = readFileSync(resolve(assetsDir, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
      expect(css, file).not.toMatch(/\.kit-list(?![\w-])|\.kit-cell-none|\.kit-cell-text/)
    }
    const list = readFileSync(resolve(assetsDir, 'screen-kit-list.css'), 'utf8')
    expect(list).toMatch(/\.kit-list\s*\{/)
    expect(list).toMatch(/\.kit-cell-none/)
  })
})

describe('Field·FieldGroup — 한 면에 쌓은 입력칸', () => {
  it('보이는 라벨이 입력칸의 이름이다', () => {
    render(
      <FieldGroup label="예약자">
        <Field label="이름" placeholder="홍길동" />
      </FieldGroup>,
    )
    expect(screen.getByRole('group', { name: '예약자' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: '이름' })).toHaveAttribute('placeholder', '홍길동')
  })

  it('오류면 칸에 data-invalid, 입력칸에 aria-invalid, 오류 문장이 설명으로 이어진다', () => {
    const { container } = render(<Field label="연락처" error="연락처를 010으로 시작하게 적어 주세요" inputMode="tel" />)
    const input = screen.getByRole('textbox', { name: '연락처' })
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('연락처를 010으로 시작하게 적어 주세요')
    expect(container.querySelector('.kit-field')).toHaveAttribute('data-invalid')
  })

  it('안내 한 줄도 설명으로 이어지고, 오류가 생기면 오류 문장이 그 자리를 대신한다', () => {
    const { rerender } = render(<Field label="요청 사항" hint="선택 — 빔 프로젝터처럼 필요한 것" />)
    expect(screen.getByRole('textbox', { name: '요청 사항' })).toHaveAccessibleDescription('선택 — 빔 프로젝터처럼 필요한 것')
    rerender(<Field label="요청 사항" hint="선택 — 빔 프로젝터처럼 필요한 것" error="100자 안으로 적어 주세요" />)
    expect(screen.getByRole('textbox', { name: '요청 사항' })).toHaveAccessibleDescription('100자 안으로 적어 주세요')
  })

  it('multiline이면 여러 줄 입력칸이다', () => {
    render(<Field label="요청 사항" multiline rows={3} />)
    expect(screen.getByRole('textbox', { name: '요청 사항' }).tagName).toBe('TEXTAREA')
  })

  it('한 줄에 두 칸(유효기간·비밀번호)을 놓아도 라벨과 이름이 칸마다 이어진다', () => {
    const { container } = render(
      <FieldGroup label="카드">
        <Field label="카드 번호" />
        <FieldPair>
          <Field label="유효기간" />
          <Field label="비밀번호" error="앞 두 자리를 적어 주세요" />
        </FieldPair>
      </FieldGroup>,
    )
    const pair = container.querySelector('.kit-fields > .kit-field-pair')
    expect(pair?.querySelectorAll('.kit-field')).toHaveLength(2)
    expect(screen.getByRole('textbox', { name: '비밀번호' })).toHaveAccessibleDescription('앞 두 자리를 적어 주세요')
  })

  it('예시 글자를 주지 않은 칸은 빈칸 하나를 placeholder로 둔다 — CSS가 비었는지 알 수 있게. 준 것은 그대로다', () => {
    render(
      <>
        <Field label="이름" />
        <Field label="이메일" placeholder="name@example.com" />
        <Field label="요청 사항" multiline />
      </>,
    )
    expect(screen.getByLabelText('이름')).toHaveAttribute('placeholder', ' ')
    expect(screen.getByLabelText('이메일')).toHaveAttribute('placeholder', 'name@example.com')
    expect(screen.getByLabelText('요청 사항')).not.toHaveAttribute('placeholder')
  })

  it('비밀번호 칸의 보기 단추는 글자를 보였다 숨기고, 폼을 보내지 않는다', () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <PasswordField label="비밀번호" autoComplete="current-password" defaultValue="noodle12" hint="영문과 숫자를 섞어 8자 이상" />
      </form>,
    )
    const input = screen.getByLabelText('비밀번호')
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toHaveAccessibleDescription('영문과 숫자를 섞어 8자 이상')
    fireEvent.click(screen.getByRole('button', { name: '비밀번호 보기' }))
    expect(input).toHaveAttribute('type', 'text')
    expect(input).toHaveValue('noodle12')
    fireEvent.click(screen.getByRole('button', { name: '비밀번호 숨기기' }))
    expect(input).toHaveAttribute('type', 'password')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('비밀번호 칸이 둘이면 단추 이름도 라벨을 따라 다르다', () => {
    render(
      <>
        <PasswordField label="새 비밀번호" />
        <PasswordField label="비밀번호 확인" />
      </>,
    )
    expect(screen.getByRole('button', { name: '새 비밀번호 보기' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '비밀번호 확인 보기' })).toBeInTheDocument()
  })

  describe('CSS — 좁은 열·다른 전역 규칙·고대비에서', () => {
    const css = readFileSync(resolve(assetsDir, 'screen-kit-form.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

    it('라벨이 옆으로 가는 기준은 화면이 아니라 묶음의 폭이다 — 넓은 창의 폭 400 로그인 열에서 라벨이 위에 남는다', () => {
      expect(css).toMatch(/\.kit-fields \{[^}]*container: kit-fields \/ inline-size/)
      const wide = css.slice(css.indexOf('@container kit-fields (min-width: 638px)'))
      expect(wide).toMatch(/^@container kit-fields \(min-width: 638px\) \{\s*\.kit-field \{\s*grid-template-columns: 120px/)
      const byScreen = css.slice(css.indexOf('@container kit (min-width: 480px)'), css.indexOf('@container kit-fields'))
      expect(byScreen).not.toMatch(/\.kit-field\b/)
    })

    it('전역 :focus-visible이 뒤에 와도 칸의 링과 입력칸의 링이 두 겹이 되지 않는다', () => {
      expect(css).toMatch(/\.kit-field \.kit-field-input:focus-visible \{\s*outline: none/)
    })

    it('고대비에서는 그림자로 그린 포커스 링이 지워지므로 외곽선으로 다시 그린다', () => {
      const forced = css.slice(css.indexOf('@media (forced-colors: active)'))
      expect(forced).toMatch(/\.kit-field:has\(\.kit-field-input:focus\) \{\s*outline: 2px solid Highlight/)
      // 칸 사이 선은 바탕이 비친 틈이라 고대비에서 함께 지워진다 — 테두리로 바꾼다
      expect(forced).toMatch(/\.kit-fields > :is\(\.kit-field, \.kit-field-pair\) ~ :is\(\.kit-field, \.kit-field-pair\) \{\s*border-block-start: 1px solid/)
    })

    it('오류·포커스 링이 묶음의 바깥선과 칸 사이 선을 덮는다 — 틀린 칸이 이어져도 빨강·회색·빨강 세 줄이 되지 않는다', () => {
      const rule = (selector: string) => css.match(new RegExp(`(?:^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`))?.[1] ?? ''
      expect(rule('.kit-fields')).toMatch(/gap: 1px/)
      expect(rule('.kit-fields')).not.toMatch(/overflow: hidden/)
      expect(rule('.kit-field[data-invalid]')).toMatch(/box-shadow: 0 0 0 1px var\(--color-danger/)
      expect(css).not.toMatch(/\.kit-field \+ \.kit-field \{\s*border-block-start/)
    })

    it('빈 칸은 라벨이 가운데 앉고, 적기 시작하면 위로 올라간다 — 좁은 묶음에서 예시 글자가 없는 칸만. 빈칸으로 눌러 오류가 나도 라벨과 오류 문장 사이에 빈 줄이 벌어지지 않는다', () => {
      const narrow = css.match(/@container kit-fields \(max-width: 637\.98px\) \{([\s\S]*?)\n\}/)?.[1] ?? ''
      expect(narrow).toMatch(/\.kit-field:has\(> \.kit-field-input\[placeholder=' '\]:placeholder-shown:not\(:focus, :autofill\)\) > \.kit-field-label \{\s*transform: translateY\(calc\(var\(--_input\) \/ 2\)\)/)
      // 명시도가 같아 뒤에 온 규칙이 이긴다 — 동작 줄이기는 전환을 켠 컨테이너 규칙보다 뒤에 있어야 한다
      const reduced = css.indexOf('@media (prefers-reduced-motion: reduce)')
      expect(reduced).toBeGreaterThan(css.lastIndexOf('@container kit-fields'))
      expect(css.slice(reduced)).toMatch(/^@media[^{]*\{[^}]*\.kit-field-label \{\s*transition: none/)
    })

    it('묶음의 선은 흰 면에서 보이는 회색이다 — 행 구분선(--color-line)이면 칸이 사라져 보인다', () => {
      expect(css).toMatch(/--_line: var\(--kit-fields-line, color-mix\(in srgb, var\(--color-text, #181818\) 20%, var\(--color-surface, #fff\)\)\)/)
    })

    it('칸 안 단추에 초점이 가면 단추에만 링이 선다', () => {
      expect(css).not.toMatch(/^\.kit-field(?:\[data-invalid\])?:focus-within/m)
      expect(css).toMatch(/\.kit-field-action:focus-visible/)
    })
  })
})

describe('체크 행(.kit-check)', () => {
  it('숨긴 입력칸은 그 행 안에 놓인다 — 행이 기준이 아니면 누를 때 화면이 입력칸을 찾아 맨 위로 튄다', () => {
    const css = readFileSync(resolve(assetsDir, 'screen-kit-detail.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    expect(css).toMatch(/\.kit-check \{[^}]*position: relative/)
  })
})

describe('PageHead·SummaryPanel', () => {
  it('쪽 머리는 제목 하나(기본 h1)와 보조 한 줄이다', () => {
    render(<PageHead title="오늘의 국수" sub="성수점 · 주문하면 15분 뒤 픽업" />)
    expect(screen.getByRole('heading', { level: 1, name: '오늘의 국수' })).toHaveClass('kit-head-title')
    expect(screen.getByText('성수점 · 주문하면 15분 뒤 픽업')).toHaveClass('kit-head-sub')
  })

  it('요약 패널은 이름 있는 구역이고, 답이 없으면 할 일을 같은 자리에 적는다', () => {
    render(<SummaryPanel title="예약 요약" answer={null} placeholder="시간을 골라 주세요" total="0원" totalLabel="합계" action={<button type="button">예약하기</button>} />)
    const panel = screen.getByRole('complementary', { name: '예약 요약' })
    expect(panel).toHaveClass('kit-summary')
    expect(panel.querySelector('.kit-summary-answer')).toHaveAttribute('data-empty')
    expect(panel).toHaveTextContent('시간을 골라 주세요')
  })
})

/* ---------------- 옮겨 쓴 화면에서만 드러나던 것 — 창 전체·키보드·고대비·전역 CSS ---------------- */

describe('부품 CSS — 창 전체 화면과 다른 전역 CSS 위에서', () => {
  const read = (file: string) => readFileSync(resolve(assetsDir, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const kit = read('screen-kit.css')
  const rule = (css: string, selector: string) => css.match(new RegExp(`(?:^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{[^}]*\\}`))?.[0] ?? ''

  it('앱 화면은 창 높이를 채우고 하단 바는 끝으로 밀린다(내용이 짧아도 바가 중간에 뜨지 않게)', () => {
    expect(kit).toMatch(/min-block-size: var\(--kit-app-min, 100dvh\)/)
    expect(rule(kit, '.kit-actionbar')).toMatch(/margin-block-start: auto/)
  })

  it.each(['.kit-topbar', '.kit-actionbar'])('%s가 있으면 문서의 scroll-padding을 준다(초점이 바 뒤에 숨지 않게)', (bar) => {
    expect(kit).toMatch(new RegExp(`html:has\\(\\${bar}\\) \\{\\s*scroll-padding-block-`))
  })

  it('붙은 댓글 입력 바에도 같은 여백이 있다', () => {
    expect(read('screen-kit-community.css')).toMatch(/html:has\(\.kit-comm-composer\[data-docked\]\) \{\s*scroll-padding-block-end/)
  })

  it('탭 줄의 선은 안쪽 그림자다 — 테두리면 현재 칸 밑줄 2px의 아래 1px이 잘린다', () => {
    expect(rule(kit, '.kit-tabs')).toMatch(/box-shadow: inset 0 -1px 0/)
    expect(rule(kit, '.kit-tabs')).not.toMatch(/border-block-end|border-bottom/)
    expect(rule(kit, '.kit-tab')).not.toMatch(/margin-block-end: -1px/)
    expect(rule(kit, '.kit-tab')).toMatch(/min-inline-size: 24px/) // "All"은 글자 폭이 19px뿐이다
  })

  it('고대비 모드에서 버튼·현재 탭·고른 시간과 날짜가 색 말고도 구별된다', () => {
    const forced = (css: string) => css.slice(css.indexOf('@media (forced-colors: active)'))
    expect(kit).toContain('@media (forced-colors: active)')
    for (const name of ['.kit-button', '.kit-tab']) expect(forced(kit), name).toContain(name)
    for (const name of ['.kit-slot', '.kit-day-date']) expect(forced(read('screen-kit-form.css')), name).toContain(name)
  })

  it('사진 틀은 img의 height 속성에 늘어나지 않는다', () => {
    expect(kit).toMatch(/\.kit-frame:not\(\.art\) \{[^}]*block-size: auto/)
  })

  it('전역 a{font-weight}·button{min-height}가 상품 이름과 작은 버튼에 새어 들지 않는다', () => {
    const list = read('screen-kit-list.css')
    expect(rule(list, '.kit-cell-link')).toMatch(/font-weight: inherit/)
    expect(rule(list, '.kit-cell-add')).toMatch(/min-block-size: 0/)
    expect(rule(read('screen-kit-cart.css'), '.kit-cart-remove')).toMatch(/min-block-size: 0/)
  })

  it('한국어 연속 기록은 숫자와 단위를 붙인다("23일")', () => {
    expect(read('screen-kit-learn.css')).toMatch(/\.kit-learn-streak-unit:lang\(ko\) \{[^}]*margin-inline-start: calc\(var\(--space-1, 4px\) \* -1\)/)
  })
})
