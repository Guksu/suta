import {
  blendRgba,
  contrastRatio,
  createResourceLog,
  evaluateRenderReport,
  evaluateViewport,
  findTextOverlaps,
  formatRenderReport,
  normalizeTargetUrl,
  parseRgba,
  parseWidths,
  readBackdrop,
  type Box,
  type TextProbe,
  type ViewportProbe,
  readBudget,
} from '../../../skills/suta/scripts/renderAuditCore'

const box = ({ left, top, width, height }: { left: number; top: number; width: number; height: number }): Box => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
})

const makeText = (overrides: Partial<TextProbe> = {}): TextProbe => ({
  selector: 'p.menu-desc',
  text: '성수동 잔치국수',
  fontSize: 15,
  fontWeight: 400,
  color: 'rgb(25, 31, 40)',
  background: 'rgb(255, 255, 255)',
  box: box({ left: 16, top: 80, width: 140, height: 22 }),
  clip: null,
  frame: null,
  ellipsis: false,
  ...overrides,
})

describe('parseRgba & contrastRatio — 색상 파싱·알파 합성·WCAG 2.1 명도 대비', () => {
  it('rgb(), rgba(), 공백·슬래시 문법(CSS Color 4), hex, transparent를 정확히 파싱한다', () => {
    expect(parseRgba('rgb(25, 31, 40)')).toEqual({ r: 25, g: 31, b: 40, a: 1 })
    expect(parseRgba('rgba(25, 31, 40, 0.5)')).toEqual({ r: 25, g: 31, b: 40, a: 0.5 })
    expect(parseRgba('rgb(25 31 40 / 0.5)')).toEqual({ r: 25, g: 31, b: 40, a: 0.5 })
    expect(parseRgba('rgb(25 31 40 / 50%)')).toEqual({ r: 25, g: 31, b: 40, a: 0.5 })
    expect(parseRgba('transparent')).toEqual({ r: 0, g: 0, b: 0, a: 0 })
    expect(parseRgba('#000')).toEqual({ r: 0, g: 0, b: 0, a: 1 })
    expect(parseRgba('#f2f4f8')).toEqual({ r: 242, g: 244, b: 248, a: 1 })
    expect(parseRgba('not-a-color')).toBeNull()
  })

  it('반투명 전경색을 불투명 배경색 위에 합성(Porter-Duff)한다', () => {
    const blended = blendRgba({
      fg: { r: 0, g: 0, b: 0, a: 0.5 },
      bg: { r: 255, g: 255, b: 255, a: 1 },
    })
    expect(blended.r).toBeCloseTo(127.5, 1)
    expect(blended.g).toBeCloseTo(127.5, 1)
    expect(blended.b).toBeCloseTo(127.5, 1)
    expect(blended.a).toBe(1)

    const ratio = contrastRatio({ foreground: 'rgb(0 0 0 / 0.5)', background: 'rgb(255, 255, 255)' })
    expect(ratio).not.toBeNull()
    expect(ratio as number).toBeGreaterThan(3.9)
    expect(ratio as number).toBeLessThan(4.0)
  })

  it('WCAG 2.1 명도 대비를 라이트·다크 토큰 기준으로 정확히 계산한다', () => {
    expect(contrastRatio({ foreground: '#000', background: '#fff' })).toBeCloseTo(21, 2)
    expect(contrastRatio({ foreground: '#767676', background: '#fff' }) as number).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio({ foreground: '#999', background: '#fff' }) as number).toBeLessThan(4.5)
    expect(contrastRatio({ foreground: '#f2f4f8', background: '#1b1f27' }) as number).toBeGreaterThanOrEqual(14)
    expect(contrastRatio({ foreground: 'invalid', background: '#fff' })).toBeNull()
  })

  it('퍼센트 채널·4/8자리 hex와 반투명 배경의 흰 캔버스 합성을 처리한다', () => {
    expect(parseRgba('rgb(100% 0% 50% / 25%)')).toEqual({ r: 255, g: 0, b: 127.5, a: 0.25 })
    expect(parseRgba('#191f2880')?.a).toBeCloseTo(128 / 255, 3)
    expect(parseRgba('#0008')?.a).toBeCloseTo(136 / 255, 3)
    // 반투명 검정 배경(rgba(0,0,0,0.5))은 흰 캔버스와 합성돼 중간 회색(127.5, L≈0.214)이 된다
    const onWhite = contrastRatio({ foreground: '#ffffff', background: 'rgba(0, 0, 0, 0.5)' })
    const onBlack = contrastRatio({ foreground: '#000000', background: 'rgba(0, 0, 0, 0.5)' })
    expect(onWhite as number).toBeCloseTo(3.98, 1)
    expect(onBlack as number).toBeCloseTo(5.28, 1)
  })
})

