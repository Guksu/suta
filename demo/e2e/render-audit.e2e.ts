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

type Finding = { rule: string; severity: string; selector: string; message?: string; detail?: string }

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

// 이름 칸이 줄지 않고 가격 밑으로 뻗어 나가는 줄
const ROW = '<style>.row { display: flex; width: 120px; margin: 16px } .row span { flex: 1 1 0; min-width: 0; white-space: nowrap }</style>'

/** 한 색으로 칠한 사진. streak를 주면 왼쪽에서 60px마다 폭 14px의 밝은 결이 지난다 */
const photo = (color: string, streak?: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300"><rect width="1200" height="300" fill="${color}"/>${streak ? Array.from({ length: 20 }, (_, i) => `<rect x="${i * 60}" width="14" height="300" fill="${streak}"/>`).join('') : ''}</svg>`)}`

const NIGHT = '#203040'
const PAPER = '#e8e0d0'
/** 사진 한 장 위에 흰 글자 하나 */
const shot = ({ color, text, style = '' }: { color: string; text: string; style?: string }) => `<div class="shot" style="${style}"><img alt="" src="${photo(color)}">${text}</div>`
const SHOT = `${BASE}<style>
    .shot { position: relative; height: 300px; color: #fff }
    .shot > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill }
    .shot > p { position: absolute; left: 20px; bottom: 20px; margin: 0; font-size: 20px }
  </style>`
/** 화면을 한 장씩 차지하는 사진들 — light부터는 흰 글자가 읽히지 않는 밝은 사진이다 */
const longPage = ({ count, light }: { count: number; light: number }) =>
  Array.from({ length: count }, (_, i) => `${shot({ color: i < light ? NIGHT : PAPER, text: `<p class="menu-${i + 1}">국수 ${i + 1}번</p>` })}<div style="height: 900px"></div>`).join('')

/** 사진과 색 면 위의 글자를 잘못 재던 화면 — 결함마다 하나. finds는 나와야 할 지적 */
const PHOTO_CASES: { path: string; why: string; finds: string[]; body: string }[] = [
  {
    path: '/photo-in-scroller',
    why: '스크롤 칸 아래로 잘린 글자는 칸 밖의 흰 바탕으로 재지 않는다',
    finds: [],
    body: `${SHOT}<div style="height: 320px; margin-top: 40px; overflow-y: auto">${[1, 2, 3].map((n) => shot({ color: NIGHT, text: `<p>국수 ${n}번</p>` })).join('')}</div><p style="padding: 200px 20px">아래 글</p>`,
  },
  {
    path: '/photo-in-row',
    why: '옆으로 넘기는 사진 줄에서 잘린 글자는 줄 밖의 흰 바탕으로 재지 않는다',
    finds: [],
    body: `${SHOT}<div style="display: flex; gap: 12px; width: 240px; margin-top: 40px; overflow-x: auto">${[1, 2, 3].map((n) => shot({ color: NIGHT, text: `<p>국수 ${n}번 이름</p>`, style: 'flex: 0 0 200px' })).join('')}</div>`,
  },
  {
    path: '/photo-under-glass',
    why: '반투명한 하단 바에 덮인 글자는 바의 색으로 재지 않는다',
    finds: [],
    body: `${SHOT}${[1, 2, 3, 4].map((n) => shot({ color: NIGHT, text: `<p>국수 ${n}번</p>`, style: 'height: 380px' })).join('')}<div style="height: 200px"></div>
      <nav style="position: fixed; inset: auto 0 0; z-index: 5; height: 110px; padding: 20px; background: rgba(255, 255, 255, 0.92)">홈 · 메뉴 · 주문</nav>`,
  },
  {
    path: '/photo-late',
    why: '옮겨 간 자리에서 뒤늦게 뜨는 사진(loading="lazy")을 기다린다',
    finds: [],
    body: `${SHOT}<div style="height: 6000px"></div>${shot({ color: NIGHT, text: '<p>연무장길 48</p>' }).replace(/<img alt="" src="[^"]+"/, '<img alt="" loading="lazy" src="/late.svg"')}<div style="height: 6000px"></div>`,
  },
  {
    path: '/photo-shrunk',
    why: '넘친 내용에 맞춰 축소된 폰 화면에서도 찍은 그림의 같은 자리를 읽는다',
    finds: ['error horizontal-overflow document'],
    body: `${SHOT}<div style="width: 700px; height: 390px"></div>${shot({ color: NIGHT, text: '<p>연무장길 48</p>' })}`,
  },
  {
    path: '/photo-bar-rises',
    why: '스크롤하면 올라오는 하단 바가 다 올라온 뒤에 가림을 본다 — 바의 버튼 색을 글자 뒤의 색으로 읽지 않게',
    finds: [],
    body: `${SHOT}<style>
        .bar { position: sticky; bottom: 0; height: 72px; margin-top: -72px; overflow: clip }
        .bar a { display: block; height: 72px; background: #181818; transform: translateY(100%); transition: transform 220ms }
        .bar.on a { transform: none }
      </style>
      <div style="height: 1800px"></div>
      <div class="shot" style="height: 900px; color: #181818"><img alt="" src="${photo(PAPER)}">${Array.from({ length: 20 }, (_, i) => `<p style="top: ${20 + i * 44}px; bottom: auto">별실 예약 ${i + 1}</p>`).join('')}</div>
      <div style="height: 900px"></div><div class="bar"><a href="#order" aria-label="예약하기"></a></div>
      <script>addEventListener('scroll', () => document.querySelector('.bar').classList.toggle('on', scrollY > 600))</script>`,
  },
  {
    path: '/photo-sheet-rises',
    why: '들어오는 시트가 멈춘 자리에서 잰다',
    finds: [],
    body: `${SHOT}<style>.sheet { position: fixed; inset: auto 0 0; background: #fff; translate: 0 100%; transition: translate 700ms linear } .sheet.on { translate: 0 0 }</style>
      <div class="sheet">${shot({ color: NIGHT, text: '<p>연무장길 48</p>', style: 'height: 120px' })}<div style="height: 500px; padding: 20px">설명</div></div>
      <script>addEventListener('load', () => setTimeout(() => document.querySelector('.sheet').classList.add('on')))</script>`,
  },
  {
    path: '/current-color',
    why: '글자를 지워도 currentColor로 칠한 면과 그림은 남는다',
    finds: [],
    body: `${BASE}<style>.panel { position: relative; height: 200px } .panel > * { position: absolute; inset: 0; width: 100%; height: 100%; color: ${NIGHT} } .panel > p { inset: 80px auto auto 20px; margin: 0; width: auto; height: auto; color: #fff }</style>
      <div class="panel"><i style="background: currentColor"></i><p>가게 이름</p></div>
      <div class="panel"><svg viewBox="0 0 10 10" preserveAspectRatio="none"><rect width="10" height="10" fill="currentColor"/></svg><p>여는 시간</p></div>`,
  },
  {
    path: '/gradient-text',
    why: '그라데이션 글자는 칠한 색으로 재고, 뒤의 색에서는 그라데이션을 뺀다',
    finds: ['error low-contrast h2.pale'],
    body: `${SHOT}<style>h2 { margin: 0; padding: 20px; font-size: 40px; font-weight: 900; background: linear-gradient(90deg, #fff, #ffe9b0); background-clip: text; -webkit-text-fill-color: transparent }</style>
      ${shot({ color: NIGHT, text: '<h2 style="position: absolute">잔치국수</h2>' })}<h2 class="pale" style="color: #111">비빔국수</h2>`,
  },
  {
    path: '/fill-color',
    why: '채움 색(-webkit-text-fill-color)이 color를 이긴다',
    finds: ['error low-contrast p.filled'],
    body: `${SHOT}${shot({ color: PAPER, text: '<p class="filled" style="color: #111; -webkit-text-fill-color: #fff">잔치국수</p>' })}`,
  },
  {
    path: '/photo-tilted',
    why: '기울인 글자도 기울기를 풀어 잰다',
    finds: ['error low-contrast p.tilted'],
    body: `${SHOT}${shot({ color: PAPER, text: '<p class="tilted" style="rotate: -6deg">잔치국수 7,000원</p>' })}${shot({ color: NIGHT, text: '<p style="transform: rotate(8deg)">비빔국수 8,000원</p>' })}`,
  },
  {
    path: '/photo-taller-than-screen',
    why: '글자를 담은 칸이 화면보다 커도 칸의 가운데가 아니라 글자로 옮긴다',
    finds: ['error low-contrast div.shot.hero'],
    body: `${SHOT}<div style="height: 1500px"></div><div class="shot hero" style="height: 2000px; isolation: isolate; font-size: 20px"><img alt="" src="${photo(PAPER)}" style="z-index: -1">잔치국수 7,000원</div>`,
  },
  {
    path: '/photo-long-text',
    why: '긴 글은 줄마다 한 번은 지나며 읽는다',
    finds: ['error low-contrast p.long'],
    body: `${SHOT}${shot({ color: PAPER, text: `<p class="long" style="inset: 0; font-size: 14px; line-height: 21px">${'새벽에 반죽을 밀어 면을 뽑아요 '.repeat(120)}</p>`, style: 'height: 760px' })}`,
  },
  {
    path: '/photo-behind-page',
    why: '쪽 전체(body)에 깐 사진 위의 글자를 잰다',
    finds: ['error low-contrast p.on-page'],
    body: `${BASE}<style>body { background: url("${photo(NIGHT)}") 0 0 / cover } p { padding: 40px }</style><p class="on-page">잔치국수</p><p style="color: #fff">비빔국수</p>`,
  },
  {
    path: '/photo-in-before',
    why: '::before에 깐 사진 위의 글자를 잰다',
    finds: ['error low-contrast p.on-layer'],
    body: `${BASE}<style>.layer { position: relative; height: 300px } .layer::before { content: ''; position: absolute; inset: 0; background: url("${photo(NIGHT)}") 0 0 / cover } .layer p { position: relative; margin: 0; padding: 40px 20px }</style>
      <div class="layer"><p class="on-layer">잔치국수</p><p style="color: #fff">비빔국수</p></div>`,
  },
  {
    path: '/photo-faded',
    why: '흐린 층(opacity) 안의 글자는 흐려진 색으로 잰다',
    finds: ['error low-contrast span.faded'],
    body: `${SHOT}${shot({ color: '#666', text: '<p style="opacity: 0.35"><span class="faded">잔치국수</span></p>' })}${shot({ color: '#666', text: '<p>비빔국수</p>' })}`,
  },
  {
    path: '/photo-long-page',
    why: '사진이 스무 화면 넘게 이어져도 끝까지 잰다',
    finds: ['error low-contrast p.menu-21', 'error low-contrast p.menu-22'],
    body: `${SHOT}${longPage({ count: 22, light: 20 })}`,
  },
  {
    path: '/photo-under-scrim',
    why: '열린 창 뒤의 글자는 막이 섞인 색으로 재지 않고, 재지 못했다고 알린다',
    finds: ['warn unread-text document'],
    body: `${SHOT}${shot({ color: PAPER, text: '<p style="color: #111">잔치국수</p>' })}<div style="position: fixed; inset: 0; background: rgba(0, 0, 0, 0.6)"></div><div role="dialog" aria-modal="true" aria-label="주문" style="position: fixed; inset: auto 0 0; height: 300px; padding: 20px; background: #fff">시트 내용</div>`,
  },
]

const ROWS = Array.from({ length: 30 }, (_, i) => `<p>${i + 1}번 주문 잔치국수</p>`).join('')
/** 아래에 붙은 바와 본문 — covered는 정말 가려져 끝까지 내려도 읽을 수 없는가 */
const BAR_CASES: { path: string; why: string; covered: string[]; body: string }[] = [
  {
    path: '/bar-row-head',
    why: '옆으로 넘기는 판의 왼쪽에 붙는 줄 머리(left: 0)는 하단 바가 아니다',
    covered: [],
    body: `<div style="height: 520px; overflow: auto; border: 1px solid #ccc"><div style="width: 900px">${Array.from({ length: 12 }, (_, i) => `<div style="display: flex; height: 96px"><b class="lane" style="position: sticky; left: 0; width: 120px; background: #fff">${i + 1}호차</b><p>성수 → 연무장길</p></div>`).join('')}</div></div>
      <p style="margin: 270px 16px 0">마지막 갱신 10:24</p>`,
  },
  {
    path: '/bar-frame-foot',
    why: '창 높이에 맞춘 틀의 바닥 줄 — 목록은 그 위의 칸에서 따로 스크롤된다',
    covered: [],
    body: `<div style="display: flex; flex-direction: column; height: 100dvh"><main style="flex: 1; min-height: 0; overflow-y: auto">${ROWS}</main><footer style="position: sticky; bottom: 0; height: 56px; background: #eee">담당 3명 · 남은 주문 12건</footer></div>`,
  },
  {
    path: '/bar-scroller-padded',
    why: '안에서 스크롤되는 본문이 바 높이만큼 비워 두었으면 끝까지 내려 다 읽는다',
    covered: [],
    body: `<main style="height: 100dvh; overflow-y: auto; box-sizing: border-box; padding-bottom: 72px">${ROWS}</main><nav style="position: fixed; inset: auto 0 0; height: 56px; background: #fff">홈 · 메뉴 · 주문</nav>`,
  },
  {
    path: '/bar-under-sheet',
    why: '바보다 위에 뜬 창의 글자는 가려지지 않았다',
    covered: [],
    body: `<p>잔치국수</p><nav style="position: fixed; inset: auto 0 0; z-index: 1; height: 56px; background: #fff">홈 · 메뉴 · 주문</nav><div style="position: fixed; inset: auto 0 0; z-index: 2; height: 480px; background: #eee"><p style="margin-top: 440px">합계 14,500원</p></div>`,
  },
  {
    path: '/bar-covers-page',
    why: '쪽을 끝까지 내려도 바 밑에 남는 글자',
    covered: ['nav.tabs'],
    body: `${ROWS}<p>연무장길 48</p><nav class="tabs" style="position: fixed; inset: auto 0 0; height: 56px; background: #fff">홈 · 메뉴 · 주문</nav>`,
  },
  {
    path: '/bar-covers-untouchable',
    why: '누름을 받지 않게 둔 바(pointer-events: none)도 글자를 가린다',
    covered: ['nav.tabs'],
    body: `${ROWS}<p>연무장길 48</p><nav class="tabs" style="position: fixed; inset: auto 0 0; height: 56px; background: #fff; pointer-events: none">홈 · 메뉴 · 주문</nav>`,
  },
  {
    path: '/bar-covers-scroller',
    why: '안쪽 칸을 끝까지 내려도 바 밑에 남는 글자',
    covered: ['nav.tabs'],
    body: `<main style="height: 100dvh; overflow-y: auto">${ROWS}<p>연무장길 48</p></main><nav class="tabs" style="position: fixed; inset: auto 0 0; height: 56px; background: #fff">홈 · 메뉴 · 주문</nav>`,
  },
  {
    path: '/bar-covers-sticky',
    why: '아래에 붙는 바(sticky)를 음수 여백으로 본문 위에 올려 마지막 줄이 가려진다',
    covered: ['footer.order'],
    body: `${ROWS}<p>연무장길 48</p><footer class="order" style="position: sticky; bottom: 0; height: 72px; margin-top: -72px; background: #111; color: #fff">주문하기</footer>`,
  },
]

/** 값이 없는 변수 — 브라우저는 그 선언을 통째로 버리고 아무 말도 하지 않는다. finds는 알려야 할 이름 */
const TOKEN_CASES: { path: string; why: string; finds: string[]; body: string }[] = [
  {
    path: '/token-unloaded',
    why: '토큰 파일을 불러오지 않은 화면을 실패로 본다. 겹친 규칙·레이어·인라인 스타일·이어 받은 이름, 다른 값과 섞어 쓴 빈 이름도 본다',
    finds: ['--_font', '--color-accent', '--color-text', '--radius-button', '--space-4', '--space-6', '--text-title'],
    body: `<style>
        .screen { padding: var(--space-6); --_ink: var(--color-text); & .title { font-size: var(--text-title) } }
        .screen .price { color: var(--_ink) }
        .screen .size { --_font: var(--price-font, inherit); font: 600 40px / 1 var(--_font) }
        .buy { transition: background 300ms, border-radius 300ms }
        @layer parts { .buy { min-height: 48px; border-radius: var(--radius-button); background: var(--color-accent) } }
      </style>
      <main class="screen"><h1 class="title">잔치국수</h1><p class="price" style="margin: var(--space-4) 0">8,000원</p><b class="size">8분</b><a class="buy" href="#buy" style="display: block">담기</a></main>`,
  },
  {
    path: '/token-together',
    why: '한 선언에 함께 빠진 이름, 덮인 곳이 여럿 앞선 자리, SVG의 fill도 본다. style이라는 이름의 입력칸과 모르는 태그에서 멈추지 않는다',
    finds: ['--color-accent-text', '--color-line', '--gutter', '--motion-duration-fast', '--motion-ease-out', '--space-3', '--space-5'],
    body: `<style>
        .pair { padding: var(--space-3) var(--space-5); transition: color var(--motion-duration-fast) var(--motion-ease-out) }
        .order { padding: var(--gutter) }
        a { color: var(--color-accent-text) }
        nav a { color: #111 }
      </style>
      <main><h1>잔치국수</h1><nav>${'<a href="#menu">차림</a> '.repeat(9)}</nav><p class="pair">포장은 <a href="#wrap">여기</a></p>
      <form class="order"><input name="style" aria-label="머리 모양"></form><section class="order">머리 모양 고르기</section>
      <svg width="40" height="40"><rect width="40" height="40" fill="var(--color-line)"/></svg><div id="chart"></div></main>
      <script>{ const tick = document.createElementNS('urn:chart', 'tick'); tick.setAttribute('class', 'pair'); tick.textContent = '하나'; document.getElementById('chart').append(tick) }</script>`,
  },
  {
    path: '/token-fine',
    why: '값이 있거나, 대체값이 있거나, 화면에 걸리지 않은 것은 말하지 않는다',
    finds: [],
    body: `<style>
        :root { --color-accent: #0270ef; --empty: ; --alias: var(--color-accent) }
        @property --space-5 { syntax: '<length>'; inherits: true; initial-value: 20px }
        .card { --space-4: 16px; padding: var(--space-4); gap: var(--space-5) }
        .card p { margin: var(--space-3, 12px); color: var(--color-text, var(--color-ink, #111)) }
        .card b { color: var(--color-accent, var(--color-none)); box-shadow: var(--empty) 0 0 1px #111; outline-color: var(--alias) }
        .card i::before { --size: 4px; content: ''; width: var(--size) }
        .absent, .closed { color: var(--color-danger) }
        .closed { display: none }
        .card button:hover { color: var(--color-line) }
        .later { --_late: var(--color-line-strong) }
        .card p { --_font: var(--card-font, inherit); font-family: var(--_font) !important }
        /* background: var(--color-canvas) */
        .card { content: "var(--color-canvas)" }
        .card i { width: var(--gone); color: var(--color-danger-soft) }
        .card p i { width: 40px; color: #111 }
        .card a { color: var(--link-ink); background: var(--color-surface) }
        .card a.go { background: var(--color-surface, #0270ef) }
        .card a:hover { --link-ink: var(--color-focus) }
        .night { --color-canvas: #111 }
        .night a { --link-ink: var(--color-canvas) }
        .card em { background: var(--color-surface-subtle) }
        .card p em { background-color: #eee }
        .card em { --_ink: var(--em-ink, revert-layer) !important; color: var(--_ink) }
        .card strong { font-size: var(--bs-nav-link-font-size) }
        .card h2 { color: var(--color-accent /* 강조 */); background: if(style(--color-tint): var(--color-tint); else: transparent) }
        .card { container: card / inline-size }
        @container card (min-width: 9999px) { .card p { --_wide: 80px; padding: var(--color-line-elevated) } .card b { margin: var(--_wide) } }
        @media print { .card { color: var(--color-fall) } }
        @media (min-width: 9999px) { .card { color: var(--color-rise) } }
        @supports (display: nothing) { .card { color: var(--color-info) } }
      </style>
      <main class="card later"><h2>차림</h2><p>잔치국수 <b>8,000원</b> <i>따뜻해요</i> <em>한 그릇</em> <strong>오늘</strong> <a class="go" href="#go" style="display: block; min-height: 44px">보기</a></p><p class="closed">닫힌 글</p><button style="min-height: 44px">담기</button></main>`,
  },
]

const PAGES: Record<string, string> = {
  ...Object.fromEntries(TOKEN_CASES.map(({ path, body }) => [path, `${BASE}${body}`])),
  ...Object.fromEntries(BAR_CASES.map(({ path, body }) => [path, `${BASE}${body}`])),
  // 도형 위의 HTML 글자와 사진 위의 글자 — 같은 결함이라도 고칠 방법이 다르다
  '/drawing': `${SHOT}<div class="shot"><svg viewBox="0 0 10 10" preserveAspectRatio="none" style="position: absolute; inset: 0; width: 100%; height: 100%"><rect width="10" height="10" fill="${PAPER}"/></svg><p class="on-shape">가 구역</p></div>
    <div class="shot"><img alt="" src="/photo.jpg"><p class="on-photo">잔치국수</p></div>`,
  ...Object.fromEntries(PHOTO_CASES.map(({ path, body }) => [path, body])),
  // 한 폭에 찍는 화면 수를 넘기는 쪽
  '/photo-endless': `${SHOT}${longPage({ count: 140, light: 140 })}`,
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
  // 이름이 가격 밑으로 뻗어 겹친 줄. 닫아 둔 투명한 창과 전체 화면 캔버스가 위에 깔려 있어도 잡아야 한다
  '/overlap': `${BASE}${ROW}
    <div class="row"><span>들깨칼국수 곱빼기</span><span class="price">10,000원</span></div>
    <div class="row" style="pointer-events: none"><span>들깨칼국수 곱빼기</span><span class="through-price">10,000원</span></div>
    <div class="row"><span>들깨칼국수 곱빼기</span><span class="tinted-price" style="background: color-mix(in oklab, #0270ef 8%, transparent)">10,000원</span></div>
    <div class="row" style="margin-top: 1400px"><span>비빔국수 곱빼기 하나</span><span class="far-price">9,000원</span></div>
    <div style="height: 200px"></div>
    <div style="position: fixed; inset: 0; opacity: 0; pointer-events: none"><div style="position: absolute; inset: 0; background: #fff">닫힌 창의 안내 글</div></div>
    <canvas style="position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none"></canvas>
    <div style="position: fixed; left: 0; right: 0; bottom: 0; background: #fff">주문하기 14,500원</div>`,
  // 좌표는 겹치지만 겹쳐 보이지 않는 것
  '/not-overlap': `${BASE}<style>
      .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap }
      .stage { position: relative; height: 60px; margin: 16px }
      .stage > * { position: absolute; inset: 0; margin: 0 }
      .cut { display: flex; width: 200px; margin: 16px }
      .cut b { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
      .bubble::before { content: ''; position: absolute; inset: 0; z-index: -1; background: #eee }
    </style>
    <p>장바구니<span class="sr">에 담긴 상품 세 개</span> 비우기</p>
    <div class="cut"><b>아주 긴 이름의 들깨칼국수 곱빼기</b><span>10,000원</span></div>
    <h1 style="font-size: 40px; line-height: 1; margin: 16px">성수동 국수집에서<br>먹는 잔치국수</h1>
    <div class="stage"><p>뒤에 깔린 카드 글자</p><p style="background: #eee">앞에 놓인 카드 글자</p></div>
    <div class="stage"><p>뒤에 깔린 본문 글자</p><p class="bubble" style="z-index: 0">앞에 놓인 말풍선 글자</p></div>
    <div class="stage" style="overflow: hidden"><p>칼국수</p><p style="transform: translateX(100%)">손만두 여섯 개</p><p style="transform: translateX(100%)">비빔국수 한 그릇</p></div>
    <div class="stage"><div>★★★★★</div><div style="width: 40px; overflow: hidden">★★★★★</div></div>
    <div class="stage"><p>성수 국수집</p><p aria-hidden="true" style="left: 2px; top: 2px">성수 국수집</p></div>
    <div class="stage"><p style="font-size: 48px; line-height: 1; opacity: 0.04" aria-hidden="true">NOODLE</p><p>오늘의 국수</p></div>
    <div class="stage" style="height: 120px"><p style="transform: rotate(-30deg); inset: 40px auto auto 0">12월 첫 주</p><p style="transform: rotate(-30deg); inset: 40px auto auto 24px">12월 둘째 주</p></div>`,
  // 글자 노드를 쉬지 않고 새로 그리는 화면(시계·숫자 세기)
  '/ticking': `${BASE}${ROW}<div class="row"><span id="left">들깨칼국수 0</span><span>10,000원</span></div>
    <script>let n = 0; (function tick() { document.getElementById('left').textContent = '들깨칼국수 ' + (n += 1); requestAnimationFrame(tick) })()</script>`,
  // 계산된 색이 rgb()로 바뀌지 않는 화면(Tailwind 4의 기본 색)
  '/oklch': `${BASE}<button style="background: oklch(0.546 0.245 262.881); color: #fff; padding: 14px 20px">주문하기</button>
    <p class="pale" style="color: oklch(0.87 0 0)">읽기 어려운 옅은 글자</p>`,
  // 사진 위 글자 — 사진은 글자의 조상이 아니라서 DOM만 보면 흰 바탕의 흰 글자다
  '/photo': `${BASE}<style>
      .shot { position: relative; height: 300px; margin: 0 0 24px; color: #fff; transition: color 300ms }
      .shot img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill }
      .shot p { position: absolute; left: 20px; bottom: 20px; margin: 0; font-size: 20px; transition: color 300ms }
      .card { position: absolute; left: 20px; top: 20px; padding: 12px; background: #fff; color: #111 }
      .shade { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.75) }
      .cover { background: url("${photo('#203040')}") 0 0 / cover; padding: 100px 20px }
      .head { position: sticky; top: 0; z-index: 5; height: 56px; background: #fff }
      .foot { position: fixed; inset: auto 0 0; z-index: 5; height: 60px; background: #111 }
      .foot a { display: block; height: 60px; color: #fff; line-height: 60px }
    </style>
    <div class="head">성수 국수집</div>
    <div class="shot"><img alt="" src="${photo('#203040')}"><p class="on-dark">연무장길 48</p><div class="card">걸어서 8분</div></div>
    <div class="shot"><img alt="" src="${photo('#e8e0d0')}"><p class="on-light">잔치국수 7,000원</p></div>
    <div class="shot"><img alt="" src="${photo('#e8e0d0')}"><i class="shade"></i><p class="on-shade">비빔국수 8,000원</p></div>
    <div class="shot"><img alt="" src="${photo('#203040', '#f4f4f4')}"><p class="on-mixed">칼국수를 새벽에 뽑아 아침 일곱 시까지 보내 드려요</p></div>
    <div class="shot cover"><p class="on-cover">손만두 6개</p></div>
    <div class="shot" style="background: none"><i style="position: absolute; inset: 0; background: #203040"></i><p class="on-panel">가게 이름</p></div>
    <div class="foot"><a href="#order">전화 주문</a></div>
    <p class="beside" style="color: #fff; margin: 1200px 20px 100px">사진 밖의 흰 글자</p>`,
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
    // 이름은 사진이고 속은 한 색 그림이다 — 종류는 주소로 가린다
    if (path === '/photo.jpg') return response.writeHead(200, { 'content-type': 'image/svg+xml' }).end(decodeURIComponent(photo(PAPER).split(',').slice(1).join(',')))
    if (path === '/late.svg') return setTimeout(() => response.writeHead(200, { 'content-type': 'image/svg+xml' }).end(decodeURIComponent(photo(NIGHT).split(',').slice(1).join(','))), 400)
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
  // 토큰 이름의 목록은 정적 검사와 함께 쓴다
  cpSync(join(SCRIPTS, '../patterns/layout-audit/assets/tokenNames.ts'), join(dir, 'patterns/layout-audit/assets/tokenNames.ts'), { recursive: true })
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

    test('이름 위에 얹힌 가격을 잡고, 좌표만 겹친 글자는 두고, 글자가 계속 바뀌는 화면에서도 끝까지 잰다', async () => {
      const [overlap, calm, ticking] = await Promise.all(['/overlap', '/not-overlap', '/ticking'].map((path) => audit({ path })))
      expect(overlap.findings.filter(({ rule }) => rule === 'text-overlap').map(({ selector }) => selector).sort()).toEqual(['span.far-price', 'span.price', 'span.through-price', 'span.tinted-price'])
      expect(calm.findings.filter(({ rule }) => rule === 'text-overlap')).toEqual([])
      expect(ticking.code).toBeLessThan(2)
    })

    test('oklch()로 적은 바탕과 글자의 대비를 잰다', async () => {
      const { findings } = await audit({ path: '/oklch' })
      expect(findings.map(({ rule, selector }) => `${rule} ${selector}`)).toEqual(['low-contrast p.pale'])
    })

    test('사진 위 글자는 글자 뒤의 픽셀로 대비를 잰다', async () => {
      const { findings } = await audit({ path: '/photo' })
      expect(findings.map(({ severity, rule, selector }) => `${severity} ${rule} ${selector}`)).toEqual(['error low-contrast p.on-light', 'warn low-contrast p.on-mixed', 'error low-contrast p.beside'])
    })

    for (const { path, why, finds } of PHOTO_CASES) {
      test(`글자 뒤의 색 ${path} — ${why}`, async () => {
        const { findings } = await audit({ path })
        expect(findings.map(({ severity, rule, selector }) => `${severity} ${rule} ${selector}`)).toEqual(finds)
      })
    }

    for (const { path, why, covered } of BAR_CASES) {
      test(`하단 바 ${path} — ${why}`, async () => {
        const { findings } = await audit({ path })
        expect(findings.filter(({ rule }) => rule === 'occluded-content').map(({ selector }) => selector)).toEqual(covered)
      })
    }

    for (const { path, why, finds } of TOKEN_CASES) {
      test(`값이 없는 토큰 ${path} — ${why}`, async () => {
        const { findings } = await audit({ path })
        const names = findings.filter(({ rule }) => rule === 'missing-token').flatMap(({ detail }) => detail?.match(/--[\w-]+/g) ?? [])
        expect([...new Set(names)].sort()).toEqual(finds)
      })
    }

    test('도형 위 글자는 그림, 사진 위 글자는 사진이라고 부른다', async () => {
      const { findings } = await audit({ path: '/drawing' })
      expect(findings.map(({ selector, message }) => `${selector} ${message?.slice(0, 7)}`)).toEqual(['p.on-shape 그림 위 글자', 'p.on-photo 사진 위 글자'])
    })

    test('다 재지 못할 만큼 긴 쪽은 남은 글자를 한 줄로 알리고 통과한다', async () => {
      // 상한이 쪽 길이를 따라 늘어(화면 120개, 1분) 끝까지 찍는다
      test.setTimeout(120_000)
      const { code, findings } = await audit({ path: '/photo-endless' })
      expect([code, rulesOf(findings)]).toEqual([0, ['warn unread-text']])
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
// (굴리면 가운데로 와 또렷해진다). 가운데 바로 옆 칸은 기준을 지켜야 한다.
// 소프트웨어 소개의 도트 명세서(skd-dot)는 조리대 위에서 화면 끝에 걸쳐 놓인 그림이다 — 낭독에서 빠지고, 같은 내용은 장부에서 읽는다
const isIntended = ({ slug, finding }: { slug: string; finding: Finding }) =>
  /\.lp-b-/.test(finding.selector) ||
  (slug === 'screen-kit' && finding.rule === 'clipped-text' && /^div\.skd-dot(-r)? > /.test(finding.selector)) ||
  (slug === 'wheel-picker' && finding.rule === 'low-contrast' && /-option-/.test(finding.selector) && /, 0\.333\)/.test(finding.detail ?? ''))

// 영어는 이름이 길어 좁은 폭에서만 다르다 — 가장 좁은 폭만 잰다
for (const { lang, widths } of [
  { lang: 'ko', widths: '320,390,1280' },
  { lang: 'en', widths: '320' },
]) {
  for (const slug of ['', 'credits', ...SLUGS]) {
    test(`${slug || '첫 화면'} (${lang}) — ${widths}에서 렌더 검사를 통과한다`, async ({ baseURL }) => {
      // 화면 바탕 부품은 한 쪽에 화면이 서른 개 넘게 있어 세 폭을 재는 데 2분쯤 걸린다
      if (slug === 'screen-kit') test.setTimeout(360_000)
      // 들어오는 움직임이 끝난 뒤에 잰다
      // 데모 화면은 load 뒤에 받아 그린다. 화면 마흔 개짜리는 그리는 데만 오래 걸려 더 기다린다 — 빈 자리를 재고 통과하지 않게
      const { findings, stderr } = await run({ args: [`${baseURL}?lang=${lang}#/${slug}`, '--widths', widths, '--wait', slug === 'screen-kit' ? '3000' : '1200'] })
      expect(stderr).toBe('')
      const left = findings.filter((finding) => !isIntended({ slug, finding }))
      expect(left.map(({ rule, selector, detail }) => `${rule} ${selector} ${detail ?? ''}`)).toEqual([])
    })
  }
}
