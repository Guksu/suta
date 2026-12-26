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
  test(`${slug || '첫 화면'} — 오류 없이 뜨고, 옆으로 넘치지 않고, 접근성 위반이 없다`, async ({ page }) => {
    const errors = collectErrors(page)
    await openDemo({ page, slug })
    await expect(page.locator('main.content').getByRole('heading').first()).toBeVisible()
    // 글꼴·사진이 자리를 잡은 뒤에 잰다
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(300)

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, '가로 넘침(px)').toBeLessThanOrEqual(0)

    await page.evaluate(axe)
    const violations = await page.evaluate(async () => {
      const { axe } = window as unknown as {
        axe: { run: (context: object, options: object) => Promise<{ violations: { id: string; nodes: { target: unknown[] }[] }[] }> }
      }
      // layout-principles의 '고치기 전'(lp-b-*)은 일부러 틀리게 만든 예시다 — 그 안의 위반은 세지 않는다
      const result = await axe.run({ exclude: ['[class*="lp-b-"]'] }, { resultTypes: ['violations'] })
      return result.violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(' ')).join(' | ')}`)
    })
    expect(violations).toEqual([])
    expect(errors).toEqual([])
  })
}
