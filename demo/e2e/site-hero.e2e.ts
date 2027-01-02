import { expect, test } from '@playwright/test'

/** 흔한 노트북 크기 — 화면이 낮거나 좁을 때 첫 화면의 문장과 머리가 제자리에 서는지 본다. 자리 계산이 CSS 안에 있어 실제 브라우저로만 잴 수 있다 */
const LAPTOPS = [
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1440, height: 800 },
]

test('가게 홈 — 노트북 크기마다 문장이 머리에 가리지 않고, 아이콘이 오른쪽 여백 선에 선다', async ({ page, isMobile }) => {
  test.skip(isMobile, '넓은 화면의 배치다')
  test.slow() // 이 쪽은 화면 39개를 함께 그려 WebKit에서 여는 데만 20초 가까이 든다. 그래서 쪽도 한 번만 연다
  await page.goto('./#/screen-kit')
  await page.locator('input[name=skd-store-width]').nth(1).check()
  // 데모의 틀을 창 폭으로 — 미리보기 옆 여백이 빠진다
  await page.addStyleTag({ content: '.skd-frame[data-screen=store] { inline-size: var(--test-width) !important; max-inline-size: none !important }' })
  for (const size of LAPTOPS) {
    await page.setViewportSize({ width: size.width + 40, height: size.height })
    const at = await page.locator('[data-screen=store]').evaluate((frame: HTMLElement, width) => {
      frame.style.setProperty('--test-width', `${width}px`)
      const rect = (selector: string) => frame.querySelector(selector)!.getBoundingClientRect()
      const hero = rect('.kit-site-hero')
      return { head: rect('.kit-site-head-in').bottom, say: rect('.kit-site-hero-lead').top, tools: rect('.kit-site-tools').right, end: hero.right, width: hero.width, height: innerHeight }
    }, size.width)
    const name = `${size.width}×${size.height}`
    expect(Math.abs(at.width - size.width), `${name} 틀의 폭`).toBeLessThanOrEqual(4)
    expect(at.height, `${name} 창의 높이`).toBe(size.height)
    expect(at.say, `${name} 문장`).toBeGreaterThanOrEqual(at.head)
    // 아이콘은 누르는 자리(44)의 여백만큼 선 밖으로 나간다
    expect(at.end - at.tools, `${name} 아이콘`).toBeLessThanOrEqual(40)
  }
})

test('태블릿·작은 노트북 — 제목이 머리와 떨어지고, 폼이 화면 끝까지 늘어나지 않고, 업무 화면의 이름과 금액이 잘리지 않는다', async ({ page, isMobile }) => {
  test.skip(isMobile, '넓은 화면의 배치다')
  test.slow()
  await page.goto('./#/screen-kit')
  const screens = ['subscribe', 'login', 'pay', 'jobs', 'tasks', 'sales', 'rooms']
  for (const name of screens) await page.locator(`input[name=skd-${name}-width]`).nth(1).check()
  // 테두리를 빼야 안쪽 폭이 딱 1024다(1022면 태블릿 배치로 갈린다)
  await page.addStyleTag({ content: '.skd-frame[data-screen] { inline-size: var(--test-width) !important; max-inline-size: none !important; border: 0 !important }' })
  const resize = async ({ width, height }: { width: number; height: number }) => {
    await page.setViewportSize({ width: width + 40, height })
    await page.evaluate((value) => document.documentElement.style.setProperty('--test-width', `${value}px`), width)
  }

  for (const size of LAPTOPS) {
    await resize(size)
    const at = await page.locator('[data-screen=subscribe]').evaluate((frame) => {
      const rect = (selector: string) => frame.querySelector(selector)!.getBoundingClientRect()
      return { head: rect('.kit-site-head-in').bottom, title: rect('.kit-site-hero-title').top, lead: rect('.kit-site-hero-lead').bottom, lanes: rect('.kit-site-lanes').top }
    })
    expect(at.title, `${size.width}×${size.height} 제목`).toBeGreaterThanOrEqual(at.head)
    expect(at.lead, `${size.width}×${size.height} 문장`).toBeLessThan(at.lanes)
  }

  await resize({ width: 834, height: 1112 })
  for (const [name, selector, max] of [['login', '.kit-gate-form', 420], ['pay', '.kit-pay-form', 520]] as const) {
    const width = await page.locator(`[data-screen=${name}] ${selector}`).evaluate((form) => form.getBoundingClientRect().width)
    expect(width, `${name} 폼의 폭`).toBeLessThanOrEqual(max)
  }
  // 안 온 손님의 칸 — 처리 버튼이 이름과 인원을 가리지 않는다
  const guests = await page.locator('[data-screen=rooms] .kit-lane-code').evaluateAll((codes) => codes.filter((code) => code.scrollWidth > code.clientWidth + 1).map((code) => code.textContent))
  expect(guests, '별실 예약의 잘린 이름').toEqual([])

  await resize({ width: 1024, height: 768 })
  const cut = await page.evaluate(() => {
    const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]
    const board = document.querySelector('[data-screen=sales] .kit-work-board')!.getBoundingClientRect().right
    return {
      names: all('[data-screen=jobs] .kit-desk-row-title, [data-screen=tasks] .kit-desk-task .kit-desk-open').filter((name) => name.scrollWidth > name.clientWidth + 1 || name.clientWidth < 40).map((name) => name.textContent),
      days: all('[data-screen=tasks] .kit-load-head').filter((head) => head.scrollWidth > head.clientWidth + 1).map((head) => head.textContent),
      money: all('[data-screen=sales] .kit-lane-foot').filter((foot) => foot.getBoundingClientRect().right > board + 1).length,
    }
  })
  expect(cut).toEqual({ names: [], days: [], money: 0 })
})