describe('normalizeTargetUrl — URL 및 로컬 HTML 경로 정규화', () => {
  it('http·https·file 스킴이 있는 URL은 그대로 보존한다', () => {
    expect(normalizeTargetUrl({ target: 'http://localhost:5173/suta/' })).toBe('http://localhost:5173/suta/')
    expect(normalizeTargetUrl({ target: 'https://example.com/noodles' })).toBe('https://example.com/noodles')
    expect(normalizeTargetUrl({ target: 'file:///tmp/menu.html' })).toBe('file:///tmp/menu.html')
  })

  it('상대·절대 로컬 HTML 파일 경로를 file:// URL로 변환한다', () => {
    expect(normalizeTargetUrl({ target: 'dist/index.html', cwd: '/workspace/suta' })).toBe(
      'file:///workspace/suta/dist/index.html',
    )
    expect(normalizeTargetUrl({ target: '/tmp/noodle-desk.html', cwd: '/workspace/suta' })).toBe(
      'file:///tmp/noodle-desk.html',
    )
  })

  it('빈 문자열을 넘기면 오류를 던진다', () => {
    expect(() => normalizeTargetUrl({ target: '   ' })).toThrow()
  })

  it('parseWidths: 쉼표 목록을 중복 없이 파싱하고 잘못된 폭은 거부한다', () => {
    expect(parseWidths('320, 390, 1280, 390')).toEqual([320, 390, 1280])
    expect(() => parseWidths('')).toThrow()
    expect(() => parseWidths('320,wide')).toThrow()
    expect(() => parseWidths('120')).toThrow()
  })
})

