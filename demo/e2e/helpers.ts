import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, type Locator, type Page } from '@playwright/test'

/** 데모 목록 — 레지스트리(src/demos/index.ts)가 단일 출처다. CSS·JSX를 import하는 파일이라 글자로 읽는다 */
export const SLUGS = [
  ...readFileSync(fileURLToPath(new URL('../src/demos/index.ts', import.meta.url)), 'utf8').matchAll(/^ {4}slug: '([^']+)'/gm),
].map((found) => found[1])

/** 화면의 오류를 모은다 — goto보다 먼저 부른다 */
export const collectErrors = (page: Page) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(`예외: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() !== 'error') return
    // 첫 화면의 비교 섹션은 만들어진 화면을 가둔 창(sandbox iframe)에 담는다. 그 화면이 스스로 포커스를 옮기려 하면
    // Chromium이 막고 이 안내를 남긴다. 데모의 잘못이 아니라 가둔 결과다
    if (message.text().startsWith('Blocked autofocusing on a')) return
    errors.push(`콘솔: ${message.text()}`)
  })
  return errors
}

export const openDemo = async ({ page, slug, lang = 'ko' }: { page: Page; slug: string; lang?: 'ko' | 'en' }) => {
  await page.goto(`./?lang=${lang}#/${slug}`)
  await expect(page.locator('main')).toBeVisible()
  // 데모 화면은 페이지를 열 때 받는다 — 받기 전에 재면 빈 자리를 재게 된다.
  // 화면 마흔 개를 그리는 screen-kit은 WebKit에서 4초(기본 한도)를 넘는다. 쪽을 여는 시간이라 넉넉히 기다린다
  await expect(page.locator('.demo-wait')).toHaveCount(0, { timeout: 20_000 })
}

/** 이 뒤에 눌린(click이 난) 요소를 모은다. 창을 닫은 누름이 뒤로 샜는지 볼 때 쓴다 */
export const recordClicks = (page: Page) =>
  page.evaluate(() => {
    const seen: string[] = []
    ;(window as unknown as { __clicks: string[] }).__clicks = seen
    document.addEventListener(
      'click',
      (event) => {
        const target = event.target as Element
        seen.push(`${target.closest('dialog, .bottom-sheet, .sheet-backdrop, .drawer, .drawer-backdrop, .zoom-backdrop, .zoom-ghost, .viewer-backdrop, .viewer-chrome, .viewer-image') ? '창' : '뒤'}:${(target.closest('button, a') ?? target).textContent?.trim().slice(0, 20)}`)
      },
      true,
    )
  })

export const readClicks = (page: Page) => page.evaluate(() => (window as unknown as { __clicks: string[] }).__clicks)

export const centerOf = async (target: Locator) => {
  const box = await target.boundingBox()
  if (!box) throw new Error('보이지 않는 요소다')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/** 같은 자리를 두 번 누른다 — 사람이 급하게 두 번 누르는 간격 */
export const pressTwice = async ({ page, target, gapMs = 90 }: { page: Page; target: Locator; gapMs?: number }) => {
  const { x, y } = await centerOf(target)
  await page.mouse.click(x, y)
  await page.waitForTimeout(gapMs)
  await page.mouse.click(x, y)
}
