import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'

/**
 * 톤 프리셋과 다크를 붙이는 자리마다 색 토큰이 함께 바뀌는가.
 * :root에서 var()로 이어 둔 토큰은 :root의 값으로 굳는다. 톤을 화면 틀(<main>)에 붙이면 그 토큰만 뿌리의 색으로 남는다.
 */
const cssOf = (file: string) => readFileSync(fileURLToPath(new URL(`../../skills/suta/patterns/layout-principles/assets/${file}`, import.meta.url)), 'utf8')
const css = `${cssOf('layout-tokens.css')}\n${cssOf('tone-presets.css')}`

const PLACES = ['', 'clean-product', 'editorial-calm', 'crisp-commerce'].flatMap((tone) => {
  const named = tone ? `data-suta-tone="${tone}"` : ''
  const dark = 'data-theme="dark"'
  return [
    { name: `${tone || '톤 없음'} — html`, html: named, main: '' },
    { name: `${tone || '톤 없음'} — html, 다크`, html: `${named} ${dark}`, main: '' },
    { name: `${tone || '톤 없음'} — 화면 틀`, html: '', main: named },
    { name: `${tone || '톤 없음'} — 화면 틀, 다크`, html: '', main: `${named} ${dark}` },
    { name: `${tone || '톤 없음'} — 화면 틀, html 다크`, html: dark, main: named },
  ]
})

test('포커스 링·잠김 색이 톤과 다크를 붙인 자리의 색을 따른다', async ({ page }) => {
  for (const { name, html, main } of PLACES) {
    await page.setContent(`<!doctype html><html lang="ko" ${html}><head><style>${css}</style></head><body><main ${main}><button>주문</button></main></body></html>`)
    const colors = await page.evaluate(() => {
      const style = getComputedStyle(document.querySelector('button')!)
      const of = (token: string) => style.getPropertyValue(token).trim()
      const luminance = (hex: string) => {
        const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const contrast = (a: string, b: string) => {
        const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
        return (high + 0.05) / (low + 0.05)
      }
      const ring = of('--focus-ring-color')
      return {
        ring: [ring, of('--focus-ring-color-inverse'), of('--disabled-surface'), of('--disabled-text')],
        here: [of('--color-accent'), of('--color-on-accent'), of('--color-surface-subtle'), of('--color-text-tertiary')],
        contrast: Math.min(contrast(ring, of('--color-surface')), contrast(ring, of('--color-canvas'))),
      }
    })
    expect.soft(colors.ring, name).toEqual(colors.here)
    // 글자가 아닌 표시의 기준
    expect.soft(colors.contrast, `${name} — 면과 바탕 위 링의 대비`).toBeGreaterThanOrEqual(3)
  }
})