describe('evaluateViewport — 6가지 렌더 검사 규칙', () => {
  it('horizontal-overflow: scrollWidth가 뷰포트 폭 + 1px을 넘으면 error, 1px 오차 이내는 통과한다', () => {
    const ok = evaluateViewport({
      viewport: { width: 320, height: 800 },
      scrollWidth: 321,
    })
    expect(ok.findings).toHaveLength(0)

    const overflow = evaluateViewport({
      viewport: { width: 320, height: 800 },
      scrollWidth: 342,
    })
    expect(overflow.findings).toHaveLength(1)
    expect(overflow.findings[0]).toMatchObject({
      viewport: 320,
      rule: 'horizontal-overflow',
      severity: 'error',
    })
  })

  it('tiny-text: 보이는 글자가 12px 미만이면 error, 12px 이상이면 통과한다', () => {
    const result = evaluateViewport({
      viewport: { width: 390, height: 844 },
      scrollWidth: 390,
      texts: [
        makeText({ selector: 'span.brand-badge', text: '신메뉴', fontSize: 10 }),
        makeText({ selector: 'span.caption', text: '성수동 본점', fontSize: 12 }),
      ],
    })
    const tiny = result.findings.filter((f) => f.rule === 'tiny-text')
    expect(tiny).toHaveLength(1)
    expect(tiny[0]).toMatchObject({
      viewport: 390,
      rule: 'tiny-text',
      severity: 'error',
      selector: 'span.brand-badge',
    })
  })

  it('small-touch-target: 24px 미만 조작 요소는 error, 문장 안 인라인 링크(WCAG 2.5.8 예외)와 24px 이상은 통과한다', () => {
    const result = evaluateViewport({
      viewport: { width: 1280, height: 800 },
      scrollWidth: 1280,
      targets: [
        { selector: 'button.kit-desk-open', label: '상세', width: 21, height: 21 },
        { selector: 'button.ok-btn', label: '주문 확인', width: 88, height: 36 },
        { selector: 'p > a.inline-terms', label: '이용약관', width: 48, height: 18, inlineLink: true },
        { selector: 'button.min-ok', label: '닫기', width: 24, height: 24 },
      ],
    })
    const small = result.findings.filter((f) => f.rule === 'small-touch-target')
    expect(small).toHaveLength(1)
    expect(small[0]).toMatchObject({
      viewport: 1280,
      rule: 'small-touch-target',
      severity: 'error',
      selector: 'button.kit-desk-open',
    })
  })

  it('small-touch-target: 화면에 보이지 않게 숨긴 것(건너뛰기 버튼의 1×1 상자)은 재지 않는다', () => {
    const result = evaluateViewport({
      viewport: { width: 390, height: 844 },
      scrollWidth: 390,
      targets: [
        { selector: 'button.skip', label: '본문으로 건너뛰기', width: 2, height: 2 },
        { selector: 'button.thin', label: '접기', width: 200, height: 3 },
      ],
    })
    expect(result.findings.map((f) => f.selector)).toEqual(['button.thin'])
  })

  describe('findTextOverlaps — 좌표가 겹친 글자 짝', () => {
    const line = (id: number, left: number, top: number, width: number, height = 10) => ({ id, box: box({ left, top, width, height }) })
    const [name, price] = [makeText({ text: '들깨칼국수' }), makeText({ text: '10,000원' })]

    it('서로 다른 글자가 가로로도 세로로도 3px 이상 겹치면 짝을 한 번만 낸다', () => {
      // 이름(0)과 가격(1)이 같은 줄에서 14px 겹쳤다. 두 줄씩 겹쳐도 짝은 하나다
      expect(findTextOverlaps({ texts: [name, price], lines: [line(0, 0, 0, 80), line(0, 0, 24, 80), line(1, 66, 0, 64), line(1, 66, 24, 64)] })).toEqual([{ a: 0, b: 1 }])
      expect(findTextOverlaps({ texts: [name, price], lines: [line(0, 0, 0, 80), line(1, 79, 0, 64)] })).toEqual([])
      expect(findTextOverlaps({ texts: [name, price], lines: [line(0, 0, 0, 80), line(1, 0, 8, 64)] })).toEqual([])
      expect(findTextOverlaps({ texts: [name], lines: [line(0, 0, 0, 80), line(0, 0, 4, 80)] })).toEqual([])
    })

    it('읽으라고 둔 글자가 아니면 뺀다 — 기호뿐인 글자, 바탕에 묻히는 장식, 겹쳐 그린 같은 글자', () => {
      const pair = (first: Partial<TextProbe>, second: Partial<TextProbe> = {}, shift = 20) =>
        findTextOverlaps({ texts: [makeText({ text: '들깨칼국수', ...first }), makeText({ text: '10,000원', ...second })], lines: [line(0, 0, 0, 80), line(1, shift, 0, 80)] }).length
      expect(pair({})).toBe(1)
      expect(pair({ text: '“' })).toBe(0)
      expect(pair({ text: '★★★★★' }, { text: '★★★★★' }, 0)).toBe(0)
      expect(pair({ text: '01', color: '#f2f2f2' })).toBe(0)
      expect(pair({ text: '01', color: 'rgba(0, 0, 0, 0.05)' })).toBe(0)
      expect(pair({ text: '01', parentOpacity: 0.05 })).toBe(0)
      // 사진 위 글자는 바탕을 몰라도 겹침을 본다. 거의 투명하면 뺀다
      expect(pair({ background: '' })).toBe(1)
      expect(pair({ background: '', color: 'rgba(0, 0, 0, 0.05)' })).toBe(0)
      expect(pair({ text: '국수집' }, { text: '국수집' }, 2)).toBe(0)
      expect(pair({ text: '국수집' }, { text: '국수집' }, 20)).toBe(1)
    })

    it('한쪽만 고정된 짝은 빼고, 둘 다 고정된 짝은 본다', () => {
      const lines = [line(0, 0, 0, 80), line(1, 20, 0, 80)]
      expect(findTextOverlaps({ texts: [name, { ...price, pinned: true }], lines })).toEqual([])
      expect(findTextOverlaps({ texts: [{ ...name, pinned: true }, { ...price, pinned: true }], lines })).toHaveLength(1)
    })
  })

  it('text-overlap: 브라우저에서 둘 다 보인다고 확인한 겹침을 error로 알린다', () => {
    const result = evaluateViewport({
      viewport: { width: 320, height: 844 },
      scrollWidth: 320,
      texts: [makeText()],
      overlaps: [{ selector: 'span.price', text: '10,000원', otherSelector: 'span.name', otherText: '들깨칼국수', width: 14, height: 10 }],
    })
    expect(result.findings.map((f) => [f.rule, f.severity, f.selector])).toEqual([['text-overlap', 'error', 'span.price']])
    expect(result.findings[0].message).toContain('들깨칼국수')
  })

  it('empty-page: 아무것도 없는 화면은 error, 그림·캔버스처럼 재지 못하는 것만 있으면 warn이다', () => {
    const at = { viewport: { width: 390, height: 844 }, scrollWidth: 390 }
    const empty = evaluateViewport({ ...at, texts: [], targets: [] })
    expect(empty.findings.map((f) => [f.rule, f.severity])).toEqual([['empty-page', 'error']])
    expect(empty.findings[0].fix).toContain('서버')
    const picture = evaluateViewport({ ...at, texts: [], targets: [], hasUnmeasurable: true })
    expect(picture.findings.map((f) => [f.rule, f.severity])).toEqual([['empty-page', 'warn']])
    // 글자나 누를 것이 하나라도 있으면 빈 화면이 아니다
    expect(evaluateViewport({ ...at, texts: [makeText()], targets: [] }).findings).toEqual([])
    expect(evaluateViewport({ ...at, texts: [], targets: [{ selector: 'button', label: '닫기', width: 44, height: 44 }] }).findings).toEqual([])
  })

  describe('missing-token — 값이 없어 브라우저가 버린 선언', () => {
    const at = { viewport: { width: 390, height: 844 }, scrollWidth: 390, texts: [makeText()], targets: [] }
    const lost = (name: string, prop = 'padding') => ({ name, prop, selector: 'button.buy' })

    it('토큰 파일을 불러오지 않은 화면은 폭마다 error 하나로 묶고, 불러올 파일을 알려 준다', () => {
      const { findings } = evaluateViewport({ ...at, missingTokens: { hasTokens: false, uses: [lost('--color-accent', 'background'), lost('--space-6'), lost('--radius-button', 'border-radius')] } })
      expect(findings.map((f) => [f.rule, f.severity, f.selector])).toEqual([['missing-token', 'error', 'button.buy']])
      expect(findings[0].message).toContain('3개')
      expect(findings[0].fix).toContain('layout-tokens.css')
      expect(findings[0].detail).toContain('--color-accent')
    })

    it('다른 토큰은 보이는데 몇 개만 없으면 그 이름을 살피라고 한다', () => {
      const { findings } = evaluateViewport({ ...at, missingTokens: { hasTokens: true, uses: [lost('--color-warning', 'color')] } })
      expect(findings.map((f) => f.severity)).toEqual(['error'])
      expect(findings[0].fix).not.toContain('불러오지 않았다')
    })

    it('움직임 토큰만 없으면 warn이고 motion-tokens.css를 알려 준다 — 화면의 모습은 그대로다', () => {
      const { findings } = evaluateViewport({ ...at, missingTokens: { hasTokens: true, uses: [lost('--motion-duration-fast', 'transition')] } })
      expect(findings.map((f) => [f.rule, f.severity])).toEqual([['missing-token', 'warn']])
      expect(findings[0].fix).toContain('motion-tokens.css')
    })

    it('suta 토큰이 아닌 이름은 warn이다 — 비워 두고 물려받게 하는 프로젝트도 있다. 가까운 토큰이 있으면 권한다', () => {
      const { findings } = evaluateViewport({ ...at, missingTokens: { hasTokens: true, uses: [lost('--space-10'), lost('--brand', 'color')] } })
      expect(findings.map((f) => [f.rule, f.severity])).toEqual([['missing-token', 'warn']])
      expect(findings[0].fix).toContain('--space-8')
      expect(findings[0].detail).toContain('--brand')
    })

    it('일부러 비워 두는 도구(Bootstrap·Bulma·Tailwind)의 이름과, 다른 이름의 움직임은 말하지 않는다', () => {
      const uses = [lost('--bs-nav-link-font-size', 'font-size'), lost('--bulma-table-cell-background-color'), lost('--tw-leading', 'line-height'), lost('--page-scroll-lock', 'transition')]
      expect(evaluateViewport({ ...at, missingTokens: { hasTokens: false, uses } }).findings).toEqual([])
      const { findings } = evaluateViewport({ ...at, missingTokens: { hasTokens: false, uses: [...uses, lost('--color-accent')] } })
      expect(findings[0].message).toContain('1개')
    })

    it('확실한 것과 애매한 것이 섞이면 error 하나에 모두 적는다', () => {
      const { findings } = evaluateViewport({ ...at, missingTokens: { hasTokens: true, uses: [lost('--brand', 'color'), lost('--color-accent', 'background')] } })
      expect(findings.map((f) => f.severity)).toEqual(['error'])
      expect(findings[0].message).toContain('--color-accent')
      expect(findings[0].detail).toContain('--brand')
    })

    it('없는 것이 없으면 조용하다', () => {
      expect(evaluateViewport({ ...at, missingTokens: { hasTokens: true, uses: [] } }).findings).toEqual([])
      expect(evaluateViewport(at).findings).toEqual([])
    })
  })

  it('resource-failed: 화면 자신의 스타일이 빠지면 error, 스크립트·다른 곳의 파일·오류 응답은 warn이다', () => {
    const result = evaluateViewport({
      viewport: { width: 390, height: 844 },
      scrollWidth: 390,
      texts: [makeText()],
      targets: [],
      failedResources: [
        { url: 'http://localhost/app.css', type: 'stylesheet', reason: '404', own: true },
        { url: 'http://localhost/_vercel/insights/script.js', type: 'script', reason: '404', own: true },
        { url: 'https://fonts.example.com/css?family=A', type: 'stylesheet', reason: '503', own: false },
        { url: 'http://localhost/menu', type: 'document', reason: '404', own: true },
      ],
    })
    expect(result.findings.map((f) => [f.rule, f.severity])).toEqual([['resource-failed', 'error'], ['resource-failed', 'warn'], ['resource-failed', 'warn'], ['resource-failed', 'warn']])
    expect(result.findings[0].detail).toContain('/app.css')
    expect(result.findings[1].message).toContain('스크립트')
    expect(result.findings[3].message).toContain('404')
    expect(result.errors).toBe(1)
  })

  it('resource-failed: 받지 못한 그림은 한 줄로 묶어 warn으로 알린다', () => {
    const image = (name: string) => ({ url: `http://localhost/${name}`, type: 'image' as const, reason: '404', own: true })
    const result = evaluateViewport({ viewport: { width: 390, height: 844 }, scrollWidth: 390, texts: [makeText()], targets: [], failedResources: [image('a.webp'), image('b.webp')] })
    expect(result.findings.map((f) => [f.rule, f.severity])).toEqual([['resource-failed', 'warn']])
    expect(result.findings[0].message).toContain('그림 2개')
    expect(result.findings[0].detail).toContain('/a.webp')
    expect(result.findings[0].detail).toContain('/b.webp')
  })

  it('createResourceLog: 스크립트·스타일·문서·그림만 담고, 취소된 요청은 빼고, 화면과 같은 곳에서 온 것을 가른다', () => {
    const log = createResourceLog()
    log.fail({ url: 'http://localhost:5173/a.js', type: 'Script', reason: '404' })
    log.fail({ url: 'http://localhost:5173/a.js', type: 'Script', reason: '404' })
    log.fail({ url: 'https://cdn.example.com/a.css', type: 'stylesheet', reason: 'net::ERR_FAILED' })
    log.fail({ url: 'http://localhost:5173/a.png', type: 'image', reason: '404' })
    log.fail({ url: 'http://localhost:5173/a.woff2', type: 'font', reason: '404' })
    log.fail({ url: 'http://localhost:5173/b.js', type: 'script', reason: 'net::ERR_ABORTED' })
    expect(log.list({ pageUrl: 'http://localhost:5173/menu' })).toEqual([
      { url: 'http://localhost:5173/a.js', type: 'script', reason: '404', own: true },
      { url: 'https://cdn.example.com/a.css', type: 'stylesheet', reason: 'net::ERR_FAILED', own: false },
      { url: 'http://localhost:5173/a.png', type: 'image', reason: '404', own: true },
    ])
    const local = createResourceLog()
    local.fail({ url: 'file:///assets/a.css', type: 'stylesheet', reason: 'net::ERR_FILE_NOT_FOUND' })
    expect(local.list({ pageUrl: 'file:///home/a/index.html' })[0].own).toBe(true)
  })

  it('createResourceLog: 다시 받아 성공했거나 화면이 새로 열리면 앞의 실패를 지운다', () => {
    const log = createResourceLog()
    const list = () => log.list({ pageUrl: 'http://localhost/' }).map(({ url }) => url)
    log.fail({ url: 'http://localhost/a.js', type: 'script', reason: '503' })
    log.fail({ url: 'http://localhost/b.js', type: 'script', reason: '504' })
    log.succeed({ url: 'http://localhost/a.js' })
    expect(list()).toEqual(['http://localhost/b.js'])
    log.reset()
    expect(list()).toEqual([])
  })

  it('low-contrast: 잠긴 버튼의 글자는 WCAG 예외라 error가 아니라 warn이다', () => {
    const at = { viewport: { width: 390, height: 844 }, scrollWidth: 390 }
    const pale = makeText({ color: 'rgb(180, 180, 180)' })
    expect(evaluateViewport({ ...at, texts: [pale] }).findings.map((f) => f.severity)).toEqual(['error'])
    expect(evaluateViewport({ ...at, texts: [{ ...pale, disabled: true }] }).findings.map((f) => f.severity)).toEqual(['warn'])
  })

  it('low-contrast: 사진 위 글자는 글자 뒤 픽셀로 잰다 — 가운데 값이 모자라면 error, 밝은 자리에서만 모자라면 warn', () => {
    const at = { viewport: { width: 1280, height: 800 }, scrollWidth: 1280 }
    // DOM만 보면 흰 바탕의 흰 글자(1.00:1)다
    const title = makeText({ text: '연무장길 48', fontSize: 16, color: 'rgb(255, 255, 255)', background: 'rgb(255, 255, 255)' })
    const judge = (backdrop: TextProbe['backdrop']) => evaluateViewport({ ...at, texts: [{ ...title, backdrop }] }).findings.map((f) => [f.rule, f.severity])
    expect(judge(undefined)).toEqual([['low-contrast', 'error']])
    expect(judge({ typical: 'rgb(30, 40, 60)', worst: 'rgb(60, 70, 90)' })).toEqual([])
    expect(judge({ typical: 'rgb(30, 40, 60)', worst: 'rgb(200, 200, 190)' })).toEqual([['low-contrast', 'warn']])
    expect(judge({ typical: 'rgb(210, 200, 190)', worst: 'rgb(240, 240, 240)' })).toEqual([['low-contrast', 'error']])
  })

  it('low-contrast: 흐린 층(opacity) 안의 사진 위 글자는 층의 불투명도까지 곱한 색으로 잰다', () => {
    const at = { viewport: { width: 390, height: 844 }, scrollWidth: 390 }
    const note = makeText({ color: 'rgb(255, 255, 255)', background: '', backdrop: { typical: 'rgb(102, 102, 102)', worst: 'rgb(102, 102, 102)' } })
    expect(evaluateViewport({ ...at, texts: [note] }).findings).toEqual([])
    expect(evaluateViewport({ ...at, texts: [{ ...note, parentOpacity: 0.35 }] }).findings.map((f) => [f.rule, f.severity])).toEqual([['low-contrast', 'error']])
  })

  it('unread-text: 대비를 재지 못한 글자를 폭마다 한 줄로 묶어 수와 까닭을 warn으로 알린다', () => {
    const unread = [
      { selector: 'p.a', text: '잔치국수 7,000원', reason: 'covered' as const },
      { selector: 'p.b', text: '비빔국수 8,000원', reason: 'limit' as const },
      { selector: 'p.c', text: '칼국수 8,500원', reason: 'limit' as const },
    ]
    const { findings, errors, warnings } = evaluateViewport({ viewport: { width: 390, height: 844 }, scrollWidth: 390, texts: [], unread })
    expect([errors, warnings, findings.map(({ rule }) => rule)]).toEqual([0, 1, ['unread-text']])
    expect(findings[0].message).toContain('글자 3곳')
    expect(findings[0].message).toMatch(/덮.* 1곳.*남.* 2곳/)
    expect(findings[0].detail).toContain('p.a "잔치국수 7,000원"')
    expect(evaluateViewport({ viewport: { width: 390, height: 844 }, scrollWidth: 390, texts: [], unread: [] }).findings).toEqual([])
  })

  it('readBackdrop: 글자색과 견줘 가운데 픽셀과 가장 안 읽히는 10%의 경계 픽셀을 고른다', () => {
    const dark = Array.from({ length: 80 }, () => [20, 20, 20])
    const bright = Array.from({ length: 20 }, () => [240, 240, 240])
    expect(readBackdrop({ pixels: [...bright, ...dark], color: 'rgb(255, 255, 255)' })).toEqual({ typical: 'rgb(20, 20, 20)', worst: 'rgb(240, 240, 240)' })
    // 같은 사진이라도 검은 글자면 어두운 쪽이 안 읽힌다
    expect(readBackdrop({ pixels: [...bright, ...dark], color: 'rgb(0, 0, 0)' })).toEqual({ typical: 'rgb(20, 20, 20)', worst: 'rgb(20, 20, 20)' })
    // 티끌만 한 밝은 점(10% 미만)은 읽는 데 지장이 없다
    expect(readBackdrop({ pixels: [...bright.slice(0, 5), ...dark], color: 'rgb(255, 255, 255)' })?.worst).toBe('rgb(20, 20, 20)')
    expect(readBackdrop({ pixels: [], color: 'rgb(255, 255, 255)' })).toBeNull()
  })

  it('clipped-text: clip·frame 밖으로 1px 넘게 잘린 글자를 잡고, ellipsis·sr-only·영역 밖 요소는 건너뛴다', () => {
    const result = evaluateViewport({
      viewport: { width: 390, height: 844 },
      scrollWidth: 390,
      texts: [
        // overflow-x: hidden 조상 밖으로 오른쪽 18px 잘림 → 검출
        makeText({
          selector: 'strong.kpi-amount',
          text: '12,480,000원',
          box: box({ left: 16, top: 100, width: 158, height: 24 }),
          clip: box({ left: 16, top: 90, width: 140, height: 44 }),
        }),
        // 테두리 칸(frame) 밖으로 10px 삐져나옴 → 검출
        makeText({
          selector: 'span.pill-label',
          text: '성수동 칼국수 포장',
          box: box({ left: 20, top: 160, width: 130, height: 20 }),
          frame: box({ left: 20, top: 156, width: 120, height: 28 }),
        }),
        // 1px 하위 픽셀 오차 이내 → 통과
        makeText({
          selector: 'span.subpixel-ok',
          text: '잔치국수',
          box: box({ left: 20, top: 200, width: 101, height: 20 }),
          clip: box({ left: 20, top: 196, width: 100, height: 28 }),
        }),
        // text-overflow: ellipsis 의도적 생략 → 통과
        makeText({
          selector: 'p.ellipsis-ok',
          text: '매우 긴 메뉴 설명입니다',
          box: box({ left: 20, top: 240, width: 220, height: 20 }),
          clip: box({ left: 20, top: 236, width: 120, height: 28 }),
          ellipsis: true,
        }),
        // sr-only 1×1 숨김 상자 → clipped-text·tiny-text·low-contrast 모두 건너뛴다
        makeText({
          selector: 'span.sr-only',
          text: '주문 상태',
          fontSize: 8,
          color: '#eeeeee',
          background: '#ffffff',
          box: box({ left: 0, top: 0, width: 80, height: 16 }),
          clip: box({ left: 0, top: 0, width: 1, height: 1 }),
          frame: box({ left: 0, top: 0, width: 10, height: 10 }),
        }),
        // 왼쪽 경계를 넘어 잘린 글자 → 검출
        makeText({
          selector: 'span.left-spill',
          text: '왼쪽 잘림',
          box: box({ left: 10, top: 270, width: 90, height: 20 }),
          clip: box({ left: 20, top: 266, width: 120, height: 28 }),
        }),
        // 캐러셀 다음 장처럼 컨테이너와 전혀 겹치지 않는 영역 밖 요소 → 통과
        makeText({
          selector: 'div.carousel-next',
          text: '다음 메뉴',
          box: box({ left: 420, top: 300, width: 100, height: 20 }),
          clip: box({ left: 0, top: 280, width: 390, height: 100 }),
        }),
      ],
    })
    const clipped = result.findings.filter((f) => f.rule === 'clipped-text')
    expect(clipped.map((f) => f.selector)).toEqual(['strong.kpi-amount', 'span.pill-label', 'span.left-spill'])
    expect(clipped.every((f) => f.severity === 'error')).toBe(true)
    expect(result.findings.some((f) => f.selector === 'span.sr-only')).toBe(false)
  })

  it('occluded-content: 고정 바·떠 있는 옆 패널이 본문과 양축 4px 이상 겹치면 error, 나란히 배치·패널 내부 요소는 통과한다', () => {
    // 1) 떠 있는 옆 패널이 표 열을 가리는 경우 + 하단 고정 바가 마지막 문단을 가리는 경우
    const occluded = evaluateViewport({
      viewport: { width: 1280, height: 800 },
      scrollWidth: 1280,
      occluders: [
        { selector: 'aside.kit-desk-panel', kind: 'side-panel', box: box({ left: 880, top: 0, width: 400, height: 800 }) },
        { selector: 'div.sticky-checkout-bar', kind: 'fixed-bar', box: box({ left: 0, top: 736, width: 1280, height: 64 }) },
      ],
      contentBoxes: [
        { selector: 'td.col-status', kind: 'table-cell', text: '조리중', box: box({ left: 820, top: 220, width: 120, height: 48 }) },
        { selector: 'p.footer-note', kind: 'text', text: '성수동 직영점 안내', box: box({ left: 24, top: 752, width: 260, height: 24 }) },
        // 패널 안쪽 요소는 가려진 것이 아니다
        {
          selector: 'h2.panel-title',
          kind: 'text',
          text: '주문 상세',
          box: box({ left: 904, top: 24, width: 200, height: 28 }),
          insideOccluder: true,
          occluderSelector: 'aside.kit-desk-panel',
        },
      ],
    })
    const occFindings = occluded.findings.filter((f) => f.rule === 'occluded-content')
    expect(occFindings).toHaveLength(2)
    expect(occFindings.map((f) => f.selector)).toEqual(['aside.kit-desk-panel', 'div.sticky-checkout-bar'])
    expect(occFindings[0].detail).toContain('td.col-status')
    expect(occFindings[1].detail).toContain('p.footer-note')

    // 2) 격자 열에 나란히 배치(docked)되어 본문과 겹치지 않거나 4px 미만 스침 → 통과
    const docked = evaluateViewport({
      viewport: { width: 1280, height: 800 },
      scrollWidth: 1280,
      occluders: [
        { selector: 'aside.kit-desk-panel', kind: 'side-panel', box: box({ left: 880, top: 0, width: 400, height: 800 }) },
      ],
      contentBoxes: [
        { selector: 'td.col-status', kind: 'table-cell', text: '조리중', box: box({ left: 740, top: 220, width: 140, height: 48 }) },
        // X축 3px만 겹침(4px 미만 임계값) → 통과
        { selector: 'td.col-edge', kind: 'table-cell', text: '비고', box: box({ left: 803, top: 280, width: 80, height: 48 }) },
      ],
    })
    expect(docked.findings.filter((f) => f.rule === 'occluded-content')).toHaveLength(0)
  })

  it('occluded-content: 본문을 잰 때가 다르면(바는 끝까지 스크롤한 자리, 옆 패널은 처음 자리) 짝이 맞는 것끼리만 견준다', () => {
    const at = box({ left: 24, top: 752, width: 260, height: 24 })
    const judge = (seenWith?: 'fixed-bar' | 'side-panel') =>
      evaluateViewport({
        viewport: { width: 390, height: 800 },
        scrollWidth: 390,
        occluders: [{ selector: 'nav.tabs', kind: 'fixed-bar', box: box({ left: 0, top: 740, width: 390, height: 60 }) }],
        contentBoxes: [{ selector: 'p.note', kind: 'text', text: '성수동 직영점 안내', box: at, seenWith }],
      }).findings.map((f) => f.rule)
    expect(judge()).toEqual(['occluded-content'])
    expect(judge('fixed-bar')).toEqual(['occluded-content'])
    expect(judge('side-panel')).toEqual([])
  })

  it('low-contrast: 도형 위 글자는 사진이 아니라 그림이라 하고, 다른 사진 대신 글자색이나 바탕을 바꾸라고 한다', () => {
    const judge = (kind?: 'photo' | 'drawing') => {
      const text = makeText({ color: 'rgb(255, 255, 255)', background: '', backdrop: { typical: 'rgb(230, 230, 230)', worst: 'rgb(230, 230, 230)', kind } })
      const [finding] = evaluateViewport({ viewport: { width: 390, height: 844 }, scrollWidth: 390, texts: [text] }).findings
      return finding
    }
    expect(judge('drawing').message).toMatch(/^그림 위 글자/)
    expect(judge('drawing').fix).toMatch(/글자색/)
    expect(judge('drawing').fix).toMatch(/바탕/)
    expect(judge('drawing').message + judge('drawing').fix).not.toMatch(/사진/)
    for (const kind of ['photo', undefined] as const) {
      expect(judge(kind).message).toMatch(/^사진 위 글자/)
      expect(judge(kind).fix).toMatch(/다른 사진/)
    }
  })

  it('low-contrast: 일반 글자는 4.5:1, 큰 글자(24px 이상 또는 18.66px·700 이상)는 3.0:1 기준으로 판정한다', () => {
    const result = evaluateViewport({
      viewport: { width: 1280, height: 800 },
      scrollWidth: 1280,
      texts: [
        // 일반 14px에 #999 on #fff (약 2.85:1 < 4.5) → error
        makeText({ selector: 'span.muted-fail', text: '품절 임박', fontSize: 14, fontWeight: 400, color: '#999999', background: '#ffffff' }),
        // 일반 14px에 #767676 on #fff (약 4.54:1 >= 4.5) → 통과
        makeText({ selector: 'span.muted-pass', text: '영업 중', fontSize: 14, fontWeight: 400, color: '#767676', background: '#ffffff' }),
        // 큰 글자 24px에 #8c8c8c on #fff (약 3.39:1 >= 3.0) → 통과
        makeText({ selector: 'h1.hero-large-pass', text: '성수국수', fontSize: 24, fontWeight: 400, color: '#8c8c8c', background: '#ffffff' }),
        // 큰 굵은 글자 18.66px·700에 #8c8c8c on #fff (약 3.39:1 >= 3.0) → 통과
        makeText({ selector: 'h2.bold-large-pass', text: '오늘의 메뉴', fontSize: 18.66, fontWeight: 700, color: '#8c8c8c', background: '#ffffff' }),
        // 18.66px라도 굵기 400이면 일반 글자 기준(4.5:1)이라 #8c8c8c on #fff → error
        makeText({ selector: 'h2.regular-fail', text: '보통 굵기 제목', fontSize: 18.66, fontWeight: 400, color: '#8c8c8c', background: '#ffffff' }),
        // 큰 글자 24px라도 #aaaaaa on #fff (약 2.32:1 < 3.0) → error
        makeText({ selector: 'h1.hero-large-fail', text: '흐린 제목', fontSize: 24, fontWeight: 700, color: '#aaaaaa', background: '#ffffff' }),
        // 다크 토큰 #f2f4f8 on #1b1f27 (14:1 이상) → 통과
        makeText({ selector: 'p.dark-pass', text: '칼국수', fontSize: 15, fontWeight: 500, color: '#f2f4f8', background: '#1b1f27' }),
      ],
    })
    const low = result.findings.filter((f) => f.rule === 'low-contrast')
    expect(low.map((f) => f.selector)).toEqual(['span.muted-fail', 'h2.regular-fail', 'h1.hero-large-fail'])
    expect(low.every((f) => f.severity === 'error')).toBe(true)
  })
})

