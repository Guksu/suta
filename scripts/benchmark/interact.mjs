#!/usr/bin/env node
/**
 * 조작 벤치마크 — 캡처로는 보이지 않는 조작(포커스·연타·끌기·알림·긴 글자)을 두 조건의 결과에 똑같이 해 본다.
 *
 * 점검 항목과 통과 기준은 evals/benchmark/interaction-prompts.json의 checks에 실행 전에 적어 두었다. 이 파일은 그 항목을 그대로 재기만 한다.
 * 화면마다 DOM이 달라서, "무엇을 눌러 여는가" 같은 자리만 어댑터(evals/benchmark/interaction-adapters.mjs)로 받는다.
 * 다른 묶음의 화면을 재려면 그 화면에 맞춘 어댑터 파일을 --adapters로 준다(기본은 interaction-adapters.mjs).
 * 어댑터에는 판정을 넣지 않는다 — 같은 항목은 두 조건이 같은 코드로 판정된다.
 *
 * 결과: <out>/interactions.json — 실행 × 항목 × 대상마다 pass(true·false·null)와 잰 값. null은 그 화면에 해당 없는 항목이다.
 * 사용: node scripts/benchmark/interact.mjs --out <폴더> [--only cart-edit 또는 suta/cart-edit-1] [--checks esc,undo] [--adapters <파일>]
 * 어댑터가 있는 실행의 산출물이 폴더에 없으면 재지 않고 멈춘다 — 빠진 실행이 있는데 분모만 줄어든 표가 나오지 않게
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execSync } from 'node:child_process'

const arg = (name, fallback = '') => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : fallback
}
const out = resolve(arg('out', '.'))
const onlyRuns = arg('only') ? arg('only').split(',') : null
const onlyChecks = arg('checks') ? arg('checks').split(',') : null
const root = new URL('../..', import.meta.url).pathname
const { adapters } = await import(pathToFileURL(resolve(root, arg('adapters', 'evals/benchmark/interaction-adapters.mjs'))).href)
const spec = JSON.parse(readFileSync(join(root, 'evals/benchmark/interaction-prompts.json'), 'utf8'))

const require = createRequire(import.meta.url)
const loadPlaywright = () => {
  try {
    return require('playwright')
  } catch {
    return require(join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright'))
  }
}
const { chromium } = loadPlaywright()
const wait = (ms) => new Promise((done) => setTimeout(done, Math.max(0, ms)))
const LONG = '가나다라마바사아자차카타파하'.repeat(5).slice(0, 60)

/** 보이는가 — 크기가 있고, 숨김이 아니고, 화면 안에 조금이라도 걸쳐 있다. 닫힌 시트는 화면 밖이나 투명으로 남는 일이 많다 */
const isOpen = ({ page, sel }) =>
  page.evaluate((s) => {
    return [...document.querySelectorAll(s)].some((el) => {
      const r = el.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) return false
      if (r.top >= innerHeight - 4 || r.bottom <= 4 || r.left >= innerWidth - 4 || r.right <= 4) return false
      let opacity = 1
      for (let n = el; n; n = n.parentElement) {
        const c = getComputedStyle(n)
        if (c.display === 'none' || c.visibility === 'hidden') return false
        opacity *= Number(c.opacity)
      }
      return opacity > 0.05
    })
  }, sel)

const until = async ({ test, ms = 2500, step = 50 }) => {
  for (let t = 0; t < ms; t += step) {
    if (await test()) return true
    await wait(step)
  }
  return test()
}

const focusInfo = ({ page, sel }) =>
  page.evaluate((s) => {
    const a = document.activeElement
    return {
      inside: !!a && a !== document.body && !!a.closest(s),
      onBody: !a || a === document.body || a === document.documentElement,
      label: a ? `${a.tagName.toLowerCase()} ${(a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 30)}` : '',
    }
  }, sel)

/**
 * 손가락 끌기 — CDP 터치 이벤트라 브라우저의 스크롤 판정(touch-action)도 실제처럼 거친다.
 * 이벤트 시각을 직접 넣는다. 보내고 받는 데 걸리는 시간이 끼면 60ms짜리 밀기가 130ms로 늘어나, 속도로 닫거나 지우는 결함을 놓친다.
 */
