import {
  compareSnapshots,
  createSnapshot,
  extractContracts,
  formatComparison,
  isPreserveSnapshot,
  isPreserveTarget,
  isSkippedDir,
} from '../../../skills/suta/scripts/preserveCore'

describe('isPreserveTarget — 보존 검증 대상 파일 판정', () => {
  it('HTML·JSX·TSX·Vue·Svelte 마크업 파일을 대상으로 허용한다', () => {
    const valid = [
      'index.html',
      'pages/about.htm',
      'src/App.jsx',
      'src/components/OrderForm.tsx',
      'src/views/Menu.vue',
      'src/routes/Cart.svelte',
      'src/Legacy.HTML',
    ]
    expect(valid.every(isPreserveTarget)).toBe(true)
  })

  it('CSS·비JSX TS·테스트·타입 선언·압축 HTML과 의존성·빌드 폴더를 제외한다', () => {
    const skipped = [
      'src/styles.css',
      'src/tokens.scss',
      'src/utils.ts',
      'src/helper.js',
      'README.md',
      'node_modules/pkg/index.html',
      'node_modules\\pkg\\App.tsx',
      'dist/index.html',
      'build/app.html',
      '.next/server/page.html',
      '.nuxt/index.html',
      '.svelte-kit/app.html',
      'out/index.html',
      'coverage/index.html',
      '.git/index.html',
      'src/OrderForm.test.tsx',
      'src/Menu.spec.jsx',
      'src/types.d.ts',
      'public/widget.min.html',
      'public/widget.min.htm',
    ]
    expect(skipped.some(isPreserveTarget)).toBe(false)
  })

  it('isSkippedDir은 재귀 탐색을 조기 중단할 의존성·빌드 폴더를 판별한다', () => {
    expect(['node_modules', 'dist', 'build', '.next', '.git', 'app/node_modules'].every(isSkippedDir)).toBe(true)
    expect(['src', 'src/components', 'pages'].some(isSkippedDir)).toBe(false)
  })
})

