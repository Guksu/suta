import { expect, test, type Locator, type Page } from '@playwright/test'
import { centerOf, collectErrors, openDemo, pressTwice, readClicks, recordClicks } from './helpers'

/** 창 다섯 가지 — 여는 버튼과, 떠 있는 동안 보이는 것, 창 안에서 닫는 자리 */
type WindowCase = {
  slug: string
  opener: (page: Page) => Locator
  layer: (page: Page) => Locator
  closer: (page: Page) => Locator
}

const CASES: WindowCase[] = [
  {
    slug: 'bottom-sheet',
    opener: (page) => page.locator('.sheet-demo-stage button'),
    layer: (page) => page.locator('.bottom-sheet[data-open="true"]'),
    closer: (page) => page.locator('.sheet-menu button').first(),
  },
  {
    slug: 'modal-dialog',
    opener: (page) => page.locator('.modal-stage-actions button').first(),
    layer: (page) => page.locator('dialog[open]'),
    closer: (page) => page.locator('dialog[open] .modal-demo-actions button').first(),
  },
  {
    slug: 'hamburger-menu',
    opener: (page) => page.locator('.drawer-stage-header button'),
    layer: (page) => page.locator('.demo-drawer[data-open="true"]'),
    closer: (page) => page.locator('.drawer-nav a').nth(1),
  },
  {
    slug: 'zoom-lightbox',
    opener: (page) => page.locator('.zoom-card').first(),
    layer: (page) => page.locator('.zoom-ghost'),
    closer: (page) => page.locator('.zoom-ghost'),
  },
  {
    slug: 'swipe-dismiss-viewer',
    opener: (page) => page.locator('.dismiss-thumb').first(),
    layer: (page) => page.locator('.viewer-image'),
    closer: (page) => page.locator('.viewer-chrome'),
  },
]

/** 여는 움직임이 끝날 때까지 — 같은 자리에 두 번 연달아 있으면 멈춘 것이다 */
const settle = async (target: Locator) => {
  await expect(target).toBeVisible()
  let last = ''
  await expect
    .poll(async () => {
      const box = JSON.stringify(await target.boundingBox())
      const still = box === last
      last = box
      return still
    }, { intervals: [80] })
    .toBe(true)
}

for (const { slug, opener, layer, closer } of CASES) {
  test.describe(slug, () => {
    test('키보드로 열고 Esc로 닫으면 여는 버튼으로 돌아온다', async ({ page, isMobile }) => {
      test.skip(isMobile, '휴대전화에는 Esc가 없다')
      const errors = collectErrors(page)
      await openDemo({ page, slug })
      await opener(page).focus()
      await page.keyboard.press('Enter')
      await settle(layer(page))
      await page.keyboard.press('Escape')
      await expect(layer(page)).toHaveCount(0)
      await expect(opener(page)).toBeFocused()
      expect(errors).toEqual([])
    })

    test('닫는 자리를 두 번 눌러도 뒤 화면이 눌리지 않는다', async ({ page }) => {
      await openDemo({ page, slug })
      await opener(page).click()
      await settle(layer(page))
      await settle(closer(page))
      await recordClicks(page)
      await pressTwice({ page, target: closer(page) })
      await page.waitForTimeout(700)
      expect((await readClicks(page)).filter((click) => click.startsWith('뒤'))).toEqual([])
      await expect(layer(page)).toHaveCount(0)
    })

    test('닫자마자 여는 버튼을 누르면 다시 열린다', async ({ page }) => {
      await openDemo({ page, slug })
      await opener(page).scrollIntoViewIfNeeded()
      const again = await centerOf(opener(page))
      await opener(page).click()
      await settle(layer(page))
      await settle(closer(page))
      const from = await centerOf(closer(page))
      test.skip(Math.hypot(from.x - again.x, from.y - again.y) < 48, '닫는 자리와 여는 자리가 겹친다 — 두 번 누르기로 본다')
      await page.mouse.click(from.x, from.y)
      await page.waitForTimeout(120)
      await page.mouse.click(again.x, again.y)
      await settle(layer(page))
    })

    test('닫은 뒤 페이지가 다시 스크롤된다', async ({ page }) => {
      await openDemo({ page, slug })
      await opener(page).click()
      await settle(layer(page))
      await settle(closer(page))
      // 확대본은 그림이라 누름을 뒤의 백드롭이 받는다 — 요소가 아니라 자리를 누른다
      const { x, y } = await centerOf(closer(page))
      await page.mouse.click(x, y)
      await expect(layer(page)).toHaveCount(0)
      await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).overflowY)).not.toBe('hidden')
    })
  })
}

test('바텀시트 — 뒤로 가기는 페이지를 떠나지 않고 시트를 닫는다', async ({ page }) => {
  await openDemo({ page, slug: 'bottom-sheet' })
  const url = page.url()
  await page.locator('.controls input[type="checkbox"]').nth(1).check()
  await page.locator('.sheet-demo-stage button').click()
  const sheet = page.locator('.bottom-sheet[data-open="true"]')
  await settle(sheet)
  await page.goBack()
  await expect(sheet).toHaveCount(0)
  expect(page.url()).toBe(url)
})

test('모달 — 바깥을 누르면 닫히고, 나가는 움직임 뒤에 자리를 비운다', async ({ page }) => {
  await openDemo({ page, slug: 'modal-dialog' })
  await page.locator('.modal-stage-actions button').first().click()
  const dialog = page.locator('dialog[open]')
  await settle(dialog)
  await page.mouse.click(8, 8)
  await expect(dialog).toHaveCount(0)
  await expect.poll(() => page.locator('dialog.modal').first().evaluate((el) => getComputedStyle(el).display)).toBe('none')
})

/** 도장 9개까지 채우고 열 번째를 찍으면 축하가 뜬다 */
const openCelebration = async (page: Page) => {
  await openDemo({ page, slug: 'celebration' })
  const [stamp, fill] = [0, 1].map((index) => page.locator('.celebration-demo-card').first().locator('button').nth(index))
  await fill.click()
  await stamp.click()
  const dialog = page.locator('dialog[open]')
  await settle(dialog.getByRole('button'))
  return { stamp, dialog, action: dialog.getByRole('button') }
}

test('축하 — 닫는 버튼을 두 번 눌러도 뒤 화면이 눌리지 않고, 여는 버튼으로 돌아온다', async ({ page }) => {
  const { stamp, dialog, action } = await openCelebration(page)
  await recordClicks(page)
  await pressTwice({ page, target: action })
  await page.waitForTimeout(700)
  expect((await readClicks(page)).filter((click) => click.startsWith('뒤'))).toEqual([])
  await expect(dialog).toHaveCount(0)
  await expect(stamp).toBeFocused()
})

test('축하 — 휴대전화를 눕혀도 닫는 버튼이 화면 안에 있다', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 })
  const { action } = await openCelebration(page)
  await expect(action).toBeInViewport({ ratio: 1 })
})