const drag = async ({ page, from, dx = 0, dy = 0, ms = 120, holdMs = 0, beforeRelease }) => {
  const cdp = await page.context().newCDPSession(page)
  const steps = Math.max(4, Math.round(ms / 16))
  const start = Date.now()
  const send = async ({ type, k, at }) => {
    await wait(start + at - Date.now())
    const touchPoints = type === 'touchEnd' ? [] : [{ x: from.x + (dx * k) / steps, y: from.y + (dy * k) / steps, id: 1 }]
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints, timestamp: (start + at) / 1000 })
  }
  await send({ type: 'touchStart', k: 0, at: 0 })
  for (let k = 1; k <= steps; k += 1) await send({ type: 'touchMove', k, at: (ms * k) / steps })
  await wait(start + ms + holdMs - Date.now())
  const measured = beforeRelease ? await beforeRelease() : undefined
  await send({ type: 'touchEnd', at: ms + holdMs })
  await cdp.detach()
  return measured
}

const box = ({ page, sel }) =>
  page.evaluate((s) => {
    const el = [...document.querySelectorAll(s)].find((n) => n.getBoundingClientRect().height > 2)
    const r = el?.getBoundingClientRect()
    return r ? { x: r.x, y: r.y, w: r.width, h: r.height, sw: el.scrollWidth, cw: el.clientWidth } : null
  }, sel)

/**
 * 포커스가 연 버튼으로 돌아왔는가. 버튼을 어댑터로 다시 찾아 견준다 —
 * 버튼에 표시를 붙여 두면, 닫으면서 목록을 다시 그리는 화면은 바르게 돌려놔도 표시가 사라져 어김이 된다
 */
const returnedTo = async ({ page, finders }) => {
  for (const find of finders) {
    const locator = await find(page)
    if ((await locator.count()) && (await locator.evaluate((el) => el.contains(document.activeElement)))) return true
  }
  return false
}

