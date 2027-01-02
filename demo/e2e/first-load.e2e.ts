import { expect, test, type Route } from '@playwright/test'

// 데모 화면을 열 때 받는 일을 실제 빌드에서 본다 — 첫 화면이 다시 무거워지거나, 받지 못했을 때 화면이 비는 것을 막는다

/** 압축하기 전 크기. 나누기 전에는 1,842KB + 1,216KB였고 나눈 뒤 약 410KB + 42KB다 */
const LIMIT = { js: 560 * 1024, css: 90 * 1024 }

test('첫 화면은 패턴 데모의 코드와 모양을 받지 않는다', async ({ page }) => {
  const got: { url: string; kind: 'js' | 'css'; size: Promise<number> }[] = []
  page.on('response', (response) => {
    const { pathname } = new URL(response.url())
    const kind = /^\/suta\/assets\/.+\.(js|css)$/.exec(pathname)?.[1] as 'js' | 'css' | undefined
    if (kind) got.push({ url: pathname, kind, size: response.body().then((body) => body.length, () => 0) })
  })
  await page.goto('./?lang=ko')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.waitForLoadState('networkidle')

  expect(got.map(({ url }) => url).filter((url) => /Demo-/.test(url))).toEqual([])
  // 글꼴 CSS(글자 조각 목록)는 첫 화면이 일부러 늦게 받는다. 그리기를 막는 것만 센다
  const blocking = await page.evaluate(() => [...document.querySelectorAll<HTMLLinkElement>('link[rel=stylesheet]')].map((link) => new URL(link.href).pathname).filter((path) => !path.includes('/runs/')))
  const sum = async (items: typeof got) => (await Promise.all(items.map(({ size }) => size))).reduce((all, size) => all + size, 0)
  const js = await sum(got.filter(({ kind }) => kind === 'js'))
  const css = await sum(got.filter(({ url }) => url === blocking[0]))
  expect(js, 'JS').toBeGreaterThan(0)
  expect(js, 'JS').toBeLessThanOrEqual(LIMIT.js)
  expect(css, 'CSS').toBeGreaterThan(0)
  expect(css, 'CSS').toBeLessThanOrEqual(LIMIT.css)
})

// 새로 배포한 뒤 전에 열어 둔 탭은 찾는 파일이 이미 없고(404), 지하철에서는 연결이 끊긴다.
// 404에 no-store를 붙인다 — WebKit은 표시가 없는 404를 새로고침 뒤에도 다시 쓰는 것으로 보인다(실제 배포에서는 새로고침하면 파일 이름이 바뀐다)
const FAILURES: { name: string; fail: (route: Route) => Promise<void> }[] = [
  { name: '파일이 없음', fail: (route) => route.fulfill({ status: 404, headers: { 'cache-control': 'no-store' } }) },
  { name: '연결이 끊김', fail: (route) => route.abort() },
]
for (const { name, fail } of FAILURES) test(`데모를 받지 못하면(${name}) 메뉴는 남고, 다시 불러오면 열린다`, async ({ page }) => {
  const log: string[] = []
  const note = (what: string) => log.push(`${Math.round(performance.now())} ${what}`)
  page.on('request', (request) => /SwitchDemo|index-/.test(request.url()) && note(`요청 ${request.url().split('/').pop()}`))
  page.on('response', (response) => /SwitchDemo|index-/.test(response.url()) && note(`응답 ${response.status()} ${response.url().split('/').pop()}`))
  page.on('requestfailed', (request) => note(`실패 ${request.url().split('/').pop()} ${request.failure()?.errorText}`))
  page.on('load', () => note('load'))
  page.on('framenavigated', (frame) => note(`이동 ${frame.url()}`))
  page.on('console', (message) => note(`콘솔 ${message.text()}`))
  page.on('pageerror', (error) => note(`예외 ${error.message}`))
  const missing = (url: URL) => /\/assets\/SwitchDemo-.+\.js$/.test(url.pathname)
  await page.route(missing, fail)
  await page.goto('./?lang=ko#/accordion')
  await expect(page.locator('.demo-wait')).toHaveCount(0)
  await page.evaluate(() => {
    window.location.hash = '#/switch'
  })
  await expect(page.getByRole('alert')).toContainText('데모를 불러오지 못했어요')
  await expect(page.locator('#pattern-nav a')).not.toHaveCount(0)

  await page.unroute(missing)
  await page.getByRole('button', { name: '다시 불러오기' }).click()
  note('누름')
  const opened = await page.getByRole('switch').first().waitFor({ timeout: 4_000 }).then(() => true, () => false)
  note(`열림 ${opened}`)
  if (!opened) {
    note(await page.evaluate(async () => {
      const links = [...document.querySelectorAll('link')].map((link) => `${link.rel} ${link.href.split('/').pop()}`).filter((text) => /Switch/.test(text))
      return `timeOrigin ${Math.round(performance.timeOrigin)} now ${Math.round(performance.now())} nav ${(performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type} links ${links.join(',')}`
    }))
    note(await page.evaluate(async () => {
      const href = [...document.querySelectorAll('link')].map((link) => link.href).find((text) => /SwitchDemo.+js$/.test(text))!
      return import(/* @vite-ignore */ `${href}?again=1`).then(() => '물음표 import 됨', (error) => `물음표 import 실패 ${error}`)
    }))
    await page.reload()
    note(`page.reload 뒤 ${await page.getByRole('switch').first().waitFor({ timeout: 3_000 }).then(() => true, () => false)}`)
  }
  expect(opened, log.join('\n')).toBe(true)
})
