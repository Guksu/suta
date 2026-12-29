import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { movingOf, pickCss, usedFiles, wordsOf } from '../../../skills/suta/scripts/kitCssCore'
import { pickIdentity, type Identity } from '@skills/layout-principles/assets/identity'

const pick = ({ css, html }: { css: string; html: string }) => pickCss({ css, words: wordsOf([html]) }).replace(/\s+/g, ' ').trim()

describe('pickCss — 화면이 쓰는 규칙만 남긴다', () => {
  it('쓰지 않은 클래스의 규칙을 빼고 쓴 것은 그대로 둔다', () => {
    const css = '.kit-a { color: red; }\n.kit-b { color: blue; }'
    expect(pick({ css, html: '<p class="kit-a x">' })).toBe('.kit-a { color: red; }')
  })

  it('이름의 일부만 같은 클래스는 쓰지 않은 것으로 본다', () => {
    expect(pick({ css: '.kit-site { top: 0; }', html: '<p class="kit-site-head">' })).toBe('')
  })

  it('선택자 묶음에서는 쓴 것만 남긴다', () => {
    const css = '.kit-a, .kit-b > b, .kit-c .kit-a { margin: 0; }'
    expect(pick({ css, html: '<p class="kit-a">' })).toBe('.kit-a { margin: 0; }')
  })

  it('클래스가 없는 선택자(html·:root·*)는 남긴다', () => {
    const css = ':root { --x: 1px; }\nhtml:has(.kit-bar) { scroll-padding: 1px; }\nhtml { color: red; }'
    expect(pick({ css, html: '<main>' })).toBe(':root { --x: 1px; } html { color: red; }')
  })

  it(':is()·:where()·:has()는 하나라도 쓰면 남기고, :not() 안은 따지지 않는다', () => {
    const css = [
      ':is(.kit-a, .kit-b) p { top: 0; }',
      ':where(.kit-b, .kit-c) p { top: 1px; }',
      '.kit-a:not(.kit-b) { top: 2px; }',
      '.kit-a:has(> .kit-b) { top: 3px; }',
      '.kit-a:nth-child(2 of .kit-a) { top: 4px; }',
    ].join('\n')
    expect(pick({ css, html: '<p class="kit-a">' })).toBe(
      ':is(.kit-a, .kit-b) p { top: 0; } .kit-a:not(.kit-b) { top: 2px; } .kit-a:nth-child(2 of .kit-a) { top: 4px; }',
    )
  })

  it('글로 적힌 적 없는 data 값의 꼴은 뺀다 — 첫 화면 열한 꼴 가운데 쓴 것 하나만', () => {
    const css = ".kit-hero[data-layout='shelf'] { top: 0; }\n.kit-hero[data-layout='photo'] { top: 1px; }\n.kit-hero[data-on] { top: 2px; }"
    expect(pick({ css, html: '<section class="kit-hero" data-layout="shelf">' })).toBe(
      ".kit-hero[data-layout='shelf'] { top: 0; } .kit-hero[data-on] { top: 2px; }",
    )
  })

  it('문자열 속 마크업의 이스케이프된 따옴표(\\")에 든 값도 쓴 것이다', () => {
    const css = ".kit-hero[data-layout='card'] { top: 0; }"
    expect(pick({ css, html: String.raw`root.innerHTML = "<section class=\"kit-hero\" data-layout=\"card\">"` })).toContain('top: 0')
  })

  it('스크립트가 만드는 값도 글로 적혀 있으면 쓴 것이다', () => {
    const css = ".kit-row[data-state='done'] { top: 0; }"
    expect(pick({ css, html: "<li class=\"kit-row\"><script>row.dataset.state = ok ? 'done' : 'wait'</script>" })).toContain('done')
  })

  it("앞부분만 견주는 속성([data-layout^='p'])은 값을 따지지 않는다", () => {
    expect(pick({ css: ".kit-a[data-layout^='p'] { top: 0; }", html: '<p class="kit-a">' })).toContain('top: 0')
  })

  it('@media·@container 안도 고르고, 남은 것이 없으면 껍데기째 뺀다', () => {
    const css = [
      '@container kit (min-width: 901px) { .kit-a { top: 0; } .kit-b { top: 1px; } }',
      '@media (prefers-reduced-motion: reduce) { .kit-b { transition: none; } }',
    ].join('\n')
    expect(pick({ css, html: '<p class="kit-a">' })).toBe('@container kit (min-width: 901px) { .kit-a { top: 0; } }')
  })

  it('안에 든 규칙(&)도 고른다', () => {
    const css = '.kit-a { top: 0; &:hover { top: 1px; } &.kit-b { top: 2px; } .kit-c { top: 3px; } @container kit (min-width: 9px) { top: 4px; } }'
    expect(pick({ css, html: '<p class="kit-a">' })).toBe('.kit-a { top: 0; &:hover { top: 1px; } @container kit (min-width: 9px) { top: 4px; } }')
  })

  it('쓰는 움직임의 @keyframes만 남기고, @font-face·@property는 남긴다', () => {
    const css = [
      '@keyframes rise { from { opacity: 0; } to { opacity: 1; } }',
      '@keyframes sink { from { opacity: 1; } }',
      "@font-face { font-family: 'X'; src: url('x.woff2'); }",
      '@property --x { syntax: "<number>"; inherits: false; initial-value: 0; }',
      '.kit-a { animation: rise 1s; }',
      '.kit-b { animation: sink 1s; }',
    ].join('\n')
    const out = pick({ css, html: '<p class="kit-a">' })
    expect(out).toContain('@keyframes rise')
    expect(out).not.toContain('sink')
    expect(out).toContain('@font-face')
    expect(out).toContain('@property --x')
  })

  it('화면이 제 CSS에서 부른 움직임과 다른 부품 파일이 부른 움직임의 @keyframes도 남긴다', () => {
    const css = '@keyframes rise { to { opacity: 1; } }\n@keyframes sink { to { opacity: 0; } }\n.kit-b { animation: rise 1s; }'
    expect(pick({ css, html: '<style>.hero { animation: rise 1s }</style>' })).toBe('@keyframes rise { to { opacity: 1; } }')
    // 시트의 파일이 정한 움직임을 지도의 파일이 빌려 쓴다
    const words = wordsOf(['<p class="kit-map">'])
    const moving = movingOf({ css: '.kit-map { animation: sink 1s; }\n.kit-b { animation: rise 1s; }', words })
    expect(pickCss({ css, words, moving }).trim()).toBe('@keyframes sink { to { opacity: 0; } }')
  })

  it('검사 예외 주석은 규칙과 함께 남기고 나머지 주석은 뺀다', () => {
    const css = [
      '/* layout-audit-ignore-file: font-size-variety — 두 화면이 한 파일이다 */',
      '/* 설명 */',
      '/* layout-audit-ignore: tiny-text — 낭독용 */',
      '.kit-a {',
      '  /* 왜 이런가 */',
      '  top: 0; /* layout-audit-ignore: spacing-off-scale — 광학 보정 */',
      '}',
      '/* motion-audit-ignore: infinite-animation — 로딩 */',
      '.kit-b { top: 1px; }',
    ].join('\n')
    const out = pickCss({ css, words: wordsOf(['<p class="kit-a">']) })
    expect(out).toContain('ignore-file: font-size-variety')
    expect(out).toContain('ignore: tiny-text')
    // 줄을 보고 건너뛰는 예외라 선언과 같은 줄에 남아야 한다
    expect(out).toMatch(/top: 0; \/\* layout-audit-ignore: spacing-off-scale/)
    expect(out).not.toContain('설명')
    expect(out).not.toContain('왜 이런가')
    expect(out).not.toContain('motion-audit-ignore')
  })

  it('문자열과 주소 안의 괄호·세미콜론에 속지 않는다', () => {
    const css = ".kit-a::before { content: '}; {'; background: url(data:image/svg+xml;utf8,<svg/>); }\n.kit-b { top: 0; }"
    expect(pick({ css, html: '<p class="kit-a">' })).toBe(".kit-a::before { content: '}; {'; background: url(data:image/svg+xml;utf8,<svg/>); }")
  })
})

