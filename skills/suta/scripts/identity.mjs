#!/usr/bin/env node
/**
 * suta 서비스의 꼴 CLI — 서비스 이름에서 모서리·글꼴·탭·하단 탭 바의 꼴 한 벌을 정해 CSS로 낸다. 같은 이름은 늘 같은 벌이다.
 *
 *   node identity.mjs '성수 국수집' > src/identity.css   # 토큰 파일 뒤에 불러올 CSS
 *   node identity.mjs '성수 국수집' --design             # DESIGN.md에 적을 줄
 *   node identity.mjs '성수 국수집' --n 2                # 다른 후보
 *   node identity.mjs '성수 국수집' --corner round --font suit   # 받은 근거는 고정하고 나머지만 정한다
 *   node identity.mjs '성수 국수집' --nav pill            # 하단 탭 바의 꼴만 고른다 — 나머지는 그대로다
 *   node identity.mjs 'Moa' --lang en                    # 영어 화면이면 영문 글꼴에서
 *   node identity.mjs '성수 국수집' --json               # 값만(React Native·디자인 도구용)
 *
 * 색은 정하지 않는다(톤 프리셋이나 받은 브랜드색이 정한다). 기준은 references/identity.md.
 * 요구: Node 22.18 이상(코어 .ts를 그대로 import한다).
 */
import { existsSync } from 'node:fs'
import { CORNERS, FONTS, NAVS, TABS, describeIdentity, formatIdentityCss, formatIdentityNote, identityAttributes, identityTokens, pickIdentity } from '../patterns/layout-principles/assets/identity.ts'

const VALUES = { corner: Object.keys(CORNERS), font: [...Object.keys(FONTS.ko), ...Object.keys(FONTS.en)], tabs: Object.keys(TABS), nav: Object.keys(NAVS), lang: Object.keys(FONTS) }
const usage = [
  "사용: node identity.mjs '<서비스 이름>' [--design|--json] [--n 2] [--lang ko|en]",
  ...['corner', 'font', 'tabs', 'nav'].map((key) => `  --${key} <${VALUES[key].join('|')}>`),
].join('\n')
const fail = (message) => {
  console.error(`${message}\n${usage}`)
  process.exit(2)
}

const options = {}
const names = []
const args = process.argv.slice(2)
for (let i = 0; i < args.length; i += 1) {
  const key = args[i].startsWith('--') ? args[i].slice(2) : null
  // -n 2를 이름에 붙여 읽으면 엉뚱한 서비스의 벌이 나온다
  if (key == null && args[i].startsWith('-')) fail(`모르는 옵션: ${args[i]}`)
  if (key == null) names.push(args[i])
  else if (key === 'design' || key === 'json') options[key] = true
  else if (key === 'n' || key in VALUES) {
    const value = args[(i += 1)]
    if (key === 'n' ? !/^[1-9]\d?$/.test(value ?? '') : !VALUES[key].includes(value)) fail(`--${key}에 쓸 수 없는 값: ${value ?? '(없음)'}`)
    options[key] = value
  } else fail(`모르는 옵션: --${key}`)
}
const name = names.join(' ').trim()
if (!name) fail('서비스 이름이 없다')

// 이미 정해 둔 프로젝트의 꼴을 새 벌로 덮어쓰지 않게
if (existsSync('DESIGN.md')) console.error('DESIGN.md가 있다 — 모서리·글꼴이 적혀 있으면 그 값을 따르고 이 벌은 쓰지 않는다.')

const { n = '1', lang = 'ko', design, json, ...fixed } = options
const identity = pickIdentity({ name, variant: Number(n), lang, fixed })
const earlier = new Set(Array.from({ length: Number(n) - 1 }, (_, i) => JSON.stringify(pickIdentity({ name, variant: i + 1, lang, fixed }))))
if (earlier.has(JSON.stringify(identity))) console.error(`고를 수 있는 벌이 ${earlier.size}개뿐이다 — 아래는 앞에서 이미 준 벌이다. 고정한 값(--corner·--font·--tabs)을 줄이면 후보가 는다.`)
if (json) console.log(JSON.stringify({ name, summary: describeIdentity(identity), identity, tokens: identityTokens(identity), attributes: identityAttributes(identity) }, null, 2))
else process.stdout.write(design ? formatIdentityNote({ name, identity }) : formatIdentityCss({ name, identity }))
