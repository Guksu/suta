import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { pickCss, usedFiles, wordsOf } from '../../../skills/suta/scripts/kitCssCore'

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

  it('부품을 쓰지 않으면 아무 파일도 부르지 않는다', () => {
    expect(names('<main class="page">')).toEqual([])
  })
})

describe('kit-css.mjs — 명령', () => {
  const cli = resolve(process.cwd(), '../skills/suta/scripts/kit-css.mjs')
  const dir = mkdtempSync(join(tmpdir(), 'kit-css-'))
  afterAll(() => rmSync(dir, { recursive: true, force: true }))
  const run = (args: string[]) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [cli, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), err: '' }
    } catch (error) {
      const failed = error as { status: number; stdout: string; stderr: string }
      return { code: failed.status, out: failed.stdout, err: failed.stderr }
    }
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
})