test('매거진 홈 — 태블릿 폭에서 읽는 시간별 기사가 두 칸·세 칸으로 서서 화면 폭을 채운다', async ({ page, isMobile }) => {
  test.skip(isMobile, '넓은 화면의 배치다')
  test.slow()
  await page.setViewportSize({ width: 874, height: 1112 })
  await page.goto('./#/screen-kit')
  await page.locator('input[name=skd-journal-width]').nth(1).check()
  await page.addStyleTag({ content: '.skd-frame[data-screen=journal] { inline-size: 834px !important; max-inline-size: none !important; border: 0 !important }' })
  const rows = await page.locator('[data-screen=journal]').evaluate((frame) =>
    ['middle', 'small'].map((size) => {
      const share = frame.querySelector(`.kit-issue-share[data-size=${size}]`)!
      const pics = [...share.querySelectorAll('.kit-media-pic')].map((pic) => pic.getBoundingClientRect())
      return { tops: new Set(pics.map((pic) => Math.round(pic.top))).size, gap: Math.round(Math.abs(share.getBoundingClientRect().right - Math.max(...pics.map((pic) => pic.right)))) }
    }),
  )
  expect(rows).toEqual([{ tops: 1, gap: 0 }, { tops: 1, gap: 0 }])
})

test('낮은 노트북 창 — 지금 선이 손님 이름을 긋지 않고, 담기가 첫 화면에 있고, 첫 문장이 머리와 떨어진다', async ({ page, isMobile }) => {
  test.skip(isMobile, '넓은 화면의 배치다')
  test.slow()
  await page.goto('./#/screen-kit')
  for (const name of ['store', 'dish', 'rooms']) await page.locator(`input[name=skd-${name}-width]`).nth(1).check()
  await page.addStyleTag({
    content: '.skd-frame[data-screen] { inline-size: var(--test-width) !important; max-inline-size: none !important; border: 0 !important; --kit-desk-frame-height: 100vh !important }',
  })
  // 1366×768 노트북에서 브라우저의 탭·주소·즐겨찾기 줄을 뺀 창
  for (const { width, height } of [{ width: 1366, height: 650 }, { width: 1280, height: 600 }]) {
    const name = `${width}×${height}`
    await page.setViewportSize({ width: width + 40, height })
    await page.evaluate((value) => document.documentElement.style.setProperty('--test-width', `${value}px`), width)

    const struck = await page.locator('[data-screen=rooms] .kit-desk-board').evaluate((board) =>
      [...board.querySelectorAll('.kit-lane')].flatMap((lane) => {
        const track = lane.querySelector('.kit-lane-track')!
        const now = track.getBoundingClientRect().top + parseFloat(getComputedStyle(track, '::after').top)
        return [...lane.querySelectorAll('.kit-lane-code')]
          .filter((code) => {
            // 글자의 몸통 — 줄 상자의 위아래 여백은 뺀다
            const box = code.getBoundingClientRect()
            const middle = (box.top + box.bottom) / 2
            return Math.abs(now - middle) < 7
          })
          .map((code) => code.textContent)
      }),
    )
    expect(struck, `${name} 지금 선이 지나는 이름`).toEqual([])
    const late = await page.locator('[data-screen=rooms] .kit-lane-late').evaluateAll((all) => all.filter((one) => one.scrollWidth > one.clientWidth + 1).length)
    expect(late, `${name} 잘린 늦은 시간`).toBe(0)

    const gap = await page.locator('[data-screen=store]').evaluate((frame) => {
      window.scrollTo({ top: frame.getBoundingClientRect().top + scrollY, behavior: 'instant' }) // 머리는 스크롤을 따라온다
      return frame.querySelector('.kit-site-hero-lead')!.getBoundingClientRect().top - frame.querySelector('.kit-site-head-in')!.getBoundingClientRect().bottom
    })
    expect(gap, `${name} 문장과 머리 사이`).toBeGreaterThanOrEqual(20)

    const button = await page.locator('[data-screen=dish]').evaluate((frame) => {
      window.scrollTo({ top: frame.getBoundingClientRect().top + scrollY, behavior: 'instant' })
      return new Promise<number>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(frame.querySelector('.kit-site-buy-button')!.getBoundingClientRect().bottom))))
    })
    expect(button, `${name} 담기`).toBeLessThanOrEqual(height)
  }
})

