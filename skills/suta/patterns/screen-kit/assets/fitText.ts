/* 글자가 정해진 폭을 채우는 크기를 셈한다 — 가게 이름이 화면 폭을 채우는 첫 화면(screen-kit-site-heroes.css의 wordmark)이 쓴다.
 *
 * 왜 두 단계인가: 글꼴마다 글자 폭이 달라 정확한 크기는 화면에 그려 본 뒤에야 안다. 그런데 서버가 보낸 첫 그림에는 잴 화면이 없다.
 * 그래서 처음에는 글자 수로 어림하고(textEm → fitSize), 화면이 뜬 뒤 실제 폭을 재어 한 번 고친다(refineFit).
 * 어림값은 한국어 고딕의 폭보다 조금 넓게 잡았다 — 고칠 때 글자가 조금 커질 뿐, 넘쳤다가 줄어드는 일은 드물다.
 *
 * 화면(DOM)을 건드리지 않는 순수 함수라 서버에서도 테스트에서도 그대로 돈다. */

/** 글자 크기를 1로 봤을 때의 글자 폭(em). 한국어 고딕의 한글은 0.86, 명조는 0.86~0.96이다 */
const HANGUL = 0.88
const FULL_WIDTH = 1
const UPPER = 0.68
const LOWER = 0.58
const DIGIT = 0.6
const NARROW = 0.3
/** m·w는 다른 글자의 한 배 반이다 — "min"처럼 짧은 낱말에서는 이 하나가 폭을 정한다 */
const WIDE = 0.88
const SPACE = 0.24

const widthOf = (char: string) => {
  if (/\s/.test(char)) return SPACE
  if (/[ㄱ-ㆎ가-힣]/.test(char)) return HANGUL
  // 원화 기호는 한 칸을 다 쓴다(잰 폭 1.01em) — 대문자로 어림하면 "₩1,284,000"이 좁은 화면의 여백을 넘는다
  if (/[₩\u3040-\u30ff\u3400-\u9fff\uff00-\uffef]/.test(char)) return FULL_WIDTH
  if (/[0-9]/.test(char)) return DIGIT
  if (/[Iil.,:;'’!|·\-–()[\]]/.test(char)) return NARROW
  if (/[mwMW]/.test(char)) return WIDE
  if (/[a-z]/.test(char)) return LOWER
  return UPPER
}

/** 한 줄의 폭을 글자 크기의 몇 배(em)로 어림한다. tracking은 자간(em) — 글자마다 한 번씩 더해진다 */
export const textEm = ({ text, tracking = 0 }: { text: string; tracking?: number }) =>
  [...text].reduce((sum, char) => sum + widthOf(char) + tracking, 0)

/** 가장 긴 줄의 폭(em) */
export const longestEm = ({ lines, tracking = 0 }: { lines: string[]; tracking?: number }) =>
  Math.max(0, ...lines.map((text) => textEm({ text, tracking })))

/** 소수 자리를 내려서 끊는다 — 올리면 마지막 글자의 획이 여백 선을 넘는다 */
const floorTo = ({ value, digits }: { value: number; digits: number }) => Math.floor(value * 10 ** digits + 1e-6) / 10 ** digits

/** 폭 inline(cqi든 px이든 같은 단위로 돌려준다)을 가장 긴 줄로 채우는 글자 크기. max는 짧은 이름이 화면 높이를 넘지 않게 묶는 값이다 */
export const fitSize = ({ lines, inline, tracking = 0, max = Infinity }: { lines: string[]; inline: number; tracking?: number; max?: number }) => {
  const em = longestEm({ lines, tracking })
  if (em <= 0 || inline <= 0) return 0
  return floorTo({ value: Math.min(inline / em, max), digits: 1 })
}

/** 크기 size로 그렸을 때 잰 폭 measured를 채울 폭 available에 맞춘다. 잴 수 없었으면(숨은 화면·테스트 환경) 받은 크기 그대로다.
 * 차이가 0.5% 안이면 고치지 않는다 — 다시 잴 때마다 눈에 보이지 않는 만큼 떨리지 않게 */
export const refineFit = ({ size, measured, available, max = Infinity }: { size: number; measured: number; available: number; max?: number }) => {
  if (!(size > 0) || !(measured > 0) || !(available > 0)) return size
  const next = Math.min((size * available) / measured, max)
  return Math.abs(next - size) / size < 0.005 ? size : floorTo({ value: next, digits: 2 })
}

/** 첫 글자의 획이 시작하는 자리와 끝 글자의 획이 끝난 뒤의 빈 자리(em). 글자마다 이 여백이 달라, 당기지 않으면 큰 글자의 끝선이 어긋나 보인다.
 * advance는 글자의 폭, left·right는 기준점에서 획의 왼쪽·오른쪽 끝까지의 거리(canvas measureText의 actualBoundingBoxLeft·Right) */
export const sideBearings = ({ advance, left, right, size }: { advance: number; left: number; right: number; size: number }) => ({
  start: size > 0 ? -left / size : 0,
  end: size > 0 ? (advance - right) / size : 0,
})

/** 이름을 낱말마다 한 줄로 — 폰은 이대로 쌓고 넓은 화면은 한 줄로 잇는다 */
export const nameLines = (name: string) => name.trim().split(/\s+/).filter(Boolean)

/** 이름의 자간(em) — CSS의 letter-spacing과 같다 */
export const WORDMARK_TRACKING = -0.05
/** 이름이 채울 폭(cqi)과 가장 큰 크기. 넓은 화면은 좌우 여백 2.5씩을 뺀 폭, 폰은 여백 20px이 가장 크게 보이는 폭 320을 기준으로 한다.
 * 세 글자가 안 되는 이름은 max에 걸려 폭을 다 채우지 않는다 — 다 채우면 물건이 설 자리가 없다 */
export const WORDMARK_FIT = { wide: { inline: 95, max: 30 }, phone: { inline: 87.5, max: 50 } }

/** 이름이 그림인 첫 화면의 처음 크기(cqi) — 넓은 화면은 한 줄, 폰은 낱말마다 한 줄 */
export const wordmarkSizes = (lines: string[]) => ({
  wide: fitSize({ lines: [lines.join(' ')], tracking: WORDMARK_TRACKING, ...WORDMARK_FIT.wide }),
  phone: fitSize({ lines, tracking: WORDMARK_TRACKING, ...WORDMARK_FIT.phone }),
})
