/**
 * 반경 토큰 사슬 검사의 순수 로직 — 패턴 CSS의 모서리가 반경 토큰을 거치는지 본다.
 *
 * 왜: 서비스마다 각진·중간·둥근 벌 하나를 골라 `--radius-…` 값을 한꺼번에 바꾼다. 모달·셀렉트·토스트가 `var(--modal-radius, 16px)`처럼
 * 숫자로 끝나면 화면 부품만 벌을 따르고 그 부품은 남아, 한 화면에서 모서리가 어긋난다.
 * 그래서 반경은 `var(--x, var(--radius-역할, 기본값))` 사슬을 거치거나, 같은 줄에 "토큰 밖" 주석으로 이유를 적어야 한다.
 *
 * 범위
 * - border-radius 계열 속성과 이름에 radius가 든 사용자 정의 속성(--x-radius)의 값만 본다.
 * - 0·퍼센트·999px·9999px은 단계가 아니라 모양(각진 끝·원·알약)이라 보지 않는다.
 * - min()의 상한과 calc()의 더하고 빼는 값은 통과한다 — 벌을 따르는 반경을 묶거나 안쪽 여백만큼 줄이는 값이다. 단, 그 안에 반경 변수가 있어야 한다.
 *
 * validateSkills.mjs가 파일을 읽어 넘기고, 판정은 여기서 한다 — 그래야 테스트할 수 있다. 모션 쪽 짝은 motionTokenChain.ts.
 */
import { declarations, findUnknownTokens, lineAt, mask } from './motionTokenChain.ts'
import type { StaleFallback } from './motionTokenChain.ts'

export type RadiusFinding = { line: number; value: string; text: string }

