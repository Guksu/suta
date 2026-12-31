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