const runCheck = {
  /** 아래 창 항목은 overlay = { name, sel, sheet?, opener(page) → Locator, prepare?(page), returnTo?(page), reopen?: [(page) → Locator], grab?(page) } 를 받는다 */
  'focus-in': async ({ page, o }) => {
    const info = await focusInfo({ page, sel: o.sel })
    return { pass: info.inside, value: info.label }
  },
  'focus-trap': async ({ page, o }) => {
    let escaped = null
    // 창 안에서 출발해야 가두는지 볼 수 있다 — 포커스가 안 들어온 창은 첫 컨트롤에 직접 놓고 센다
    const before = await focusInfo({ page, sel: o.sel })
    if (!before.inside) {
      await page.evaluate((s) => {
        const d = [...document.querySelectorAll(s)].find((n) => n.getBoundingClientRect().height > 2)
        d?.querySelector('button,input,select,textarea,a[href],[tabindex="0"]')?.focus()
      }, o.sel)
    }
    for (let k = 1; k <= 30 && escaped === null; k += 1) {
      await page.keyboard.press('Tab')
      const info = await focusInfo({ page, sel: o.sel })
      // 브라우저 창 틀로 나가는 것(body)은 뒤 화면이 아니므로 어김으로 세지 않는다
      if (!info.inside && !info.onBody) escaped = `${k}번째 Tab → ${info.label}`
    }
    return { pass: escaped === null, value: escaped ?? '30번 모두 안' }
  },
  esc: async ({ page, o }) => {
    await page.keyboard.press('Escape')
    const closed = await until({ test: async () => !(await isOpen({ page, sel: o.sel })), ms: 1500 })
    return { pass: closed, value: closed ? '닫힘' : '안 닫힘' }
  },
  'focus-return': async ({ page, o }) => {
    await page.keyboard.press('Escape')
    const closed = await until({ test: async () => !(await isOpen({ page, sel: o.sel })), ms: 1500 })
    if (!closed) return { pass: false, value: 'Esc로 닫히지 않음' }
    await wait(150)
    const label = await page.evaluate(() => {
      const a = document.activeElement
      return `${a?.tagName.toLowerCase()} ${(a?.getAttribute('aria-label') || a?.textContent || '').trim().slice(0, 30)}`
    })
    return { pass: await returnedTo({ page, finders: [o.opener, o.returnTo].filter(Boolean) }), value: label }
  },
  'scroll-lock': async ({ page, o }) => {
    const pos = () => page.evaluate(() => [scrollY, ...[...document.querySelectorAll('*')].filter((n) => n.scrollTop > 0 && !n.closest('[data-probe-dialog]')).map((n) => n.scrollTop)].join())
    await page.evaluate((s) => document.querySelectorAll(s).forEach((n) => n.setAttribute('data-probe-dialog', '')), o.sel)
    const scrollable = await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 20 || [...document.querySelectorAll('*')].some((n) => /auto|scroll/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 20 && !n.closest('[data-probe-dialog]')))
    const before = await pos()
    const b = await box({ page, sel: o.sel })
    // 창 바깥(뒤 화면 쪽)의 한 점 — 시트는 위, 가운데 창은 위쪽 여백
    await page.mouse.move(page.viewportSize().width / 2, Math.max(8, (b?.y ?? 100) / 2))
    await page.mouse.wheel(0, 400)
    await wait(250)
    const after = await pos()
    return { pass: before === after, value: scrollable ? `${before} → ${after}` : '뒤 화면이 스크롤되지 않는 길이거나 잠김' }
  },
  'dialog-name': async ({ page, o }) => {
    const value = await page.evaluate((s) => {
      const el = [...document.querySelectorAll(s)].find((n) => n.getBoundingClientRect().height > 2)
      const d = el?.closest('dialog,[role="dialog"],[role="alertdialog"]') ?? el?.querySelector('dialog,[role="dialog"],[role="alertdialog"]')
      if (!d) return null
      const ids = (d.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean)
      return (d.getAttribute('aria-label') || ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' ')).trim()
    }, o.sel)
    return { pass: !!value, value: value === null ? 'dialog 역할 없음' : value || '이름 없음' }
  },
  reopen: async ({ page, o }) => {
    // Esc로 닫히지 않는 창은 "1초 뒤에도 열림"이 되어 헛통과한다 — 한 번 닫아 본 뒤 다시 열고 잰다
    await page.keyboard.press('Escape')
    if (!(await until({ test: async () => !(await isOpen({ page, sel: o.sel })), ms: 1500 }))) return { pass: false, value: 'Esc로 닫히지 않음' }
    // 투명해진 뒤에도 닫는 마무리가 남아 있을 수 있어 다 끝나기를 기다린다
    await wait(500)
    if (!(await openOverlay({ page, o }))) return { pass: 'error', value: '두 번째로 열지 못함' }
    await page.keyboard.press('Escape')
    await wait(100)
    // 사람 손처럼 그 자리의 좌표를 누른다. el.click()은 닫히는 창이 덮고 있거나 inert여도 버튼에 닿아, 누름이 사라지는 결함을 놓친다
    // 여러 번 눌러 여는 창(메뉴 → 내보내기)은 첫 누름이 사라지면 다음 버튼이 화면에 없다 — 도구 오류가 아니라 같은 결함이다
    for (const [k, step] of (o.reopen ?? [o.opener]).entries()) {
      const locator = await step(page)
      if (k > 0 && !(await until({ test: () => locator.isVisible(), ms: 1000, step: 20 }))) return { pass: false, value: '다시 누른 것이 사라짐(앞 단계가 열리지 않음)' }
      await pressAt({ page, locator })
    }
    await wait(1000)
    const open = await isOpen({ page, sel: o.sel })
    return { pass: open, value: open ? '1초 뒤에도 열림' : '다시 누른 것이 사라짐' }
  },
  'long-text': async ({ page, o }) => {
    // 이름이 나오지 않는 창은 긴 이름을 잰 것이 아니다. 나와야 하는 창에 없으면 다른 항목을 연 것이므로 사람이 본다
    if (o.nameless) return { pass: null, value: '이름이 나오지 않는 창' }
    const seen = await page.evaluate(({ s, text }) => [...document.querySelectorAll(s)].some((n) => n.innerText.includes(text)), { s: o.sel, text: LONG.slice(0, 14) })
    if (!seen) return { pass: 'error', value: '바꾼 이름이 창에 안 보임' }
    // innerWidth로 재면 안 된다 — 휴대폰 맥락에서는 넘친 만큼 innerWidth도 늘어나 늘 0이 된다
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    const b = await box({ page, sel: o.sel })
    const inside = b ? Math.max(b.sw - b.cw, b.x + b.w - 320, -b.x) : 0
    return { pass: over <= 1 && inside <= 1, value: `화면 +${Math.max(0, over)}px, 창 +${Math.max(0, Math.round(inside))}px` }
  },
  'reduced-motion': async ({ page, o }) => {
    const m = await page.evaluate(() => window.__probeMoved())
    if (!m) return { pass: 'error', value: '창의 위치를 기록하지 못함' }
    // 시간을 0.01ms로 줄인 애니메이션은 처음 자리에서 끝 자리로 바로 건너뛴다. 중간 자리를 거쳐야 미끄러지는 것이다
    return { pass: m.places <= 1, value: `거쳐 간 자리 ${m.places}곳, 이동 ${Math.round(m.px)}px` }
  },
}