const EXEMPT = '토큰 밖'
const RADIUS_TOKEN = /^--radius-/
const RADIUS_PROP = /^(border(-(top|bottom)-(left|right)|-(start|end)-(start|end))?-radius|--[\w-]*radius[\w-]*)$/
const LENGTH = /(?<![\w.#-])(\d*\.?\d+)([a-z]+)(?![\w%-])/g
// 단계가 아니라 모양 — 알약과 원을 만드는 큰 수
const PILL = /^9{3,4}px$/
const RADIUS_VAR = /var\(\s*--[\w-]*radius/

/** 여는 괄호 다음(from)부터 짝이 맞는 닫는 괄호까지의 글자 — `var(--토큰,` 뒤에서 부르면 기본값이다 */
const insideParens = ({ text, from }: { text: string; from: number }) => {
  let depth = 1
  let i = from
  while (i < text.length && depth > 0) {
    if (text[i] === '(') depth += 1
    if (text[i] === ')') depth -= 1
    i += 1
  }
  return text.slice(from, i - 1)
}

/** 값의 한 지점을 감싼 가장 안쪽 함수 — 이름, 괄호 안의 시작 위치와 글자 */
const enclosingCall = ({ value, index }: { value: string; index: number }) => {
  let depth = 0
  for (let i = index - 1; i >= 0; i -= 1) {
    if (value[i] === ')') depth += 1
    if (value[i] !== '(') continue
    if (depth > 0) {
      depth -= 1
      continue
    }
    const name = value.slice(0, i).match(/[\w-]+$/)?.[0] ?? ''
    // calc() 안에서 묶기만 한 괄호는 건너뛰고 그 바깥 함수를 본다
    if (!name) continue
    return { name, from: i + 1, body: insideParens({ text: value, from: i + 1 }) }
  }
  return null
}

// term은 숫자 하나거나, 되부를 때는 그 숫자로 끝나는 var() 전체다
const isChained = ({ value, index, term }: { value: string; index: number; term: string }): boolean => {
  const call = enclosingCall({ value, index })
  if (!call) return false
  if (call.name === 'var') {
    // 바로 앞이 `var(--radius-이름,`이면 토큰 사슬의 맨 끝 기본값이다
    if (/^\s*--radius-[\w-]+\s*,\s*$/.test(value.slice(call.from, index))) return true
    if (/^\s*--[\w-]*radius/.test(call.body)) return false
    // 여백 같은 다른 변수의 기본값(`- var(--space-1, 4px)`)은 그 var()가 놓인 자리로 본다
    const from = call.from - 'var('.length
    return isChained({ value, index: from, term: value.slice(from, call.from + call.body.length + 1) })
  }
  if (!RADIUS_VAR.test(call.body)) return false
  if (call.name === 'min') return true
  if (call.name !== 'calc') return false
  return /[+-]\s*$/.test(value.slice(call.from, index)) || /^\s*[+-]\s/.test(value.slice(index + term.length))
}

/** 반경 토큰을 거치지 않은 길이 값 — 같은 줄에 "토큰 밖" 주석이 있으면 이유가 적힌 예외로 본다 */
export const findUnchainedRadius = (css: string): RadiusFinding[] => {
  const lines = css.split('\n')
  const found: RadiusFinding[] = []
  for (const { prop, value, valueStart } of declarations(mask(css))) {
    if (!RADIUS_PROP.test(prop)) continue
    for (const match of value.matchAll(LENGTH)) {
      const [length, amount] = match
      const index = match.index ?? 0
      if (Number.parseFloat(amount) === 0 || PILL.test(length) || isChained({ value, index, term: length })) continue
      const line = lineAt(css, valueStart + index)
      const original = lines[line - 1] ?? ''
      if (original.includes(EXEMPT)) continue
      found.push({ line, value: length, text: original.trim() })
    }
  }
  return found
}

const aliasOf = (value: string) => value.match(/^var\(\s*(--[\w-]+)/)?.[1]

/** 역할 이름(--radius-button)을 바탕 토큰의 값까지 따라간다 — path는 지나온 이름(자기 자신 포함), value는 맨 끝 숫자 */
const resolveToken = ({ token, tokens }: { token: string; tokens: Record<string, string> }) => {
  const path = [token]
  let value = tokens[token]
  for (let next = aliasOf(value); next && next in tokens && !path.includes(next); next = aliasOf(value)) {
    path.push(next)
    value = tokens[next]
  }
  return { path, value }
}

/**
 * `var(--radius-이름, 기본값)`의 기본값이 토큰 파일과 다른 곳 — 토큰 파일이 있을 때와 없을 때 모서리가 달라진다.
 * 역할 이름은 바탕 토큰을 거쳐야 한다(`var(--radius-button, var(--radius-control, 8px))`): 역할 이름이 없는 옛 토큰 파일을 쓰는
 * 프로젝트가 바탕 값을 바꿨을 때도 함께 바뀌게. 알약(999px)은 바꿀 단계가 아니라 바로 끝나도 된다.
 */
export const findRadiusMismatches = ({ css, tokens }: { css: string; tokens: Record<string, string> }): StaleFallback[] => {
  const masked = mask(css)
  const found: StaleFallback[] = []
  for (const match of masked.matchAll(/var\(\s*(--radius-[\w-]+)\s*,/g)) {
    const token = match[1]
    if (!(token in tokens)) continue
    const offset = match.index ?? 0
    const fallback = insideParens({ text: masked, from: offset + match[0].length }).trim()
    const { path, value } = resolveToken({ token, tokens })
    const [, base] = path
    const expected = base ? `var(${base}, ${value})` : value
    const report = () => found.push({ line: lineAt(css, offset), token, fallback, expected })

    const next = aliasOf(fallback)
    if (next) {
      // 다음 이름의 끝 숫자는 그 이름 차례에 따로 본다. 토큰이 아닌 변수로 이어지면 견줄 값이 없다
      if (RADIUS_TOKEN.test(next) && next in tokens && resolveToken({ token: next, tokens }).value !== value) report()
      continue
    }
    if (fallback.includes('(')) continue
    if (fallback !== value || (base && !PILL.test(value))) report()
  }
  return found
}

/** 토큰 파일에 없는 --radius- 이름 — 철자가 틀리면 사슬이 늘 맨 끝 숫자로 떨어져 벌을 바꿔도 따라오지 않는다 */
export const findUnknownRadiusTokens = ({ css, tokens }: { css: string; tokens: Record<string, string> }) =>
  findUnknownTokens({ css, tokens, prefix: RADIUS_TOKEN })
