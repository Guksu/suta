import { readFileSync, readdirSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { auditLayout, formatFindings, summarize } from '@skills/layout-audit/assets/auditLayout'
import { CORNERS, formatIdentityCss, pickIdentity, type CornerId } from '@skills/layout-principles/assets/identity'
import { RADIUS_ROLE } from '@skills/layout-principles/assets/layoutTokens'
import { restorePlan, type Bundle } from '../../../scripts/lib/runArchive'

type Findings = ReturnType<typeof auditLayout>
const rules = (findings: Findings) => findings.map((f) => f.rule)
const audit = (file: string, text: string) => auditLayout([{ file, text }])

describe('auditLayout — 글자 크기 하한 (tiny-text)', () => {
  it('11px 미만은 error, 11px대는 warn, 12px 이상과 0은 조용하다', () => {
    const text = `.a { font-size: 10px; }\n.b { font-size: 11px; }\n.c { font-size: 0.75rem; }\n.d { font-size: 0; }\n.e { font: 600 0.6rem/1.4 sans-serif; }`
    const findings = audit('a.css', text)
    expect(findings.map((f) => [f.rule, f.severity, f.line])).toEqual([
      ['tiny-text', 'error', 1],
      ['tiny-text', 'warn', 2],
      ['tiny-text', 'error', 5],
    ])
    expect(findings[0].fix).toContain('12px')
  })

  it('Tailwind 임의값과 JSX 인라인 스타일의 작은 글자도 잡는다', () => {
    const text = `export const Badge = () => (\n  <div>\n    <span className="text-[10px] font-bold">NEW</span>\n    <span style={{ fontSize: 9 }}>!</span>\n    <span className="text-xs">ok</span>\n  </div>\n)`
    const findings = audit('Badge.tsx', text)
    expect(findings.filter((f) => f.rule === 'tiny-text').map((f) => [f.line, f.severity])).toEqual([
      [3, 'error'],
      [4, 'error'],
    ])
  })
})

describe('auditLayout — 실제 사이트 CSS에서 확인한 글자 크기 오판', () => {
  it('아이콘 글꼴 선택자의 작은 font-size는 글자가 아니라 아이콘 크기라 세지 않는다', () => {
    const css = ['.icon-close { font-size: 10px; }', '.w-icon-file-upload-remove { font-size: 10px; }', 'i.fa { font-size: 9px; }', '.material-symbols-outlined { font-size: 10px; }', '.caption { font-size: 10px; }'].join('\n')
    expect(audit('a.css', css).filter((f) => f.rule === 'tiny-text').map((f) => f.line)).toEqual([5])
  })

  it('html 기준 크기(62.5% 등)를 바꾼 묶음은 rem을 그 기준으로 환산한다', () => {
    const css = ['html { font-size: 62.5%; }', '.a { font-size: 1.2rem; }', '.b { font-size: 0.9rem; }', '.c { padding: 0.6rem; }'].join('\n')
    const findings = audit('a.css', css)
    expect(findings.filter((f) => f.rule === 'tiny-text').map((f) => `${f.line}:${f.severity}`)).toEqual(['3:error'])
    expect(findings.find((f) => f.rule === 'spacing-off-scale')?.lines).toEqual([4])
    expect(audit('b.css', '.b { font-size: 0.9rem; }')).toEqual([])
  })
})

describe('auditLayout — 상자 안 상자 (nested-card)', () => {
  it('JSX에서 둥근 모서리 + 테두리·그림자·배경을 가진 요소 안의 같은 요소를 잡는다', () => {
    const text = [
      'export const Order = () => (',
      '  <div className="rounded-xl border bg-white p-4 shadow-sm">',
      '    <h2 className="text-lg font-semibold">주문</h2>',
      '    <div className="rounded-lg bg-gray-50 p-3">잔치국수</div>',
      '    <input className="rounded-lg border px-3" />',
      '    <button className="rounded-lg bg-black text-white">담기</button>',
      '  </div>',
      ')',
    ].join('\n')
    const findings = audit('Order.tsx', text).filter((f) => f.rule === 'nested-card')
    expect(findings.map((f) => f.line)).toEqual([4])
    expect(findings[0].severity).toBe('warn')
    expect(findings[0].message).toContain('2')
  })

  it('Card 컴포넌트 중첩과, 같은 묶음의 CSS가 상자로 정의한 클래스의 중첩도 잡는다', () => {
    const tsx = `const A = () => (\n  <Card>\n    <MenuCard name="비빔국수" />\n  </Card>\n)`
    expect(rules(audit('A.tsx', tsx))).toContain('nested-card')

    const css = `.order { border: 1px solid #ddd; border-radius: 12px; }\n.price { background: #f5f5f5; border-radius: 8px; }`
    const markup = `const B = () => (\n  <section className="order">\n    <p className="price">8,000원</p>\n  </section>\n)`
    const findings = auditLayout([
      { file: 'order.css', text: css },
      { file: 'B.tsx', text: markup },
    ])
    expect(findings.filter((f) => f.rule === 'nested-card').map((f) => `${f.file}:${f.line}`)).toEqual(['B.tsx:3'])
  })

  it('CSS의 자손 선택자와 SCSS 중첩으로 상자 안 상자를 잡고, 알약·원·입력칸은 빼다', () => {
    const css = [
      '.card { border-radius: 16px; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1); }',
      '.card .inner { background: #f5f5f5; border-radius: 8px; }',
      '.card .badge { background: #eee; border-radius: 999px; }',
      '.card input { border: 1px solid #ccc; border-radius: 8px; }',
    ].join('\n')
    expect(audit('a.css', css).filter((f) => f.rule === 'nested-card').map((f) => f.line)).toEqual([2])

    const scss = `.panel {\n  border: 1px solid #ddd;\n  border-radius: 12px;\n  .row {\n    background: #fafafa;\n    border-radius: 8px;\n  }\n}`
    expect(audit('a.scss', scss).filter((f) => f.rule === 'nested-card').map((f) => f.line)).toEqual([4])
  })

  it('컨트롤의 부속(thumb·track)은 상자로 보지 않고, calc()로 계산한 반경은 종류로 세지 않는다', () => {
    const css = [
      '.segmented { background: #eee; border-radius: 12px; }',
      '.segmented .segment-thumb { background: #fff; border-radius: 8px; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2); }',
      '.a { border-radius: 4px; }',
      '.b { border-radius: calc(var(--r, 12px) - 4px); }',
      '.c { border-radius: var(--r, 12px) var(--r, 12px) 0 0; }',
    ].join('\n')
    expect(rules(audit('a.css', css))).toEqual([])
  })

  it('작은 표시(높이 28px 이하)와 알약 모양(반경이 높이의 절반 이상)은 상자로 보지 않는다 — 주문 바 버튼 안의 개수 배지(0.25 시험 실행 홈)', () => {
    const html = [
      '<style>',
      '  .order { min-height: 56px; border-radius: 16px; background: #1c1c1c; color: #fff; }',
      '  .order .count { min-width: 24px; height: 24px; padding: 0 7px; border-radius: 12px; background: #fff; }',
      '  .chip { height: 44px; border-radius: 22px; }',
      '  .chip span { height: 36px; padding: 0 16px; border-radius: 18px; background: #f2f3f5; }',
      '  .card { border-radius: 16px; background: #fff; }',
      '  .card .flag { height: 1.5rem; border-radius: 6px; background: #f2f3f5; }',
      '  .card .mark { block-size: 20px; border-radius: 4px; background: #eee; }',
      '</style>',
      '<div class="card">',
      '  <button class="order" type="button"><span class="count">2</span><span><span class="sum">14,500원</span> 주문하기</span></button>',
      '  <span class="flag">멸치 육수</span><span class="mark">1</span>',
      '</div>',
    ].join('\n')
    expect(audit('index.html', html).filter((f) => f.rule === 'nested-card')).toEqual([])

    const tsx = `const C = () => (\n  <div className="rounded-2xl bg-white p-5">\n    <span className="h-6 rounded-md bg-gray-100 px-2">포장 할인</span>\n  </div>\n)`
    expect(rules(audit('C.tsx', tsx))).not.toContain('nested-card')
  })

  it('최소 높이로 정한 글자 옆 작은 칩(inline-flex, 24px)도 상자가 아니다 — 예약 카드 안의 상태 칩', () => {
    const css = (display: string) =>
      ['.card { border-radius: 12px; background: #fff; }', `.card .state { display: ${display}; min-block-size: 24px; padding: 0 8px; border-radius: 6px; background: #f2f2f2; }`].join('\n')
    expect(rules(audit('a.css', css('inline-flex')))).not.toContain('nested-card')
    // 블록으로 놓인 것은 최소 높이가 작아도 안의 내용만큼 자란다 — 패널이다
    expect(rules(audit('b.css', css('grid')))).toContain('nested-card')
  })

  it('변수로 켜고 끄는 가상 요소의 흰 판(content: var())은 바깥 상자로 세지 않는다 — 회색 바탕 화면에서는 그려지지 않는다', () => {
    const page = (content: string) =>
      [
        '<style>',
        `  .column::before { position: absolute; border-radius: 12px; background: #fff; content: ${content}; }`,
        '  .card { padding: 20px; border-radius: 12px; background: #fff; }',
        '</style>',
        '<div class="column">',
        '  <section class="card">잔치국수</section>',
        '</div>',
      ].join('\n')
    expect(rules(audit('index.html', page('var(--column-panel, none)')))).not.toContain('nested-card')
    // 늘 그려지는 가상 요소의 판은 상자다
    expect(rules(audit('index.html', page("''")))).toContain('nested-card')
  })

  it('작지 않은 안쪽 상자는 여전히 잡는다 — 카드 안 회색 패널·높이가 있는 둥근 상자', () => {
    const css = [
      '.card { border-radius: 16px; background: #fff; }',
      '.card .panel { min-height: 64px; padding: 16px; border-radius: 12px; background: #f3f3f3; }',
      '.card .row { height: 48px; border-radius: 8px; border: 1px solid #e6e6e6; }',
    ].join('\n')
    expect(audit('a.css', css).filter((f) => f.rule === 'nested-card').map((f) => f.line)).toEqual([2, 3])

    const tsx = `const C = () => (\n  <div className="rounded-2xl bg-white p-5">\n    <div className="h-16 rounded-xl bg-gray-100 p-4">합계</div>\n  </div>\n)`
    expect(audit('C.tsx', tsx).filter((f) => f.rule === 'nested-card').map((f) => f.line)).toEqual([3])
  })

  // 업무 화면 시험(12월)에서 도구 줄의 버튼·셀렉트와 창 안의 입력칸까지 상자 안 상자로 세던 것
  const nestedLines = (html: string[]) => audit('index.html', html.join('\n')).filter((f) => f.rule === 'nested-card').map((f) => f.line)

  it('자손 선택자의 태그 이름은 그 자리에서만 상자다 — .seg span이 상자라고 다른 곳의 span까지 상자는 아니다', () => {
    const css = '<style>.seg span { background: #fff; border: 1px solid #ddd; border-radius: 8px } .photo form { background: #fff; border-radius: 12px } .card { background: #fff; border-radius: 16px }</style>'
    expect(nestedLines([css, '<header><span class="brand">국수집 <span class="place">성수점</span></span></header>', '<section class="card"><p><span>합계</span></p><form><p>주문 내용</p></form></section>'])).toEqual([])
    // 그 자리에 있으면 잡는다
    expect(nestedLines([css, '<section class="card"><div class="seg">', '<span>육수를 넉넉히 드려요</span>', '</div></section>'])).toEqual([3])
  })

  it(':is()로 묶은 선택자도 풀어서 자리를 견주고, 자식 결합자(>)는 바로 아래만 본다', () => {
    const css = '<style>:is(.a, .b) > div { background: #f5f5f5; border-radius: 8px } .card { background: #fff; border-radius: 16px }</style>'
    expect(nestedLines([css, '<section class="card"><div class="a">', '<div>', '<div>국물</div>', '</div></div></section>'])).toEqual([3])
  })

  it('다른 자리에서만 상자가 되는 클래스는 그 자리에서만 센다 — 창 안에서만 회색 면이 깔리는 예약 요약', () => {
    const css = '<style>dialog .rows { background: #f5f5f5; border-radius: 10px } .summary, dialog { border: 1px solid #ddd; border-radius: 16px }</style>'
    expect(nestedLines([css, '<aside class="summary">', '<dl class="rows"><dt>인원</dt></dl>', '</aside>', '<dialog>', '<dl class="rows"><dt>인원</dt></dl>', '</dialog>'])).toEqual([1, 6])
    // 1줄은 그 선택자 자신(dialog .rows)이다. 조상이 이 파일에 없으면(컴포넌트를 나눈 프로젝트) 알 수 없으니 상자로 본다
    const parts = auditLayout([
      { file: 'a.css', text: '.page .rows { background: #f5f5f5; border-radius: 10px }\n.summary { border: 1px solid #ddd; border-radius: 16px }' },
      { file: 'S.tsx', text: 'export const S = () => (\n  <aside className="summary">\n    <dl className="rows"><dt>인원</dt></dl>\n  </aside>\n)' },
    ])
    expect(parts.filter((f) => f.rule === 'nested-card').map((f) => f.line)).toEqual([3])
  })

  it('조작은 상자가 아니다 — 버튼·셀렉트·라디오 칸·역할을 붙인 요소와 그 안쪽 면', () => {
    const css = '<style>.bar, .pick { background: #fff; border: 1px solid #ddd; border-radius: 12px } .face { background: #f5f5f5; border-radius: 8px }</style>'
    expect(
      nestedLines([
        css,
        '<div class="bar">',
        '<button class="face">담기</button><select class="face"><option>포장</option></select>',
        '<label><input type="radio" name="via"><span class="face">전화</span></label>',
        '<div class="face" role="button" tabindex="0">정렬</div><li class="face" role="option">매장</li><div class="face" role="tab">포장</div>',
        '<button><span class="face">합계</span></button><details><summary><span class="face">더 보기</span></summary></details>',
        '</div>',
      ]),
    ).toEqual([])
    expect(nestedLines([css, '<div class="bar">', '<div class="face">오늘은 멸치 육수예요</div>', '</div>'])).toEqual([3])
  })

  it('입력칸을 감싼 테두리는 입력칸이다 — 검색칸·입력칸 묶음. 제목이나 목록이 있으면 카드다', () => {
    const css = '<style>.panel { background: #fff; border-radius: 16px } .shell { border: 1px solid #ccc; border-radius: 8px }</style>'
    expect(nestedLines([css, '<aside class="panel">', '<div class="shell"><svg></svg><input type="search" placeholder="메뉴 찾기"></div>', '<div class="shell" role="group"><label>받는 분<input></label><label>전화<input type="tel"></label></div>', '<div class="shell"><textarea></textarea><p>200자까지</p></div>', '</aside>'])).toEqual([])
    expect(nestedLines([css, '<aside class="panel">', '<div class="shell"><h3>받는 곳</h3><input></div>', '<div class="shell"><p>연무장길 48</p></div>', '<div class="shell"><input type="hidden"><p>연무장길 48</p></div>', '</aside>'])).toEqual([3, 4, 5])
    const tsx = 'const A = () => (\n  <div className="rounded-2xl bg-white p-5">\n    <div className="rounded-lg border px-3"><SearchIcon /><TextInput /></div>\n    <div className="rounded-lg border px-3"><Price /></div>\n  </div>\n)'
    expect(audit('A.tsx', tsx).filter((f) => f.rule === 'nested-card').map((f) => f.line)).toEqual([4])
  })

  it('글자 옆에 놓이는 칩(inline-flex, 얇은 위아래 여백)은 상자가 아니다 — 카드 안의 단어 칩', () => {
    const css = (rule: string) => `.card { border-radius: 16px; background: #fff; }\n.card li { ${rule} border-radius: 10px; background: #f5f5f5; }`
    expect(rules(audit('a.css', css('display: inline-flex; padding: 7px 11px;')))).not.toContain('nested-card')
    expect(rules(audit('b.css', css('display: inline-block; padding-block: 8px;')))).not.toContain('nested-card')
    expect(rules(audit('c.css', css('display: inline-flex; padding: 20px;')))).toContain('nested-card')
    expect(rules(audit('d.css', css('padding: 7px 11px;')))).toContain('nested-card')
  })

  it('위에 뜬 것(절대·고정 위치, dialog)은 안에 든 상자가 아니다 — 사진 위의 닫기 묶음. 뜬 창 안의 카드는 센다', () => {
    const css = '.photo { border-radius: 16px; background: #eee; }\n.photo .close { position: absolute; border-radius: 8px; background: #fff; }\n.photo .note { border-radius: 8px; background: #fff; }\n.photo .close .row { border-radius: 8px; border: 1px solid #ddd; }'
    expect(audit('a.css', css).filter((f) => f.rule === 'nested-card').map((f) => f.line)).toEqual([3, 4])
    const tsx = 'const A = () => (\n  <div className="relative rounded-2xl bg-white p-5">\n    <div className="absolute top-2 right-2 rounded-lg bg-white shadow">할인</div>\n    <dialog className="rounded-2xl bg-white">\n      <div className="rounded-lg bg-gray-100 p-4">합계</div>\n    </dialog>\n  </div>\n)'
    expect(audit('A.tsx', tsx).filter((f) => f.rule === 'nested-card').map((f) => f.line)).toEqual([5])
  })

  it('안이 빈 모양(그래프 막대)은 상자가 아니고, 스크립트가 채우는 빈 자리(id)는 센다', () => {
    const css = '<style>.panel { background: #fff; border-radius: 16px } .bar { background: #0270ef; border-radius: 4px } .list { border: 1px solid #ddd; border-radius: 8px } .panel form { position: absolute; background: #fff; border-radius: 8px }</style>'
    expect(nestedLines([css, '<section class="panel">', '<i class="bar" style="--v: 21"></i>', '<div class="list" id="list"></div>', '<form><p>닫기</p></form>', '</section>'])).toEqual([4])
  })

  it('형제 상자와 한 겹 카드는 조용하다', () => {
    const text = `const L = () => (\n  <ul className="flex flex-col gap-4">\n    <li className="rounded-xl border p-4">하나</li>\n    <li className="rounded-xl border p-4">둘</li>\n  </ul>\n)`
    expect(rules(audit('L.tsx', text))).not.toContain('nested-card')
  })
})

describe('auditLayout — 강조와 효과 (effect-overuse·gradient-text)', () => {
  it('한 파일에 색 그라데이션·backdrop-filter·큰 그림자가 3곳 이상이면 한 번 warn', () => {
    const text = [
      '.hero { background: linear-gradient(135deg, #8b5cf6, #ec4899); }',
      '.nav { backdrop-filter: blur(12px); }',
      '.cta { box-shadow: 0 0 24px rgba(236, 72, 153, 0.5); }',
      '.card { box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1); }',
    ].join('\n')
    const findings = audit('a.css', text).filter((f) => f.rule === 'effect-overuse')
    expect(findings).toHaveLength(1)
    expect(findings[0].line).toBe(1)
    expect(findings[0].message).toContain('3')
  })

  it('사진 위 글자를 받치는 검은 스크림과 스켈레톤 반짝임은 효과로 세지 않는다', () => {
    const text = [
      '.scrim { background: linear-gradient(to top, rgba(0, 0, 0, 0.6), transparent); }',
      '.shimmer { background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent); }',
      '.nav { backdrop-filter: blur(12px); }',
      '.cta { box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2); }',
    ].join('\n')
    expect(rules(audit('a.css', text))).not.toContain('effect-overuse')
  })

  it('효과가 0인 시작 상태(blur(0)·완전히 투명한 그림자)는 세지 않는다 — 스크롤하면 유리가 되는 막대는 효과 한 곳이다', () => {
    const text = [
      '.bar {',
      '  box-shadow: 0 8px 32px rgba(0, 0, 0, 0);',
      '  -webkit-backdrop-filter: blur(0);',
      '  backdrop-filter: blur(0px);',
      '}',
      '.bar[data-elevated] {',
      '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 8px 32px rgba(0, 0, 0, 0.18);',
      '  backdrop-filter: blur(16px) saturate(160%);',
      '}',
      '.ghost { box-shadow: 0 12px 40px transparent; }',
    ].join('\n')
    expect(rules(audit('a.css', text))).not.toContain('effect-overuse')
  })

  it('효과가 0이 아닌 같은 모양은 그대로 센다', () => {
    const text = [
      '.a { box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2); }',
      '.b { backdrop-filter: blur(4px); }',
      '.c { box-shadow: 0 12px 40px rgb(0 0 0 / 0.3); }',
    ].join('\n')
    expect(rules(audit('a.css', text))).toContain('effect-overuse')
  })

  it('Tailwind 클래스의 효과도 세고, 그라데이션 글자는 따로 warn', () => {
    const text = `const H = () => (\n  <div className="bg-gradient-to-r from-purple-500 to-pink-500 shadow-2xl">\n    <h1 className="bg-gradient-to-r from-purple-400 to-pink-600 bg-clip-text text-transparent">국수</h1>\n    <nav className="backdrop-blur-md" />\n  </div>\n)`
    const found = rules(audit('H.tsx', text))
    expect(found).toContain('effect-overuse')
    expect(found).toContain('gradient-text')
    expect(audit('a.css', '.t { -webkit-background-clip: text; background-clip: text; }').filter((f) => f.rule === 'gradient-text')).toHaveLength(1)
  })

  it('사진으로 채운 글자는 그라데이션 글자가 아니다', () => {
    const clip = '-webkit-background-clip: text; background-clip: text; color: transparent;'
    const found = (background: string) => audit('a.css', `.name { ${background} ${clip} }`).filter((f) => f.rule === 'gradient-text')
    expect(found("background: url('/photos/moss.jpg') center / cover;")).toHaveLength(0)
    expect(found("background-image: url('/photos/moss.jpg');")).toHaveLength(0)
    // 사진 위에 색 그라데이션을 겹쳤으면 그대로 알린다
    expect(found("background: linear-gradient(90deg, #7c3aed, #2563eb), url('/noise.png');")).toHaveLength(1)
  })
})

describe('auditLayout — 규격 (font-size·font-weight·radius 종류, spacing 척도)', () => {
  it('글꼴 파일이 담은 굵기(@font-face)는 화면에 쓴 굵기로 세지 않는다', () => {
    const faces = ["@font-face { font-family: 'P'; font-weight: 45 920; }", "@font-face { font-family: 'Q'; font-weight: 700; }"]
    const weights = [400, 500, 600].map((w, i) => `.w${i} { font-weight: ${w}; }`)
    expect(rules(audit('a.css', [...faces, ...weights].join('\n')))).not.toContain('font-weight-variety')
    // 다른 규칙 안에 든 것도 같다
    expect(rules(audit('b.css', [`@layer base { ${faces[1]} }`, `@supports (color: red) { ${faces[0]} }`, ...weights].join('\n')))).not.toContain('font-weight-variety')
  })

  it('토큰 밖 값이 둘 이상 섞인 글자 크기 9종 이상, 굵기 4종 이상, 토큰 밖 값이 섞인 반경 4종 이상(0·50%·알약 제외)이면 파일마다 한 번 warn — 앱 화면의 굵기는 400·500·600 세 단계다', () => {
    const sizes = [12, 13, 14, 15, 16, 19, 21, 24, 40].map((px, i) => `.s${i} { font-size: ${px}px; }`)
    const weights = [400, 500, 600, 700].map((w, i) => `.w${i} { font-weight: ${w}; }`)
    const radii = ['4px', '8px', '12px', '16px', '50%', '999px', '0'].map((r, i) => `.r${i} { border-radius: ${r}; }`)
    const found = rules(audit('a.css', [...sizes, ...weights, ...radii].join('\n')))
    expect(found.filter((r) => r === 'font-size-variety')).toHaveLength(1)
    expect(found.filter((r) => r === 'font-weight-variety')).toHaveLength(1)
    expect(found.filter((r) => r === 'radius-variety')).toHaveLength(1)

    const fewer = rules(audit('b.css', [...sizes.slice(0, 8), ...weights.slice(0, 3), ...radii.slice(1)].join('\n')))
    expect(fewer).not.toContain('font-size-variety')
    expect(fewer).not.toContain('font-weight-variety')
    expect(fewer).not.toContain('radius-variety')
  })

  it('반경 토큰(6·8·12·16·24)만 쓰면 다섯 종이어도 조용하다 — 승인된 앱 화면 꼴은 6·12·16 + 알약, 상세·폼은 8, 시트는 24', () => {
    const radii = ['6px', '8px', '12px', '16px', '24px', '999px', '50%', '0'].map((r, i) => `.r${i} { border-radius: ${r}; }`)
    expect(rules(audit('a.css', radii.join('\n')))).not.toContain('radius-variety')
    const tokens = ['tag', 'control', 'card', 'surface', 'sheet', 'full'].map((name, i) => `.t${i} { border-radius: var(--radius-${name}); }`)
    expect(rules(audit('b.css', tokens.join('\n')))).not.toContain('radius-variety')
  })

  it('토큰 밖 값이 섞여 4종 이상이면 warn — 메시지는 토큰 밖 값을, 고칠 방법은 가까운 토큰을 든다', () => {
    const css = ['.a { border-radius: 6px; }', '.b { border-radius: 12px; }', '.c { border-radius: 16px; }', '.d { border-radius: 10px; }', '.e { border-radius: 20px; }'].join('\n')
    const finding = audit('a.css', css).find((f) => f.rule === 'radius-variety')
    expect(finding?.message).toContain('5종')
    expect(finding?.message).toContain('토큰 밖 10px·20px')
    expect(finding?.fix).toContain('10px → 8px')
    expect(finding?.fix).toContain('20px → 16px')
    expect(finding?.fix).toContain('6·8·12·16·24')
    expect(finding?.fix).not.toContain('3종')
  })

  it('알약 모양(반경이 높이의 절반 이상)·inherit·같은 파일에서 정의한 변수는 종류로 따로 세지 않는다 — 0.25 시험 실행 홈·매출', () => {
    const css = [
      ':root { --radius-photo: 12px; }',
      '.chip { height: 44px; border-radius: 22px; }',
      '.chip span { height: 36px; border-radius: 18px; }',
      '.step { width: 36px; height: 44px; border-radius: 18px; }',
      '.badge { min-width: 24px; height: 24px; border-radius: 12px; }',
      '.photo { border-radius: var(--radius-photo); }',
      '.thumb { border-radius: 12px; }',
      '.tag { border-radius: 6px; }',
      '.order { border-radius: 16px; }',
      '.goal-fill { border-radius: inherit; }',
      '.metric { border-radius: var(--radius-surface); }',
    ].join('\n')
    expect(rules(audit('a.css', css))).not.toContain('radius-variety')
  })

  it('그래프 막대의 4px 이하 모서리는 상자의 반경이 아니다 — 승인된 가계부 초안의 막대(높이 14·16, 모서리 4)', () => {
    const roles = ['6px', '8px', '12px'].map((r, i) => `.r${i} { border-radius: ${r}; }`)
    const thin = '.ledger-stack { block-size: 14px; border-radius: 4px; }'
    const column = '.chart-bar { inline-size: 28px; block-size: calc(var(--value) * 100%); border-radius: 4px 4px 0 0; }'
    expect(rules(audit('a.css', [...roles, thin, column].join('\n')))).not.toContain('radius-variety')
    // 막대가 아닌 상자의 4px와, 막대라도 4px를 넘는 척도 밖 값은 그대로 센다
    expect(rules(audit('b.css', [...roles, '.card { border-radius: 4px; }'].join('\n')))).toContain('radius-variety')
    expect(rules(audit('c.css', [...roles, '.chart-bar { border-radius: 10px; }'].join('\n')))).toContain('radius-variety')
  })

  it('4px 격자 밖 간격은 파일마다 한 번 요약하고 가까운 척도를 제안한다', () => {
    const text = `.a { padding: 10px 16px; margin: 0 auto; }\n.b { gap: 0.35rem; }\n.c { padding: 1px 2px; margin: -4px; gap: var(--space-2); }`
    const findings = audit('a.css', text).filter((f) => f.rule === 'spacing-off-scale')
    expect(findings).toHaveLength(1)
    expect(findings[0].line).toBe(1)
    expect(findings[0].message).toContain('2곳')
    expect(findings[0].fix).toContain('10px → 8px')
    expect(rules(audit('ok.css', '.a { padding: 12px 16px; gap: 0.5rem; margin: 0 auto; }'))).toEqual([])
  })

  it('파일 단위 요약 지적은 관여한 줄 전체를 lines로 준다', () => {
    const text = `.a { padding: 10px; }\n.b { color: red; }\n.c { gap: 6px; }`
    expect(audit('a.css', text).find((f) => f.rule === 'spacing-off-scale')?.lines).toEqual([1, 3])
    const sizes = [12, 13, 14, 15, 16, 19, 21, 24, 40].map((px, i) => `.s${i} { font-size: ${px}px; }`).join('\n')
    expect(audit('b.css', sizes).find((f) => f.rule === 'font-size-variety')?.lines).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
  })

  it('em으로 적은 글자 크기는 부모에 따라 달라져 토큰 밖 px로 치지 않는다 — 값 옆의 작은 단위 0.6em', () => {
    const tokens = [12, 13, 14, 15, 16, 17, 18, 20].map((px, at) => `.t${at} { font-size: ${px}px; }`)
    expect(rules(audit('a.css', [...tokens, '.won { font-size: 0.6em; }', '.per { font-size: 0.45em; }'].join('\n')))).not.toContain('font-size-variety')
  })

  it('글자 크기 토큰(12·13·14·15·16·17·18·20·24·30·40)만 쓰거나 토큰 밖 값이 하나뿐이면 9종을 넘어도 조용하다', () => {
    const tokens = [12, 13, 14, 15, 16, 17, 18, 20, 24, 30, 40].map((px, i) => `.s${i} { font-size: ${px}px; }`)
    expect(rules(audit('a.css', tokens.join('\n')))).not.toContain('font-size-variety')
    expect(rules(audit('b.css', [...tokens, '.off { font-size: 56px; }'].join('\n')))).not.toContain('font-size-variety')
  })

  it('지표 칸의 값 22px은 토큰 밖으로 세지 않는다 — 네 칸이 한 줄에 서는 자리의 정해 둔 크기다', () => {
    const sizes = [12, 13, 14, 15, 16, 17, 20, 22, 24].map((px, i) => `.s${i} { font-size: ${px}px; }`)
    expect(rules(audit('a.css', [...sizes, '.off { font-size: 32px; }'].join('\n')))).not.toContain('font-size-variety')
    const finding = audit('b.css', [...sizes, '.off { font-size: 32px; }', '.off2 { font-size: 26px; }'].join('\n')).find((f) => f.rule === 'font-size-variety')
    expect(finding?.message).toContain('토큰 밖 32px·26px')
    expect(finding?.fix).toContain('32px → 30px')
  })

  it('56px 이상 큰 제목·숫자는 토큰 밖 값으로 세지 않는다 — 가게·매체 웹의 첫 장면은 56~200px이다', () => {
    const sizes = [12, 13, 14, 15, 16, 18, 20, 24].map((px, i) => `.s${i} { font-size: ${px}px; }`)
    expect(rules(audit('a.css', [...sizes, '.t { font-size: 72px; }', '.n { font-size: 168px; }'].join('\n')))).not.toContain('font-size-variety')
    const mixed = audit('b.css', [...sizes, '.t { font-size: 72px; }', '.x { font-size: 26px; }', '.y { font-size: 34px; }'].join('\n')).find((f) => f.rule === 'font-size-variety')
    expect(mixed?.message).toContain('26px·34px이')
    expect(mixed?.fix).not.toContain('72px')
  })

  it('64px을 넘는 간격은 가까운 4의 배수를 권한다 — 구역 사이 150px을 64px로 줄이라고 하지 않는다', () => {
    const finding = audit('a.css', '.a { margin-top: 150px; }\n.b { padding: 90px 0 10px; }').find((f) => f.rule === 'spacing-off-scale')
    expect(finding?.fix).toContain('150px → 152px')
    expect(finding?.fix).toContain('90px → 92px')
    expect(finding?.fix).toContain('10px → ')
  })

  it('글자 크기를 아무렇게나 쓴 화면은 여전히 잡는다 — 메시지는 토큰 밖 값을, 고칠 방법은 가까운 토큰을 든다', () => {
    // fidelity-pilot 일반 조건 빵집 픽업 화면의 글자 크기 12종
    const sizes = [20, 17, 11, 14, 44, 15, 48, 12, 72, 18, 13, 16].map((px, i) => `.s${i} { font-size: ${px}px; }`).join('\n')
    const finding = audit('a.css', sizes).find((f) => f.rule === 'font-size-variety')
    expect(finding?.message).toContain('12종')
    expect(finding?.message).toContain('토큰 밖 11px·44px·48px이')
    expect(finding?.fix).toContain('11px → 12px')
    expect(finding?.fix).toContain('44px → 40px')
    expect(finding?.fix).toContain('12·13·14·15·16·17·18·20·24·30·40')
    // Tailwind 기본 크기 열 가지 — 36·48이 토큰 밖(60은 첫 장면 제목)
    const tw = `const P = () => (\n  <div>\n${['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'].map((s) => `    <p className="text-${s}">국수</p>`).join('\n')}\n  </div>\n)`
    expect(rules(audit('P.tsx', tw))).toContain('font-size-variety')
  })

  it('대체값 없는 토큰 참조(var(--text-body)·var(--weight-medium))는 그 토큰 값으로 센다 — 16px·500과 같은 종류다', () => {
    // 토큰 밖 값(11·19)이 둘이라 아홉 번째 종류로 세면 바로 걸린다
    const sizes = [11, 13, 14, 15, 16, 17, 19, 20].map((px, i) => `.s${i} { font-size: ${px}px; }`)
    const weights = [400, 500, 600].map((w, i) => `.w${i} { font-weight: ${w}; }`)
    const css = [...sizes, ...weights, '.t { font-size: var(--text-body); font-weight: var(--weight-medium); }'].join('\n')
    const found = rules(audit('a.css', css))
    expect(found).not.toContain('font-size-variety')
    expect(found).not.toContain('font-weight-variety')
  })

  it('같은 블록에서 정의한 내부 변수(var(--_size))는 그 정의를 따라 값으로 센다 — 넓은 화면의 다시 정의는 같은 자리의 값이라 따로 세지 않는다', () => {
    const sizes = [11, 13, 14, 15, 16, 17, 19, 24].map((px, i) => `.s${i} { font-size: ${px}px; }`)
    const css = [
      ...sizes,
      '.kit-title { --_size: var(--kit-title-size, var(--text-title, 24px)); font-size: var(--_size); }',
      '@media (min-width: 768px) { .kit-title { --_size: var(--kit-title-size-wide, var(--text-hero, 40px)); } }',
      '.answer { --_size: var(--kit-answer-size-wide, 56px); }',
    ].join('\n')
    expect(rules(audit('a.css', css))).not.toContain('font-size-variety')
  })

  it('값을 알 수 없는 변수(대체값도 정의도 없는 var(--x))는 종류로 세지 않는다', () => {
    // 토큰 밖 값(11·19)이 둘이라 아홉 번째 종류로 세면 바로 걸린다
    const sizes = [11, 13, 14, 15, 16, 17, 19, 20].map((px, i) => `.s${i} { font-size: ${px}px; }`)
    const weights = [400, 500, 600].map((w, i) => `.w${i} { font-weight: ${w}; }`)
    const css = [...sizes, ...weights, '.u { font-size: var(--project-size); font-weight: var(--project-weight); }'].join('\n')
    const found = rules(audit('a.css', css))
    expect(found).not.toContain('font-size-variety')
    expect(found).not.toContain('font-weight-variety')
  })

  it('SKILL.md가 시킨 대로 토큰 두 파일과 화면 바탕 부품을 한 파일에 이어 붙여도 글자 크기·굵기 종류·굵은 글자 과다 warn이 없다 — 0.26.0 시험 실행', () => {
    const patterns = resolve(process.cwd(), '../skills/suta/patterns')
    const read = (path: string) => readFileSync(join(patterns, path), 'utf8')
    const base = ['layout-principles/assets/layout-tokens.css', 'motion-principles/assets/motion-tokens.css', 'screen-kit/assets/screen-kit.css', 'screen-kit/assets/screen-kit-app.css'].map(read)
    const screens = {
      list: ['screen-kit/assets/screen-kit-list.css', 'bottom-nav/assets/bottom-nav.css'],
      detail: ['screen-kit/assets/screen-kit-detail.css'],
      settings: ['screen-kit/assets/screen-kit-settings.css', 'bottom-nav/assets/bottom-nav.css'],
      dashboard: ['screen-kit/assets/screen-kit-dashboard.css'],
      form: ['screen-kit/assets/screen-kit-form.css'],
    }
    for (const [screen, files] of Object.entries(screens)) {
      const found = audit(`${screen}.css`, [...base, ...files.map(read)].join('\n')).filter((f) => /^(font-(size|weight)-variety|bold-overuse)$/.test(f.rule))
      expect({ screen, found: found.map((f) => f.message) }).toEqual({ screen, found: [] })
    }
  })

  it('굵기 4종은 알리되, 40px 이상 큰 제목에만 쓴 700·800은 세지 않는다 — 랜딩·매체의 히어로 자리다', () => {
    const base = ['.name { font-weight: 500; }', '.body { font-weight: 400; }', '.title { font-size: 20px; font-weight: 600; }']
    const small = audit('a.css', [...base, '.price { font-size: 17px; font-weight: 800; }'].join('\n')).find((f) => f.rule === 'font-weight-variety')
    expect(small?.message).toContain('굵기 4종')
    expect(rules(audit('b.css', [...base, '.hero { font-size: 56px; font-weight: 700; }', '.hero-2 { font-size: var(--text-hero); font-weight: 800; }'].join('\n')))).not.toContain('font-weight-variety')
  })

  it('넓은 화면에서 내부 변수로 40px까지 키운 제목의 700도 큰 제목이다 — 쪽 제목이 --_size만 바꾸고 굵기를 올리는 꼴', () => {
    const head = (wide: number) =>
      [
        '.body { font-weight: 400; }',
        '.name { font-weight: 500; }',
        '.title { --_size: var(--title-size, 24px); font-size: var(--_size); font-weight: 600; }',
        `@container kit (min-width: 768px) { .title { --_size: var(--title-size-wide, ${wide}px); font-weight: 700; } }`,
      ].join('\n')
    expect(rules(audit('a.css', head(40)))).not.toContain('font-weight-variety')
    expect(rules(audit('b.css', head(28)))).toContain('font-weight-variety')
    const tsx = (size: string) => `const H = () => (\n  <div>\n    <h1 className="${size} font-bold">국수</h1>\n    <p className="font-normal">바탕</p>\n    <p className="font-medium">이름</p>\n    <b className="font-semibold">금액</b>\n  </div>\n)`
    expect(rules(audit('H.tsx', tsx('text-5xl')))).not.toContain('font-weight-variety')
    expect(rules(audit('H.tsx', tsx('text-2xl')))).toContain('font-weight-variety')
  })

  it('같은 블록에서 정한 변수가 대체값보다 앞선다 — 랜딩 제목이 내부 변수만 40px로 바꾸고 700을 쓰는 꼴', () => {
    const hero = (wide: number) =>
      [
        '.body { font-weight: 400; }',
        '.name { font-weight: 500; }',
        '.hero { font-size: var(--hero-size, var(--_hero-size, var(--text-display, 30px))); font-weight: 600; }',
        `@container kit (min-width: 768px) { .hero { --_hero-size: var(--text-hero, ${wide}px); font-weight: 700; } }`,
      ].join('\n')
    expect(rules(audit('a.css', hero(40)))).not.toContain('font-weight-variety')
    expect(rules(audit('b.css', hero(36)))).toContain('font-weight-variety')
  })

  it('clamp()로 화면 폭을 따라 커지는 제목은 가장 큰 값으로 본다 — 랜딩 히어로의 흔한 꼴', () => {
    const page = (max: number) => ['.body { font-weight: 400; }', '.name { font-weight: 500; }', '.sub { font-weight: 600; }', `.hero { font-size: clamp(30px, 8vw, ${max}px); font-weight: 800; }`].join('\n')
    expect(rules(audit('a.css', page(60)))).not.toContain('font-weight-variety')
    expect(rules(audit('b.css', page(32)))).toContain('font-weight-variety')
  })

  it('굵기 종류의 고칠 방법은 새 단계를 든다 — 옛 네 단계(500·600·700·800)를 권하면 모델이 굵은 화면으로 되돌아간다', () => {
    const css = [400, 500, 600, 700, 800].map((w, i) => `.w${i} { font-weight: ${w}; }`).join('\n')
    const fix = audit('a.css', css).find((f) => f.rule === 'font-weight-variety')?.fix ?? ''
    expect(fix).toContain('바탕 400')
    expect(fix).toContain('이름·보조 버튼 500')
    expect(fix).toContain('600')
    expect(fix).toContain('40px 이상')
    expect(fix).not.toContain('500·600·700·800')
  })

  it('Tailwind 간격의 반 단계(1.5·2.5)와 임의값도 척도 밖으로 센다', () => {
    const text = `const C = () => <div className="px-2.5 py-0.5 gap-1.5 mt-[13px] p-4">국수</div>`
    expect(audit('C.tsx', text).find((f) => f.rule === 'spacing-off-scale')?.message).toContain('3곳')
  })
})

describe('auditLayout — 굵은 글자 과다 (bold-overuse)', () => {
  /** 글자 규칙 목록 → CSS. [선택자, 크기, 굵기(없으면 적지 않는다)] */
  const cssOf = (rows: Array<[string, number, number?]>) => rows.map(([selector, size, weight]) => `${selector} { font-size: ${size}px;${weight == null ? '' : ` font-weight: ${weight};`} }`).join('\n')
  // 고치기 전 suta 장바구니의 굵기 구조 — 이름·가격·수량·버튼·꼬리표가 모두 600 이상이다
  const heavy: Array<[string, number, number?]> = [
    ['.title', 24, 800],
    ['.group h2', 18, 700],
    ['.name', 16, 600],
    ['.option', 14],
    ['.price', 17, 800],
    ['.stepper output', 15, 700],
    ['.stock', 12, 600],
    ['.sum dt', 14],
    ['.sum dd', 14, 600],
    ['.total', 20, 800],
    ['.order', 17, 700],
  ]
  // 승인된 초안 장바구니의 굵기 구조 — 바탕 400, 이름 500, 제목·금액·주 버튼만 600
  const calm: Array<[string, number, number?]> = [
    ['.title', 24, 600],
    ['.group h2', 18, 600],
    ['.name', 15],
    ['.option', 13],
    ['.price', 15, 600],
    ['.stepper output', 14, 500],
    ['.stock', 12, 500],
    ['.sum dt', 14],
    ['.sum dd', 14],
    ['.total', 20, 600],
    ['.order', 17, 600],
  ]
  const bold = (findings: ReturnType<typeof audit>) => findings.filter((f) => f.rule === 'bold-overuse')

  it('글자 규칙 대부분이 600 이상이고 700·800이 여러 곳이면 파일마다 한 번 warn — 굵은 줄과 바로 고칠 방법을 준다', () => {
    const findings = bold(audit('cart.css', cssOf(heavy)))
    expect(findings).toHaveLength(1)
    expect(findings[0].severity).toBe('warn')
    expect(findings[0].message).toContain('글자 규칙 11개 중 9개')
    expect(findings[0].message).toContain('700 이상 6곳')
    expect(findings[0].lines).toEqual([1, 2, 3, 5, 6, 7, 9, 10, 11])
    for (const part of ['바탕 400', '이름·보조 버튼 500', '제목·금액·주 버튼·고른 것만 600', '40px 이상']) expect(findings[0].fix).toContain(part)
  })

  it('바탕 400·이름 500·제목과 금액만 600인 화면은 조용하다', () => {
    expect(bold(audit('cart.css', cssOf(calm)))).toEqual([])
  })

  it('700이 없어도 거의 모든 글자가 600이면 알린다 — 모두 굵으면 아무것도 앞에 서지 않는다', () => {
    const flat = heavy.map(([selector, size, weight]) => [selector, size, weight == null ? undefined : 600] as [string, number, number?])
    expect(bold(audit('cart.css', cssOf(flat)))).toHaveLength(1)
  })

  it('글자 규칙이 몇 개뿐인 부품 파일은 판단하지 않는다 — 버튼·배지 하나는 굵은 것이 맞다', () => {
    expect(bold(audit('button.css', cssOf(heavy.slice(0, 5))))).toEqual([])
  })

  it('토큰 사슬(var(--weight-bold, 700)·var(--weight-semibold))과 font 단축 속성도 값으로 푼다', () => {
    const token = heavy.map(([selector, , weight]) => `${selector} { font-size: 15px;${weight == null ? '' : ` font-weight: var(--weight-${weight === 600 ? 'semibold' : 'bold'}${weight === 600 ? '' : `, ${weight}`});`} }`).join('\n')
    expect(bold(audit('a.css', token))).toHaveLength(1)
    const short = heavy.map(([selector, size, weight]) => `${selector} { font: ${weight ?? 400} ${size}px/1.4 sans-serif; }`).join('\n')
    expect(bold(audit('b.css', short))).toHaveLength(1)
  })

  it('넓은 화면에서 같은 선택자를 다시 적은 것은 한 번만 센다', () => {
    const wide = `@media (min-width: 900px) {\n${calm.filter(([, , weight]) => weight === 600).map(([selector]) => `  ${selector} { font-size: 24px; font-weight: 600; }\n  ${selector} { font-weight: 700; }`).join('\n')}\n}`
    expect(bold(audit('cart.css', `${cssOf(calm)}\n${wide}`))).toEqual([])
  })

  it('크기 없이 굵기만 400·500으로 되돌린 규칙은 글자 규칙 수에 넣지 않는다 — 이미 센 글자의 한 조각이다', () => {
    const resets = Array.from({ length: 6 }, (_, i) => `.sub-${i} span { font-weight: 400; }`).join('\n')
    expect(bold(audit('cart.css', `${cssOf(heavy)}\n${resets}`))[0]?.message).toContain('글자 규칙 11개 중 9개')
  })

  it('40px 이상 큰 제목의 700·800은 무거운 글자로 세지 않는다 — 랜딩·매체의 히어로', () => {
    const landing: Array<[string, number, number?]> = [['.hero', 56, 800], ['.band', 40, 700], ['.end', 40, 700], ['.feature', 24, 600], ['.cta', 17, 600], ['.lead', 18], ['.text', 16], ['.nav', 15, 500], ['.foot', 13]]
    expect(bold(audit('landing.css', cssOf(landing)))).toEqual([])
  })

  it('아이콘 글꼴의 굵기는 글자가 아니라 세지 않는다', () => {
    const icons = Array.from({ length: 8 }, (_, i) => [`.icon-${i}`, 20, 700] as [string, number, number?])
    expect(bold(audit('cart.css', cssOf([...calm, ...icons])))).toEqual([])
  })

  it('Tailwind는 글자 크기·굵기 클래스가 있는 요소 하나를 글자 규칙 하나로 센다', () => {
    const rows = [['xl', 'extrabold'], ['lg', 'bold'], ['base', 'semibold'], ['sm', ''], ['base', 'bold'], ['sm', 'bold'], ['xs', 'semibold'], ['sm', ''], ['sm', 'semibold'], ['xl', 'bold']]
    const tsx = (weightOf: (weight: string) => string) => `const C = () => (\n  <div>\n${rows.map(([size, weight]) => `    <p className="text-${size}${weightOf(weight)}">국수</p>`).join('\n')}\n  </div>\n)`
    expect(bold(audit('C.tsx', tsx((weight) => (weight ? ` font-${weight}` : ''))))).toHaveLength(1)
    expect(bold(audit('C.tsx', tsx((weight) => (weight === 'extrabold' ? ' font-semibold' : weight === 'bold' ? ' font-medium' : ''))))).toEqual([])
  })

  it('React Native StyleSheet도 스타일 이름 하나를 규칙 하나로 센다', () => {
    const rn = `const styles = StyleSheet.create({\n${heavy.map(([, size, weight], i) => `  s${i}: { fontSize: ${size},${weight == null ? '' : ` fontWeight: '${weight}',`} color: '#181818' },`).join('\n')}\n})`
    expect(bold(audit('cart.ts', rn))).toHaveLength(1)
  })

  it('보존한 산출물 — 고치기 전 suta 화면 다섯(장바구니·예약·홈·대시보드·가계부)을 잡고, 굵은 글자가 15%뿐인 업무 표는 조용하다', () => {
    const screens = ['product-hero', 'interaction-v0350'].flatMap((name) => {
      const bundle = JSON.parse(gunzipSync(readFileSync(resolve(process.cwd(), `../evals/benchmark/artifacts/${name}.json.gz`))).toString('utf8')) as Bundle
      return restorePlan(bundle).filter(({ path }) => /suta\/.*index\.html$/.test(path))
    })
    const caught = screens.filter(({ content }) => bold(audit('index.html', content)).length > 0).map(({ path }) => path.match(/suta\/([a-z-]+?)-\d/)?.[1])
    expect(caught.sort()).toEqual(['budget-month', 'cart-edit', 'dashboard', 'my-bookings', 'noodle-home-full'])
    expect(screens).toHaveLength(6)
  })

  it('예외 주석을 단 줄은 규칙 수에서 빠지고, 파일 예외도 듣는다', () => {
    const lines = cssOf(heavy).split('\n')
    const noted = lines.map((line) => (/800|700/.test(line) ? `${line} /* layout-audit-ignore: bold-overuse — 매체 제목 */` : line)).join('\n')
    expect(bold(audit('a.css', noted))).toEqual([])
    expect(bold(audit('b.css', `/* layout-audit-ignore-file: bold-overuse — 고치기 전 예시 */\n${cssOf(heavy)}`))).toEqual([])
  })
})

describe('auditLayout — 정렬과 사진 (centered-text-block·image-distort)', () => {
  it('가운데 정렬 안의 긴 문단을 잡고, 짧은 한 줄은 그대로 둔다', () => {
    const long = '멸치와 다시마로 여섯 시간 우린 국물에 손으로 뽑은 중면을 말았습니다. 고명은 그날 들어온 애호박과 달걀지단만 올립니다.'
    const text = `const I = () => (\n  <div className="text-center">\n    <h1>국수집</h1>\n    <p>${long}</p>\n    <p>오늘 휴무</p>\n  </div>\n)`
    expect(audit('I.tsx', text).filter((f) => f.rule === 'centered-text-block').map((f) => f.line)).toEqual([4])
    const dynamic = `const E = ({ message }: { message: string }) => (\n  <div className="text-center">\n    <p>{message}</p>\n  </div>\n)`
    expect(rules(audit('E.tsx', dynamic))).not.toContain('centered-text-block')
    expect(audit('a.css', '.intro-desc { text-align: center; }\n.empty-title { text-align: center; }').filter((f) => f.rule === 'centered-text-block').map((f) => f.line)).toEqual([1])
  })

  it('object-fit: fill과 object-fill은 사진을 늘인다', () => {
    expect(rules(audit('a.css', 'img.thumb { width: 100%; height: 120px; object-fit: fill; }'))).toEqual(['image-distort'])
    expect(rules(audit('P.tsx', 'const P = () => <img className="object-fill h-32 w-full" src="a.jpg" alt="" />'))).toEqual(['image-distort'])
  })
})

describe('auditLayout — 예외 주석과 파일 종류', () => {
  it('layout-audit-ignore는 그 줄과 다음 줄을, layout-audit-ignore-file은 파일 전체의 그 규칙을 건너뛴다', () => {
    const text = `/* layout-audit-ignore: tiny-text — 차트 축 눈금 */\n.axis { font-size: 10px; }\n.note { font-size: 10px; }`
    expect(audit('a.css', text).map((f) => f.line)).toEqual([3])
    const fileWide = `/* layout-audit-ignore-file: effect-overuse — 유리 효과가 이 패턴의 목적 */\n.base { color: red; }\n.a { backdrop-filter: blur(8px); }\n.b { backdrop-filter: blur(8px); }\n.c { backdrop-filter: blur(8px); }`
    expect(rules(audit('glass.css', fileWide))).toEqual([])
  })

  it('Vue·Svelte·HTML은 style 블록을 CSS로, 나머지를 마크업으로 검사하고 줄 번호를 지킨다', () => {
    const vue = `<template>\n  <div class="rounded-xl border">\n    <div class="rounded-lg bg-gray-50">안</div>\n  </div>\n</template>\n<style scoped>\n.t { font-size: 9px; }\n</style>`
    expect(audit('A.vue', vue).map((f) => `${f.rule}:${f.line}`)).toEqual(['nested-card:3', 'tiny-text:7'])
    const html = `<!doctype html>\n<p style="font-size: 10px">작은 글자</p>`
    expect(audit('a.html', html).map((f) => `${f.rule}:${f.line}`)).toEqual(['tiny-text:2'])
  })

  it('TSX 안의 여러 줄 템플릿 문자열(예시 코드·HTML 문자열)은 마크업으로 읽지 않고, 한 줄 className 템플릿은 읽는다', () => {
    const text = [
      'const SAMPLE = `<div className="rounded-xl border">',
      '  <span className="text-[9px]">작은 글자</span>',
      '</div>`',
      'export const A = ({ on }: { on: boolean }) => <p className={`text-[10px] ${on ? "font-bold" : ""}`}>{SAMPLE}</p>',
    ].join('\n')
    expect(audit('A.tsx', text).map((f) => `${f.rule}:${f.line}`)).toEqual(['tiny-text:4'])
  })

  it('ts·js 파일과 주석 속 값은 검사하지 않는다', () => {
    expect(audit('util.ts', 'const css = ".a { font-size: 8px }"')).toEqual([])
    expect(audit('a.css', '/* font-size: 8px; object-fit: fill; */\n.a { color: red; }')).toEqual([])
  })

  it('요약과 file:line 형식 출력은 motion-audit와 같다', () => {
    const findings = audit('a.css', '.a { font-size: 10px; object-fit: fill; }')
    expect(summarize(findings)).toEqual({ errors: 1, warnings: 1 })
    expect(formatFindings(findings)).toContain('a.css:1 [error] tiny-text')
  })
})

describe('auditLayout — 옅은 색 면 (tinted-surface)', () => {
  it('연노랑·살구·연파랑 같은 옅은 유채색 바탕을 파일마다 한 번 요약해 잡는다', () => {
    const css = [
      ':root {',
      '  --pointer-bg: #fcf1dc;',
      '  --surface: #ffffff;',
      '  --canvas: #f2f3f5;',
      '}',
      '.badge { background: #fff4dc; color: #9a6100; }',
      '.notice { background-color: rgb(235, 240, 252); }',
      '.danger { background: rgba(204, 61, 42, 0.08); }',
      '.button { background: #1b1e24; color: #fff; }',
    ].join('\n')
    const findings = audit('a.css', css).filter((f) => f.rule === 'tinted-surface')
    expect(findings).toHaveLength(1)
    expect(findings[0].severity).toBe('warn')
    expect(findings[0].lines).toEqual([2, 6, 7, 8])
    expect(findings[0].fix).toContain('--color-canvas')
  })

  it('Tailwind의 옅은 색 바탕(bg-amber-50 등)도 잡고, 회색 계열과 진한 색은 조용하다', () => {
    const text = [
      'export const Row = () => (',
      '  <div className="bg-gray-50">',
      '    <span className="rounded-full bg-amber-100 text-amber-700">주의</span>',
      '    <span className="bg-emerald-50">완료</span>',
      '    <button className="bg-zinc-900 text-white">담기</button>',
      '  </div>',
      ')',
    ].join('\n')
    expect(audit('Row.tsx', text).find((f) => f.rule === 'tinted-surface')?.lines).toEqual([3, 4])
  })

  it('강조색의 선택 바탕 변수(palette.mjs의 --color-accent-soft)와 채도 높은 채운 색(카카오 노랑 버튼)은 옅은 색 면이 아니다', () => {
    const css = [
      ':root {',
      '  --color-accent: #c65012;',
      '  --color-accent-soft: #fbece6;',
      '  --primary-soft: #e6f3ee;',
      '}',
      '.btn-kakao { background: #fee500; color: #191919; }',
      '.chip.is-on { background: var(--color-accent-soft); }',
      '.notice { background: #fef08a; }',
    ].join('\n')
    expect(audit('a.css', css).find((f) => f.rule === 'tinted-surface')?.lines).toEqual([8])
  })

  it('suta 토큰 파일(무채색 + 강조색 거의 검정 + 오류 빨강 + 등락 색 짝 + 분류 색 일곱)은 조용하다', () => {
    const tokens = readFileSync(resolve(process.cwd(), '../skills/suta/patterns/layout-principles/assets/layout-tokens.css'), 'utf8')
    expect(audit('layout-tokens.css', tokens).filter((f) => f.rule === 'tinted-surface' || f.rule === 'hue-count')).toEqual([])
  })

  it('비배경 CSS 변수(--color-line·--color-text·--color-icon-muted·--color-on-surface·--color-card-border)는 면으로 보지 않고, 배경/면 변수만 잡는다', () => {
    const css = [
      ':root {',
      '  --color-line: #e6e0d6;',
      '  --color-text: #f5efe6;',
      '  --color-icon-muted: #f2e8d9;',
      '  --color-on-surface: #f5efe6;',
      '  --color-card-border: #e6e0d6;',
      '  --card-bg: #fcf1dc;',
      '  --panel-fill: #fff4dc;',
      '  --sheet-surface: #ebf0fc;',
      '}',
    ].join('\n')
    expect(audit('a.css', css).find((f) => f.rule === 'tinted-surface')?.lines).toEqual([7, 8, 9])
  })

  it('시맨틱 연한 안내 면 변수(-soft·-tint·-subtle)와 그 폴백 참조는 tinted-surface 예외로 허용한다', () => {
    const css = [
      ':root {',
      '  --color-accent-tint: #fbece6;',
      '  --color-info-soft: #eaf4fc;',
      '  --color-success-soft: #e6f3ee;',
      '  --color-warning-subtle: #fff4dc;',
      '  --color-danger-soft: #fdecea;',
      '  --color-warning-soft-bg: #fef2de;',
      '}',
      '.callout { background: var(--color-info-soft, #eaf4fc); }',
      '.raw-badge { background: #fff4dc; }',
    ].join('\n')
    expect(audit('a.css', css).find((f) => f.rule === 'tinted-surface')?.lines).toEqual([10])
  })
})

describe('auditLayout — 유채색 계열 수 (hue-count)', () => {
  it('한 파일에 유채색 계열이 셋 이상이면 계열과 줄을 모아 한 번 알린다', () => {
    const css = [
      ':root {',
      '  --brand: #f2b544;',
      '  --danger: #cc3d2a;',
      '  --ok: #23854a;',
      '  --info: #3a62cf;',
      '  --text: #1b1c20;',
      '}',
    ].join('\n')
    const findings = audit('a.css', css).filter((f) => f.rule === 'hue-count')
    expect(findings).toHaveLength(1)
    expect(findings[0].message).toContain('4')
    expect(findings[0].lines).toEqual([2, 3, 4, 5])
  })

  it('강조색 하나 + 오류 빨강, 다크 모드의 같은 계열 값은 둘로 센다', () => {
    const css = [':root { --accent: #8a4b1f; --danger: #c8341f; --text: #1b1e24; }', '@media (prefers-color-scheme: dark) { :root { --accent: #d9a27a; --danger: #f2796b; } }'].join('\n')
    expect(audit('a.css', css).filter((f) => f.rule === 'hue-count')).toEqual([])
  })

  it('예외 주석을 단 줄(로고 그림의 브랜드색 등)은 계열 수에서도 빠진다', () => {
    const css = [
      ':root {',
      '  --danger: #cc3d2a;',
      '  --logo-mark: #f2b544; /* layout-audit-ignore: hue-count — 로고 그림의 브랜드색 */',
      '  --logo-wave: #fff4dc; /* layout-audit-ignore: hue-count — 로고 그림의 브랜드색 */',
      '  --link: #3a62cf;',
      '}',
    ].join('\n')
    expect(audit('a.css', css).filter((f) => f.rule === 'hue-count' || f.rule === 'tinted-surface')).toEqual([])
  })

  it('등락 색 짝(이름에 rise·fall·up·down)은 시세의 의미 색이라 강조색 + 오류 빨강과 따로 센다', () => {
    const css = [
      ':root {',
      '  --color-accent: #1f6b4f;',
      '  --color-danger: #c8341f;',
      '  --color-rise: #d0262d;',
      '  --color-fall: #1b64da;',
      '  --price-up: #d0262d;',
      '  --price-down: #1b64da;',
      '}',
      '.change.up { color: var(--color-rise); }',
    ].join('\n')
    expect(audit('a.css', css).filter((f) => f.rule === 'hue-count')).toEqual([])
  })

  const CHART_TOKENS = ['  --chart-1: #257de0;', '  --chart-2: #f47230;', '  --chart-3: #00b894;', '  --chart-4: #f2a600;', '  --chart-other: #8d949b;']

  it('분류 색(이름에 chart·category·series)은 몫을 보이는 그림의 색이라 강조색 + 오류 빨강과 따로 센다', () => {
    const css = [
      ':root {',
      '  --color-accent: #0270ef;',
      '  --color-danger: #cf2626;',
      ...CHART_TOKENS,
      '  --category-food: #f47230;',
      '  --series-2: #6a4ce2;',
      '}',
      '.bar i:nth-child(1) { background: var(--chart-1, #257de0); }',
      '.bar i:nth-child(2) { background-color: var(--chart-2, #f47230); }',
      '.legend-dot { background: var(--chart-3, #00b894); }',
      '.donut circle { stroke: var(--chart-4, #f2a600); }',
      '.row { --_color: var(--chart-5, #ee7fac); }',
    ].join('\n')
    expect(audit('a.css', css).filter((f) => f.rule === 'hue-count')).toEqual([])
    const tsx = `const B = () => (\n  <div>\n    <i style={{ background: 'var(--chart-2, #f47230)' }} />\n    <i style={{ background: 'var(--chart-3, #00b894)' }} />\n    <i style={{ background: 'var(--chart-6, #008a17)' }} />\n  </div>\n)`
    expect(audit('B.tsx', tsx).filter((f) => f.rule === 'hue-count')).toEqual([])
  })

  it('분류 색을 글자나 버튼에 쓰면 체계 색으로 센다 — 그림 밖으로 나오면 화면의 색이 그만큼 는다', () => {
    const css = [
      ':root {',
      '  --color-accent: #0270ef;',
      '  --color-danger: #cf2626;',
      ...CHART_TOKENS,
      '}',
      '.amount { color: var(--chart-2); }',
      '.btn-save { background: var(--chart-3, #00b894); }',
      '.row-icon { color: var(--chart-4); }',
    ].join('\n')
    const finding = audit('a.css', css).find((f) => f.rule === 'hue-count')
    expect(finding?.lines).toEqual([2, 3, 10, 11])
    expect(finding?.fix).toContain('--chart-1')
    // 정의가 다른 파일(layout-tokens.css)에 있어도 토큰 이름으로 안다
    const apart = [':root { --color-accent: #0270ef; --color-danger: #cf2626; }', '.amount { color: var(--chart-2); }'].join('\n')
    expect(audit('b.css', apart).filter((f) => f.rule === 'hue-count')).toHaveLength(1)
  })

  it('보상 색(이름에 reward·gold·silver·bronze·medal·coin)은 메달·코인 그림의 색이라 강조색 + 오류 빨강과 따로 센다', () => {
    const css = [
      ':root {',
      '  --color-accent: #1f6b4f;',
      '  --color-danger: #c8341f;',
      '  --color-reward: #ffc233;',
      '  --color-reward-silver: #a9b4c5;',
      '  --color-reward-bronze: #e07f42;',
      '  --medal-gold: #ffc233;',
      '  --coin: #ffc233;',
      '}',
      '.badge.earned .medal { fill: var(--color-reward); }',
    ].join('\n')
    expect(audit('a.css', css).filter((f) => f.rule === 'hue-count')).toEqual([])
  })

  it('등락·보상·시맨틱 상태 변수를 대체값과 함께 읽는 자리도 정의한 자리와 같이 따로 센다 — 부품을 한 파일에 합치면 별점·늘고 줄음의 색이 계열 수를 켰다', () => {
    const css = [
      '.error { color: var(--color-danger, #cf2626); }',
      '.link { color: var(--color-accent, #0270ef); }',
      '.star { color: var(--kit-star, var(--color-reward, #ffc233)); }',
      '.trend { color: var(--kit-trend-up, var(--color-success, #0a7d4b)); }',
      '.rise { color: var(--color-rise, #e8590c); }',
    ].join('\n')
    expect(audit('a.css', css).filter((f) => f.rule === 'hue-count')).toEqual([])
    // 직접 쓴 값과 다른 이름의 변수는 그대로 센다
    const literal = css.replace('var(--kit-trend-up, var(--color-success, #0a7d4b))', 'var(--mint, #0a7d4b)')
    expect(audit('b.css', literal).find((f) => f.rule === 'hue-count')?.message).toContain('3종')
  })

  it('보상 잉크 변수(--color-reward-ink 등)도 보상 색으로 따로 센다 — 원판 위 아이콘·숫자의 색이다', () => {
    const css = [
      ':root {',
      '  --color-accent: #1f6b4f;',
      '  --color-danger: #c8341f;',
      '  --color-reward: #ffc233;',
      '  --color-reward-bronze: #e07f42;',
      '  --color-reward-ink: #6b4100;',
      '  --color-reward-silver-ink: #2f3948;',
      '  --color-reward-bronze-ink: #4d1f00;',
      '  --medal-gold-ink: #6b4100;',
      '}',
      '.medal { background: var(--color-reward); color: var(--color-reward-ink); }',
    ].join('\n')
    expect(audit('a.css', css).filter((f) => f.rule === 'hue-count')).toEqual([])
  })

  it('연속 학습 불꽃(이름에 flame·streak)도 보상 그림이라 따로 센다 — 동 채움 + 같은 계열 잉크', () => {
    const css = [
      ':root {',
      '  --color-accent: #1f6b4f;',
      '  --color-danger: #c8341f;',
      '  --streak-flame: #e07f42;',
      '  --streak-flame-ink: #4d1f00;',
      '}',
      '.streak svg { --_kit-flame: var(--brand-flame, #e07f42); fill: var(--_kit-flame); stroke: var(--streak-flame-ink); }',
    ].join('\n')
    expect(audit('a.css', css).filter((f) => f.rule === 'hue-count')).toEqual([])
  })

  it('보상 변수 밖에 직접 쓴 금색은 그대로 계열로 센다', () => {
    const css = [':root {', '  --color-accent: #1f6b4f;', '  --color-danger: #c8341f;', '  --color-reward: #ffc233;', '}', '.badge { color: #ffc233; }'].join('\n')
    const findings = audit('a.css', css).filter((f) => f.rule === 'hue-count')
    expect(findings).toHaveLength(1)
    expect(findings[0].lines).toEqual([2, 3, 6])
  })

  it('등락 이름이 아닌 변수의 파랑은 그대로 계열로 센다', () => {
    const css = [':root {', '  --color-accent: #1f6b4f;', '  --color-danger: #c8341f;', '  --color-rise: #d0262d;', '  --link: #1b64da;', '}'].join('\n')
    const findings = audit('a.css', css).filter((f) => f.rule === 'hue-count')
    expect(findings).toHaveLength(1)
    expect(findings[0].lines).toEqual([2, 3, 5])
  })

  it('Tailwind 색 이름도 계열로 센다', () => {
    const text = '<div className="text-green-600"><span className="text-amber-600">a</span><span className="border-sky-500">b</span></div>'
    expect(audit('A.tsx', text).find((f) => f.rule === 'hue-count')?.message).toContain('3')
  })

  it('표준 시맨틱 상태 변수(--color-info·success·warning·danger 및 -soft·on-*)는 강조색과 함께 써도 hue-count가 조용하고, 일반 클래스의 무지개 리터럴은 계속 잡는다', () => {
    const tokens = [
      ':root {',
      '  --color-accent: #1b5fd4;',
      '  --color-info: #0078c8;',
      '  --color-info-soft: #eaf4fc;',
      '  --color-on-info: #091622;',
      '  --color-success: #008451;',
      '  --color-success-soft: #e6f3ee;',
      '  --color-on-success: #0d1a14;',
      '  --color-warning: #b26a00;',
      '  --color-warning-soft: #fff4dc;',
      '  --color-on-warning: #2b1a00;',
      '  --color-danger: #c8341f;',
      '  --color-danger-soft: #fdecea;',
      '  --color-on-danger: #ffffff;',
      '}',
    ].join('\n')
    expect(audit('tokens.css', tokens).filter((f) => f.rule === 'hue-count')).toEqual([])

    const rainbow = ['.a { color: #2563eb; }', '.b { color: #16a34a; }', '.c { color: #d97706; }'].join('\n')
    expect(audit('rainbow.css', rainbow).find((f) => f.rule === 'hue-count')?.lines).toEqual([1, 2, 3])
  })

  it('따뜻한 회색(stone·linen, 색상각 40~95·채도 0.032 미만)은 hue-count에서 중립으로 보되, 옅은 면 판정(tinted-surface)은 유지한다', () => {
    const css = [
      ':root {',
      '  --color-accent: #1b5fd4;',
      '  --color-danger: #c8341f;',
      '  --color-canvas: #f0e4d2;',
      '  --color-line: #e6e0d6;',
      '}',
    ].join('\n')
    const findings = audit('warm-gray.css', css)
    expect(findings.filter((f) => f.rule === 'hue-count')).toEqual([])
    expect(findings.find((f) => f.rule === 'tinted-surface')?.lines).toEqual([4])
  })
})

describe('auditLayout — 이모지 아이콘 (emoji-icon)', () => {
  it('아이콘·사진 자리의 이모지를 파일마다 한 번 요약해 잡는다', () => {
    const text = [
      'const TABS = [',
      "  { to: '/', label: '홈', icon: '🏠' },",
      "  { to: '/cart', label: '장바구니', icon: '🛒' },",
      ']',
      'export const Empty = () => <p>찜한 상품이 없어요 ❤️</p>',
    ].join('\n')
    const findings = audit('Tabs.tsx', text).filter((f) => f.rule === 'emoji-icon')
    expect(findings).toHaveLength(1)
    expect(findings[0].severity).toBe('warn')
    expect(findings[0].lines).toEqual([2, 3, 5])
    expect(findings[0].fix).toContain('icons.ts')
  })

  it('글자 기호(★ ✓ × → © ™)와 주석 속 이모지는 조용하다', () => {
    const text = [
      '// 🍜 데모용 주석',
      'export const Rate = () => <span>★ 4.8 · ✓ 확인 · × 닫기 → 다음 © 2026 suta™</span>',
    ].join('\n')
    expect(audit('Rate.tsx', text).filter((f) => f.rule === 'emoji-icon')).toEqual([])
  })

  it('HTML 마크업의 이모지도 센다', () => {
    expect(audit('index.html', '<button aria-label="검색">🔍</button>').find((f) => f.rule === 'emoji-icon')?.lines).toEqual([1])
  })
})

describe('auditLayout — 모바일 웹뷰 (viewport-height·input-zoom·zoom-disabled)', () => {
  it('100vh 높이는 바뀌는 높이 단위(dvh·svh)가 같은 블록에 없으면 알린다', () => {
    const css = [
      '.page { min-height: 100vh; }',
      '.sheet { max-height: 100vh; max-height: 100dvh; }',
      '.hero { height: 50vh; }',
    ].join('\n')
    const findings = audit('a.css', css).filter((f) => f.rule === 'viewport-height')
    expect(findings.map((f) => f.line)).toEqual([1])
    expect(findings[0].fix).toContain('100dvh')
  })

  it('Tailwind h-screen·min-h-screen도 dvh·svh 짝이 없으면 알린다', () => {
    const text = ['export const A = () => (', '  <main className="min-h-screen">', '    <div className="h-screen h-dvh" />', '  </main>', ')'].join('\n')
    expect(audit('A.tsx', text).filter((f) => f.rule === 'viewport-height').map((f) => f.line)).toEqual([2])
  })

  it('16px 미만 입력칸 글자를 잡는다 — iOS가 초점을 받을 때 화면을 확대한다', () => {
    const css = [
      'input, textarea { font-size: 14px; }',
      '.search-input { font-size: 0.875rem; }',
      'input[type="checkbox"] { font-size: 12px; }',
      '.field-label { font-size: 14px; }',
      'select { font-size: 16px; }',
      '@media (pointer: fine) { .code-input { font-size: 0.8rem; } }',
    ].join('\n')
    const findings = audit('a.css', css).filter((f) => f.rule === 'input-zoom')
    expect(findings.map((f) => f.line)).toEqual([1, 2])
    expect(findings[0].severity).toBe('warn')
  })

  it('JSX 입력칸의 작은 글자 클래스(text-sm·text-[13px])도 잡는다', () => {
    const text = ['export const S = () => (', '  <form>', '    <input className="h-10 text-sm" />', '    <textarea className="text-base" />', '    <button className="text-sm">검색</button>', '  </form>', ')'].join('\n')
    expect(audit('S.tsx', text).filter((f) => f.rule === 'input-zoom').map((f) => f.line)).toEqual([3])
  })

  it('확대를 막는 viewport 설정(user-scalable=no·maximum-scale=1)을 잡는다', () => {
    const html = [
      '<head>',
      '  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />',
      '</head>',
    ].join('\n')
    const findings = audit('index.html', html).filter((f) => f.rule === 'zoom-disabled')
    expect(findings.map((f) => f.line)).toEqual([2])
    expect(audit('ok.html', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />').filter((f) => f.rule === 'zoom-disabled')).toEqual([])
  })
})

describe('auditLayout — 저장소의 패턴 코드', () => {
  it('설치되는 패턴 assets 전체에서 error가 없다', () => {
    // vitest는 demo/에서 돈다 — 정본 패턴 폴더를 그대로 훑는다
    const root = resolve(process.cwd(), '../skills/suta/patterns')
    const collect = (dir: string): { file: string; text: string }[] =>
      readdirSync(dir).flatMap((name) => {
        const path = join(dir, name)
        if (statSync(path).isDirectory()) return collect(path)
        return ['.css', '.tsx', '.html'].includes(extname(path)) ? [{ file: path, text: readFileSync(path, 'utf8') }] : []
      })
    const sources = collect(root)
    expect(sources.length).toBeGreaterThan(50)
    expect(auditLayout(sources).filter((f) => f.severity === 'error')).toEqual([])
    // 기다림 없이 계산만 1초 가까이 한다 — 기본 제한 5초는 바쁜 기계에서 결과가 맞아도 넘긴다
  }, 60_000)
})

describe('auditLayout — React Native StyleSheet', () => {
  const rn = (body: string) => `import { StyleSheet } from 'react-native'\n\nexport const styles = StyleSheet.create({\n${body}\n})\n`

  it('StyleSheet.create의 fontSize 숫자를 글자 크기로 읽는다 — 줄 번호는 원본 그대로', () => {
    const text = rn(['  title: { fontSize: 24, fontWeight: \'700\' },', '  meta: {', '    fontSize: 10,', '  },'].join('\n'))
    const findings = audit('screen.tsx', text)
    const tiny = findings.filter((f) => f.rule === 'tiny-text')
    expect(tiny.map((f) => [f.line, f.severity])).toEqual([[6, 'error']])
  })

  it('간격·반경·색을 기존 규칙으로 센다 — 토큰 참조(space.lg·colors.accent)는 값을 모르니 세지 않는다', () => {
    const text = rn(
      [
        '  a: { padding: 6, marginHorizontal: 10, gap: space.lg, borderRadius: 4 },',
        '  b: { paddingVertical: 2, borderRadius: 6, color: colors.accent },',
        '  c: { borderRadius: 10, backgroundColor: \'#2563eb\', borderColor: \'#16a34a\' },',
        '  d: { borderRadius: 14, color: \'#dc2626\', borderTopLeftRadius: radius.full },',
      ].join('\n'),
    )
    const findings = audit('screen.tsx', text)
    const off = findings.find((f) => f.rule === 'spacing-off-scale')
    expect(off?.lines).toEqual([4])
    expect(findings.find((f) => f.rule === 'radius-variety')?.message).toContain('4종')
    expect(findings.find((f) => f.rule === 'hue-count')?.message).toContain('3종')
  })

  it('스프레드·조건식·배열(transform)·주석 속 값은 건너뛰고, StyleSheet 밖 객체는 읽지 않는다', () => {
    const text = [
      "import { StyleSheet } from 'react-native'",
      'const tokens = { fontSize: 9 }',
      'const styles = StyleSheet.create({',
      '  // fontSize: 8 — 주석',
      '  card: { ...type.body, transform: [{ rotate: \'-3deg\' }, { scale: 1.1 }], opacity: pressed ? 0.6 : 1 },',
      "  label: { fontSize: 14, lineHeight: 20, fontFamily: 'GmarketSans-Bold' },",
      '})',
    ].join('\n')
    expect(audit('screen.tsx', text)).toEqual([])
  })

  it('.ts 파일의 StyleSheet.create도 읽고, 예외 주석은 그 줄에 적용된다', () => {
    // 예외 주석은 그 줄과 다음 줄을 덮는다 — 지적받을 줄을 앞에 둔다
    const text = rn(['  dot: { margin: 3 },', '  pill: { fontSize: 11 }, // layout-audit-ignore: tiny-text — 달력 칸 숫자는 OS 확대로 키운다'].join('\n'))
    const findings = audit('styles.ts', text)
    expect(rules(findings)).toEqual(['spacing-off-scale'])
  })
})

describe('auditLayout — 색 조합 (muddy-accent·neutral-temperature)', () => {
  it('어둡고 탁한 강조색 변수(밝기 0.55 미만·채도 0.12 미만)를 잡는다 — 거의 검정처럼 읽힌다', () => {
    const css = [':root {', '  --color-accent: #0e7a56;', '  --color-accent-soft: #e7f2ee;', '  --primary: #6a3e26;', '  --color-text: #0e7a56;', '}'].join('\n')
    const findings = audit('tokens.css', css).filter((f) => f.rule === 'muddy-accent')
    expect(findings.map((f) => [f.line, f.severity])).toEqual([
      [2, 'warn'],
      [4, 'warn'],
    ])
    expect(findings[0].message).toContain('#0e7a56')
    expect(findings[0].fix).toContain('palette.mjs')
  })

  it('맑은 강조색·무채색 강조색·극저명도 다크 잉크(L < 0.28)는 조용하고, 탁한 중간톤 갈색·올리브·청록은 계속 잡는다', () => {
    const ok = ':root { --color-accent: #3182f6; --brand: #fe6e0c; --accent: #1c1c1c; --color-primary: #c62828; --primary: #0f172a; --main: #1e293b; }'
    expect(audit('ok.css', ok).filter((f) => f.rule === 'muddy-accent')).toEqual([])

    const muddy = [':root {', '  --color-accent: #6a3e26;', '  --primary: #4a5228;', '  --brand: #1a5452;', '}'].join('\n')
    expect(audit('muddy.css', muddy).filter((f) => f.rule === 'muddy-accent').map((f) => f.line)).toEqual([2, 3, 4])
  })

  it('따뜻한 강조색 옆의 푸른 회색(slate) 글자·면 변수를 한 번 알린다', () => {
    const css = [':root {', '  --color-accent: #fe6e0c;', '  --color-text: #1b1e24;', '  --color-text-secondary: #4b5260;', '  --color-canvas: #f1f5f9;', '  --color-surface: #ffffff;', '}'].join('\n')
    const findings = audit('tokens.css', css).filter((f) => f.rule === 'neutral-temperature')
    expect(findings).toHaveLength(1)
    expect(findings[0].lines).toEqual([3, 4, 5])
    expect(findings[0].message).toContain('#fe6e0c')
  })

  it('순수 회색이거나 강조색과 같은 쪽으로 기운 회색은 조용하다', () => {
    const pure = ':root { --color-accent: #fe6e0c; --color-text: #1c1c1c; --color-canvas: #f3f3f3; --color-line: #e6e6e6; }'
    const blue = ':root { --color-accent: #3182f6; --color-text: #191f28; --color-canvas: #f2f4f6; }'
    expect(audit('a.css', pure).filter((f) => f.rule === 'neutral-temperature')).toEqual([])
    expect(audit('b.css', blue).filter((f) => f.rule === 'neutral-temperature')).toEqual([])
  })

  it('초록·파랑 강조색 옆의 베이지 바탕을 잡는다 — 무채색은 순수 회색이거나 강조색 쪽으로만 기운다', () => {
    // 없앤 톤 프리셋(베이지 #f5f2ed + 초록 #008451) — 실제 앱 화면 46장에 베이지 바탕은 한 장도 없었다
    const css = [':root {', '  --color-accent: #008451;', '  --color-canvas: #f5f2ed;', '  --color-surface: #ffffff;', '  --color-surface-subtle: #f0ece5;', '  --color-text: #1b1b19;', '}'].join('\n')
    const findings = audit('tokens.css', css).filter((f) => f.rule === 'neutral-temperature')
    expect(findings).toHaveLength(1)
    expect(findings[0].lines).toEqual([3, 5])
    expect(findings[0].message).toContain('베이지')
    expect(findings[0].message).toContain('#008451')
    expect(findings[0].fix).toContain('#f4f4f4')
  })

  it('베이지 바탕이라도 따뜻한 강조색이나 거의 검정 옆이면 조용하다 — 받은 브랜드의 종이색일 수 있다', () => {
    const cream = (accent: string) => `:root { --color-accent: ${accent}; --color-canvas: #faf6f1; --color-text: #1b1b19; }`
    for (const accent of ['#c2410c', '#181818']) expect(audit('a.css', cream(accent)).filter((f) => f.rule === 'neutral-temperature')).toEqual([])
    // 눈에 보이지 않을 만큼만 기운 회색(채도 0.003 안팎)은 순수 회색과 같다
    expect(audit('b.css', ':root { --color-accent: #0270ef; --color-canvas: #f6f6f4; }').filter((f) => f.rule === 'neutral-temperature')).toEqual([])
  })

  it('Tailwind의 따뜻한 강조색 채움 + slate·gray 글자도 잡는다(zinc·neutral·stone은 조용하다)', () => {
    const cold = ['export const Buy = () => (', '  <div>', '    <p className="text-slate-600">국물이 진해요</p>', '    <button className="bg-orange-500 text-white">담기</button>', '  </div>', ')'].join('\n')
    const pure = cold.replace('text-slate-600', 'text-neutral-600')
    const blue = cold.replace('bg-orange-500', 'bg-blue-600')
    expect(audit('Buy.tsx', cold).filter((f) => f.rule === 'neutral-temperature').map((f) => f.line)).toEqual([3])
    expect(audit('Buy.tsx', pure).filter((f) => f.rule === 'neutral-temperature')).toEqual([])
    expect(audit('Buy.tsx', blue).filter((f) => f.rule === 'neutral-temperature')).toEqual([])
  })
})

describe('auditLayout — 강조색 대비 (accent-contrast)', () => {
  it('강조색 면과 그 위 글자, 강조 글자와 바탕이 4.5:1에 못 미치면 알린다 — 반올림하지 않고 잰다(4.49는 실패)', () => {
    const css = [':root {', '  --color-accent: #078857;', '  --color-on-accent: #ffffff;', '  --color-accent-text: #008051;', '  --color-surface: #ffffff;', '  --color-canvas: #f3f3f3;', '}'].join('\n')
    const findings = audit('tokens.css', css).filter((f) => f.rule === 'accent-contrast')
    expect(findings.map((f) => [f.line, f.severity])).toEqual([
      [2, 'warn'],
      [4, 'warn'],
    ])
    expect(findings[0].message).toContain('4.49')
    expect(findings[0].fix).toContain('palette.mjs')
  })

  it('강조 글자는 선택 바탕(--color-accent-soft) 위에서도 잰다 — 선택된 항목의 글자다', () => {
    const css = [':root {', '  --color-accent-text: #007e54;', '  --color-accent-soft: #e6f3ee;', '  --color-surface: #ffffff;', '}'].join('\n')
    const findings = audit('tokens.css', css).filter((f) => f.rule === 'accent-contrast')
    expect(findings.map((f) => f.line)).toEqual([2])
    expect(findings[0].message).toContain('--color-accent-soft')
    expect(findings[0].message).toContain('4.47')
  })

  it('4.5:1 이상이거나 짝이 되는 변수가 없으면 조용하다', () => {
    const ok = ':root { --color-accent: #018655; --color-on-accent: #ffffff; --color-accent-text: #007e50; --color-surface: #fff; --color-canvas: #f3f3f3; }'
    const alone = ':root { --color-accent: #3182f6; }'
    expect(audit('a.css', ok).filter((f) => f.rule === 'accent-contrast')).toEqual([])
    expect(audit('b.css', alone).filter((f) => f.rule === 'accent-contrast')).toEqual([])
  })

  it('다크 모드 블록([data-theme="dark"]·prefers-color-scheme: dark)의 대비 위반도 잡는다', () => {
    const attrDark = [
      ':root {',
      '  --color-accent: #1b5fd4;',
      '  --color-on-accent: #ffffff;',
      '  --color-accent-text: #1b5fd4;',
      '  --color-surface: #ffffff;',
      '}',
      '[data-theme="dark"] {',
      '  --color-accent: #689eff;',
      '  --color-on-accent: #ffffff;',
      '  --color-accent-text: #1b5fd4;',
      '  --color-surface: #1a1d24;',
      '}',
    ].join('\n')
    expect(audit('attr.css', attrDark).filter((f) => f.rule === 'accent-contrast').map((f) => f.line)).toEqual([8, 10])

    const mediaDark = [
      ':root {',
      '  --color-accent: #1b5fd4;',
      '  --color-on-accent: #ffffff;',
      '  --color-surface: #ffffff;',
      '}',
      '@media (prefers-color-scheme: dark) {',
      '  :root {',
      '    --color-accent: #689eff;',
      '    --color-on-accent: #ffffff;',
      '  }',
      '}',
    ].join('\n')
    expect(audit('media.css', mediaDark).filter((f) => f.rule === 'accent-contrast').map((f) => f.line)).toEqual([8])
  })

  it('다크 블록이 일부 변수만 재정의해 상위 기본값과 대비가 깨져도 잡고, 여러 톤 블록끼리는 서로 오염되지 않는다', () => {
    const partialDark = [
      ':root {',
      '  --color-accent: #1b5fd4;',
      '  --color-on-accent: #ffffff;',
      '  --color-accent-text: #1b5fd4;',
      '  --color-surface: #ffffff;',
      '}',
      '[data-theme="dark"] {',
      '  --color-accent: #689eff;',
      '  --color-surface: #1a1d24;',
      '}',
    ].join('\n')
    expect(audit('partial.css', partialDark).filter((f) => f.rule === 'accent-contrast').map((f) => f.line)).toEqual([8, 9])

    const multiTone = [
      '[data-suta-tone="warm-everyday"] {',
      '  --color-surface: #ffffff;',
      '  --color-accent: #008451;',
      '  --color-on-accent: #ffffff;',
      '}',
      '[data-suta-tone="clean-product"] {',
      '  --color-surface: #ffffff;',
      '  --color-accent: #1b5fd4;',
      '  --color-on-accent: #0b1324;',
      '}',
      '[data-suta-tone="warm-everyday"][data-theme="dark"],',
      '[data-theme="dark"] [data-suta-tone="warm-everyday"] {',
      '  --color-surface: #1e1c19;',
      '  --color-accent: #3fc68d;',
      '  --color-on-accent: #0d1a14;',
      '}',
      '[data-suta-tone="clean-product"][data-theme="dark"],',
      '[data-theme="dark"] [data-suta-tone="clean-product"] {',
      '  --color-surface: #1a1d24;',
      '  --color-accent: #689eff;',
      '  --color-on-accent: #ffffff;',
      '}',
    ].join('\n')
    expect(audit('tones.css', multiTone).filter((f) => f.rule === 'accent-contrast').map((f) => f.line)).toEqual([8, 20])
  })
})

describe('auditLayout — 제품 화면 그림 (interactive-in-picture · 그림 안 nested-card)', () => {
  it('role="img"·aria-hidden 그림 안의 상자 겹침은 페이지 구조가 아니라 세지 않는다 — 그림 밖은 그대로 잡는다', () => {
    const html = [
      '<div role="img" aria-label="주간 달력 화면" class="rounded-xl border bg-white">',
      '  <div class="rounded-lg border bg-white">월요일</div>',
      '</div>',
      '<div aria-hidden="true" class="rounded-xl border">',
      '  <div class="rounded-lg shadow-md">칩</div>',
      '</div>',
      '<section class="rounded-xl border">',
      '  <div class="rounded-lg border">진짜 상자 안 상자</div>',
      '</section>',
    ].join('\n')
    expect(audit('index.html', html).filter((f) => f.rule === 'nested-card').map((f) => f.line)).toEqual([8])
  })

  it('그림(role="img") 안의 버튼·링크·입력칸은 error — 스크린 리더는 그림 하나로 읽고 키보드는 안의 컨트롤에 닿는다', () => {
    const html = [
      '<div class="shot" role="img" aria-label="예약 링크 화면">',
      '  <p>목요일 10월 16일</p>',
      '  <button type="button">10:30</button>',
      '  <a href="#">링크 복사</a>',
      '</div>',
      '<div aria-hidden="true">',
      '  <button type="button" tabindex="-1">확정</button>',
      '  <a href="#">더 보기</a>',
      '</div>',
      '<button type="button">무료로 시작</button>',
    ].join('\n')
    const findings = audit('index.html', html).filter((f) => f.rule === 'interactive-in-picture')
    expect(findings.map((f) => [f.line, f.severity])).toEqual([
      [3, 'error'],
      [4, 'error'],
      [8, 'error'],
    ])
    expect(findings[0].fix).toContain('span')
  })
})

describe('auditLayout — 콘텐츠 그림 (.art 사진 대역)', () => {
  it('콘텐츠 그림(.art·.art--*) 선택자와 --art-* 변수의 색·그라데이션·반경은 UI 규칙으로 세지 않는다 — 사진 자리의 내용이다', () => {
    const css = [
      '.art { --art-a: #ede4d6; --art-b: #d9c4a5; --art-c: #a8754d; border-radius: var(--art-radius, 8px); background-color: var(--art-a); }',
      '.art--sage { --art-a: #e2eae0; --art-b: #b7cab2; --art-c: #5f7f5a; }',
      '.art--sky { --art-a: #dde8f1; --art-b: #b3c8dd; --art-c: #56769b; }',
      '.art--rose { --art-a: #f1e2e0; --art-c: #a85d57; }',
      '.art--food { background: radial-gradient(circle, var(--art-c) 0 15%, transparent 15.5%), radial-gradient(circle, #d9c4a5 0 13%, transparent 13.5%), var(--art-a); }',
      '.art--outdoor { background: radial-gradient(circle, #faf6ef 0 9%, transparent 9.5%), linear-gradient(#a8754d, #5f7f5a); }',
      '.art--city { background: linear-gradient(#56769b, #56769b) 30% 100% / 30% 62% no-repeat, #dde8f1; }',
      '.art--drink::before { border-radius: 6% 6% 18% 18% / 4% 4% 12% 12%; background: linear-gradient(#faf6ef 0 16%, #a8754d 16%); }',
      '.art--product::before { border-radius: 14% / 8%; box-shadow: 0 12px 32px rgb(0 0 0 / 0.2); }',
      '.card .art { border-radius: 12px; }',
      ':root { --art-tile: #f0e0d2; }',
    ].join('\n')
    expect(audit('content-art.css', css)).toEqual([])
  })

  it('그림 밖 UI의 옅은 색 면·유채색·효과는 그대로 센다', () => {
    const css = [
      ':root { --art-c: #a8754d; }',
      ':root { --color-accent: #3182f6; }',
      '.art--food { background: linear-gradient(#a8754d, #5f7f5a); }',
      '.badge-new { background: #fff3c4; color: #b26a00; }',
      '.tag { background: #e3f6ea; color: #1e8e4b; }',
      '.hero { background: linear-gradient(135deg, #7c3aed, #3182f6); }',
      '.promo { background: linear-gradient(135deg, #ff6b6b, #f59f00); }',
      '.glass { backdrop-filter: blur(12px); }',
    ].join('\n')
    const findings = audit('a.css', css)
    expect(rules(findings)).toEqual(expect.arrayContaining(['tinted-surface', 'hue-count', 'effect-overuse']))
    for (const finding of findings) expect(finding.lines ?? [finding.line]).not.toEqual(expect.arrayContaining([1]))
    for (const finding of findings) expect(finding.lines ?? [finding.line]).not.toEqual(expect.arrayContaining([3]))
  })

  it('카드 안의 콘텐츠 그림은 상자 안 상자가 아니다 — 사진(img)과 같다', () => {
    const html = [
      '<style>',
      '.store { border-radius: 12px; background: #fff; border: 1px solid #e5e5e5; }',
      '.art { border-radius: 8px; background-color: #ede4d6; }',
      '.store .art { border-radius: 8px; }',
      '</style>',
      '<article class="store">',
      '  <div class="art art--food art--clay"></div>',
      '  <h3>성수 칼국수</h3>',
      '</article>',
    ].join('\n')
    expect(audit('index.html', html).filter((f) => f.rule === 'nested-card')).toEqual([])
  })

  it('정본 content-art.css는 경고도 없다', () => {
    const path = resolve(process.cwd(), '../skills/suta/patterns/layout-principles/assets/content-art.css')
    expect(audit(path, readFileSync(path, 'utf8'))).toEqual([])
  })
})

describe('auditLayout — 세로로 쌓인 아이콘 버튼 (stacked-icon-buttons)', () => {
  const css = [
    '<style>',
    '.topbar { display: flex; justify-content: space-between; }',
    '.icon-button { display: grid; place-items: center; width: 44px; height: 44px; }',
    '</style>',
  ].join('\n')

  it('display: grid 아이콘 버튼 둘을 flex가 아닌 부모에 나란히 두면 error — 머리의 알림·설정이 세로로 쌓인다(suta 0.15 은행 홈 2번 모두)', () => {
    const html = [
      css,
      '<header class="topbar">',
      '  <h1>모아뱅크</h1>',
      '  <div>',
      '    <button class="icon-button" type="button" aria-label="알림"><svg aria-hidden="true"></svg></button>',
      '    <button class="icon-button" type="button" aria-label="설정"><svg aria-hidden="true"></svg></button>',
      '  </div>',
      '</header>',
    ].join('\n')
    const findings = audit('index.html', html).filter((f) => f.rule === 'stacked-icon-buttons')
    expect(findings.map((f) => [f.line, f.severity])).toEqual([[9, 'error']])
    expect(findings[0].fix).toContain('inline-grid')
  })

  it('부모가 flex·grid이거나, 버튼이 inline-grid이거나, 글자 버튼이면 잡지 않는다', () => {
    const html = [
      css,
      '<style>.actions { display: flex; gap: 4px; } .ib { display: inline-grid; } .topbar > div { display: flex; }</style>',
      '<div class="actions">',
      '  <button class="icon-button" aria-label="알림"><svg></svg></button>',
      '  <button class="icon-button" aria-label="설정"><svg></svg></button>',
      '</div>',
      '<div>',
      '  <button class="ib" aria-label="알림"><svg></svg></button>',
      '  <button class="ib" aria-label="설정"><svg></svg></button>',
      '</div>',
      '<div>',
      '  <button class="icon-button">취소</button>',
      '  <button class="icon-button">삭제</button>',
      '</div>',
      '<header class="topbar"><div>',
      '  <button class="icon-button" aria-label="알림"><svg></svg></button>',
      '  <button class="icon-button" aria-label="설정"><svg></svg></button>',
      '</div></header>',
      '<div style="display: flex">',
      '  <button class="icon-button" aria-label="알림"><svg></svg></button>',
      '  <button class="icon-button" aria-label="설정"><svg></svg></button>',
      '</div>',
    ].join('\n')
    expect(audit('index.html', html).filter((f) => f.rule === 'stacked-icon-buttons')).toEqual([])
  })

  it('Tailwind — flex 없는 부모 안의 grid·flex 아이콘 버튼', () => {
    const html = [
      '<div class="ml-auto">',
      '  <button class="grid h-11 w-11 place-items-center" aria-label="알림"><svg /></button>',
      '  <button class="grid h-11 w-11 place-items-center" aria-label="설정"><svg /></button>',
      '</div>',
      '<div class="flex gap-1">',
      '  <button class="grid h-11 w-11 place-items-center" aria-label="알림"><svg /></button>',
      '  <button class="grid h-11 w-11 place-items-center" aria-label="설정"><svg /></button>',
      '</div>',
    ].join('\n')
    expect(audit('Header.tsx', html).filter((f) => f.rule === 'stacked-icon-buttons').map((f) => f.line)).toEqual([3])
  })
})

describe('auditLayout — 열을 적지 않은 grid 틀 (grid-blowout)', () => {
  it('행을 fr로 나눈 grid 틀에 열이 없으면 error — 입력칸 기본 폭이 틀을 440px로 밀었다(suta 0.15 채팅방 3번)', () => {
    const css = [
      '.screen {',
      '  display: grid;',
      '  grid-template-rows: auto auto minmax(0, 1fr) auto;',
      '  height: 100dvh;',
      '}',
      '.list { display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: auto 1fr; }',
      '.shell { display: grid; grid-template: auto 1fr auto / minmax(0, 1fr); }',
      '.icon-btn { display: grid; place-items: center; }',
      '.stack { display: grid; grid-template-rows: auto auto; gap: 8px; }',
    ].join('\n')
    const findings = audit('chat.css', css).filter((f) => f.rule === 'grid-blowout')
    expect(findings.map((f) => [f.line, f.severity])).toEqual([[1, 'error']])
    expect(findings[0].fix).toContain('grid-template-columns: minmax(0, 1fr)')
  })

  it('같은 선택자의 다른 블록이 열을 적었거나, grid 단축 속성이 열을 적으면 잡지 않는다', () => {
    const css = [
      '.room { display: grid; grid-template-rows: auto 1fr auto; }',
      '.room { grid-template-columns: minmax(0, 1fr); }',
      '.app { display: grid; grid: auto 1fr / 100%; }',
      '.page { display: flex; flex-direction: column; grid-template-rows: auto 1fr; }',
      // 아코디언·오류 문구의 높이 전이(0fr → 1fr)는 행 하나라 틀이 아니다
      '.panel { display: grid; grid-template-rows: 0fr; }',
      '.panel[data-open] { grid-template-rows: 1fr; }',
    ].join('\n')
    expect(audit('a.css', css).filter((f) => f.rule === 'grid-blowout')).toEqual([])
  })
})

describe('auditLayout — 스크롤 칸 밖으로 새는 숨김 글자 (hidden-text-escape)', () => {
  const srOnly = '.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }'
  const frame = '.room { display: flex; flex-direction: column; height: 100dvh; }'

  it('화면 높이 틀 안의 세로 스크롤 칸에 position이 없고 숨김 글자를 쓰면 error — 대화 목록 안 숨김 글자가 페이지를 1,131px로 늘렸다(suta 0.15 채팅방 3번)', () => {
    const css = [
      srOnly,
      '.log {',
      '  flex: 1;',
      '  min-height: 0;',
      '  overflow-y: auto;',
      '}',
      frame,
      // 가로로 넘기는 칩 줄은 새는 일이 드물다(벤치 산출물 383개 중 0번) — 세지 않는다
      '.chips { display: flex; overflow-x: auto; }',
      '.panel { overflow: hidden; }',
    ].join('\n')
    const findings = audit('chat.css', css).filter((f) => f.rule === 'hidden-text-escape')
    expect(findings.map((f) => [f.line, f.severity])).toEqual([[2, 'error']])
    expect(findings[0].fix).toContain('position: relative')
  })

  it('스크롤 칸에 position·contain이 있거나, 숨김 글자가 없거나, 화면 높이 틀이 없거나, 문서 전체 스크롤(html·body)이면 잡지 않는다', () => {
    const css = [
      srOnly,
      frame,
      '.log { overflow-y: auto; position: relative; }',
      '.feed { overflow: auto; contain: content; }',
      '.list { overflow-y: scroll; }',
      '.list { position: relative; }',
      'html, body { overflow-y: auto; }',
      'dialog .body { overflow-y: auto; }',
    ].join('\n')
    expect(audit('a.css', css).filter((f) => f.rule === 'hidden-text-escape')).toEqual([])
    expect(audit('b.css', `${frame}\n.log { overflow-y: auto; }`).filter((f) => f.rule === 'hidden-text-escape')).toEqual([])
    // 화면 높이 틀이 없는 보통 페이지 — 안쪽 스크롤 칸의 숨김 글자가 문서 끝을 넘는 일이 드물다
    expect(audit('c.css', `${srOnly}\n.menu { max-height: 240px; overflow-y: auto; }`).filter((f) => f.rule === 'hidden-text-escape')).toEqual([])
  })

  it('HTML이면 스크롤 칸 안에 숨김 글자가 들어가는지 본다 — 마크업 자식이나, 행을 그려 넣는 스크립트', () => {
    const head = ['<style>', srOnly, frame, '.log { flex: 1; min-height: 0; overflow-y: auto; }', '</style>']
    // 숨김 글자는 머리의 라벨에만 있고 대화 칸은 글자뿐 — 샐 것이 없다
    const quiet = [...head, '<div class="room"><h1><span class="sr-only">대화 상대</span>하늘다람쥐</h1>', '<div class="log"><p>안녕하세요</p></div></div>'].join('\n')
    expect(audit('quiet.html', quiet).filter((f) => f.rule === 'hidden-text-escape')).toEqual([])
    // 대화 칸은 비어 있고 스크립트가 행마다 숨김 글자(보낸 시각)를 붙인다 — suta 0.15 채팅방이 이랬다
    const scripted = [...head, '<div class="room"><div class="log" id="log"></div></div>', '<script>', "const t = document.createElement('span'); t.className = 'sr-only';", '</script>'].join('\n')
    expect(audit('scripted.html', scripted).filter((f) => f.rule === 'hidden-text-escape').map((f) => f.line)).toEqual([4])
  })

  it('숨김 글자 클래스를 쓰는 파일만 본다 — 정의가 전역 CSS에 있어도, Tailwind의 sr-only·overflow-y-auto여도', () => {
    const findings = auditLayout([
      { file: 'global.css', text: '.visually-hidden { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; }' },
      { file: 'Chat.html', text: ['<style>', '.messages { overflow-y: auto; }', '.app { height: 100dvh; display: flex; flex-direction: column; }', '</style>', '<div class="messages"><span class="visually-hidden">오후 2:12</span></div>'].join('\n') },
      { file: 'list.css', text: '.list { overflow-y: auto; }' },
      {
        file: 'Thread.tsx',
        text: [
          '<main className="flex h-dvh flex-col">',
          '  <div className="flex-1 overflow-y-auto">',
          '    <span className="sr-only">읽음</span>',
          '  </div>',
          '  <div className="relative overflow-y-auto"><span className="sr-only">읽음</span></div>',
          '  <div className="flex overflow-x-auto"><span className="sr-only">읽음</span></div>',
          '</main>',
        ].join('\n'),
      },
    ]).filter((f) => f.rule === 'hidden-text-escape')
    expect(findings.map((f) => [f.file, f.line])).toEqual([['Chat.html', 2], ['Thread.tsx', 2]])
  })
})

describe('auditLayout — 번호 표식 (numbered-markers)', () => {
  it('기능 목록의 01·02·03 번호 표식을 파일마다 한 번 알린다 — 시중 랜딩 42곳 중 3곳, suta 0.6~0.13 랜딩은 6번 모두', () => {
    const html = [
      '<section class="features">',
      '  <h2>일정 관리에 꼭 필요한 세 가지</h2>',
      '  <ol>',
      '    <li><span class="num">01</span><h3>겹침 없는 하루</h3></li>',
      '    <li><span class="num">02</span><h3>한 번에 맞추는 회의</h3></li>',
      '    <li><span class="num">03</span><h3>쓰던 캘린더 그대로</h3></li>',
      '  </ol>',
      '</section>',
      '<div class="week"><span>13</span><span>14</span><span>15</span></div>',
    ].join('\n')
    // 달력 날짜 칸(13·14·15)이 함께 있어도 기능 번호는 기능 번호다
    const findings = audit('index.html', html).filter((f) => f.rule === 'numbered-markers')
    expect(findings.map((f) => [f.line, f.severity])).toEqual([[4, 'warn']])
    expect(findings[0].lines).toEqual([4, 5, 6])
    expect(findings[0].fix).toContain('제품 화면')
  })

  it('데이터 배열로 그린 번호도 센다', () => {
    const text = [
      "const FEATURES = [",
      "  { no: '01', title: '겹침 없는 하루' },",
      "  { no: '02', title: '한 번에 맞추는 회의' },",
      "  { no: '03', title: '쓰던 캘린더 그대로' },",
      ']',
      'export const Features = () => <ol>{FEATURES.map((f) => <li key={f.no}>{f.no} {f.title}</li>)}</ol>',
    ].join('\n')
    expect(audit('Features.tsx', text).filter((f) => f.rule === 'numbered-markers').map((f) => f.line)).toEqual([2])
  })

  it('월·시 목록(10 이상이 함께 있다), 번호 두 개, 시각·날짜는 조용하다', () => {
    const months = ['<select>', ...Array.from({ length: 12 }, (_, i) => `  <option>${String(i + 1).padStart(2, '0')}</option>`), '</select>'].join('\n')
    const two = '<p><span>01</span> 시작</p>\n<p><span>02</span> 끝</p>'
    const times = '<time>09:30</time><time>2026.10.01</time><span>01월</span><span>02월</span><span>03월</span>'
    for (const [file, text] of [['a.html', months], ['b.html', two], ['c.html', times]]) {
      expect(audit(file, text).filter((f) => f.rule === 'numbered-markers')).toEqual([])
    }
  })
})

describe('auditLayout — 문구 (meta-copy·mixed-tone)', () => {
  it('화면에 남은 개발·데모 문구를 잡는다 — 주석과 입력 예시는 조용하다', () => {
    const text = [
      'export const Login = () => (',
      '  <form>',
      '    {/* 데모 데이터로 채운다 */}',
      '    <input placeholder="예) 홍길동" />',
      '    <p>테스트 계정: demo@example.com / 1234</p>',
      '    <p>Lorem ipsum dolor sit amet</p>',
      "    <button onClick={() => toast('주문이 접수되었어요 (데모)')}>주문</button>",
      '  </form>',
      ')',
    ].join('\n')
    const findings = audit('Login.tsx', text).filter((f) => f.rule === 'meta-copy')
    expect(findings.map((f) => [f.line, f.severity])).toEqual([
      [5, 'warn'],
      [6, 'warn'],
      [7, 'warn'],
    ])
    expect(findings[0].fix).toContain('copy.md')
  })

  it('짧은 UI 문구에 해요체와 합쇼체가 둘 이상씩 섞이면 한 번 알린다', () => {
    const text = [
      'const MESSAGES = {',
      "  saved: '저장했어요',",
      "  added: '장바구니에 담았어요',",
      "  removed: '삭제되었습니다',",
      "  wrong: '인증번호가 올바르지 않습니다',",
      '}',
      'export const Toast = () => <p>{MESSAGES.saved}</p>',
    ].join('\n')
    const findings = audit('Toast.tsx', text).filter((f) => f.rule === 'mixed-tone')
    expect(findings).toHaveLength(1)
    expect(findings[0].message).toContain('해요체 2')
    expect(findings[0].message).toContain('합쇼체 2')
    expect(findings[0].lines).toEqual([4, 5])
  })

  it('한쪽이 하나뿐이거나, 긴 설명 문단·약관 문장은 세지 않는다', () => {
    const one = ["const A = ['저장했어요', '담았어요', '지웠어요', '삭제되었습니다']", 'export const X = () => <p>{A[0]}</p>'].join('\n')
    const long = [
      "const A = ['저장했어요', '담았어요']",
      'export const X = () => (',
      '  <div>',
      '    <p>버튼을 누르면 시트가 아래에서 올라오고, 끌어내리면 닫힙니다. 키보드로는 Esc를 누릅니다.</p>',
      '    <p>위 약관에 동의합니다</p>',
      '    <p>개인정보 수집·이용에 동의합니다</p>',
      '  </div>',
      ')',
    ].join('\n')
    expect(audit('One.tsx', one).filter((f) => f.rule === 'mixed-tone')).toEqual([])
    expect(audit('Long.tsx', long).filter((f) => f.rule === 'mixed-tone')).toEqual([])
  })

  it('<code>·<strong> 같은 글자 속 태그로 끊긴 설명 문단은 한 문단으로 읽는다', () => {
    const text = [
      "const A = ['저장했어요', '담았어요']",
      'export const X = () => (',
      '  <p>',
      '    열린 뒤 <kbd>Tab</kbd>을 눌러 보세요. 전부 네이티브 <code>dialog</code>가 하는 일입니다.',
      '    바깥을 눌러도 <strong>닫히지 않습니다</strong>.',
      '  </p>',
      ')',
    ].join('\n')
    expect(audit('Inline.tsx', text).filter((f) => f.rule === 'mixed-tone')).toEqual([])
  })

  it('CSS 파일과 문구가 없는 파일은 조용하다', () => {
    expect(audit('a.css', '.a { content: "저장되었습니다"; } .b { content: "담았어요"; }').filter((f) => f.rule === 'mixed-tone' || f.rule === 'meta-copy')).toEqual([])
  })
})

describe('auditLayout — 강조와 효과: 토큰 사슬 그림자', () => {
  it('공개 변수 → 층 토큰 → 값으로 이은 그림자(var 안의 var)는 토큰 참조라 큰 그림자로 세지 않는다', () => {
    const text = [
      '.lift { box-shadow: var(--lpm-lift-shadow, var(--shadow-overlay, 0 2px 6px rgb(0 0 0 / 0.1), 0 24px 64px rgb(0 0 0 / 0.24))); }',
      '.menu { box-shadow: var(--lpm-menu-shadow, var(--shadow-overlay, 0 2px 6px rgb(0 0 0 / 0.1), 0 24px 64px rgb(0 0 0 / 0.24))); }',
      '.dim { backdrop-filter: blur(12px); }',
    ].join('\n')
    expect(rules(audit('a.css', text))).not.toContain('effect-overuse')
  })
})

describe('auditLayout — 층: 색이 든 번지는 그림자 (glow-shadow)', () => {
  it('유채색이 번지는 바깥 그림자는 warn — 버튼 아래 파란 빛, 사방으로 번지는 보라 빛', () => {
    const text = ['.cta { box-shadow: 0 4px 14px rgba(37, 99, 235, 0.4); }', '.card { box-shadow: 0 0 20px #6366f1; }', '.badge { filter: drop-shadow(0 6px 12px rgb(236 72 153 / 0.5)); }'].join('\n')
    const findings = audit('a.css', text).filter((f) => f.rule === 'glow-shadow')
    expect(findings.map((f) => [f.line, f.severity])).toEqual([
      [1, 'warn'],
      [2, 'warn'],
      [3, 'warn'],
    ])
    expect(findings[0].fix).toContain('--shadow-raised')
  })

  it('무채색 그림자, 푸른 회색 그림자, 포커스 링(흐림 0), 안쪽 그림자, 투명한 시작 상태, 토큰 참조는 조용하다', () => {
    const text = [
      '.menu { box-shadow: 0 1px 2px rgb(0 0 0 / 0.08), 0 8px 24px rgb(0 0 0 / 0.12); }',
      '.float { box-shadow: 0 8px 17px rgba(99, 109, 131, 0.1); }',
      '.input:focus-visible { box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.25); }',
      '.well { box-shadow: inset 0 2px 8px rgba(37, 99, 235, 0.4); }',
      '.fade { box-shadow: 0 8px 32px rgba(37, 99, 235, 0); }',
      '.sheet { box-shadow: var(--shadow-overlay); }',
      '.plain { box-shadow: none; }',
    ].join('\n')
    expect(rules(audit('a.css', text))).not.toContain('glow-shadow')
  })

  it('콘텐츠 그림(.art)의 색 그림자는 그림의 일부라 세지 않는다', () => {
    expect(rules(audit('a.css', '.art--dish { box-shadow: 0 6px 16px rgba(180, 83, 9, 0.5); }'))).not.toContain('glow-shadow')
  })

  it('Tailwind의 색 그림자(shadow-blue-500/50)도 잡고, shadow-black/10·shadow-lg는 조용하다', () => {
    const text = `export const A = () => (\n  <div>\n    <button className="shadow-lg shadow-blue-500/50">담기</button>\n    <div className="shadow-lg shadow-black/10">메뉴</div>\n  </div>\n)`
    expect(audit('A.tsx', text).filter((f) => f.rule === 'glow-shadow').map((f) => f.line)).toEqual([3])
  })

  it('layout-audit-ignore 주석이 있는 줄은 건너뛴다', () => {
    const text = '.neon { box-shadow: 0 0 24px #22d3ee; } /* layout-audit-ignore: 네온 간판 그림 */'
    expect(rules(audit('a.css', text))).not.toContain('glow-shadow')
  })
})

describe('auditLayout — 층: 그림자 단계 수 (shadow-variety)', () => {
  it('한 파일에 바깥 그림자 값이 4종 이상이면 warn — 값과 줄을 요약한다', () => {
    const text = ['.a { box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1); }', '.b { box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1); }', '.c { box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2); }', '.d { box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3); }'].join('\n')
    const findings = audit('a.css', text).filter((f) => f.rule === 'shadow-variety')
    expect(findings).toHaveLength(1)
    expect(findings[0].severity).toBe('warn')
    expect(findings[0].line).toBe(1)
    expect(findings[0].lines).toEqual([1, 2, 3, 4])
    expect(findings[0].message).toContain('4종')
  })

  it('3종까지는 조용하다. 같은 값은 띄어쓰기가 달라도 한 종으로 센다', () => {
    const text = ['.a { box-shadow: 0 1px 3px rgb(0 0 0 / 0.2); }', '.b { box-shadow: 0 8px 24px rgb(0 0 0 / 0.12); }', '.c { box-shadow: 0 24px 64px rgb(0 0 0 / 0.24); }', '.d { box-shadow: 0  8px 24px  rgb(0 0 0 / 0.12); }'].join('\n')
    expect(rules(audit('a.css', text))).not.toContain('shadow-variety')
  })

  it('포커스 링·안쪽 그림자·투명한 시작 상태·토큰 참조·none은 종류로 세지 않는다', () => {
    const text = [
      '.a { box-shadow: 0 1px 3px rgb(0 0 0 / 0.2); }',
      '.b { box-shadow: 0 8px 24px rgb(0 0 0 / 0.12); }',
      '.c { box-shadow: 0 24px 64px rgb(0 0 0 / 0.24); }',
      '.d:focus-visible { box-shadow: 0 0 0 3px rgba(0, 0, 0, 0.2); }',
      '.e { box-shadow: inset 0 0 0 1px #e6e6e6; }',
      '.f { box-shadow: 0 8px 32px rgba(0, 0, 0, 0); }',
      '.g { box-shadow: var(--shadow-raised); }',
      '.h { box-shadow: none; }',
    ].join('\n')
    expect(rules(audit('a.css', text))).not.toContain('shadow-variety')
  })

  it('그림자 변수 정의(--shadow-*)도 종류로 센다 — 단계를 다섯 개 만들면 다섯 가지 높이가 생긴다', () => {
    const text = [':root {', '  --shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.05);', '  --shadow-sm: 0 2px 4px rgba(0, 0, 0, 0.06);', '  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.08);', '  --shadow-lg: 0 12px 32px rgba(0, 0, 0, 0.12);', '  --shadow-xl: 0 24px 64px rgba(0, 0, 0, 0.2);', '}'].join('\n')
    expect(audit('tokens.css', text).filter((f) => f.rule === 'shadow-variety')[0]?.message).toContain('5종')
  })
})

describe('auditLayout — 위 테두리에 올라탄 legend (legend-on-border)', () => {
  const page = ({ css, body }: { css: string; body: string }) => `<!doctype html><html><head><style>${css}</style></head><body>${body}</body></html>`
  const found = (html: string, file = 'index.html') => audit(file, html).filter((f) => f.rule === 'legend-on-border')

  it('위쪽에만 테두리를 준 fieldset 안에 legend가 있으면 알린다 — 제목이 구역 사이 띠에 겹쳐 그려진다', () => {
    const html = page({
      css: '.section { margin: 0; padding: 24px 20px; border: 0; border-top: 8px solid #f3f3f3; }\n.section-title { font-size: 17px; font-weight: 700; }',
      body: '<fieldset class="section">\n<legend class="section-title">인원</legend>\n</fieldset>',
    })
    const findings = found(html)
    expect(findings).toHaveLength(1)
    expect(findings[0].severity).toBe('error')
    expect(findings[0].message).toContain('legend')
  })

  it('태그 선택자(fieldset)와 얇은 선에도 알린다', () => {
    expect(found(page({ css: 'fieldset { border: none; border-top: 1px solid #e6e6e6; padding-top: 16px; }', body: '<fieldset><legend>좌석</legend></fieldset>' }))).toHaveLength(1)
  })

  it('테두리를 걷은 fieldset은 알리지 않는다 — 띠는 바깥 요소에 둔 것이다', () => {
    const html = page({ css: '.group { border: 0; padding: 0; margin: 0; min-width: 0; }\n.band { border-top: 8px solid #f3f3f3; }', body: '<div class="band"><fieldset class="group"><legend>인원</legend></fieldset></div>' })
    expect(found(html)).toEqual([])
  })

  it('네 변 테두리(묶음 상자)는 알리지 않는다 — legend가 선을 끊고 앉는 것이 그 모양이다', () => {
    expect(found(page({ css: '.box { border: 1px solid #e6e6e6; padding: 16px; }', body: '<fieldset class="box"><legend>배송지</legend></fieldset>' }))).toEqual([])
  })

  it('legend를 테두리에서 떼어 냈으면(float·absolute·contents) 알리지 않는다', () => {
    const css = '.section { border: 0; border-top: 8px solid #f3f3f3; }'
    expect(found(page({ css: `${css}\n.title { float: left; width: 100%; }`, body: '<fieldset class="section"><legend class="title">인원</legend></fieldset>' }))).toEqual([])
    expect(found(page({ css: `${css}\n.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; }`, body: '<fieldset class="section"><legend class="sr">인원</legend></fieldset>' }))).toEqual([])
    expect(found(page({ css: `${css}\nlegend { display: contents; }`, body: '<fieldset class="section"><legend>인원</legend></fieldset>' }))).toEqual([])
  })

  it('legend가 없거나 위 테두리가 0·none이면 알리지 않는다', () => {
    expect(found(page({ css: '.section { border: 0; border-top: 8px solid #f3f3f3; }', body: '<fieldset class="section"><h2>인원</h2></fieldset>' }))).toEqual([])
    expect(found(page({ css: '.section { border-top: 0; }', body: '<fieldset class="section"><legend>인원</legend></fieldset>' }))).toEqual([])
    expect(found(page({ css: '.section { border-top: none; }', body: '<fieldset class="section"><legend>인원</legend></fieldset>' }))).toEqual([])
  })

  it('Tailwind의 위 테두리 클래스(border-t)도 본다. sr-only인 legend는 뺀다', () => {
    expect(found('export const A = () => (<fieldset className="border-0 border-t-8 border-neutral-100 pt-6"><legend className="text-lg font-bold">인원</legend></fieldset>)', 'A.tsx')).toHaveLength(1)
    expect(found('export const A = () => (<fieldset className="border-t pt-6"><legend className="sr-only">인원</legend></fieldset>)', 'A.tsx')).toEqual([])
  })
})

describe('auditLayout — 좁은 화면 처리가 없는 표 (table-squeeze)', () => {
  const table = (cols: string[], cls = 'stock') =>
    `<table class="${cls}"><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody><tr>${cols.map(() => '<td>값</td>').join('')}</tr></tbody></table>`
  const page = ({ css, body }: { css: string; body: string }) => `<!doctype html><html><head><style>${css}</style></head><body>${body}</body></html>`
  const BASE = '.stock { width: 100%; border-collapse: collapse; }\n.stock th, .stock td { padding: 12px 8px; text-align: left; }'
  const FOUR = ['품목', '현재 수량', '적정 수량', '상태']
  const found = (sources: Array<{ file: string; text: string }>) => auditLayout(sources).filter((f) => f.rule === 'table-squeeze')

  it('열이 4개 이상인 표에 좁은 화면 규칙이 없으면 알린다 — 390px에서 그대로 좁아져 이름이 여러 줄로 꺾인다', () => {
    const findings = found([{ file: 'index.html', text: page({ css: BASE, body: table(FOUR) }) }])
    expect(findings).toHaveLength(1)
    expect(findings[0].severity).toBe('warn')
    expect(findings[0].message).toContain('4')
  })

  it('미디어 쿼리에서 표의 display를 바꿨으면(행으로 다시 놓기) 조용하다', () => {
    const css = `${BASE}\n@media (max-width: 640px) {\n  .stock, .stock tbody { display: block; }\n  .stock tr { display: grid; grid-template-columns: 1fr auto; }\n}`
    expect(found([{ file: 'index.html', text: page({ css, body: table(FOUR) }) }])).toEqual([])
  })

  it('컨테이너 쿼리로 바꿔도 조용하다', () => {
    const css = `${BASE}\n@container (max-width: 520px) { .stock tr { display: grid; } }`
    expect(found([{ file: 'index.html', text: page({ css, body: table(FOUR) }) }])).toEqual([])
  })

  it('미디어 쿼리가 여백만 바꾸면 여전히 알린다', () => {
    const css = `${BASE}\n@media (max-width: 640px) { .stock th, .stock td { padding: 8px 4px; } }`
    expect(found([{ file: 'index.html', text: page({ css, body: table(FOUR) }) }])).toHaveLength(1)
  })

  it('열이 3개 이하면 조용하다', () => {
    expect(found([{ file: 'index.html', text: page({ css: BASE, body: table(['품목', '수량', '상태']) }) }])).toEqual([])
  })

  it('표에 최소 폭을 주고 감싼 칸이 옆으로 넘기면 조용하다 — 좁아지지 않고 넘긴다', () => {
    const css = `${BASE}\n.stock { min-width: 560px; }\n.scroll { overflow-x: auto; }`
    expect(found([{ file: 'index.html', text: page({ css, body: `<div class="scroll">${table(FOUR)}</div>` }) }])).toEqual([])
  })

  it('칸 하나의 줄바꿈 금지와 다른 곳(메뉴)의 가로 스크롤은 표를 넘기는 장치가 아니다 — 여전히 알린다', () => {
    const css = `${BASE}\n.stock td.qty { white-space: nowrap; }\n.nav { overflow-x: auto; }`
    expect(found([{ file: 'index.html', text: page({ css, body: `<nav class="nav"></nav>${table(FOUR)}` }) }])).toHaveLength(1)
  })

  it('표의 CSS가 검사 범위에 없으면 조용하다 — 다른 파일이나 유틸리티 클래스로 처리했을 수 있다', () => {
    expect(found([{ file: 'Stock.tsx', text: `export const Stock = () => (${table(FOUR).replaceAll('class=', 'className=')})` }])).toEqual([])
  })

  it('마크업과 CSS가 다른 파일이어도 함께 검사하면 잇는다', () => {
    const jsx = { file: 'Stock.tsx', text: `export const Stock = () => (${table(FOUR).replaceAll('class=', 'className=')})` }
    expect(found([jsx, { file: 'stock.css', text: BASE }])).toHaveLength(1)
    expect(found([jsx, { file: 'stock.css', text: `${BASE}\n@media (max-width: 640px) { .stock tr { display: grid; } }` }])).toEqual([])
  })

  it('머리 행이 없으면 첫 행의 칸 수로 센다', () => {
    const body = '<table class="stock"><tr><td>우유</td><td>9L</td><td>20L</td><td>부족</td><td>입고</td></tr></table>'
    expect(found([{ file: 'index.html', text: page({ css: BASE, body }) }])).toHaveLength(1)
  })
})

describe('auditLayout — 색각 이상에서 가까워지는 뜻 짝 (cvd-pair)', () => {
  const found = (file: string, text: string) => audit(file, text).filter((f) => f.rule === 'cvd-pair')
  const DEFS = [':root {', '  --color-danger: #c8341f;', '  --color-success: #13795b;', '  --color-rise: #d0262d;', '  --color-fall: #1b64da;', '}']

  it('정의만 있는 토큰 파일은 오류 ↔ 완료(적록 0.11)라도 조용하다 — 어디에 어떻게 쓰일지 모른다', () => {
    expect(found('tokens.css', DEFS.join('\n'))).toEqual([])
    const tokens = readFileSync(resolve(process.cwd(), '../skills/suta/patterns/layout-principles/assets/layout-tokens.css'), 'utf8')
    expect(found('layout-tokens.css', tokens)).toEqual([])
  })

  it('정상 시각에서도 가까운 짝은 정의에서 알린다 — 옛 보상 금 #b07d00 ↔ 동 #a8662b(0.07)', () => {
    const css = [':root {', '  --color-reward: #b07d00;', '  --color-reward-silver: #7b8088;', '  --color-reward-bronze: #a8662b;', '}'].join('\n')
    const findings = found('tokens.css', css)
    const all = findings.find((f) => f.message.includes('정상 시각'))
    expect(all?.severity).toBe('warn')
    expect(all?.line).toBe(4)
    expect(all?.lines).toEqual([2, 4])
    expect(all?.message).toContain('0.07')
    expect(all?.fix).toMatch(/밝기/)
  })

  it('같은 요소의 두 상태를 색 면으로만 가르면 알린다 — 오류 ↔ 완료 점이 녹색 계열 색각 이상에서 0.11', () => {
    const css = [...DEFS, '.status-dot { width: 8px; height: 8px; border-radius: 50%; }', '.status-dot.is-ok { background: var(--color-success); }', '.status-dot.is-error { background: var(--color-danger); }'].join('\n')
    const findings = found('status.css', css)
    expect(findings).toHaveLength(1)
    expect(findings[0].line).toBe(9)
    expect(findings[0].lines).toEqual([8, 9])
    expect(findings[0].message).toMatch(/색각 이상/)
    expect(findings[0].message).toContain('0.11')
    expect(findings[0].fix).toMatch(/아이콘|글자|부호/)
  })

  it('다른 파일에 정의된 토큰도 이름으로 찾아 잰다 — 검사 범위 전체의 정의를 쓴다', () => {
    const usage = '.field.is-valid { border-color: var(--color-success); }\n.field.is-invalid { border-color: var(--color-danger); }'
    const findings = auditLayout([{ file: 'tokens.css', text: DEFS.join('\n') }, { file: 'field.css', text: usage }]).filter((f) => f.rule === 'cvd-pair')
    expect(findings.map((f) => [f.file, f.line])).toEqual([['field.css', 2]])
  })

  it('정의가 없으면 var()의 대체값으로 잰다', () => {
    const usage = '.dot--up { background: var(--color-success, #13795b); }\n.dot--down { background: var(--color-danger, #c8341f); }'
    expect(found('dot.css', usage)).toHaveLength(1)
  })

  it('글자 색은 세지 않는다 — 글자·부호가 함께 있어 색만으로 전하지 않는다(▲ +1,200 / ▼ −800)', () => {
    const css = [...DEFS, ".delta b[data-trend='up'] { color: var(--color-success); }", ".delta b[data-trend='down'] { color: var(--color-danger); }"].join('\n')
    expect(found('delta.css', css)).toEqual([])
  })

  it('글자를 담는 요소(버튼·배지·칩·토스트)의 면 색은 세지 않는다 — 상태 글자("완료"·"실패")가 함께 바뀐다', () => {
    const css = [".loading-button[data-status='success'] { background: var(--loading-button-success, #13795b); }", ".loading-button[data-status='error'] { background: var(--loading-button-error, #c8341f); }", '.badge--ok { background: #13795b; }', '.badge--error { background: #c8341f; }'].join('\n')
    expect(found('button.css', css)).toEqual([])
  })

  it('국내 등락 빨강 ↔ 파랑은 세 유형 모두에서 멀어 조용하다', () => {
    const css = [...DEFS, '.bar.is-rise { background: var(--color-rise); }', '.bar.is-fall { background: var(--color-fall); }'].join('\n')
    expect(found('bar.css', css)).toEqual([])
  })

  it('뜻 단어를 뺀 선택자가 다르면 같은 요소의 두 상태가 아니라 비교하지 않는다', () => {
    const css = [...DEFS, '.price-up { background: var(--color-success); }', '.loss-banner { background: var(--color-danger); }'].join('\n')
    expect(found('a.css', css)).toEqual([])
  })

  it('이름으로 짝을 짓지 못하면 판단하지 않는다 — 임의의 두 색을 비교하지 않는다', () => {
    expect(found('a.css', '.a { background: #c8341f; }\n.b { background: #13795b; }')).toEqual([])
    // 등락 색과 오류 빨강은 뜻 짝이 아니다(둘 다 빨강이어도)
    expect(found('b.css', ':root { --color-rise: #d0262d; --color-danger: #c8341f; }')).toEqual([])
  })

  it('옅은 바탕 짝(밝기 0.9 이상)은 뜻을 싣는 표시가 아니라 면이라 세지 않는다', () => {
    expect(found('a.css', ':root {\n  --color-danger-soft: #fdecea;\n  --color-success-soft: #e8f5ee;\n}')).toEqual([])
  })

  it('React Native StyleSheet의 색 짝도 읽는다 — 이름(dotUp·dotDown)에서 뜻을 찾는다', () => {
    const text = "import { StyleSheet } from 'react-native'\n\nexport const styles = StyleSheet.create({\n  dotUp: { backgroundColor: '#13795b' },\n  dotDown: { backgroundColor: '#d0262d' },\n})\n"
    const findings = found('Trend.tsx', text)
    expect(findings.map((f) => f.line)).toEqual([5])
  })

  it('다른 신호를 이미 두었으면 예외 주석으로 끈다', () => {
    const css = [...DEFS, '.status-dot.is-ok { background: var(--color-success); }', '/* layout-audit-ignore: cvd-pair — 점 옆에 상태 글자가 있다 */', '.status-dot.is-error { background: var(--color-danger); }'].join('\n')
    expect(found('status.css', css)).toEqual([])
  })

  it('새 보상 색 세 값을 그림 면에 나란히 써도 조용하다', () => {
    const tokens = readFileSync(resolve(process.cwd(), '../skills/suta/patterns/layout-principles/assets/layout-tokens.css'), 'utf8')
    const css = `${tokens}\n.medal--gold { background: var(--color-reward); }\n.medal--silver { background: var(--color-reward-silver); }\n.medal--bronze { background: var(--color-reward-bronze); }`
    expect(found('medal.css', css)).toEqual([])
  })

  it('잉크(이름에 ink)는 채움 위 아이콘·숫자의 색이라 짝에서 뺀다 — 정의에서 서로 가까워도 조용하다', () => {
    // 일부러 가까운 세 잉크 — 구별은 원판(채움)이 하고, 잉크는 그 위 글자색이다
    const css = [':root {', '  --color-reward-ink: #4a3000;', '  --color-reward-silver-ink: #463000;', '  --color-reward-bronze-ink: #4a2c00;', '}'].join('\n')
    expect(found('tokens.css', css)).toEqual([])
  })

  it('원판 위 아이콘을 같은 계열 잉크로 그려도(fill) 조용하다 — 1~3위는 원판 채움이 가른다', () => {
    const tokens = readFileSync(resolve(process.cwd(), '../skills/suta/patterns/layout-principles/assets/layout-tokens.css'), 'utf8')
    const css = [
      tokens,
      '.medal--gold { background: var(--color-reward); }',
      '.medal--gold svg { fill: var(--color-reward-ink); }',
      '.medal--silver { background: var(--color-reward-silver); }',
      '.medal--silver svg { fill: var(--color-reward-silver-ink); }',
      '.medal--bronze { background: var(--color-reward-bronze); }',
      '.medal--bronze svg { fill: var(--color-reward-bronze-ink); }',
    ].join('\n')
    expect(found('medal.css', css)).toEqual([])
  })

  it('잉크를 빼도 채움 짝은 그대로 잰다 — 옛 금·동 채움은 여전히 알린다', () => {
    const css = [':root {', '  --color-reward: #b07d00;', '  --color-reward-bronze: #a8662b;', '  --color-reward-ink: #6b4100;', '  --color-reward-bronze-ink: #4d1f00;', '}'].join('\n')
    const findings = found('tokens.css', css)
    expect(findings).toHaveLength(1)
    expect(findings[0].lines).toEqual([2, 3])
  })

  it('다크 모드의 --color-on-* 전경 잉크와 --color-*-soft 배경 면 변수는 cvd-pair에서 빼고, 일반 변수·리터럴 짝은 그대로 잡는다', () => {
    const tokens = [
      '[data-theme="dark"] {',
      '  --color-success-soft: #182f23;',
      '  --color-on-success: #07170e;',
      '  --color-danger-soft: #3b1f1e;',
      '  --color-on-danger: #240808;',
      '}',
      '.dot.is-ok { background: var(--color-success-soft); }',
      '.dot.is-error { background: var(--color-danger-soft); }',
      '.dot-icon.is-ok svg { fill: var(--color-on-success); }',
      '.dot-icon.is-error svg { fill: var(--color-on-danger); }',
    ].join('\n')
    expect(found('dark-tokens.css', tokens)).toEqual([])

    const raw = [
      '.status-dot.is-ok { background: #182f23; }',
      '.status-dot.is-error { background: #3b1f1e; }',
    ].join('\n')
    expect(found('raw-dark.css', raw).map((f) => f.line)).toEqual([2])
  })
})

describe('auditLayout — 글자 앞 색 점으로 표시한 상태 (status-dot)', () => {
  const page = ({ css, body }: { css: string; body: string }) => `<!doctype html><html><head><style>${css}</style></head><body>${body}</body></html>`
  const found = (text: string, file = 'index.html') => audit(file, text).filter((f) => f.rule === 'status-dot')

  it('글자 앞 ::before의 작은 유채색 원을 알린다 — warn이고 사용 문제가 아니라 취향이다(글자가 뜻을 전한다)', () => {
    const css = '.status { font-size: 14px; }\n.status::before { display: inline-block; width: 8px; height: 8px; margin-right: 6px; border-radius: 50%; background: #16a34a; content: ""; }'
    const findings = found(css, 'a.css')
    expect(findings).toHaveLength(1)
    expect(findings[0].severity).toBe('warn')
    expect(findings[0].line).toBe(2)
    expect(findings[0].fix).toMatch(/칩/)
  })

  it('토큰 사슬 색(var(--color-danger, #c8341f))·알약 반경(999px)·논리 크기 속성도 같은 꼴로 본다', () => {
    const css = '.state[data-attention]::before { inline-size: 6px; block-size: 6px; border-radius: var(--radius-full, 999px); background: var(--kit-attention, var(--color-danger, #c8341f)); content: ""; }'
    expect(found(css, 'a.css')).toHaveLength(1)
  })

  it('점 요소 바로 뒤에 글자가 오는 마크업을 알린다 — 마크업 줄에', () => {
    const html = page({ css: '.dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #f59e0b; }', body: '<ul>\n<li><span class="dot"></span>배송 준비 중</li>\n</ul>' })
    const findings = found(html)
    expect(findings).toHaveLength(1)
    expect(findings[0].line).toBe(2)
  })

  it('Tailwind의 작은 원(w-2 h-2 rounded-full bg-색) 뒤에 글자·식이 오면 알린다', () => {
    const tsx = 'export const S = ({ s }) => (\n  <p className="flex items-center gap-1.5">\n    <span className="h-2 w-2 rounded-full bg-emerald-500" />\n    {s}\n  </p>\n)'
    const findings = found(tsx, 'S.tsx')
    expect(findings).toHaveLength(1)
    expect(findings[0].line).toBe(3)
    expect(found('export const S = () => (<span><span className="size-1.5 rounded-full bg-red-500"></span>취소됨</span>)', 'S.tsx')).toHaveLength(1)
  })

  it('모양(.dot)과 색(.dot--ok — 폴백 없는 변수)이 다른 규칙에 나뉘어 있어도 함께 본다(BEM 변형)', () => {
    const html = page({
      css: '.dot { display: inline-block; width: 7px; height: 7px; border-radius: 999px; }\n.dot--ok { background: var(--ok-art); }\n.dot--now { background: var(--title); }',
      body: '<p><span class="st"><span class="dot dot--ok"></span>배달 완료</span></p>\n<p><span class="dot dot--now"></span>조리 중이에요</p>',
    })
    expect(found(html).map((f) => f.line)).toEqual([3, 4]) // <style> 세 줄 뒤의 마크업 두 줄
    // 색이 없거나 회색 글자 변수(--color-text-tertiary)인 점은 가운뎃점이라 조용하다
    const quiet = page({ css: '.sep { display: inline-block; width: 4px; height: 4px; border-radius: 50%; background: var(--color-text-tertiary); }', body: '<p>18:42<span class="sep"></span>포장</p>' })
    expect(found(quiet)).toEqual([])
  })

  it('CSS만 있을 때는 이름이 상태(status·state)인 점만 알린다 — 쓰는 곳을 모르는 .dot은 조용하다', () => {
    expect(found('.status-dot { width: 8px; height: 8px; border-radius: 50%; background: #22c55e; }', 'a.css')).toHaveLength(1)
    expect(found('.dot { width: 8px; height: 8px; border-radius: 50%; background: #22c55e; }', 'a.css')).toEqual([])
  })

  it('무채색 점(메타 사이 가운뎃점)·큰 원(12px 이상)·떠 있는 점(absolute — 아이콘 위 배지·아바타 위 접속 표시)은 조용하다', () => {
    expect(found('.meta::before { width: 4px; height: 4px; border-radius: 50%; background: #9e9e9e; content: ""; }', 'a.css')).toEqual([])
    expect(found('.status::before { width: 12px; height: 12px; border-radius: 50%; background: #16a34a; content: ""; }', 'a.css')).toEqual([])
    expect(found('.status::before { position: absolute; top: 0; right: 0; width: 8px; height: 8px; border-radius: 50%; background: #c8341f; content: ""; }', 'a.css')).toEqual([])
  })

  it('점이 상태가 아닌 자리는 조용하다 — 캐러셀 페이지 점·안 읽음 배지·스위치·라디오·타임라인 마디·차트 범례·목록 글머리', () => {
    const dot = 'width: 8px; height: 8px; border-radius: 50%; background: #2563eb; content: "";'
    for (const selector of ['.carousel-dot', '.pagination span::before', '.unread-badge::before', '.switch-thumb::before', '.radio-input:checked::before', '.timeline-item::before', '.chart-legend li::before', '.legend-swatch::before', 'ul.features li::before', '.step::before']) {
      expect(found(`${selector} { ${dot} }`, 'a.css'), selector).toEqual([])
    }
    // 캐러셀 점 버튼 — 뒤에 글자가 아니라 다음 버튼이 온다
    expect(found('export const D = () => (<div><button className="h-2 w-2 rounded-full bg-blue-500" aria-label="1번째" /><button className="h-2 w-2 rounded-full bg-gray-300" aria-label="2번째" /></div>)', 'D.tsx')).toEqual([])
    // 차트 범례 — 조상의 이름이 범례다
    expect(found('export const L = () => (<ul className="chart-legend"><li><span className="h-2.5 w-2.5 rounded-full bg-blue-500" />매출</li></ul>)', 'L.tsx')).toEqual([])
    // 안 읽음 점 — 뒤에 글자가 아니라 블록(제목 묶음)이 온다
    expect(found('export const N = () => (<li><span className="h-2 w-2 rounded-full bg-red-500" aria-label="안 읽음" /><div><b>새 주문</b></div></li>)', 'N.tsx')).toEqual([])
  })

  it('무시 주석이 있으면 건너뛴다', () => {
    const css = '/* layout-audit-ignore: status-dot — 지도 범례의 노선 색 */\n.line-tag::before { width: 8px; height: 8px; border-radius: 50%; background: #16a34a; content: ""; }'
    expect(found(css, 'a.css')).toEqual([])
  })
})

describe('auditLayout — 상태·등급 값의 강조색 채움 (filled-status)', () => {
  const found = (text: string, file = 'a.css') => audit(file, text).filter((f) => f.rule === 'filled-status')

  it('이름이 상태인 요소를 거의 검정으로 채우고 흰 글자를 얹으면 알린다 — warn이고 취향이다(목록 행의 상태 선택 "진행 중")', () => {
    const css = '.status { height: 44px; border: 1px solid transparent; }\n.status.s-doing { background-color: #1c1c1c; color: #fff; }'
    const findings = found(css)
    expect(findings).toHaveLength(1)
    expect(findings[0].severity).toBe('warn')
    expect(findings[0].line).toBe(2)
    expect(findings[0].fix).toMatch(/윤곽선/)
    expect(findings[0].fix).toMatch(/예외/)
  })

  it('강조색 변수로 채운 등급 칩(VIP)도 — 파일 안 변수 정의를 따라가 거의 검정이면 같다', () => {
    const css = ':root { --accent: #1c1c1c; }\n.chip { padding: 0 8px; background: #f3f3f3; }\n.chip--vip { background: var(--accent); color: #fff; }'
    const findings = found(css)
    expect(findings.map((f) => f.line)).toEqual([3])
  })

  it('브랜드 강조색(보라)으로 채운 상태 배지도 — 강조색 이름의 변수면 값을 몰라도 강조색 채움이다', () => {
    expect(found('.order-state { background: var(--color-primary); color: var(--color-on-primary); }')).toHaveLength(1)
    expect(found('.member-tier { background-color: var(--brand, #5b5bd6); color: white; }')).toHaveLength(1)
    expect(found('.grade-badge { background: #111; color: #fafafa; }')).toHaveLength(1)
    // 기본 톤의 강조색은 파랑이다 — 안내가 거의 검정만 말하면 파란 칩을 만든 사람이 자기 화면 이야기로 읽지 않는다
    const [blue] = found(':root { --color-accent: #0270ef; }\n.order-status { background: var(--color-accent); color: #fff; }')
    expect(blue.message).toMatch(/강조색이나 거의 검정으로 채우고/)
  })

  it('행 안의 상태 선택(select)을 검정으로 채우면 알린다', () => {
    expect(found('select.row-status { background: #1c1c1c; color: #fff; }')).toHaveLength(1)
    expect(found('.task select { background-color: rgb(28 28 28); color: #ffffff; }')).toHaveLength(1)
  })

  it('고른 것(aria-pressed·aria-selected·aria-current·:checked·is-active)은 조용하다 — 고른 칩·탭은 채움이 맞다', () => {
    for (const selector of ['.state-tab[aria-selected="true"]', '.status-chip[aria-pressed="true"]', '.level-filter[aria-current="page"]', '.status-option:checked + label', '.tier-chip.is-active', '.status-chip.selected']) {
      expect(found(`${selector} { background: #1c1c1c; color: #fff; }`), selector).toEqual([])
    }
  })

  it('옅은 회색 칩·윤곽선·빨강 글자·채움만 있고 흰 글자가 없는 것은 조용하다', () => {
    expect(found('.status { background: #f3f3f3; color: #1c1c1c; }')).toEqual([])
    expect(found('.status--review { border: 1px solid #1c1c1c; background: #fff; color: #1c1c1c; }')).toEqual([])
    expect(found('.status--late { color: #c8341f; font-weight: 700; }')).toEqual([])
    expect(found('.state-bar { background: #1c1c1c; }')).toEqual([])
  })

  it('주 행동 버튼·순위·개수 표식·이름이 상태가 아닌 요소는 조용하다', () => {
    for (const selector of ['.btn-primary', '.kit-button', '.kit-cell-rank', '.cart-count', '.badge', '.chip--hot', '.statement', '.estate-card']) {
      expect(found(`${selector} { background: #1c1c1c; color: #fff; }`), selector).toEqual([])
    }
  })

  it('누름 상태를 보이는 버튼(press-state·button-state)과 어두운 테마의 면(--surface 등)은 조용하다', () => {
    expect(found('.press-state-fill { background: var(--color-accent); color: var(--color-on-accent); }')).toEqual([])
    expect(found('.button-state--loading { background: #1c1c1c; color: #fff; }')).toEqual([])
    // 데모 셸처럼 어두운 테마 — 면 변수가 어두운 값이라 select가 검정 바탕 + 밝은 글자가 된다
    expect(found(':root { --surface: #1b1e24; --text: #f2f2f2; }\n.controls select { background: var(--surface); color: var(--text); }')).toEqual([])
    expect(found('[data-theme="dark"] .status { background: #111; color: #fff; }')).toEqual([])
  })

  it('::before·::after(막대·점 같은 그림)는 조용하다', () => {
    expect(found('.status::before { background: #1c1c1c; color: #fff; content: ""; }')).toEqual([])
  })

  it('HTML의 <style> 안에서도 본다', () => {
    const html = '<!doctype html><html><head><style>\n:root { --ink: #1c1c1c; }\n.status.s-doing { background-color: var(--ink); color: #fff; }\n</style></head><body></body></html>'
    expect(found(html, 'index.html').map((f) => f.line)).toEqual([3])
  })

  it('무시 주석이 있으면 건너뛴다', () => {
    const css = '/* layout-audit-ignore: filled-status — 브랜드 가이드가 VIP 칩을 채움으로 정했다 */\n.chip--vip { background: #1c1c1c; color: #fff; }'
    expect(found(css)).toEqual([])
  })
})

describe('auditLayout — 서비스의 꼴이 정한 반경 벌 (radius-variety·nested-card·status-dot)', () => {
  // 꼴 명령(scripts/identity.mjs)이 내는 CSS 그대로 — 값을 여기에 다시 적으면 벌이 바뀌어도 테스트가 모른다
  const setOf = (corner: CornerId) => formatIdentityCss({ name: '모아살림', identity: pickIdentity({ name: '모아살림', fixed: { corner } }) })
  const pageOf = ({ css, body = '<main></main>' }: { css: string; body?: string }) => `<!doctype html>\n<html lang="ko"><head><style>\n${css}\n</style></head>\n<body>${body}</body></html>`
  const radii = (values: string[]) => values.map((value, i) => `.r${i} { border-radius: ${value}; }`).join('\n')
  const varietyOf = (findings: Findings) => findings.find((f) => f.rule === 'radius-variety')
  const variety = (text: string, file = 'a.css') => varietyOf(audit(file, text))
  const TOKENS_CSS = readFileSync(resolve(process.cwd(), '../skills/suta/patterns/layout-principles/assets/layout-tokens.css'), 'utf8')
  // 부품을 옮긴 화면의 사슬 — 공개 변수 → 역할 이름 → 바탕 토큰 → 기본값, 그리고 큰 반경을 누르는 min()
  const CHAINS = radii([
    'var(--kit-button-radius, var(--radius-button, var(--radius-control, 8px)))',
    'var(--kit-field-radius, var(--radius-control, 8px))',
    'var(--kit-cta-radius, var(--radius-cta, var(--radius-card, 12px)))',
    'var(--kit-photo-radius, var(--radius-media, var(--radius-tag, 6px)))',
    'min(var(--radius-media, var(--radius-tag, 6px)), 12px)',
    'min(var(--radius-button-small, var(--radius-tag, 6px)), 12px)',
    'min(var(--radius-tag, 6px), 6px)',
    'var(--radius-chip, var(--radius-full, 999px))',
    'var(--radius-card)',
    'var(--radius-surface)',
    'var(--radius-sheet) var(--radius-sheet) 0 0',
  ])

  it('각진·중간·둥근 벌을 선언한 파일은 그 벌의 값을 토큰으로 친다 — 사슬로 써도, 값을 바로 적어도 조용하다', () => {
    for (const corner of Object.keys(CORNERS) as CornerId[]) {
      const values = [...new Set(Object.values(CORNERS[corner].radius))].map((px) => `${px}px`)
      for (const css of [`${setOf(corner)}\n${radii(values)}`, `${setOf(corner)}\n${CHAINS}`]) {
        expect(variety(css), corner).toBeUndefined()
        expect(variety(pageOf({ css }), 'index.html'), corner).toBeUndefined()
      }
    }
  })

  it('아무 이름이나 선언해서는 피하지 못한다 — 알려진 역할 이름만 토큰이다', () => {
    const declared = ':root { --radius-foo: 20px; --my-radius: 28px; --radius: 18px; --radius-constructor: 14px; }'
    const finding = variety(`${declared}\n${radii(['8px', '12px', 'var(--radius-foo)', 'var(--my-radius)', 'var(--radius)', '14px'])}`)
    expect(finding?.message).toContain('토큰 밖 20px·28px·18px·14px')
    expect(finding?.fix).toContain('6·8·12·16·24')
  })

  it('벌을 선언하고 벌 밖의 값을 섞으면 알리고, 선언한 벌에서 가까운 값을 권한다', () => {
    const round = variety(`${setOf('round')}\n${radii(['8px', '12px', '20px', '28px', '10px', '14px'])}`)
    expect(round?.message).toContain('10px·14px')
    expect(round?.message).not.toContain('밖 20px')
    expect(round?.fix).toContain('8·12·20·24·28')
    expect(round?.fix).toContain('10px → 8px, 14px → 12px')
    expect(round?.fix).not.toContain('6·8·12·16·24')
    // 다른 벌의 값(기본 벌의 6·16)도 벌 밖이다
    expect(variety(`${setOf('round')}\n${radii(['8px', '12px', '20px', '6px', '16px'])}`)?.message).toContain('6px·16px')
    const square = variety(`${setOf('square')}\n${radii(['2px', '4px', '8px', '12px'])}`)
    expect(square?.fix).toContain('2·4·8')
    expect(square?.fix).toContain('12px → 8px')
  })

  it('사슬은 대체값이 아니라 선언한 값으로 센다 — 브라우저가 그 값을 쓴다', () => {
    const finding = variety(`${setOf('round')}\n${CHAINS}\n.x { border-radius: 10px; }`)
    // 버튼·주 버튼·칩은 알약, 입력칸 12, 사진·카드 20, 채운 덩어리 24, 시트 28 + 섞인 10. 눌러 만든 값(min)은 파생값이라 빠진다
    expect(finding?.message).toContain('5종(12px·20px·24px·28px·10px)')
  })

  it('토큰 파일이 따로 있으면 역할 이름은 기본값으로 읽는다', () => {
    const names = ['tag', 'control', 'card', 'surface', 'sheet', 'full', ...Object.keys(RADIUS_ROLE)].map((name) => `var(--radius-${name})`)
    expect(variety(radii(names))).toBeUndefined()
    // button·panel은 control(8), cta는 card(12), button-small·media는 tag(6), chip·mark는 알약 — 종류가 늘지 않는다
    expect(variety(radii([...names, '10px']))?.message).toContain('6종(6px·8px·12px·16px·24px·10px)')
  })

  it('일부 역할만 선언하면 나머지는 기본 토큰이다', () => {
    const own = ':root { --radius-control: 10px; }'
    expect(variety(`${own}\n${radii(['6px', 'var(--radius-control)', '12px', '16px', '8px'])}`)).toBeUndefined()
    // 선언하지 않은 button은 control을 따른다
    expect(variety(`${own}\n${radii(['6px', 'var(--radius-button, var(--radius-control, 8px))', '12px', '14px'])}`)?.message).toContain('4종(6px·10px·12px·14px) — 토큰 밖 14px')
  })

  it('한 파일에 토큰 파일과 벌을 함께 두면 뒤에 덮어쓴 벌이 이긴다', () => {
    expect(variety(`${TOKENS_CSS}\n${setOf('round')}\n${CHAINS}\n${radii(['20px', '28px'])}`)).toBeUndefined()
    expect(variety(`${TOKENS_CSS}\n${setOf('round')}\n${CHAINS}\n.x { border-radius: 16px; }`)?.fix).toContain('8·12·20·24·28')
    expect(variety(`${TOKENS_CSS}\n${CHAINS}`)).toBeUndefined()
  })

  it('화면 바탕 부품을 벌과 함께 한 파일에 옮겨도 반경·상자 warn이 없다 — 세 벌 모두', () => {
    const kit = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
    const parts = readdirSync(kit).filter((name) => name.endsWith('.css')).map((name) => readFileSync(join(kit, name), 'utf8')).join('\n')
    for (const corner of Object.keys(CORNERS) as CornerId[]) {
      const found = audit('index.html', pageOf({ css: [TOKENS_CSS, setOf(corner), parts].join('\n') })).filter((f) => /^(radius-variety|nested-card|status-dot)$/.test(f.rule))
      expect({ corner, found: found.map((f) => `${f.line} ${f.message}`) }).toEqual({ corner, found: [] })
    }
  })

  it('벌을 다른 파일(identity.css)에 두고 함께 검사하면 그 벌로 본다', () => {
    const app = { file: 'src/app.css', text: radii(['8px', '12px', '20px', '28px']) }
    const set = { file: 'src/identity.css', text: setOf('round') }
    const tokens = { file: 'src/layout-tokens.css', text: TOKENS_CSS }
    expect(varietyOf(auditLayout([app]))).toBeDefined()
    expect(varietyOf(auditLayout([app, set, tokens]))).toBeUndefined()
    const mixed = { ...app, text: `${app.text}\n.x { border-radius: 14px; }` }
    expect(varietyOf(auditLayout([mixed, set, tokens]))?.fix).toContain('14px → 12px')
  })

  it('토큰과 부품을 한 파일(globals.css)에 두고 벌만 따로 두어도 그 벌로 본다 — 기본값 그대로인 선언은 다른 파일의 벌에 진다', () => {
    const set = { file: 'src/identity.css', text: setOf('round') }
    const globals = (values: string[]) => ({ file: 'src/globals.css', text: `${TOKENS_CSS}\n${CHAINS}\n${radii(values)}` })
    expect(varietyOf(auditLayout([globals(['20px', '28px']), set]))).toBeUndefined()
    const mixed = varietyOf(auditLayout([globals(['6px', '16px']), set]))
    expect(mixed?.message).toContain('선언한 벌 밖 6px·16px')
    expect(mixed?.fix).toContain('8·12·20·24·28')
    // 파일 스스로 바꾼 값은 다른 파일의 벌보다 앞선다
    const own = { file: 'src/globals.css', text: `${setOf('square')}\n${radii(['2px', '4px', '8px'])}` }
    expect(varietyOf(auditLayout([own, set]))).toBeUndefined()
  })

  it('고른 벌이 기본값과 다르면 벌 밖 값 하나부터 알린다 — 각진·둥근 벌은 값이 적어 4종에 닿지 않는다', () => {
    expect(variety(`${setOf('square')}\n${radii(['4px', '12px'])}`)?.message).toContain('선언한 벌 밖 12px')
    expect(variety(`${setOf('round')}\n${radii(['var(--radius-button)', '10px'])}`)?.fix).toContain('10px → ')
    // 얇은 막대의 끝·원·눌러 만든 값은 여전히 세지 않는다
    expect(variety(`${setOf('square')}\n${CHAINS}\n.bar { block-size: 4px; border-radius: 2px; }\n.dot { border-radius: 50%; }`)).toBeUndefined()
    // 중간 벌은 토큰 기본값이라 지금까지의 문턱(4종)을 쓴다
    expect(variety(`${setOf('soft')}\n${radii(['8px', '10px'])}`)).toBeUndefined()
  })

  it('획이 가는 글꼴에 맞춰 한 단계 올린 굵기는 원래 단계로 센다 — 보정을 되돌리라고 권하지 않는다', () => {
    const rulesOf = (weights: string) => `:root { ${weights} }\n${Array.from({ length: 12 }, (_, i) => `.t${i} { font-size: 16px; font-weight: var(--weight-${i < 9 ? 'medium' : 'semibold'}); }`).join('\n')}`
    expect(rules(audit('a.css', rulesOf('--weight-medium: 600; --weight-semibold: 700; --weight-bold: 800; --weight-extrabold: 900;')))).not.toContain('bold-overuse')
    // 보정이 아니라 이름까지 굵힌 화면은 그대로 알린다
    expect(rules(audit('a.css', rulesOf('--weight-medium: 700; --weight-semibold: 700;')))).toContain('bold-overuse')
  })

  it('토큰을 min()으로 누른 값은 calc()처럼 파생값이고, 토큰 없는 min()은 계산한 값으로 센다', () => {
    const roles = ['6px', '8px', '12px']
    // 네모 체크 상자의 6, 작은 사진의 상한 12 — 식의 글자가 종류로 세어지지 않는다
    const capped = ['min(var(--radius-media, var(--radius-tag, 6px)), 12px)', 'min(var(--radius-tag, 6px), 5px)', 'max(0px, calc(var(--radius-card, 12px) - 4px))']
    expect(variety(radii([...roles, ...capped, '10px']))?.message).toContain('4종(6px·8px·12px·10px)')
    expect(variety(`:root { --_photo: min(var(--radius-media, 6px), 5px); }\n${radii([...roles, 'var(--_photo)'])}`)).toBeUndefined()
    expect(variety(radii([...roles, 'min(10px, 40px)']))?.message).toContain('토큰 밖 10px')
  })

  it('모두 알약인 벌, 값을 모르는 선언에서도 멈추지 않는다', () => {
    const pill = `:root { ${['tag', 'control', 'card', 'surface', 'sheet'].map((name) => `--radius-${name}: 999px;`).join(' ')} }`
    expect(variety(`${pill}\n${radii(['6px', '8px', '12px', '10px'])}`)?.fix).toContain('10px → 8px')
    const loop = ':root { --radius-card: var(--radius-surface); --radius-surface: var(--radius-card); --radius-tag: calc(2px * 2); }'
    expect(() => variety(`${loop}\n${radii(['6px', '8px', 'var(--radius-card)', 'var(--radius-tag)', '10px'])}`)).not.toThrow()
  })

  it('고칠 방법은 역할 이름과 그 벌의 값을 함께 든다', () => {
    const base = variety(radii(['6px', '8px', '12px', '10px']))?.fix
    for (const part of ['tag 6', 'control 8', 'button 8', 'cta 12', 'media 6', 'panel 8', 'surface 16', 'sheet 24', 'chip 알약']) expect(base).toContain(part)
    const round = variety(`${setOf('round')}\n${radii(['8px', '12px', '20px', '10px'])}`)?.fix
    for (const part of ['tag 8', 'control 12', 'button 알약', 'cta 알약', 'media 20', 'sheet 28']) expect(round).toContain(part)
  })

  it('버튼·칩·분류 원의 역할 이름으로 둥글린 요소는 상자가 아니다 — 어느 벌에서도 카드 안의 칸을 nested-card로 세지 않는다', () => {
    const card = '.card { border-radius: var(--radius-card); background: #fff; }'
    const inner = (radius: string) => `.card .filter { padding: 0 12px; background: #f2f2f2; border-radius: ${radius}; }`
    // 각진 벌의 칩·버튼은 4px라 모양만 보면 상자와 같다 — 역할 이름으로 가른다
    for (const css of [card, ...(Object.keys(CORNERS) as CornerId[]).map((corner) => `${setOf(corner)}\n${card}`)]) {
      for (const radius of ['var(--radius-chip)', 'var(--radius-mark)', 'var(--kit-slot-radius, var(--radius-button, var(--radius-control, 8px)))', 'min(var(--radius-button-small, var(--radius-tag, 6px)), 12px)', 'max(0px, calc(var(--radius-button, var(--radius-control, 8px)) - 2px))']) {
        expect(rules(audit('a.css', `${css}\n${inner(radius)}`)), radius).not.toContain('nested-card')
      }
      // 회색 상자·업무 화면의 카드·사진 틀은 여전히 상자다
      for (const radius of ['var(--radius-card)', 'var(--radius-panel, var(--radius-control, 8px))', 'min(var(--radius-media, 6px), 12px)', 'calc(var(--radius-surface) - 4px)']) {
        expect(rules(audit('a.css', `${css}\n${inner(radius)}`)), radius).toContain('nested-card')
      }
    }
  })

  it('Tailwind 임의값으로 쓴 역할 이름도 같은 기준으로 본다', () => {
    const jsx = (radius: string) => `<div className="rounded-[var(--radius-card)] bg-white"><span className="h-9 ${radius} bg-gray-100 px-3">잔치국수</span></div>`
    for (const radius of ['rounded-[var(--radius-chip)]', 'rounded-(--radius-chip)', 'rounded-[var(--radius-full)]']) expect(rules(audit('a.tsx', jsx(radius))), radius).not.toContain('nested-card')
    for (const radius of ['rounded-[var(--radius-panel)]', 'rounded-(--radius-panel)', 'rounded-[8px]', 'rounded-[var(--app-radius)]']) expect(rules(audit('a.tsx', jsx(radius))), radius).toContain('nested-card')
  })

  it('역할 이름으로 둥글린 색 점도 상태 점으로 본다', () => {
    const css = (radius: string) => `.status::before { width: 8px; height: 8px; border-radius: ${radius}; background: #16a34a; content: ""; }`
    for (const radius of ['var(--radius-mark)', 'var(--radius-mark, var(--radius-full, 999px))']) expect(rules(audit('a.css', css(radius))), radius).toContain('status-dot')
  })
})