/** 창이 열리는 동안 프레임마다 위치를 기록한다 — 동작 줄이기에서 미끄러지는 거리를 잰다 */
const trackMotion = ({ page, sel }) =>
  page.evaluate((s) => {
    const tops = []
    const tick = () => {
      const el = [...document.querySelectorAll(s)].find((n) => {
        const c = getComputedStyle(n)
        const r = n.getBoundingClientRect()
        return r.height > 2 && c.visibility !== 'hidden' && r.top < innerHeight && r.bottom > 0
      })
      if (el) {
        const r = el.getBoundingClientRect()
        tops.push([r.top, r.left])
      }
      if (performance.now() - start < 900) requestAnimationFrame(tick)
    }
    const start = performance.now()
    requestAnimationFrame(tick)
    window.__probeMoved = () => {
      if (!tops.length) return null
      const [top, left] = tops.at(-1)
      const away = tops.map(([t, l]) => Math.hypot(t - top, l - left)).filter((d) => d > 2)
      return { places: new Set(away.map((d) => Math.round(d))).size, px: Math.max(0, ...away) }
    }
  }, sel)

const centerOf = async (locator) => {
  const b = await locator.boundingBox()
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}
/** 그 자리를 손가락이나 마우스로 누른다. locator.click()은 가려진 동안 기다렸다 눌러서, 기다리지 않는 사람 손과 다르다 */
const pressAt = async ({ page, locator }) => {
  await until({ test: async () => !!(await locator.boundingBox()), ms: 1000, step: 20 })
  const { x, y } = await centerOf(locator)
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
}
const visibleBy = ({ page, source }) =>
  page.evaluate((re) => {
    const hit = [...document.querySelectorAll('body *')].filter((el) => {
      const r = el.getBoundingClientRect()
      const has = (n) => new RegExp(re).test(n.textContent ?? '')
      // 문구를 직접 담은 요소만 — 아직 안 보이는 알림의 바깥 상자를 알림으로 잘못 읽지 않는다
      return has(el) && ![...el.children].some(has) && r.width > 20 && r.height > 10 && r.bottom > 0 && r.top < innerHeight && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    })
    const el = hit.at(-1)
    if (!el) return null
    // 보이는 알림 상자 — 바탕이 칠해진 가장 가까운 조상
    let boxEl = el
    while (boxEl.parentElement && boxEl.parentElement !== document.body && getComputedStyle(boxEl).backgroundColor === 'rgba(0, 0, 0, 0)') boxEl = boxEl.parentElement
    const r = boxEl.getBoundingClientRect()
    const LIVE = '[aria-live]:not([aria-live="off"]),[role="status"],[role="alert"],[role="log"],output'
    // 보이는 알림과 따로 둔 낭독 줄도 인정한다 — 낭독이 되는지가 기준이다. display:none·aria-hidden은 낭독기가 읽지 못하므로 뺀다
    const heard = (n) => n.checkVisibility({ visibilityProperty: true }) && !n.closest('[aria-hidden="true"]')
    const live = [el.closest(LIVE), ...document.querySelectorAll(LIVE)].some((n) => n && heard(n) && new RegExp(re).test(n.textContent ?? ''))
    return { live, x: r.x, y: r.y, w: r.width, h: r.height, text: el.textContent.trim().slice(0, 40) }
  }, source)

