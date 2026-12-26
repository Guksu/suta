import { execFile } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, expect, test } from '@playwright/test'
import { SLUGS } from './helpers'

/**
 * 렌더 검사 명령(audit-render.mjs)이 실제 브라우저에서 맞게 재는가.
 * 판정 로직은 단위 테스트가 보고, 여기서는 화면에서 값을 재 오는 쪽을 본다. 명령이 Chromium만 쓰므로 한 구성에서만 돌린다.
 * 아래쪽은 그 명령으로 우리 데모를 모두 잰다 — 남에게 권하는 기준을 데모가 어기지 않게.
 */
const SCRIPTS = fileURLToPath(new URL('../../skills/suta/scripts', import.meta.url))

type Finding = { rule: string; severity: string; selector: string; detail?: string }

const run = ({ args, cli = join(SCRIPTS, 'audit-render.mjs'), cwd, env }: { args: string[]; cli?: string; cwd?: string; env?: NodeJS.ProcessEnv }) =>
  new Promise<{ code: number; findings: Finding[]; stderr: string }>((done) => {
    execFile(process.execPath, [cli, ...args, '--json'], { maxBuffer: 1e8, cwd, env }, (error, stdout, stderr) => {
      done({ code: error ? Number(error.code) : 0, findings: stdout.trim() ? (JSON.parse(stdout).findings as Finding[]) : [], stderr })
    })
  })

test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || Boolean(isMobile), '명령이 여는 브라우저는 늘 같다')

const html = (body: string) =>
  `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>성수 국수집</title></head><body>${body}</body></html>`

const BASE = '<style>body { margin: 0; font: 16px/1.4 sans-serif; color: #111; background: #fff } a, button { color: #111; font-size: 14px } button { background: #eee; border: 0 }</style>'

const PAGES: Record<string, string> = {
  // 상자는 작아도 누르는 자리가 넓은 것(cell·row·exact)과 실제로 작은 것(tiny·covered·range)
  '/targets': `${BASE}<style>
      .cell { position: relative; width: 170px; margin: 16px }
      .cell::before { content: ''; display: block; height: 140px; background: #eee }
      .cell a::after, .covered a::after { content: ''; position: absolute; inset: 0 }
      .far { margin-top: 1500px }
      .covered { position: relative; margin: 16px }
      .covered a { display: block; height: 18px }
      .covered i { position: absolute; inset: 0; z-index: 1 }
      .exact { position: relative; display: block; margin: 40px; width: 16px; height: 16px; padding: 0 }
      .exact::after { content: ''; position: absolute; inset: -4px }
      label { display: flex; align-items: center; min-height: 44px }
      .tiny { display: block; width: 60px; height: 18px; padding: 0 }
      .range { height: 12px }
    </style>
    <div class="cell"><a class="near-link" href="#a">잔치국수</a></div>
    <label><input type="checkbox">곱빼기</label>
    <label>매운 정도 <input class="range" type="range"></label>
    <button class="exact" aria-label="닫기"></button>
    <button class="tiny">옵션 변경</button>
    <div class="covered"><a class="covered-link" href="#c">손만두</a><i></i></div>
    <div class="cell far"><a class="far-link" href="#b">비빔국수</a></div>`,
  // 스크롤 칸이 shadow DOM 안에 있어도, 작은 링크를 재고 나서 제자리로 돌아와야 옆 패널이 가린 제목을 잡는다
  '/shadow-scroll': `${BASE}<shop-page><p style="height: 2300px">처음</p><a href="#a" style="display: block; height: 18px; width: 60px">더 보기</a><p style="height: 1000px">끝</p>
    <aside style="position: absolute; top: 100px; right: 0; width: 250px; height: 260px; background: #eee">옆 패널</aside>
    <h2 style="position: absolute; top: 120px; left: 0; width: 800px; margin: 0">옆 패널에 가려지는 아주 긴 제목 ${'제목 '.repeat(20)}</h2></shop-page>
    <script>customElements.define('shop-page', class extends HTMLElement { constructor() { super(); this.attachShadow({ mode: 'open' }).innerHTML = '<div style="position: fixed; inset: 0; overflow: auto"><div style="position: relative"><slot></slot></div></div>' } })</script>`,
  '/nothing': '<div id="root"></div>',
  '/canvas': '<canvas width="300" height="300"></canvas>',
  '/lost-style': `<link rel="stylesheet" href="/none.css">${BASE}<p>잔치국수</p>`,
  '/lost-script': `<script defer src="/_vercel/insights/script.js"></script>${BASE}<p>잔치국수</p>`,
  // 첫 응답에 실패한 화면이 스스로 다시 열려 제대로 그려진다(개발 서버의 첫 실행)
  '/reload': `<link rel="stylesheet" href="/once.css">${BASE}<p>잔치국수</p><script>if (!sessionStorage.seen) { sessionStorage.seen = 1; setTimeout(() => location.reload(), 30) }</script>`,
  '/hidden-button': `${BASE}<p>잔치국수</p><button class="menu-button" style="display: none">메뉴</button>`,
}