describe('extractContracts — 링크·필드·액션·ID·제목·버튼 추출', () => {
  it('href·to 링크(따옴표·JSX 문자열·템플릿 리터럴)를 추출하고 빈 값·#·javascript:·스타일시트 link는 무시한다', () => {
    const text = `
      <head>
        <link rel="stylesheet" href="/assets/app.css" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <nav>
        <a href="/orders">주문 내역</a>
        <a href='https://example.com'>외부 안내</a>
        <a href="#pricing">가격표</a>
        <a href={\`/items/\${id}\`}>메뉴 상세</a>
        <Link to="/settings">설정</Link>
        <Link to={'/billing'}>결제 관리</Link>
        <a href="">빈 링크</a>
        <a href="   ">공백 링크</a>
        <a href="#">맨 위로</a>
        <a href="javascript:void(0)">스크립트 링크</a>
        <a href="JAVASCRIPT:alert(1)">대문자 스크립트</a>
      </nav>
    `
    const result = extractContracts({ file: 'Nav.tsx', text })
    expect(result.links).toEqual([
      '#pricing',
      '/billing',
      '/items/${id}',
      '/orders',
      '/settings',
      'https://example.com',
    ])
  })

  it('input·select·textarea의 name 필드를 여러 줄 태그와 > 포함 JSX 식에서도 추출한다', () => {
    const text = `
      <form>
        <input
          type="email"
          disabled={count > 0}
          name="email"
        />
        <select name="plan" required>
          <option value="basic">잔치국수</option>
        </select>
        <textarea
          rows={4}
          name={'memo'}
        />
        <input type="text" name="" />
      </form>
    `
    const result = extractContracts({ file: 'OrderForm.tsx', text })
    expect(result.fields).toEqual(['email', 'memo', 'plan'])
  })

  it('form action과 React·HTML·Vue·Svelte 이벤트 핸들러를 정규화해 추출한다', () => {
    const reactText = `
      <form action="/api/save" onSubmit={onSave}>
        <button onClick={handleDelete}>삭제</button>
        <button
          onClick={() =>
            deleteItem(id)
          }
          onMouseEnter={highlightRow}
        >
          항목 제거
        </button>
      </form>
    `
    const htmlText = `
      <form onsubmit="return send()">
        <button onclick="openMenu()">메뉴 열기</button>
      </form>
    `
    const vueText = `
      <template>
        <form @submit.prevent="submitForm">
          <button @click="toggle">토글</button>
          <button v-on:click="openCart">장바구니</button>
        </form>
      </template>
    `
    const svelteText = `
      <form on:submit|preventDefault={save}>
        <button on:click={openModal}>열기</button>
      </form>
    `

    expect(extractContracts({ file: 'Form.tsx', text: reactText }).actions).toEqual([
      'action:/api/save',
      'onClick:() => deleteItem(id)',
      'onClick:handleDelete',
      'onSubmit:onSave',
    ])
    expect(extractContracts({ file: 'page.html', text: htmlText }).actions).toEqual([
      'onClick:openMenu()',
      'onSubmit:return send()',
    ])
    expect(extractContracts({ file: 'Menu.vue', text: vueText }).actions).toEqual([
      'onClick:openCart',
      'onClick:toggle',
      'onSubmit:submitForm',
    ])
    expect(extractContracts({ file: 'Cart.svelte', text: svelteText }).actions).toEqual([
      'onClick:openModal',
      'onSubmit:save',
    ])
  })

  it('참조된 ID(for·htmlFor·href="#…"·ARIA 목록)와 미참조 ID를 구분한다', () => {
    const text = `
      <a href="#pricing">가격 보기</a>
      <label for="phone-input">전화번호</label>
      <label htmlFor="email-input">이메일</label>
      <button aria-controls="order-drawer">주문서</button>
      <section id="pricing" aria-labelledby="section-title section-sub" aria-describedby="hint-a hint-b">
        <h2 id="section-title">성수동 국수 차림표</h2>
        <p id="section-sub">매일 새벽 멸치 육수를 끓입니다</p>
        <p id="hint-a">포장 가능</p>
        <p id="hint-b">곱빼기 추가 가능</p>
        <input id="phone-input" name="phone" />
        <input id="email-input" name="email" />
        <aside id="order-drawer">담긴 메뉴</aside>
        <div id="decorative-box">장식용 상자</div>
      </section>
    `
    const result = extractContracts({ file: 'Pricing.tsx', text })
    expect(result.referencedIds).toEqual([
      'email-input',
      'hint-a',
      'hint-b',
      'order-drawer',
      'phone-input',
      'pricing',
      'section-sub',
      'section-title',
    ])
    expect(result.unreferencedIds).toEqual(['decorative-box'])
  })

  it('h1~h6 제목과 button 레이블(중첩 태그 제거·공백 정리·아이콘 전용 aria-label 폴백)을 추출한다', () => {
    const text = `
      <h1>
        <span>성수동</span>
        <strong>잔치국수</strong>
      </h1>
      <h3>포장<br />안내 &amp; 영업시간</h3>
      <h6>원산지 표기</h6>
      <button type="submit">
        <svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z" /></svg>
        <span>주문하기</span>
      </button>
      <button aria-label="장바구니 열기" onClick={openCart}>
        <svg viewBox="0 0 24 24"><title>cart</title><path d="M1 1h22" /></svg>
      </button>
      <button aria-label="검색" />
      <button><svg viewBox="0 0 24 24" /></button>
    `
    const result = extractContracts({ file: 'Header.tsx', text })
    expect(result.headings).toEqual(['성수동 잔치국수', '원산지 표기', '포장 안내 & 영업시간'])
    expect(result.buttons).toEqual(['검색', '장바구니 열기', '주문하기'])
  })

  it('HTML·JSX·JS 주석과 script/style 블록을 무시하되 https:// URL과 본문 아포스트로피·글롭 문자열은 손상하지 않는다', () => {
    const htmlText = `
      <style>/* <button>스타일 가짜 버튼</button> */</style>
      <script>const dead = '<a href="/from-script">스크립트 링크</a>'</script>
      <!--
        <a href="/html-commented">숨긴 링크</a>
        <input name="hidden-field" />
        <button onclick="ghost()">숨긴 버튼</button>
      -->
      <main>
        <p>It's served at https://guksu.example.com</p>
        <a href="https://guksu.example.com/menu">메뉴 보기</a>
        <a href="//cdn.example.com/guide">안내서</a>
      </main>
    `
    const tsxText = `
      const pattern = 'src/**/*'
      /* <a href="/block-commented">블록 주석</a> <input name="dead" /> */
      // <a href="/line-commented">한 줄 주석</a>
      export const View = () => (
        <section>
          <p>It's fresh broth</p>
          {/* <a href="/jsx-commented">JSX 주석</a> <button onClick={ghost}>유령</button> */}
          <a href="https://guksu.example.com/orders">주문 내역</a>
          <a href={'https://guksu.example.com/about'}>소개</a>
          <button /* onClick={oldFn} */ onClick={realFn}>주문</button>
        </section>
      )
    `

    const htmlResult = extractContracts({ file: 'index.html', text: htmlText })
    expect(htmlResult.links).toEqual(['//cdn.example.com/guide', 'https://guksu.example.com/menu'])
    expect(htmlResult.fields).toEqual([])
    expect(htmlResult.actions).toEqual([])
    expect(htmlResult.buttons).toEqual([])

    const tsxResult = extractContracts({ file: 'View.tsx', text: tsxText })
    expect(tsxResult.links).toEqual([
      'https://guksu.example.com/about',
      'https://guksu.example.com/orders',
    ])
    expect(tsxResult.fields).toEqual([])
    expect(tsxResult.actions).toEqual(['onClick:realFn'])
    expect(tsxResult.buttons).toEqual(['주문'])
  })
})