describe('usedFiles — 화면이 쓰는 부품 파일만 고른다', () => {
  const base = { name: 'base', css: '.kit-screen { --a: 1; }\n.kit-button { top: 0; }' }
  const app = { name: 'app', css: '.kit-screen { --b: 1; }\n.kit-app-search { top: 0; }' }
  const desk = { name: 'desk', css: '.kit-screen { --c: 1; }\n.kit-desk-row { top: 0; }\n.kit-desk .kit-app-search { top: 1px; }\n.kit-desk-row .kit-button { top: 2px; }' }
  const names = (html: string) => usedFiles({ files: [base, app, desk], words: wordsOf([html]) }).map(({ name }) => name)

  it('파일마다 제 변수를 얹는 화면 틀은 바탕 파일만 부른다', () => {
    expect(names('<main class="kit-screen"><button class="kit-button">')).toEqual(['base'])
  })

  it('다른 파일이 정한 부품을 고쳐 쓰는 화면은 정한 파일까지 부른다', () => {
    expect(names('<main class="kit-screen kit-desk"><p class="kit-desk-row"><form class="kit-app-search">')).toEqual(['base', 'app', 'desk'])
  })

  it('값 하나로 꼴을 정하는 파일은 그 값을 쓴 화면이 부른다 — 클래스는 바탕 파일이 정해 이름만으로는 알 수 없다', () => {
    const site = { name: 'site', css: '.kit-site-hero { top: 0; }' }
    const heroes = { name: 'heroes', css: ".kit-site-hero[data-layout='card'] { top: 1px; }\n@container kit (min-width: 9px) { .kit-site-hero[data-layout=\"wide\"] { top: 2px; } }\n.kit-site-hero[data-on='true'] { top: 3px; }" }
    const called = (html: string) => usedFiles({ files: [site, heroes], words: wordsOf([html]) }).map(({ name }) => name)
    expect(called('<section class="kit-site-hero" data-layout="card">')).toEqual(['site', 'heroes'])
    expect(called('<section class="kit-site-hero" data-layout="wide">')).toEqual(['site', 'heroes'])
    expect(called('<section class="kit-site-hero" data-layout="photo">')).toEqual(['site'])
    expect(called('<section class="hero" data-layout="card">')).toEqual([])
  })

  it('서비스의 꼴 속성만으로 정하는 파일은 그 값을 붙인 화면이 부른다 — 클래스는 모두 다른 파일의 것이다', () => {
    const work = { name: 'work', css: '.kit-line { top: 0; }' }
    const look = { name: 'look', css: "[data-suta-desk='edge'] { --_pick: 1; }\n[data-suta-desk='edge'] .kit-line { top: 1px; }\n[data-layout='edge'] .kit-line { top: 2px; }" }
    const called = (html: string) => usedFiles({ files: [work, look], words: wordsOf([html]) }).map(({ name }) => name)
    expect(called('<main data-suta-desk="edge"><li class="kit-line">')).toEqual(['work', 'look'])
    expect(called('<main><li class="kit-line">')).toEqual(['work'])
    expect(called('<main data-suta-desk="ring"><li class="kit-line">')).toEqual(['work'])
  })

  it('값 없는 속성을 단 선택자가 공통 규칙이면 그 파일도 부른다 — 값마다의 꼴만 부르면 바탕이 빠진다', () => {
    const board = { name: 'board', css: '.kit-board[data-layout] { top: 0; }\n.kit-lane { top: 0; }' }
    const list = { name: 'list', css: ".kit-board[data-layout='queue'] { top: 1px; }\n.kit-queue-row { top: 0; }" }
    const called = (html: string) => usedFiles({ files: [board, list], words: wordsOf([html]) }).map(({ name }) => name)
    expect(called('<section class="kit-board" data-layout="queue"><li class="kit-queue-row">')).toEqual(['board', 'list'])
    // 홀로 정하는 파일이 있으면 그것이 바탕이다 — 고쳐 쓰는 다른 화면의 파일은 부르지 않는다
    const base = { name: 'base', css: '.kit-board { top: 0; }' }
    expect(usedFiles({ files: [base, board], words: wordsOf(['<section class="kit-board" data-layout="x">']) }).map(({ name }) => name)).toEqual(['base'])
  })

  it('부품을 쓰지 않으면 아무 파일도 부르지 않는다', () => {
    expect(names('<main class="page">')).toEqual([])
  })
})

