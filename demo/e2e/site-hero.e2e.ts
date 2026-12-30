import { expect, test } from '@playwright/test'

/** 흔한 노트북 크기 — 화면이 낮거나 좁을 때 첫 화면의 문장과 머리가 제자리에 서는지 본다. 자리 계산이 CSS 안에 있어 실제 브라우저로만 잴 수 있다 */
const LAPTOPS = [
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1440, height: 800 },
]

for (const size of LAPTOPS) {
  test(`가게 홈 ${size.width}×${size.height} — 문장이 머리에 가리지 않고, 아이콘이 오른쪽 여백 선에 선다`, async ({ page, isMobile }) => {
    test.skip(isMobile, '넓은 화면의 배치다')
    await page.setViewportSize({ width: size.width + 40, height: size.height })
    await page.goto('./#/screen-kit')
    await page.locator('input[name=skd-store-width]').nth(1).check()
    // 데모의 틀을 창 폭으로 — 미리보기 옆 여백이 빠진다
    await page.addStyleTag({ content: `.skd-frame[data-screen=store] { inline-size: ${size.width}px !important; max-inline-size: none !important }` })
    const at = await page.locator('[data-screen=store]').evaluate((frame) => {
      const rect = (selector: string) => frame.querySelector(selector)!.getBoundingClientRect()
      return { head: rect('.kit-site-head-in').bottom, say: rect('.kit-site-hero-lead').top, tools: rect('.kit-site-tools').right, end: rect('.kit-site-hero').right }
    })
    expect(at.say).toBeGreaterThanOrEqual(at.head)
    // 아이콘은 누르는 자리(44)의 여백만큼 선 밖으로 나간다
    expect(at.end - at.tools).toBeLessThanOrEqual(40)
  })
}