describe('evaluateRenderReport & formatRenderReport — 다중 뷰포트 집계·한국어 요약', () => {
  it('320·390·1280 뷰포트가 모두 통과하면 ok: true와 한국어 통과 요약을 만든다', () => {
    const probes: ViewportProbe[] = [
      { viewport: { width: 320, height: 700 }, scrollWidth: 320, texts: [makeText()] },
      { viewport: { width: 390, height: 844 }, scrollWidth: 390, texts: [makeText()] },
      { viewport: { width: 1280, height: 800 }, scrollWidth: 1280, texts: [makeText()] },
    ]
    const report = evaluateRenderReport({ target: 'http://localhost:5173/suta/', probes })
    expect(report.ok).toBe(true)
    expect(report.errors).toBe(0)
    expect(report.warnings).toBe(0)
    expect(report.viewports).toHaveLength(3)

    const formatted = formatRenderReport(report)
    expect(formatted).toContain('http://localhost:5173/suta/')
    expect(formatted).toContain('320px')
    expect(formatted).toContain('390px')
    expect(formatted).toContain('1280px')
    expect(formatted).toContain('통과')
  })

  it('다중 뷰포트의 결함을 집계하고 뷰포트 폭·규칙·선택자·상세를 담은 실패 요약을 만든다', () => {
    const probes: ViewportProbe[] = [
      { viewport: { width: 320, height: 700 }, scrollWidth: 356 },
      {
        viewport: { width: 390, height: 844 },
        scrollWidth: 390,
        texts: [makeText({ selector: 'span.tag-xs', text: '할인', fontSize: 10 })],
      },
      {
        viewport: { width: 1280, height: 800 },
        scrollWidth: 1280,
        targets: [{ selector: 'button.kit-desk-open', label: '열기', width: 21, height: 21 }],
      },
    ]
    const report = evaluateRenderReport({ target: 'file:///tmp/as-is.html', probes })
    expect(report.ok).toBe(false)
    expect(report.errors).toBe(3)
    expect(report.warnings).toBe(0)
    expect(report.findings).toHaveLength(3)

    const formatted = formatRenderReport(report)
    expect(formatted).toContain('실패')
    expect(formatted).toContain('320px')
    expect(formatted).toContain('horizontal-overflow')
    expect(formatted).toContain('390px')
    expect(formatted).toContain('tiny-text')
    expect(formatted).toContain('span.tag-xs')
    expect(formatted).toContain('1280px')
    expect(formatted).toContain('small-touch-target')
    expect(formatted).toContain('button.kit-desk-open')
    expect(formatted).toContain('21x21px')
  })
})

