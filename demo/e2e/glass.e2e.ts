import { expect, test, type Page } from '@playwright/test'
import { openDemo } from './helpers'

/**
 * 유리판·반투명 머리의 흐림이 브라우저마다 실제로 그려지는가.
 * 흐림을 켠 화면과 끈 화면을 찍어 견준다. 같으면 흐림이 걸리지 않은 것이다.
 * 캡처가 흐림을 담지 못하는 브라우저가 있을 수 있어, 가장 단순한 페이지로 먼저 확인하고 거기서도 같으면 건너뛴다.
 */

/** 두 그림에서 색이 다른(한 채널이라도 4 넘게) 점의 비율. 검은 유리 0.72 밑에서는 뒤의 차이가 0.28로 줄어 문턱을 낮게 둔다 */
const changedRatio = async ({ page, shots }: { page: Page; shots: Buffer[] }) =>
  page.evaluate(async (images) => {
    const [a, b] = await Promise.all(
      images.map(async (data) => {
        const image = new Image()
        image.src = `data:image/png;base64,${data}`
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.width
        canvas.height = image.height
        const context = canvas.getContext('2d')!
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, canvas.width, canvas.height).data
      }),
    )
    let changed = 0
    for (let i = 0; i < a.length; i += 4) {
      if ([0, 1, 2].some((channel) => Math.abs(a[i + channel] - b[i + channel]) > 4)) changed += 1
    }
    return changed / (a.length / 4)
  }, shots.map((shot) => shot.toString('base64')))

const blurChange = async ({ page, selector }: { page: Page; selector: string }) => {
  // 화면보다 긴 데모는 바가 첫 화면 밖에 있다. 바 자신은 sticky라 바로 부르면 안쪽 스크롤이 움직여, 화면 한가운데로 페이지만 옮긴다
  await page.evaluate((target) => {
    const { top } = document.querySelector(target)!.getBoundingClientRect()
    window.scrollBy(0, top - innerHeight / 2)
  }, selector)
  await page.waitForTimeout(100)
  const box = await page.locator(selector).first().boundingBox()
  if (!box) throw new Error(`${selector}가 보이지 않는다`)
  const on = await page.screenshot({ clip: box, animations: 'disabled' })
  await page.addStyleTag({ content: `${selector} { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; transition: none !important; }` })
  const off = await page.screenshot({ clip: box, animations: 'disabled' })
  return changedRatio({ page, shots: [on, off] })
}

/** 바 밑에 사진이나 글자가 지나가는 스크롤 자리. 바 밑이 빈 자리면 흐려도 같은 그림이다 */
const TARGETS = [
  { slug: 'glass-surface', selector: '.glass-stage .glass-nav', scroller: '.glass-stage', top: 330 },
  { slug: 'glass-nav', selector: '.gnav-bar', scroller: '.gn-phone', top: 300 },
] as const

test.describe('흐림이 실제로 그려진다', () => {
  test.beforeEach(async ({ page }) => {
    await page.setContent(`<meta name="viewport" content="width=device-width"><style>
      body { margin: 0; height: 200px; background: repeating-linear-gradient(90deg, #000 0 8px, #fff 8px 16px); }
      #plate { position: fixed; inset: 20px auto auto 20px; width: 200px; height: 80px; -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); }
    </style><div id="plate"></div>`)
    const control = await blurChange({ page, selector: '#plate' })
    test.skip(control < 0.5, `이 브라우저의 캡처는 흐림을 담지 못한다(가장 단순한 페이지에서 바뀐 점 ${(control * 100).toFixed(0)}%)`)
  })

  for (const { slug, selector, scroller, top } of TARGETS) {
    test(slug, async ({ page }) => {
      await openDemo({ page, slug })
      // 조금 더 내렸다가 올린다 — 내리면 숨는 바(glass-nav)는 올릴 때 다시 나온다
      await page.locator(scroller).evaluate((element, y) => element.scrollTo(0, y + 60), top)
      await page.waitForTimeout(150)
      await page.locator(scroller).evaluate((element, y) => element.scrollTo(0, y), top)
      await page.waitForTimeout(500)
      expect(await blurChange({ page, selector })).toBeGreaterThan(0.05)
    })
  }
})

/** 캡처가 흐림을 담지 못하는 브라우저에서도 확인할 수 있는 것 — 선언을 알아듣고 요소에 걸었는가 */
const DECLARED = [
  { slug: 'glass-surface', selector: '.glass-stage .glass-nav' },
  { slug: 'glass-nav', selector: '.gnav-bar' },
  { slug: 'sticky-header', selector: '.sticky-header' },
] as const

for (const { slug, selector } of DECLARED) {
  test(`${slug} — 브라우저가 흐림 선언을 알아듣는다`, async ({ page }) => {
    await openDemo({ page, slug })
    const value = await page.locator(selector).first().evaluate((element) => {
      const style = getComputedStyle(element)
      return style.getPropertyValue('backdrop-filter') || style.getPropertyValue('-webkit-backdrop-filter')
    })
    expect(value).toContain('blur(')
  })
}