test('결제·채팅 — 폼을 끝까지 내려도 결제 금액이 창에 남고, "맨 아래로"가 답의 글을 덮지 않는다', async ({ page, isMobile }) => {
  test.skip(isMobile, '넓은 화면의 배치다')
  test.slow()
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('./#/screen-kit')
  for (const name of ['pay', 'chat']) await page.locator(`input[name=skd-${name}-width]`).nth(1).check()
  // 틀 하나를 창으로 — 데모의 미리보기 틀은 스스로 스크롤하지 않는다
  await page.addStyleTag({
    content: '.skd-frame[data-test] { position: fixed !important; inset: 0; z-index: 9999; inline-size: auto !important; max-inline-size: none !important; block-size: auto !important; max-block-size: none !important; overflow: auto !important; border: 0 !important; --kit-gate-height: 100vh !important; --kit-chat-height: 100vh !important }',
  })
  const pay = page.locator('[data-screen=pay]')
  await pay.evaluate((frame) => {
    frame.dataset.test = ''
    frame.scrollTo({ top: frame.scrollHeight, behavior: 'instant' })
  })
  const at = await pay.evaluate((frame) => ({ scrolled: frame.scrollTop, top: frame.querySelector('.kit-pay-amount')!.getBoundingClientRect().top }))
  expect(at.scrolled).toBeGreaterThan(100)
  expect(at.top, '결제 금액').toBeGreaterThan(0)

  await pay.evaluate((frame) => delete frame.dataset.test)
  const chat = page.locator('[data-screen=chat-talk]')
  await chat.evaluate((frame) => (frame.dataset.test = ''))
  await expect(chat.locator('.kit-chat-down')).toBeVisible()
  const over = await chat.evaluate((frame) => frame.querySelector('.kit-chat-scroll')!.getBoundingClientRect().bottom - frame.querySelector('.kit-chat-down')!.getBoundingClientRect().top)
  // 스크롤 칸의 아래 24는 글이 옅어지는 자리다
  expect(over, '답을 덮는 높이').toBeLessThanOrEqual(30)
})