describe('kit-css.mjs — 명령', () => {
  const cli = resolve(process.cwd(), '../skills/suta/scripts/kit-css.mjs')
  const dir = mkdtempSync(join(tmpdir(), 'kit-css-'))
  afterAll(() => rmSync(dir, { recursive: true, force: true }))
  const run = (args: string[]) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' })
    return { code: status, out: stdout, err: stderr }
  }

  it('화면 파일에서 쓰는 부품의 규칙만 낸다 — 토큰은 --tokens를 줄 때만', () => {
    const page = join(dir, 'index.html')
    writeFileSync(page, '<main class="kit-screen"><button class="kit-button">주문</button></main>')
    const plain = run([page])
    expect(plain.code).toBe(0)
    expect(plain.out).toContain('.kit-button')
    expect(plain.out).not.toContain('.kit-room-bar')
    expect(plain.out).not.toContain('--space-4:')
    expect(run([page, '--tokens']).out).toContain('--space-4:')
  })

  it('부품을 쓰지 않은 화면·없는 파일·빈 인자는 알리고 멈춘다', () => {
    const page = join(dir, 'plain.html')
    writeFileSync(page, '<main class="hero"></main>')
    expect(run([page]).code).toBe(2)
    expect(run([join(dir, 'none.html')]).code).toBe(2)
    expect(run([]).code).toBe(2)
  })

  it('--help는 머리 주석의 쓰는 법을 내고 0으로 끝난다 — 화면 파일이 없거나 다른 인자가 있어도', () => {
    for (const args of [['--help'], ['-h'], [join(dir, 'none.html'), '--help']]) {
      const { code, out, err } = run(args)
      expect([args, code, err]).toEqual([args, 0, ''])
      expect(out).toContain('node kit-css.mjs index.html > css/kit.css')
      for (const option of ['--tokens', '--with', '--identity', '--help']) expect(out).toContain(option)
      expect(out).not.toMatch(/^\s*\*|\/\*\*|\*\//m)
    }
    // 모르는 옵션은 그대로 2로 멈춘다
    expect(run(['--helpme']).code).toBe(2)
  })

  it('폴더와 값이 빠진 --with는 까닭을 한 줄로 알리고 종료 코드 2로 멈춘다', () => {
    const page = join(dir, 'index.html')
    writeFileSync(page, '<main class="kit-screen"></main>')
    for (const args of [[dir], [page, '--with'], [page, '--with', '--tokens'], [page, '--with', ',']]) {
      const { code, out, err } = run(args)
      expect([args.slice(1), code, out]).toEqual([args.slice(1), 2, ''])
      expect(err).not.toContain('at ')
    }
  })

  it('--identity는 서비스 이름의 벌을 토큰 뒤에 얹는다 — 손으로 옮겨 적지 않게', () => {
    const page = join(dir, 'identity.html')
    writeFileSync(page, '<main class="kit-screen"><button class="kit-button">담기</button></main>')
    const css = run([page, '--tokens', '--identity', '가람도서관']).out
    expect(css).toContain('--radius-button: 999px')
    // 토큰의 기본값보다 뒤에 와야 이긴다
    expect(css.lastIndexOf('--radius-button:')).toBeGreaterThan(css.indexOf('layout-tokens.css'))
    expect(css.indexOf('/* 가람도서관')).toBeGreaterThan(css.indexOf('layout-tokens.css'))
    // 토큰 없이 부르면 이 벌이 어디에 얹히는지 알 수 없다
    expect(run([page, '--identity', '가람도서관']).code).toBe(2)
    expect(run([page, '--tokens', '--identity']).code).toBe(2)
  })

  it('--identity가 정한 꼴의 규칙은 화면에 속성을 아직 붙이지 않았어도 나온다 — 출력 주석을 보고 나중에 붙이면 꼴이 조용히 빠진다', () => {
    const page = join(dir, 'shape.html')
    writeFileSync(
      page,
      '<main class="kit-screen"><ul class="kit-tabs" data-fill><li><a class="kit-tab">메뉴</a></li></ul><nav class="bottom-nav"><a class="bottom-nav-link"><span class="bottom-nav-icon"></span></a></nav></main>',
    )
    const named = (test: (identity: Identity) => boolean) => {
      const name = Array.from({ length: 200 }, (_, i) => `가게${i}`).find((candidate) => test(pickIdentity({ name: candidate })))
      return run([page, '--tokens', '--identity', name ?? '', '--with', 'bottom-nav']).out
    }
    const solid = named(({ nav, tabs }) => nav === 'solid' && tabs === 'track')
    expect(solid).toMatch(/\[data-suta-nav='solid'\][^{]*\{/)
    expect(solid).toMatch(/\[data-suta-tabs='track'\] \.kit-tabs\[data-fill\]/)
    expect(solid).not.toContain("[data-suta-nav='pill']")
    const pill = named(({ nav }) => nav === 'pill')
    expect(pill).toMatch(/\[data-suta-nav='pill'\][^{]*\{/)
  })

  it('첫 화면 꼴을 값으로만 고른 소개 페이지에도 그 꼴의 규칙이 나온다', () => {
    const page = join(dir, 'card.html')
    writeFileSync(page, '<main class="kit-screen"><section class="kit-site-hero" data-layout="card"></section></main>')
    expect(run([page]).out).toMatch(/\.kit-site-hero\[data-layout='card'\]/)
  })
})