describe('readBudget — 글자 뒤의 색을 찍는 장수와 시간', () => {
  it('보통 길이의 쪽은 48장·12초다', () => {
    expect(readBudget({ pageHeight: 900, viewportHeight: 900 })).toEqual({ shots: 48, ms: 12_000 })
    expect(readBudget({ pageHeight: 900 * 24, viewportHeight: 900 })).toEqual({ shots: 48, ms: 12_000 })
  })

  it('화면이 마흔 개 넘게 이어지는 쪽은 길이만큼 늘어난다', () => {
    expect(readBudget({ pageHeight: 900 * 60, viewportHeight: 900 })).toEqual({ shots: 60, ms: 30_000 })
    expect(readBudget({ pageHeight: 900 * 100 + 1, viewportHeight: 900 })).toEqual({ shots: 101, ms: 50_500 })
  })

  it('끝없이 이어지는 쪽도 한 폭에 1분을 넘지 않는다', () => {
    expect(readBudget({ pageHeight: 5_000_000, viewportHeight: 900 })).toEqual({ shots: 120, ms: 60_000 })
  })

  it('높이를 읽지 못하면 기본값이다', () => {
    expect(readBudget({ pageHeight: Number.NaN, viewportHeight: 0 })).toEqual({ shots: 48, ms: 12_000 })
  })
})