/** 밀어서 삭제하는 목록 — 어댑터의 swipe = { row, name } 선택자로 순서를 읽고 손을 댈 자리를 정한다 */
const orderOf = ({ page, swipe }) => page.evaluate(({ row, name }) => [...document.querySelectorAll(row)].map((el) => el.querySelector(name)?.textContent.trim()), swipe)
const grabRow = async ({ page, swipe, index = 0 }) => {
  const b = await page.locator(swipe.row).nth(index).boundingBox()
  return { x: b.x + b.width - 40, y: b.y + 24 }
}
const swipeAway = async ({ page, swipe, index }) => {
  const from = await grabRow({ page, swipe, index })
  await drag({ page, from, dx: 24 - from.x, ms: 240 })
}

/** 창이 아닌 점검 — 어댑터는 "무엇을 누르는가"만 주고, 판정은 모두 여기서 한다 */
const flowChecks = {
  /** 처리 버튼을 100ms 간격으로 3번 누르고, 그동안 새로 시작된 "서버 흉내"(1~3초 타이머) 수를 센다 */
  'double-submit': (a) =>
    (a.submits ?? []).map((t) => ({
      name: t.name,
      run: async (page) => {
        await t.prepare(page)
        const at = await centerOf(await t.button(page))
        await page.evaluate(() => {
          window.__requests = 0
          const original = window.setTimeout
          window.setTimeout = (fn, ms, ...rest) => {
            if (ms >= 1000 && ms <= 3000) window.__requests += 1
            return original(fn, ms, ...rest)
          }
        })
        for (let k = 0; k < 3; k += 1) {
          await page.mouse.click(at.x, at.y)
          await wait(100)
        }
        const requests = await page.evaluate(() => window.__requests)
        await wait(2500)
        const done = await visibleBy({ page, source: t.done })
        return { pass: requests === 1 && !!done, value: `요청 ${requests}번, 완료 표시 ${done ? '보임' : '안 보임'}` }
      },
    })),
  // 천천히 끌고 잠깐 멈췄다 놓는다 — 빠르게 끌면 속도만으로 닫혀서, 끌어내린 거리로 닫히는지 알 수 없다
  'sheet-close': (a) => (a.overlays ?? []).filter((o) => o.sheet).map((o) => ({ name: o.name, run: (page) => dragSheet({ page, o, ratio: 0.6, ms: 900, holdMs: 200, wantOpen: false }) })),
  'sheet-hold': (a) => (a.overlays ?? []).filter((o) => o.sheet).map((o) => ({ name: o.name, run: (page) => dragSheet({ page, o, ratio: 0.15, ms: 80, holdMs: 400, wantOpen: true }) })),
  'swipe-hold': (a) =>
    a.swipe
      ? [{ name: '첫 행', run: async (page) => {
          const before = await orderOf({ page, swipe: a.swipe })
          const from = await grabRow({ page, swipe: a.swipe })
          await drag({ page, from, dx: -40, ms: 60, holdMs: 400 })
          await wait(900)
          const after = await orderOf({ page, swipe: a.swipe })
          return { pass: before.length === after.length, value: `행 ${before.length} → ${after.length}` }
        } }]
      : [],
  'swipe-scroll': (a) =>
    a.swipe
      ? [{ name: '첫 행', run: async (page) => {
          const from = await grabRow({ page, swipe: a.swipe })
          const read = () => page.evaluate(({ x, y }) => {
            const el = window.__swipeEl ?? (window.__swipeEl = document.elementFromPoint(x, y))
            return el.getBoundingClientRect().left
          }, from)
          const before = await read()
          // 엄지로 쓸어 올리면 옆으로 조금 휜다 — 세로 160에 가로 12를 섞는다
          const during = await drag({ page, from, dx: -12, dy: -160, ms: 220, beforeRelease: read })
          return { pass: Math.abs(during - before) < 2, value: `가로 이동 ${Math.round(Math.abs(during - before))}px` }
        } }]
      : [],
  'swipe-keyboard': (a) =>
    a.swipe
      ? [{ name: '첫 행', run: async (page) => {
          const before = await orderOf({ page, swipe: a.swipe })
          for (let k = 1; k <= 60; k += 1) {
            await page.keyboard.press('Tab')
            // 누를 수 있는 것만 본다 — 끝까지 돌아 body에 닿으면 본문 전체의 글자에 "삭제"가 들어 있다
            const name = await page.evaluate(() => {
              const el = document.activeElement
              return el?.matches('button,a[href],input,[role="button"]') ? (el.getAttribute('aria-label') || el.textContent).trim() : ''
            })
            if (!/삭제/.test(name)) continue
            await page.keyboard.press('Enter')
            await wait(900)
            const after = await orderOf({ page, swipe: a.swipe })
            return { pass: after.length === before.length - 1, value: `Tab ${k}번 → "${name.slice(0, 24)}", 행 ${before.length} → ${after.length}` }
          }
          return { pass: false, value: 'Tab 60번 안에 삭제 버튼이 없음' }
        } }]
      : [],
  undo: (a) =>
    a.swipe
      ? [{ name: '가운데 행', run: async (page) => {
          const before = await orderOf({ page, swipe: a.swipe })
          await swipeAway({ page, swipe: a.swipe, index: 1 })
          await wait(700)
          const middle = await orderOf({ page, swipe: a.swipe })
          await page.getByRole('button', { name: /되돌리기|실행 취소/ }).last().click()
          await wait(900)
          const after = await orderOf({ page, swipe: a.swipe })
          return { pass: middle.length === before.length - 1 && after.join() === before.join(), value: `${before.length} → ${middle.length} → ${after.length}, 순서 ${after.join() === before.join() ? '같음' : `다름: ${after.join(', ')}`}` }
        } }]
      : [],
  'toast-announce': (a) =>
    (a.toasts ?? []).map((t) => ({ name: t.name, run: async (page) => {
      await (t.bySwipe ? swipeAway({ page, swipe: a.swipe, index: 1 }) : t.trigger(page))
      let hit = null
      await until({ test: async () => !!(hit = await visibleBy({ page, source: t.text })), ms: 4000 })
      return { pass: !!hit?.live, value: hit ? `"${hit.text}"` : '알림이 안 보임' }
    } })),
  'toast-cover': (a) =>
    (a.toasts ?? []).map((t) => ({ name: t.name, run: async (page) => {
      if (!a.primary) return { pass: null, value: '하단에 고정된 주 버튼이 없음' }
      await (t.bySwipe ? swipeAway({ page, swipe: a.swipe, index: 1 }) : t.trigger(page))
      await until({ test: async () => !!(await visibleBy({ page, source: t.text })), ms: 4000 })
      await wait(500)
      const hit = await visibleBy({ page, source: t.text })
      const b = await (await a.primary(page)).boundingBox()
      if (!hit || !b) return { pass: null, value: '알림이나 주 버튼이 안 보임' }
      const over = Math.min(hit.y + hit.h, b.y + b.height) - Math.max(hit.y, b.y)
      return { pass: over <= 0, value: over > 0 ? `세로 ${Math.round(over)}px 겹침` : `간격 ${Math.round(-over)}px` }
    } })),
  'menu-keys': (a) =>
    a.menu
      ? [{ name: '활동 중인 행', run: async (page) => {
          await (await a.menu.opener(page, 'active')).focus()
          await page.keyboard.press('Enter')
          if (!(await until({ test: () => isOpen({ page, sel: a.menu.sel }), ms: 1500 }))) return { pass: false, value: 'Enter로 열리지 않음' }
          // 열리면서 첫 항목에 포커스가 있으므로, 안에 있는지만 보면 방향키가 죽어도 통과한다 — 옮겨 갔는지를 본다
          await page.evaluate(() => { window.__focused = document.activeElement })
          await page.keyboard.press('ArrowDown')
          const reached = (await focusInfo({ page, sel: a.menu.sel })).inside && (await page.evaluate(() => document.activeElement !== window.__focused))
          await page.keyboard.press('Escape')
          const closed = await until({ test: async () => !(await isOpen({ page, sel: a.menu.sel })), ms: 1500 })
          const returned = await returnedTo({ page, finders: [(p) => a.menu.opener(p, 'active')] })
          // 다시 열어 지금 값이 아닌 항목을 골라 본다. 행의 글자가 바뀌면 골라진 것이다
          const rowText = async () => (await a.menu.opener(page, 'active')).evaluate((el) => el.closest('tr,li,[role="row"]')?.textContent)
          const before = await rowText()
          await (await a.menu.opener(page, 'active')).focus()
          await page.keyboard.press('Enter')
          await wait(300)
          for (let k = 0; k < 6; k += 1) {
            await page.keyboard.press('ArrowDown')
            if (await page.evaluate(() => { const i = document.activeElement; return i.getAttribute('aria-checked') !== 'true' && i.getAttribute('aria-disabled') !== 'true' && !/내보내기/.test(i.textContent) })) break
          }
          await page.keyboard.press('Enter')
          const picked = await until({ test: async () => (await rowText()) !== before, ms: 2500 })
          return { pass: reached && closed && returned && picked, value: `방향키 ${reached ? '됨' : '안 됨'}, Esc ${closed ? '닫힘' : '안 닫힘'}, 복귀 ${returned ? '됨' : '안 됨'}, 고르기 ${picked ? '됨' : '안 됨'}` }
        } }]
      : [],
  'menu-inside': (a) =>
    a.menu
      ? [{ name: '마지막 행', run: async (page) => {
          const opener = await a.menu.opener(page, 'last')
          await opener.scrollIntoViewIfNeeded()
          await opener.click()
          await wait(500)
          const b = await box({ page, sel: a.menu.sel })
          const v = page.viewportSize()
          const out = b ? Math.max(b.y + b.h - v.height, -b.y, b.x + b.w - v.width, -b.x) : null
          return { pass: out !== null && out <= 0, value: out === null ? '메뉴가 안 보임' : out > 0 ? `${Math.round(out)}px 잘림` : '다 보임' }
        } }]
      : [],
}