test('요금제 세 열 — 낮은 창에서도 월·연 전환이 작업대에 닿지 않고, 권하는 열의 버튼이 첫 화면에 있다', async ({ page, isMobile }) => {
  test.skip(isMobile, '넓은 화면의 배치다')
  test.slow()
  await page.goto('./#/screen-kit')
  await page.locator('input[name=skd-bench-width]').nth(1).check()
  await page.addStyleTag({ content: '[data-screen=bench] { position: fixed !important; inset: 0; z-index: 9999; inline-size: auto !important; max-inline-size: none !important; block-size: auto !important; max-block-size: none !important; overflow: auto !important; border: 0 !important; --kit-gate-height: 100vh !important }' })
  const frame = page.locator('[data-screen=bench]')
  for (const [width, height] of [[1440, 900], [1366, 650], [1024, 768]]) {
    await page.setViewportSize({ width, height })
    const at = await frame.evaluate((box) => {
      const of = (selector: string) => box.querySelector(selector)!.getBoundingClientRect()
      const rows = [...box.querySelectorAll('.kit-plan-action')].map((node) => Math.round(node.getBoundingClientRect().top))
      return { cycle: of('.kit-land-billing').bottom, scene: of('.kit-plans-scene').bottom, wide: of('.kit-plans-scene').width, button: of('[data-pick] .kit-button').bottom, rows: new Set(rows).size }
    })
    // 반죽의 꼭대기는 그림 바닥에서 폭의 8.5%다
    expect(at.cycle, `${width}×${height} 전환 단추`).toBeLessThan(at.scene - at.wide * 0.085)
    expect(at.button, `${width}×${height} 버튼`).toBeLessThanOrEqual(height)
    expect(at.rows, '버튼의 높이').toBe(1)
  }
})

test('요금제 세 열 — 폰에서 이름을 누르면 그 열만 남고 그림도 그 칸으로 간다', async ({ page }) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/screen-kit')
  await page.locator('input[name=skd-bench-width]').nth(0).check()
  const frame = page.locator('[data-screen=bench]')
  const columns = frame.locator('.kit-plan')
  await expect(columns.nth(1)).toBeVisible()
  await expect(columns.nth(0)).toBeHidden()
  await frame.getByRole('radio').nth(2).check()
  await expect(columns.nth(2)).toBeVisible()
  await expect(columns.nth(1)).toBeHidden()
  const shift = await frame.evaluate((box) => {
    const scene = box.querySelector('.kit-plans-scene')!.getBoundingClientRect()
    return (scene.left - box.querySelector('.kit-plans-scene > img')!.getBoundingClientRect().left) / scene.width
  })
  expect(shift).toBeCloseTo(2, 1)
})

test('행사 첫 화면 — 어느 창에서나 이름·사실·한 줄의 이름표까지 들어오고, 넘기면 조각이 이어진다', async ({ page, isMobile }) => {
  test.skip(isMobile, '넓은 화면의 배치다')
  test.slow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/screen-kit')
  await page.locator('input[name=skd-event-width]').nth(1).check()
  await page.addStyleTag({ content: '[data-screen=event] { position: fixed !important; inset: 0; z-index: 9999; inline-size: auto !important; max-inline-size: none !important; block-size: auto !important; max-block-size: none !important; overflow: auto !important; border: 0 !important; --kit-event-height: 100vh !important }' })
  const frame = page.locator('[data-screen=event]')
  for (const [width, height] of [[1440, 900], [1366, 650], [1280, 720], [1024, 768]]) {
    await page.setViewportSize({ width, height })
    const at = await frame.evaluate((box) => {
      const arts = [...box.querySelectorAll('.kit-longline-art > img')].map((node) => node.getBoundingClientRect())
      return {
        name: box.querySelector('.kit-longline-text strong')!.getBoundingClientRect().bottom,
        gap: Math.max(...arts.slice(1).map((art, index) => art.left - arts[index].right)),
      }
    })
    expect(at.name, `${width}×${height} 이름표`).toBeLessThanOrEqual(height)
    expect(at.gap, '조각 사이의 틈').toBeLessThanOrEqual(0)
  }
  const back = frame.locator('.kit-longline-move[data-to=start]')
  await expect(back).toBeHidden()
  await frame.locator('.kit-longline-move[data-to=end]').click()
  await expect(back).toBeVisible()
})

