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