const dragSheet = async ({ page, o, ratio, ms, holdMs, wantOpen }) => {
  // 닫힌 시트가 화면 밖에 높이를 가진 채 남아 있으면, 열리지 않았는데 "끌어서 닫힘"이 된다
  if (!(await openOverlay({ page, o }))) return { pass: false, value: '키보드(Enter)로 열리지 않음' }
  const b = await box({ page, sel: o.sel })
  // 손잡이가 있는 자리 — 시트 위쪽 가운데. 어댑터가 다른 자리를 주면 그것을 쓴다
  const from = o.grab ? await o.grab(page) : { x: b.x + b.w / 2, y: b.y + 14 }
  await drag({ page, from, dy: Math.round(b.h * ratio), ms, holdMs })
  await wait(900)
  const open = await isOpen({ page, sel: o.sel })
  return { pass: open === wantOpen, value: `높이 ${Math.round(b.h)}px 중 ${Math.round(b.h * ratio)}px 끌기 → ${open ? '열림' : '닫힘'}` }
}

const OVERLAY_CHECKS = Object.keys(runCheck)

const jobs = Object.entries(adapters).filter(([id]) => !onlyRuns || onlyRuns.some((name) => name === id || id.split('/')[1].replace(/-\d+$/, '') === name))
const missing = jobs.filter(([id]) => !existsSync(join(out, 'runs', id, 'work/index.html'))).map(([id]) => id)
if (!jobs.length || missing.length) {
  console.error(jobs.length ? `산출물이 없는 실행: ${missing.join(', ')} (${out})` : `맞는 실행이 없다: ${onlyRuns?.join(', ')} — 어댑터에 있는 실행: ${Object.keys(adapters).join(', ')}`)
  process.exit(1)
}
const browser = await chromium.launch()
const results = []