let server: Server
let origin = ''
const seen = new Map<string, number>()

test.beforeAll(async () => {
  server = createServer((request, response) => {
    const path = request.url ?? '/'
    const visit = (seen.get(path) ?? 0) + 1
    seen.set(path, visit)
    // 홀수 번째 요청에만 실패한다 — 새로고침한 뒤에는 받는다
    if (path === '/once.css') return response.writeHead(visit % 2 ? 504 : 200, { 'content-type': 'text/css', 'cache-control': 'no-store' }).end('')
    const body = PAGES[path]
    response.writeHead(body ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' }).end(html(body ?? '<p>없는 주소</p>'))
  })
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

test.afterAll(() => {
  server.close()
})

/** Playwright 없이 Chrome 실행 파일만 있는 컴퓨터를 흉내 낸다 — 스크립트를 저장소 밖에 두고 PATH에 node만 남긴다 */
const withoutPlaywright = () => {
  const dir = mkdtempSync(join(tmpdir(), 'suta-render-e2e-'))
  cpSync(SCRIPTS, join(dir, 'scripts'), { recursive: true })
  mkdirSync(join(dir, 'bin'))
  symlinkSync(process.execPath, join(dir, 'bin/node'))
  return {
    cli: join(dir, 'scripts/audit-render.mjs'),
    cwd: dir,
    env: { HOME: dir, PATH: join(dir, 'bin'), CHROME_PATH: chromium.executablePath() } as NodeJS.ProcessEnv,
    dir,
  }
}

for (const driver of ['Playwright', 'Chrome만']) {
  test.describe(`${driver}으로 잴 때`, () => {
    let place: Partial<ReturnType<typeof withoutPlaywright>> = {}
    test.beforeAll(() => {
      if (driver !== 'Playwright') place = withoutPlaywright()
    })
    test.afterAll(() => {
      if (place.dir) rmSync(place.dir, { recursive: true, force: true })
    })
    const audit = ({ path, args = [] }: { path: string; args?: string[] }) => run({ args: [path.startsWith('/') ? `${origin}${path}` : path, '--widths', '390', ...args], cli: place.cli, cwd: place.cwd, env: place.env })
    const rulesOf = (findings: Finding[]) => findings.map(({ rule, severity }) => `${severity} ${rule}`)

    test('상자가 작아도 누르는 자리가 24px 이상이면 통과하고, 실제로 작은 것만 잡는다', async () => {
      const { findings } = await audit({ path: '/targets' })
      expect(findings.map(({ rule, selector }) => `${rule} ${selector.split('.').at(-1)}`).sort()).toEqual(['small-touch-target covered-link', 'small-touch-target range', 'small-touch-target tiny'])
    })

    test('작은 링크를 재느라 움직인 스크롤을 shadow DOM 안의 칸까지 되돌린다', async () => {
      const { findings } = await audit({ path: '/shadow-scroll' })
      expect(findings.map(({ rule }) => rule)).toContain('occluded-content')
    })

    test('빈 화면과 빠진 스타일은 실패로, 재지 못하는 화면과 빠진 스크립트는 알리고 통과한다', async () => {
      const [nothing, canvas, style, script, missing] = await Promise.all(['/nothing', '/canvas', '/lost-style', '/lost-script', '/none'].map((path) => audit({ path })))
      expect([nothing.code, rulesOf(nothing.findings)]).toEqual([1, ['error empty-page']])
      expect([canvas.code, rulesOf(canvas.findings)]).toEqual([0, ['warn empty-page']])
      expect([style.code, rulesOf(style.findings)]).toEqual([1, ['error resource-failed']])
      expect([script.code, rulesOf(script.findings)]).toEqual([0, ['warn resource-failed']])
      expect([missing.code, rulesOf(missing.findings)]).toEqual([0, ['warn resource-failed']])
    })

    test('스스로 다시 열린 화면은 마지막에 그려진 것으로 판정한다', async () => {
      seen.delete('/once.css')
      const reloaded = await audit({ path: '/reload', args: ['--wait', '1000'] })
      expect([reloaded.code, rulesOf(reloaded.findings)]).toEqual([0, []])
    })

    test('파일로 연 화면의 모듈 스크립트가 돈다', async ({ browserName: _ }, info) => {
      const dir = info.outputPath('site')
      mkdirSync(dir, { recursive: true })
      writeFileSync(join(dir, 'menu.js'), `document.getElementById('root').innerHTML = '<p>잔치국수</p>'`)
      writeFileSync(join(dir, 'index.html'), html('<div id="root"></div><script type="module" crossorigin src="./menu.js"></script>'))
      writeFileSync(join(dir, 'lost.html'), html('<div id="root"></div><script type="module" crossorigin src="/assets/menu.js"></script>'))
      const drawn = await audit({ path: `file://${dir}/index.html` })
      expect([drawn.code, rulesOf(drawn.findings)]).toEqual([0, []])
      // 빌드 결과는 흔히 /assets/로 적혀 있어 파일로는 찾지 못한다
      const lost = await audit({ path: `file://${dir}/lost.html` })
      expect([lost.code, rulesOf(lost.findings)]).toEqual([1, ['warn resource-failed', 'error empty-page']])
    })

    test('--click 대상이 없거나 숨어 있으면, 그리고 페이지를 열지 못하면 종료 코드 2로 끝난다', async () => {
      const [absent, hidden, closed] = await Promise.all([
        audit({ path: '/canvas', args: ['--click', '.menu-button'] }),
        audit({ path: '/hidden-button', args: ['--click', '.menu-button'] }),
        audit({ path: 'http://127.0.0.1:1/' }),
      ])
      expect([absent.code, hidden.code, closed.code]).toEqual([2, 2, 2])
      expect(hidden.stderr).toContain('.menu-button')
    })
  })
}

// 일부러 기준 밖에 둔 것. layout-principles의 '고치기 전'(lp-b-*)은 나쁜 예시고, 휠의 끝 칸은 더 굴릴 것이 있음을 알리는 흐린 칸이다
// (굴리면 가운데로 와 또렷해진다). 가운데 바로 옆 칸은 기준을 지켜야 한다
const isIntended = ({ slug, finding }: { slug: string; finding: Finding }) =>
  /\.lp-b-/.test(finding.selector) || (slug === 'wheel-picker' && finding.rule === 'low-contrast' && /-option-/.test(finding.selector) && /, 0\.333\)/.test(finding.detail ?? ''))

// 영어는 이름이 길어 좁은 폭에서만 다르다 — 가장 좁은 폭만 잰다
for (const { lang, widths } of [
  { lang: 'ko', widths: '320,390,1280' },
  { lang: 'en', widths: '320' },
]) {
  for (const slug of ['', 'credits', ...SLUGS]) {
    test(`${slug || '첫 화면'} (${lang}) — ${widths}에서 렌더 검사를 통과한다`, async ({ baseURL }) => {
      // 들어오는 움직임이 끝난 뒤에 잰다
      const { findings, stderr } = await run({ args: [`${baseURL}?lang=${lang}#/${slug}`, '--widths', widths, '--wait', '1200'] })
      expect(stderr).toBe('')
      const left = findings.filter((finding) => !isIntended({ slug, finding }))
      expect(left.map(({ rule, selector, detail }) => `${rule} ${selector} ${detail ?? ''}`)).toEqual([])
    })
  }
}
