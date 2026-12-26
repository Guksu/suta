import { expect, test } from '@playwright/test'
import { collectErrors, openDemo } from './helpers'

test('카드 확장 — 열고 닫으면 누른 카드로 돌아온다', async ({ page }) => {
  const errors = collectErrors(page)
  await openDemo({ page, slug: 'card-expand' })
  const card = page.locator('.ce-card').first()
  await card.click()
  await expect(page.locator('.card-expand-detail')).toBeVisible()
  await expect(page.locator('.card-expand-close')).toBeFocused()
  await page.waitForTimeout(600)
  await page.locator('.card-expand-close').click()
  await expect(page.locator('.card-expand-detail')).toHaveCount(0)
  await expect(card).toBeFocused()
  expect(errors).toEqual([])
})

test('화면 전환 — 두 단계 들어갔다가 뒤로 가기로 돌아온다', async ({ page }) => {
  const errors = collectErrors(page)
  await openDemo({ page, slug: 'page-transition' })
  await page.locator('.pt-row').first().click()
  await expect(page.locator('.pt-detail')).toBeVisible()
  await page.waitForTimeout(500)
  await page.locator('.pt-more').click()
  await expect(page.locator('.pt-reviews')).toBeVisible()
  await page.waitForTimeout(500)
  await page.goBack()
  await expect(page.locator('.pt-detail')).toBeVisible()
  await page.waitForTimeout(500)
  await page.goBack()
  await expect(page.locator('.pt-list')).toBeVisible()
  expect(errors).toEqual([])
})