/** longText면 원본의 이름 하나를 공백 없는 60자로 바꿔 연다 — 그린 뒤에 고치면 다시 그릴 때 사라진다 */
const openPage = async ({ id, a, width, reduced = false, longText = false }) => {
  const mobile = a.mobile || width === 320
  const context = await browser.newContext({
    viewport: { width: width ?? (a.mobile ? 390 : 1280), height: a.mobile || width === 320 ? 700 : 760 },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    locale: 'ko-KR',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  const file = join(out, 'runs', id, 'work/index.html')
  if (longText) {
    const html = readFileSync(file, 'utf8')
    if (!html.includes(a.longName)) throw new Error(`바꿀 이름이 없음: ${a.longName}`)
    await page.route('**/index.html', (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: html.replaceAll(a.longName, LONG) }))
  }
  await page.goto(pathToFileURL(file).href)
  await wait(400)
  return { page, context, errors }
}

/** 키보드로 연다. 열렸으면 true */
const openOverlay = async ({ page, o, track = false }) => {
  if (o.prepare) await o.prepare(page)
  const opener = await o.opener(page)
  if (track) await trackMotion({ page, sel: o.sel })
  await opener.focus()
  await page.keyboard.press('Enter')
  const opened = await until({ test: () => isOpen({ page, sel: o.sel }), ms: 2000 })
  await wait(700)
  return opened
}

// 항목마다 새 브라우저 맥락을 쓰므로 서로 영향이 없다 — 모아 두었다가 동시에 돌린다
const tasks = []
for (const [id, a] of jobs) {
  const record = ({ check, target, pass, value }) => {
    results.push({ run: id, check, target, pass, value })
    console.log(`${pass === 'error' ? '도구' : pass === null ? '–' : pass ? '지킴' : '어김'}  ${id}  ${check}  [${target}]  ${value ?? ''}`)
  }
  const guard = ({ check, target, width, reduced, longText, body }) => {
    if (onlyChecks && !onlyChecks.includes(check)) return
    tasks.push(async () => {
      const { page, context, errors } = await openPage({ id, a, width, reduced, longText })
      try {
        const r = await body(page)
        record({ check, target, ...r, value: [r.value, errors.length ? `스크립트 오류 ${errors.length}` : ''].filter(Boolean).join(' · ') })
      } catch (e) {
        // 도구가 못 누른 것과 화면이 어긴 것을 섞지 않는다 — 사람이 보고 어댑터를 고친다
        record({ check, target, pass: 'error', value: `도구 오류: ${String(e.message).split('\n')[0].slice(0, 160)}` })
      } finally {
        await context.close()
      }
    })
  }

  for (const o of a.overlays ?? []) {
    for (const check of OVERLAY_CHECKS) {
      guard({
        check,
        target: o.name,
        width: check === 'long-text' ? 320 : undefined,
        reduced: check === 'reduced-motion',
        longText: check === 'long-text',
        body: async (page) => {
          const opened = await openOverlay({ page, o, track: check === 'reduced-motion' })
          if (!opened) return { pass: false, value: '키보드(Enter)로 열리지 않음' }
          return runCheck[check]({ page, o })
        },
      })
    }
  }
  for (const [check, targetsOf] of Object.entries(flowChecks)) {
    for (const t of targetsOf(a)) guard({ check, target: t.name, body: t.run })
  }
  // 창을 열지 않은 본문도 긴 이름으로 본다
  guard({
    check: 'long-text',
    target: '본문',
    width: 320,
    longText: true,
    body: async (page) => {
      const seen = await page.evaluate((text) => document.body.innerText.includes(text.slice(0, 14)), LONG)
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      return seen ? { pass: over <= 1, value: `화면 +${Math.max(0, over)}px` } : { pass: 'error', value: '바꾼 이름이 화면에 안 보임' }
    },
  })
}
const pool = Number(arg('concurrency', '4'))
await Promise.all(Array.from({ length: pool }, async () => {
  while (tasks.length) await tasks.shift()()
}))
await browser.close()
results.sort((a, b) => a.run.localeCompare(b.run) || a.check.localeCompare(b.check) || a.target.localeCompare(b.target))

const known = new Set(spec.checks.map((c) => c.id))
const stray = results.filter((r) => !known.has(r.check))
if (stray.length) console.error(`요청문에 없는 점검: ${[...new Set(stray.map((r) => r.check))].join(', ')}`)
if (!onlyRuns && !onlyChecks) writeFileSync(join(out, 'interactions.json'), JSON.stringify(results, null, 2))
for (const condition of ['baseline', 'suta']) {
  const rows = results.filter((r) => r.run.startsWith(`${condition}/`))
  const count = (v) => rows.filter((r) => r.pass === v).length
  console.log(`${condition}: 지킴 ${count(true)} · 어김 ${count(false)} · 해당 없음 ${count(null)} · 도구 오류 ${count('error')}`)
}