test('행사 — 폰에서는 상이 세로로 서고, 집과 시간을 고르면 낼 돈이 적힌다', async ({ page }) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/screen-kit')
  await page.locator('input[name=skd-event-width]').nth(0).check()
  const frame = page.locator('[data-screen=event]')
  const line = await frame.evaluate((box) => {
    const arts = [...box.querySelectorAll('.kit-longline-art > img')].map((node) => node.getBoundingClientRect())
    return { down: arts[1].top - arts[0].top, side: arts[1].left - arts[0].left, over: box.scrollWidth - box.clientWidth }
  })
  expect(line.down).toBeGreaterThan(100)
  expect(Math.abs(line.side)).toBeLessThan(1)
  expect(line.over, '가로 넘침').toBeLessThanOrEqual(0)
  await frame.locator('.kit-longline-pick').nth(6).click()
  await frame.locator('.skd-event-order .kit-slot').nth(2).click()
  await expect(frame.locator('.skd-event-pay')).toBeEnabled()
  await frame.locator('.skd-event-pay').click()
  await expect(frame.getByRole('status')).toBeVisible()
})

test('작업실의 벽 — 모든 모형이 같은 축척이고 한 줄의 아래 끝이 맞으며, 누르면 그 집의 상세가 맨 위부터 열린다', async ({ page, isMobile }) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/screen-kit')
  const frame = page.locator('[data-screen=studio]')
  for (const width of isMobile ? [0] : [0, 1]) {
    await page.locator('input[name=skd-studio-width]').nth(width).check()
    const wall = await frame.evaluate((box) => {
      const items = [...box.querySelectorAll<HTMLElement>('.kit-folio-item')].map((item) => {
        const art = item.querySelector('img')!.getBoundingClientRect()
        return { scale: art.width / Number(item.style.getPropertyValue('--span')), top: Math.round(item.querySelector('strong')!.getBoundingClientRect().top), bottom: art.bottom }
      })
      return { items, over: box.scrollWidth - box.clientWidth }
    })
    const scales = wall.items.map(({ scale }) => scale)
    expect(Math.max(...scales) - Math.min(...scales), '축척').toBeLessThan(0.1)
    expect(new Set(wall.items.map(({ top }) => top)).size, '한 줄에 둘 이상 서는 줄이 있다').toBeLessThan(wall.items.length)
    for (const item of wall.items) for (const other of wall.items) if (item.top === other.top) expect(Math.abs(item.bottom - other.bottom), '아래 끝').toBeLessThan(1)
    expect(wall.over, '가로 넘침').toBeLessThanOrEqual(0)
  }
  await page.locator('input[name=skd-studio-width]').nth(0).check()
  // 좁은 폰 — 작은 작품 둘은 여전히 한 줄에 선다. 모두 한 줄에 하나씩 서면 크기 차이를 견줄 수 없다
  for (const width of [393, 352]) {
    await page.setViewportSize({ width, height: 800 })
    const lines = await frame.evaluate((box) => [...box.querySelectorAll('.kit-folio-item strong')].map((name) => Math.round(name.getBoundingClientRect().top)))
    expect(new Set(lines).size, `창 ${width} — 줄 수`).toBeLessThan(lines.length)
  }
  await frame.locator('.kit-folio-link').nth(2).click()
  await expect(frame.locator('h1')).toBeFocused()
  const order = await frame.evaluate((box) => {
    const top = (selector: string) => box.querySelector(selector)!.getBoundingClientRect().top
    return { scroll: box.scrollTop, title: top('h1'), shot: top('.kit-folio-shots img'), facts: top('.kit-folio-facts') }
  })
  expect(order.scroll).toBe(0)
  expect(order.shot, '폰에서는 사진이 글보다 먼저').toBeGreaterThan(order.title)
  expect(order.facts).toBeGreaterThan(order.shot)
})
