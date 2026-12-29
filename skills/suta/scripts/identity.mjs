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
 *   node identity.mjs '성수 국수집' --design --menus 3 --side   # 하루 종일 켜 두는 업무 도구면 바깥 틀과 부속의 꼴까지
 *
 * 업무 도구의 조건: --menus <메뉴 수>(설정·도움말은 빼고) · --side(화면마다 옆 칸이 있다) · --dark(어두운 곳에서 쓴다) · --passes(오늘의 회차·지점을 늘 본다).
 * 도구 전체로 한 번 센다. 이미 정한 것은 --frame·--look으로 고정한다.
 *
 * 색은 정하지 않는다(톤 프리셋이나 받은 브랜드색이 정한다). 기준은 references/identity.md.
 * 요구: Node 22.18 이상(코어 .ts를 그대로 import한다).
 */
import { existsSync } from 'node:fs'
import { DESK_FRAMES, DESK_LOOKS, describeDesk, deskAttributes, deskFramesFor, formatDeskNote, pickDesk } from '../patterns/layout-principles/assets/identityDesk.ts'
import { CORNERS, FONTS, NAVS, TABS, describeIdentity, formatIdentityCss, formatIdentityNote, identityAttributes, identityTokens, pickIdentity } from '../patterns/layout-principles/assets/identity.ts'

const VALUES = { corner: Object.keys(CORNERS), font: [...Object.keys(FONTS.ko), ...Object.keys(FONTS.en)], tabs: Object.keys(TABS), nav: Object.keys(NAVS), frame: Object.keys(DESK_FRAMES), look: Object.keys(DESK_LOOKS), lang: Object.keys(FONTS) }
const usage = [
  "사용: node identity.mjs '<서비스 이름>' [--design|--json] [--n 2] [--lang ko|en]",
  ...['corner', 'font', 'tabs', 'nav'].map((key) => `  --${key} <${VALUES[key].join('|')}>`),
  '업무 도구: --menus <메뉴 수> [--side] [--dark] [--passes]',
  ...['frame', 'look'].map((key) => `  --${key} <${VALUES[key].join('|')}>`),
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
  else if (['design', 'json', 'side', 'dark', 'passes'].includes(key)) options[key] = true
  else if (key === 'n' || key === 'menus' || key in VALUES) {
    const value = args[(i += 1)]
    if (key === 'n' || key === 'menus' ? !/^[1-9]\d?$/.test(value ?? '') : !VALUES[key].includes(value)) fail(`--${key}에 쓸 수 없는 값: ${value ?? '(없음)'}`)
    options[key] = value
  } else fail(`모르는 옵션: --${key}`)
}
const name = names.join(' ').trim()
if (!name) fail('서비스 이름이 없다')

// 이미 정해 둔 프로젝트의 꼴을 새 벌로 덮어쓰지 않게
if (existsSync('DESIGN.md')) console.error('DESIGN.md가 있다 — 모서리·글꼴이 적혀 있으면 그 값을 따르고 이 벌은 쓰지 않는다.')

const { n = '1', lang = 'ko', design, json, menus, side, dark, passes, frame, look, ...fixed } = options
if (menus == null && [side, dark, passes, frame, look].some((value) => value != null)) fail('업무 도구의 조건에는 --menus <메뉴 수>가 필요하다')
const identity = pickIdentity({ name, variant: Number(n), lang, fixed })
const earlier = new Set(Array.from({ length: Number(n) - 1 }, (_, i) => JSON.stringify(pickIdentity({ name, variant: i + 1, lang, fixed }))))
if (earlier.has(JSON.stringify(identity))) console.error(`고를 수 있는 벌이 ${earlier.size}개뿐이다 — 아래는 앞에서 이미 준 벌이다. 고정한 값(--corner·--font·--tabs)을 줄이면 후보가 는다.`)

// 업무 도구의 틀 — 모서리·글꼴과 따로 정한다. 메뉴 수를 주지 않으면 아무 말도 하지 않는다
const tool = menus == null ? null : { menus: Number(menus), side, dark, passes }
const desk = tool && pickDesk({ name, tool, variant: Number(n), fixed: { frame, look } })
if (frame && !deskFramesFor(tool).includes(frame)) console.error(`--frame ${frame}은 이 조건에 맞지 않는다 — 쓸 수 있는 틀: ${deskFramesFor(tool).join(', ')}. 고정했으니 그대로 낸다.`)

if (json) {
  const attributes = { ...identityAttributes(identity), ...(desk && deskAttributes(desk)) }
  console.log(JSON.stringify({ name, summary: describeIdentity(identity), identity, tokens: identityTokens(identity), attributes, ...(desk && { desk: { ...desk, summary: describeDesk(desk), frames: deskFramesFor(tool) } }) }, null, 2))
} else if (design) process.stdout.write(formatIdentityNote({ name, identity }).trimEnd() + (desk ? `\n${formatDeskNote(desk)}` : '\n'))
else process.stdout.write(formatIdentityCss({ name, identity }) + (desk ? `/* 업무 틀과 부속\n${formatDeskNote(desk).trimEnd().replace(/^- /gm, ' * ')} */\n` : ''))
