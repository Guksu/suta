#!/usr/bin/env node
/**
 * suta 부품 CSS 추리기 — 화면 파일이 쓰는 부품 규칙만 뽑아 CSS 한 벌로 낸다. 빌드 도구 없이 HTML 한 장으로 만들 때 쓴다.
 *
 *   node kit-css.mjs index.html > css/kit.css                 # screen-kit에서 쓰는 규칙만
 *   node kit-css.mjs index.html app.js --tokens > css/kit.css # 토큰(레이아웃·모션)과 쓴 톤 프리셋까지 한 파일로
 *   node kit-css.mjs index.html --with bottom-nav,quantity-stepper # 다른 패턴의 CSS도 함께(쉼표로 여럿) — 하단 탭 바도 여기 든다
 *   node kit-css.mjs index.html --tokens --identity '성수 국수집' # 그 이름의 모서리·글꼴 한 벌까지(identity.mjs의 첫 벌)
 *   node kit-css.mjs --help                                   # 이 설명
 *
 * 클래스를 붙이는 스크립트·컴포넌트 파일도 함께 준다 — 글로 적힌 클래스와 data 값만 쓴 것으로 센다(판정은 kitCssCore.ts).
 * 마크업을 고쳤으면 다시 뽑는다. 뽑은 파일을 손으로 고치지 말고, 고칠 것은 뒤에 불러오는 화면 CSS에 적는다.
 * 종료 코드 2: 인자가 틀렸거나(값이 빠진 --with, 파일 대신 폴더) 파일이 없거나, 부품 클래스를 하나도 쓰지 않은 화면이다.
 * 요구: Node 22.18 이상(코어 .ts를 그대로 import한다).
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { formatIdentityCss, identityAttributes, pickIdentity } from '../patterns/layout-principles/assets/identity.ts'
import { movingOf, pickCss, usedFiles, wordsOf } from './kitCssCore.ts'

const PATTERNS = join(dirname(fileURLToPath(import.meta.url)), '..', 'patterns')
const usage = '사용: node kit-css.mjs <화면·스크립트 파일...> [--tokens [--identity <서비스 이름>]] [--with <패턴,패턴>]'
const fail = (message) => {
  console.error(`${message}\n${usage}`)
  process.exit(2)
}

const pages = []
const patterns = ['screen-kit']
let tokens = false
let service = null
const args = process.argv.slice(2)
// 쓰는 법은 이 파일의 머리 주석 한 곳에만 적는다
if (args.some((arg) => arg === '--help' || arg === '-h')) {
  const [, header] = readFileSync(fileURLToPath(import.meta.url), 'utf8').match(/\/\*\*\n([\s\S]*?)\n \*\//)
  console.log(header.replace(/^ \* ?/gm, ''))
  process.exit(0)
}
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--tokens') tokens = true
  else if (args[i] === '--with') {
    const names = (args[(i += 1)] ?? '').split(',').map((name) => name.trim()).filter(Boolean)
    // 이름이 빠지면 다른 패턴의 CSS가 빠진 채로 뽑힌다 — 알리지 않으면 화면이 깨진 뒤에야 안다
    if (names.length === 0 || names[0].startsWith('-')) fail('--with 뒤에 패턴 이름이 필요하다')
    patterns.push(...names)
  }
  else if (args[i] === '--identity') {
    service = (args[(i += 1)] ?? '').trim()
    if (!service || service.startsWith('-')) fail('--identity 뒤에 서비스 이름이 필요하다')
  }
  else if (args[i].startsWith('-')) fail(`모르는 옵션: ${args[i]}`)
  else pages.push(args[i])
}
if (pages.length === 0) fail('화면 파일이 없다')
// 벌은 토큰을 덮는 값이라 토큰보다 뒤에 와야 이긴다 — 토큰이 다른 파일에 있으면 순서를 지킬 수 없다
if (service != null && !tokens) fail('--identity는 --tokens와 함께 쓴다')
for (const page of pages) {
  if (!existsSync(page)) fail(`파일이 없다: ${page}`)
  if (!statSync(page).isFile()) fail(`파일이 아니다: ${page} — 화면 파일을 하나씩 적는다`)
}

const read = (path) => ({ name: path.slice(PATTERNS.length + 1), css: readFileSync(path, 'utf8') })
/** 바탕 파일이 먼저 — screen-kit → screen-kit-site → screen-kit-site-heroes. 확장자까지 견주면 '-'가 '.'보다 앞이라 뒤집힌다 */
const cssOf = (pattern) => {
  const dir = join(PATTERNS, pattern, 'assets')
  if (!existsSync(dir)) fail(`패턴이 없다: ${pattern}`)
  const names = readdirSync(dir).filter((name) => name.endsWith('.css')).map((name) => name.slice(0, -4)).sort()
  return names.map((name) => read(join(dir, `${name}.css`)))
}

const identity = service == null ? null : pickIdentity({ name: service })
const words = wordsOf(pages.map((page) => readFileSync(page, 'utf8')))
// 벌의 속성은 이 출력의 주석을 읽고 나서 붙인다 — 아직 화면에 없다고 빼면 붙인 뒤에도 꼴이 조용히 그대로다
if (identity) for (const value of Object.values(identityAttributes(identity))) words.values.add(value)
const files = usedFiles({ files: [...new Set(patterns)].flatMap(cssOf), words })
if (files.length === 0) fail(`부품 클래스를 쓰지 않은 화면이다: ${pages.join(', ')} — 클래스를 붙이는 파일도 함께 준다`)

const moving = files.map(({ css }) => movingOf({ css, words })).join(' ')
const parts = files.map(({ name, css }) => ({ name, css: pickCss({ css, words, moving }) }))
const base = tokens
  ? [
      read(join(PATTERNS, 'layout-principles/assets/layout-tokens.css')),
      read(join(PATTERNS, 'motion-principles/assets/motion-tokens.css')),
    ]
  : []
const tone = tokens ? read(join(PATTERNS, 'layout-principles/assets/tone-presets.css')) : null
const toneCss = tone ? pickCss({ css: tone.css, words }) : ''
const identityCss = identity ? formatIdentityCss({ name: service, identity }) : ''
const out = [...base, ...(toneCss ? [{ name: tone.name, css: toneCss }] : []), { name: 'identity.mjs', css: identityCss }, ...parts].filter(({ css }) => css.trim())
process.stdout.write(out.map(({ name, css }) => `/* ${name} */\n${css.trimEnd()}\n`).join('\n'))
console.error(`부품 ${parts.length}개 파일에서 ${Math.round(parts.reduce((sum, { css }) => sum + Buffer.byteLength(css), 0) / 1024)}KB를 뽑았다(원본 ${Math.round(files.reduce((sum, { css }) => sum + Buffer.byteLength(css), 0) / 1024)}KB)`)
