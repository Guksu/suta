import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test, type Page } from '@playwright/test'
import { iconSvg, type IconName } from '../../skills/suta/patterns/layout-principles/assets/icons'

/**
 * 하단 탭 바의 꼴 — data-suta-nav 하나로 어느 아이콘이 보이고 무슨 색이 되는가.
 * :has()와 변수 사슬은 jsdom이 계산하지 못해 단위 테스트가 볼 수 없다.
 */
const cssOf = (file: string) => readFileSync(fileURLToPath(new URL(`../../skills/suta/patterns/${file}`, import.meta.url)), 'utf8')
const css = `${cssOf('layout-principles/assets/layout-tokens.css')}\n${cssOf('bottom-nav/assets/bottom-nav.css')}`

const TABS: [string, IconName][] = [
  ['메뉴', 'bowl'],
  ['검색', 'search'],
  ['예약', 'calendar-check'],
  ['내 정보', 'user'],
]

const open = ({ page, attrs, plain }: { page: Page; attrs: string; plain?: IconName }) => {
  const items = TABS.map(
    ([label, name], index) =>
      `<li class="bottom-nav-item"><a class="bottom-nav-link" href="#${index}"${index === 0 ? ' aria-current="page"' : ''}><span class="bottom-nav-icon" aria-hidden="true">${iconSvg({ name, withSolid: name !== plain })}</span><span class="bottom-nav-label">${label}</span></a></li>`,
  )
  // 움직임이 끝나기를 기다리지 않고 바로 잰다
  return page.setContent(`<!doctype html><html lang="ko"><head><style>${css} * { transition: none !important }</style></head><body style="margin:0"><main ${attrs}><nav class="bottom-nav" aria-label="국수집"><ul class="bottom-nav-list">${items.join('')}</ul></nav></main></body></html>`)
}

/** 칸마다 무엇이 보이는가 — '선' 또는 '채움' */
const shown = (page: Page) =>
  page.$$eval('.bottom-nav-icon svg', (icons) =>
    icons.map((icon) => {
      const groups = [...icon.querySelectorAll(':scope > g')]
      if (!groups.length) return '선'
      return groups.map((group) => getComputedStyle(group).display !== 'none').join() === 'true,false' ? '선' : '채움'
    }),
  )

const contrasts = (page: Page) =>
  page.$$eval('.bottom-nav-icon', (icons) => {
    const luminance = (color: string) => {
      const [r, g, b] = color.match(/\d+/g)!.slice(0, 3).map((v) => Number(v) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const bar = luminance(getComputedStyle(document.querySelector('.bottom-nav')!).backgroundColor)
    return icons.map((icon) => {
      const [low, high] = [luminance(getComputedStyle(icon).color), bar].sort((a, b) => a - b)
      return (high + 0.05) / (low + 0.05)
    })
  })

const LOOKS = [
  { attrs: '', icons: ['선', '선', '선', '선'], height: 52 },
  { attrs: 'data-suta-nav="line"', icons: ['선', '선', '선', '선'], height: 52 },
  { attrs: 'data-suta-nav="fill"', icons: ['채움', '선', '선', '선'], height: 52 },
  { attrs: 'data-suta-nav="solid"', icons: ['채움', '채움', '채움', '채움'], height: 52 },
  { attrs: 'data-suta-nav="pill"', icons: ['채움', '선', '선', '선'], height: 64 },
]

test('속성마다 정한 아이콘이 보이고, 고른 칸이 나머지보다 뚜렷하다', async ({ page }) => {
  for (const { attrs, icons, height } of LOOKS) {
    for (const theme of ['', 'data-theme="dark"']) {
      const name = `${attrs || '속성 없음'} ${theme}`
      await open({ page, attrs: `${attrs} ${theme}` })
      expect.soft(await shown(page), name).toEqual(icons)
      expect.soft(await page.locator('.bottom-nav-list').evaluate((bar) => bar.getBoundingClientRect().height), `${name} — 높이`).toBeCloseTo(height, 1) // 폰 배율의 사파리는 52를 52.00007로 잰다
      const [current, ...rest] = await contrasts(page)
      // 글자가 아닌 그림의 기준은 3:1. 고른 칸은 회색들보다 적어도 두 배 진하다
      for (const other of rest) {
        expect.soft(other, `${name} — 안 고른 칸`).toBeGreaterThanOrEqual(3)
        expect.soft(current, `${name} — 고른 칸`).toBeGreaterThan(other * 2)
      }
    }
  }
})

test('채운 꼴이 없는 아이콘이 하나라도 섞이면 모두 선으로 그린다', async ({ page }) => {
  for (const look of ['fill', 'solid', 'pill']) {
    await open({ page, attrs: `data-suta-nav="${look}"`, plain: 'search' })
    expect.soft(await shown(page), look).toEqual(['선', '선', '선', '선'])
    // 채움에 맞춘 옅은 회색도 함께 거둔다 — 선은 라벨과 같은 색이다
    const same = await page.$$eval('.bottom-nav-link', (links) => links.every((link) => getComputedStyle(link).color === getComputedStyle(link.querySelector('.bottom-nav-icon')!).color))
    expect.soft(same, `${look} — 아이콘과 라벨의 색`).toBe(true)
  }
})

test('알약은 고른 칸에만 깔리고, 다섯 칸 320px에서도 칸을 넘지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await open({ page, attrs: 'data-suta-nav="pill"' })
  const pills = await page.$$eval('.bottom-nav-icon', (icons) => icons.map((icon) => ({ opacity: getComputedStyle(icon, '::before').opacity, width: icon.getBoundingClientRect().width, height: icon.getBoundingClientRect().height })))
  expect(pills.map((pill) => pill.opacity)).toEqual(['1', '0', '0', '0'])
  expect(pills[0]).toMatchObject({ width: expect.closeTo(56, 1), height: expect.closeTo(32, 1) })
  await page.evaluate(() => {
    const list = document.querySelector('.bottom-nav-list')!
    list.append(list.lastElementChild!.cloneNode(true))
  })
  expect(await page.$$eval('.bottom-nav-link', (links) => links.every((link) => link.querySelector('.bottom-nav-icon')!.getBoundingClientRect().width <= link.getBoundingClientRect().width))).toBe(true)
})