describe('createSnapshot & compareSnapshots — 리모델링 전후 보존 판정', () => {
  it('스타일 리팩터링(클래스 변경·래퍼 정리·순서 이동·중복 링크/버튼 통합·따옴표 통일)은 오류와 경고 없이 통과한다', () => {
    const before = createSnapshot([
      {
        file: 'src/MenuPage.tsx',
        text: `
          <div className="ai-glow-card gradient-border">
            <a href="/orders">주문 내역</a>
            <div className="nested-card">
              <h1>성수동 칼국수</h1>
              <a href="/orders">주문 내역</a>
              <form action="/api/order" onSubmit={handleSubmit}>
                <label htmlFor="customer-name">주문자</label>
                <input id="customer-name" name="customerName" />
                <button onClick={() => addCart(id)}>담기</button>
                <button onClick={() => addCart(id)}>담기</button>
              </form>
            </div>
          </div>
        `,
      },
    ])

    const after = createSnapshot([
      {
        file: 'src/MenuPage.tsx',
        text: `
          <main className="page-shell">
            <header>
              <h1>성수동 칼국수</h1>
              <a href={'/orders'}>주문 내역</a>
            </header>
            <form action="/api/order" onSubmit={handleSubmit}>
              <label htmlFor="customer-name">주문자</label>
              <input id="customer-name" name={'customerName'} />
              <button
                onClick={() =>
                  addCart(id)
                }
              >
                담기
              </button>
            </form>
          </main>
        `,
      },
    ])

    expect(before.version).toBe(1)
    expect(before.files).toEqual(['src/MenuPage.tsx'])
    const result = compareSnapshots({ before, after })
    expect(result).toEqual({ ok: true, errors: [], warnings: [] })
  })

  it('다른 파일에서 href="#pricing"으로 참조한 id도 스냅샷에서 필수 계약(referencedIds)으로 분류한다', () => {
    const before = createSnapshot([
      { file: 'src/Header.tsx', text: '<a href="#pricing">차림표</a>' },
      { file: 'src/Pricing.tsx', text: '<section id="pricing"><h2>차림표</h2></section>' },
    ])
    const after = createSnapshot([
      { file: 'src/Header.tsx', text: '<a href="#pricing">차림표</a>' },
      { file: 'src/Pricing.tsx', text: '<section><h2>차림표</h2></section>' },
    ])

    expect(before.contracts.referencedIds).toEqual([{ value: 'pricing', files: ['src/Pricing.tsx'] }])
    const result = compareSnapshots({ before, after })
    expect(result.ok).toBe(false)
    expect(result.errors).toEqual([
      { kind: 'id', severity: 'error', value: 'pricing', files: ['src/Pricing.tsx'] },
    ])
  })

  it('링크·필드·액션·참조 ID 삭제는 원래 파일 경로와 함께 error를 낸다', () => {
    const before = createSnapshot([
      {
        file: 'src/Checkout.tsx',
        text: `
          <nav><a href="/cart">장바구니</a></nav>
          <form action="/api/pay" onSubmit={payNow}>
            <label htmlFor="coupon">쿠폰</label>
            <input id="coupon" name="couponCode" />
            <button onClick={applyCoupon}>적용</button>
          </form>
        `,
      },
    ])
    const after = createSnapshot([
      {
        file: 'src/Checkout.tsx',
        text: `
          <form onSubmit={payNow}>
            <label htmlFor="coupon">쿠폰</label>
            <input />
            <button>적용</button>
          </form>
        `,
      },
    ])

    const result = compareSnapshots({ before, after })
    expect(result.ok).toBe(false)
    expect(result.errors).toEqual([
      { kind: 'link', severity: 'error', value: '/cart', files: ['src/Checkout.tsx'] },
      { kind: 'field', severity: 'error', value: 'couponCode', files: ['src/Checkout.tsx'] },
      { kind: 'action', severity: 'error', value: 'action:/api/pay', files: ['src/Checkout.tsx'] },
      { kind: 'action', severity: 'error', value: 'onClick:applyCoupon', files: ['src/Checkout.tsx'] },
      { kind: 'id', severity: 'error', value: 'coupon', files: ['src/Checkout.tsx'] },
    ])
  })

  it('제목·버튼 문구·미참조 ID 변경이나 삭제는 차단하지 않고 warn으로 알린다', () => {
    const before = createSnapshot([
      {
        file: 'src/Landing.tsx',
        text: `
          <section id="hero-wrapper">
            <h1>최고의 혁신적인 국수 경험</h1>
            <button onClick={startOrder}>지금 바로 시작하기</button>
          </section>
        `,
      },
    ])
    const after = createSnapshot([
      {
        file: 'src/Landing.tsx',
        text: `
          <section className="hero">
            <h1>성수동 손칼국수</h1>
            <button onClick={startOrder}>주문하기</button>
          </section>
        `,
      },
    ])

    const result = compareSnapshots({ before, after })
    expect(result.ok).toBe(true)
    expect(result.errors).toEqual([])
    expect(result.warnings).toEqual([
      { kind: 'id', severity: 'warn', value: 'hero-wrapper', files: ['src/Landing.tsx'] },
      { kind: 'heading', severity: 'warn', value: '최고의 혁신적인 국수 경험', files: ['src/Landing.tsx'] },
      { kind: 'button', severity: 'warn', value: '지금 바로 시작하기', files: ['src/Landing.tsx'] },
    ])
  })

  it('미참조 ID가 리모델링 후 참조 ID로 승격되어도 오류나 경고를 내지 않는다', () => {
    const before = createSnapshot([
      { file: 'src/Form.tsx', text: '<input id="memo" name="memo" />' },
    ])
    const after = createSnapshot([
      { file: 'src/Form.tsx', text: '<label htmlFor="memo">요청사항</label><input id="memo" name="memo" />' },
    ])

    expect(compareSnapshots({ before, after })).toEqual({ ok: true, errors: [], warnings: [] })
  })

  it('ignore 목록에 지정한 kind:value 항목은 error와 warn 모두 깔끔히 면제한다', () => {
    const before = createSnapshot([
      {
        file: 'src/Legacy.tsx',
        text: `
          <h1>옛 제목</h1>
          <a href="/old">옛 페이지</a>
          <a href="/keep">유지 페이지</a>
          <button onClick={legacy}>구형 동작</button>
        `,
      },
    ])
    const after = createSnapshot([
      {
        file: 'src/Legacy.tsx',
        text: `
          <h1>새 제목</h1>
          <button>구형 동작</button>
        `,
      },
    ])

    const result = compareSnapshots({
      before,
      after,
      ignore: ['link:/old', 'action:onClick:legacy', 'heading:옛 제목'],
    })
    expect(result.ok).toBe(false)
    expect(result.errors).toEqual([
      { kind: 'link', severity: 'error', value: '/keep', files: ['src/Legacy.tsx'] },
    ])
    expect(result.warnings).toEqual([])
  })

  it('formatComparison은 통과 메시지와 누락 필수 계약(error)·변경 참고 항목(warn) 요약을 한국어로 출력한다', () => {
    const clean = formatComparison({ ok: true, errors: [], warnings: [] })
    expect(clean).toContain('통과')

    const report = formatComparison({
      ok: false,
      errors: [
        { kind: 'link', severity: 'error', value: '/orders', files: ['src/Nav.tsx'] },
        { kind: 'action', severity: 'error', value: 'onClick:deleteItem', files: ['src/List.tsx'] },
      ],
      warnings: [
        { kind: 'heading', severity: 'warn', value: '옛 제목', files: ['src/Home.tsx'] },
      ],
    })
    expect(report).toContain('error')
    expect(report).toContain('/orders')
    expect(report).toContain('src/Nav.tsx')
    expect(report).toContain('onClick:deleteItem')
    expect(report).toContain('warn')
    expect(report).toContain('옛 제목')
    expect(report).toContain('src/Home.tsx')
  })

  it('백틱 글롭 문자열과 대문자 HTML 속성·비교식이 든 핸들러에서도 계약을 정확히 추출한다', () => {
    const tsxText = `
      const glob = \`src/**/*\`
      export const Box = () => (
        <button onClick={() => setOpen(count > 0 && count < 10)}>장바구니 확인</button>
      )
    `
    const htmlText = `<FORM ACTION="/api/order"><INPUT NAME="tel"><BUTTON ONCLICK="go()">주문</BUTTON></FORM>`

    const tsxResult = extractContracts({ file: 'Box.tsx', text: tsxText })
    expect(tsxResult.actions).toEqual(['onClick:() => setOpen(count > 0 && count < 10)'])
    expect(tsxResult.buttons).toEqual(['장바구니 확인'])

    const htmlResult = extractContracts({ file: 'legacy.html', text: htmlText })
    expect(htmlResult.fields).toEqual(['tel'])
    expect(htmlResult.actions).toEqual(['action:/api/order', 'onClick:go()'])
    expect(htmlResult.buttons).toEqual(['주문'])
  })

  it('컴포넌트를 다른 파일로 분리해도 동일한 링크·필드·액션이 유지되면 통과한다', () => {
    const before = createSnapshot([
      {
        file: 'src/Page.tsx',
        text: '<a href="/menu">차림표</a><input name="qty" /><button onClick={submit}>주문</button>',
      },
    ])
    const after = createSnapshot([
      { file: 'src/Nav.tsx', text: '<a href="/menu">차림표</a>' },
      { file: 'src/OrderBar.tsx', text: '<input name="qty" /><button onClick={submit}>주문</button>' },
    ])

    expect(compareSnapshots({ before, after })).toEqual({ ok: true, errors: [], warnings: [] })
  })

  it('isPreserveSnapshot은 유효한 v1 스냅샷만 통과시키고 손상된 JSON 구조는 거부한다', () => {
    const valid = createSnapshot([{ file: 'a.html', text: '<a href="/orders">주문</a>' }])
    expect(isPreserveSnapshot(valid)).toBe(true)
    expect(isPreserveSnapshot(null)).toBe(false)
    expect(isPreserveSnapshot({})).toBe(false)
    expect(isPreserveSnapshot({ ...valid, version: 2 })).toBe(false)
    expect(isPreserveSnapshot({ ...valid, contracts: { links: [] } })).toBe(false)
  })
})

