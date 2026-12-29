import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'
import { collectErrors, openDemo, SLUGS } from './helpers'

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

test('데모 목록을 읽었다', () => {
  expect(SLUGS.length).toBeGreaterThan(50)
})

// '' = 첫 화면
for (const slug of ['', 'credits', ...SLUGS]) {
  test(`${slug || '첫 화면'} — 오류 없이 뜨고, 옆으로 넘치지 않고, 접근성 위반이 없다`, async ({ page }, testInfo) => {
    // 화면 마흔 개를 한 쪽에 그리는 데모 — 접근성 검사만 10초를 넘어, 바쁜 기계에서는 20초로 모자란다
    if (slug === 'screen-kit') test.slow()
    const errors = collectErrors(page)
    await openDemo({ page, slug })
    await expect(page.locator('main').getByRole('heading').first()).toBeVisible()
    // 글꼴·사진이 자리를 잡은 뒤에 잰다
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(300)

    // 한 가지가 어긋나도 나머지를 끝까지 본다(expect.soft) — 앞의 실패가 뒤의 결함을 가리지 않게
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect.soft(overflow, '가로 넘침(px)').toBeLessThanOrEqual(0)

    await page.evaluate(axe)
    const violations = await page.evaluate(async () => {
      const { axe } = window as unknown as {
        axe: { run: (context: object, options: object) => Promise<{ violations: { id: string; nodes: { target: unknown[] }[] }[] }> }
      }
      // iframes: 첫 화면의 가둔 창 안은 다른 출처라 axe가 말을 걸면 Firefox·WebKit이 콘솔 오류를 남긴다. 그 안은 보존한 산출물이라 보지 않는다
      // layout-principles의 '고치기 전'(lp-b-*)은 일부러 틀리게 만든 예시다 — 그 안의 위반은 세지 않는다
      const result = await axe.run({ exclude: ['[class*="lp-b-"]'] }, { resultTypes: ['violations'], iframes: false })
      return result.violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(' ')).join(' | ')}`)
    })
    expect.soft(violations, '접근성 위반').toEqual([])
    expect.soft(errors, '콘솔 오류').toEqual([])

    // 브라우저마다의 모습을 사람이 볼 수 있게 남긴다(검사 워크플로가 올려 둔다)
    if (process.env.CI) await page.screenshot({ path: `e2e-results/shots/${testInfo.project.name}/${slug || 'home'}.jpg`, type: 'jpeg', quality: 70 })
  })
}
