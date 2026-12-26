/**
 * 기존 화면 리모델링(Brownfield) 보존 검증의 순수 로직 — 의존성 0, DOM 없음.
 *
 * AI가 기존 화면을 다듬을 때 스타일·마크업 구조를 정리하는 과정에서 기존 링크·폼 필드·이벤트 핸들러·
 * 참조 ID가 조용히 삭제되는 사고를 막는다. 리모델링 전후 소스에서 사용자 기능 계약을 뽑아 스냅샷으로 비교한다.
 *
 * 계약 구분:
 *  - 필수 계약(error): 링크(href·to), 폼 필드(input·select·textarea의 name), 액션(form action·클릭/제출/입력 핸들러),
 *    참조된 ID(for·htmlFor·href="#…"·aria-labelledby·aria-describedby·aria-controls가 가리키는 id).
 *    하나만 빠져도 기능이 끊어지므로 오류로 막는다.
 *  - 참고 항목(warn): 미참조 ID, 제목(h1~h6), 버튼 문구(또는 아이콘 버튼의 aria-label).
 *    문구 다듬기나 장식용 CSS #id 정리는 의도된 변경일 수 있으므로 차단하지 않고 검토용 경고만 낸다.
 */

export type PreserveSource = {
  file: string
  text: string
}

export type ContractKind = 'link' | 'field' | 'action' | 'id' | 'heading' | 'button'

export type ContractItem = {
  value: string
  files: string[]
}

export type ExtractedContracts = {
  links: string[]
  fields: string[]
  actions: string[]
  referencedIds: string[]
  unreferencedIds: string[]
  headings: string[]
  buttons: string[]
}

export type PreserveSnapshot = {
  version: 1
  files: string[]
  contracts: {
    links: ContractItem[]
    fields: ContractItem[]
    actions: ContractItem[]
    referencedIds: ContractItem[]
    unreferencedIds: ContractItem[]
    headings: ContractItem[]
    buttons: ContractItem[]
  }
}

export type MissingItem = {
  kind: ContractKind
  severity: 'error' | 'warn'
  value: string
  files: string[]
}

export type CompareResult = {
  ok: boolean
  errors: MissingItem[]
  warnings: MissingItem[]
}

type Attr = {
  name: string
  value: string | null
  kind: 'quoted' | 'expr' | 'bare' | 'boolean'
}

type TagToken = {
  kind: 'open' | 'close'
  name: string
  lowerName: string
  selfClosing: boolean
  attrs: Attr[]
  start: number
  end: number
}

type FileDetails = {
  links: Set<string>
  fields: Set<string>
  actions: Set<string>
  definedIds: Set<string>
  idRefs: Set<string>
  headings: Set<string>
  buttons: Set<string>
}

const TARGET_FILE = /\.(html?|jsx|tsx|vue|svelte)$/i
const SFC_OR_HTML_FILE = /\.(html?|vue|svelte)$/i
const SKIPPED_DIR = /(^|[\\/])(node_modules|dist|build|\.git|coverage|\.next|\.nuxt|\.svelte-kit|out)([\\/]|$)/
// 테스트·타입 선언·압축 HTML은 화면 본체가 아니므로 비교 대상에서 뺀다
const SKIPPED_FILE = /\.(test|spec)\.[cm]?[jt]sx?$|\.d\.ts$|\.min\.html?$/i

const FIELD_TAGS: ReadonlySet<string> = new Set(['input', 'select', 'textarea'])
const HEADING_TAG = /^h[1-6]$/
// 호버·전환 종료(onMouseEnter·onTransitionEnd 등)는 CSS로 옮기는 리팩터링이 정상이므로 사용자 액션 이벤트만 지킨다
const ACTION_EVENTS: ReadonlySet<string> = new Set(['click', 'submit', 'change', 'input', 'reset'])

const KIND_LABEL: Record<ContractKind, string> = {
  link: '링크',
  field: '입력 필드',
  action: '액션',
  id: 'ID',
  heading: '제목',
  button: '버튼',
}

/** 재귀 탐색 중 들어가지 않을 의존성·빌드 폴더인가. 아래 판정과 함께 준 경로 기준의 상대 경로로 부른다 — 절대 경로를 주면 상위 폴더 이름까지 빌드 폴더로 읽는다 */
export const isSkippedDir = (path: string): boolean => SKIPPED_DIR.test(path)

/** 보존 검증 대상 파일인가 — HTML·JSX·TSX·Vue·Svelte 중 빌드 폴더·테스트·압축 HTML을 뺀 것 */
export const isPreserveTarget = (path: string): boolean =>
  TARGET_FILE.test(path) && !SKIPPED_DIR.test(path) && !SKIPPED_FILE.test(path)

/* ---------------- 문자열·중괄호·주석 스캐너 ---------------- */

const blank = (part: string): string => part.replace(/[^\n]/g, ' ')

const compareStrings = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)

const sortedValues = (values: Iterable<string>): string[] => [...new Set(values)].sort(compareStrings)

const collapseSpace = (text: string): string => text.replace(/\s+/g, ' ').trim()

/** 같은 줄 안에서 닫히는 따옴표 문자열 끝(닫는 따옴표 다음 인덱스)을 찾는다 — 못 찾으면 -1 */
const findSameLineQuoteEnd = ({ text, start }: { text: string; start: number }): number => {
  const quote = text[start]
  for (let i = start + 1; i < text.length; i += 1) {
    const ch = text[i]
    if (ch === '\\') {
      i += 1
      continue
    }
    if (ch === '\n' || ch === '\r') return -1
    if (ch === quote) return i + 1
  }
  return -1
}

/** JS 문자열 리터럴 끝(닫는 따옴표 다음 인덱스)을 찾는다 */
const skipJsQuote = ({ text, start }: { text: string; start: number }): number => {
  const quote = text[start]
  let i = start + 1
  while (i < text.length) {
    const ch = text[i]
    if (ch === '\\') {
      i += 2
      continue
    }
    if (ch === quote) return i + 1
    i += 1
  }
  return text.length
}

/** 템플릿 리터럴(`…${…}…`)의 닫는 백틱 다음 인덱스를 찾는다 */
const skipTemplateLiteral = ({ text, start }: { text: string; start: number }): number => {
  let i = start + 1
  while (i < text.length) {
    const ch = text[i]
    if (ch === '\\') {
      i += 2
      continue
    }
    if (ch === '`') return i + 1
    if (ch === '$' && text[i + 1] === '{') {
      const end = findBalancedBrace({ text, start: i + 1 })
      if (end < 0) return text.length
      i = end
      continue
    }
    i += 1
  }
  return text.length
}

/** `{`에서 시작해 문자열·템플릿·주석을 건너뛰며 짝이 맞는 `}` 다음 인덱스를 찾는다 — 못 찾으면 -1 */
const findBalancedBrace = ({ text, start }: { text: string; start: number }): number => {
  let depth = 0
  let i = start
  while (i < text.length) {
    const ch = text[i]
    if (ch === '{') {
      depth += 1
      i += 1
    } else if (ch === '}') {
      depth -= 1
      i += 1
      if (depth === 0) return i
    } else if (ch === '"' || ch === "'") {
      i = skipJsQuote({ text, start: i })
    } else if (ch === '`') {
      i = skipTemplateLiteral({ text, start: i })
    } else if (ch === '/' && text[i + 1] === '*') {
      const close = text.indexOf('*/', i + 2)
      i = close >= 0 ? close + 2 : text.length
    } else if (ch === '/' && text[i + 1] === '/') {
      const nl = text.indexOf('\n', i + 2)
      i = nl >= 0 ? nl + 1 : text.length
    } else {
      i += 1
    }
  }
  return -1
}

/** JSX `{ … }` 표현식 안의 JS 주석만 공백으로 지우고, 문자열·템플릿(https:// 포함)은 보존한다 */
const cleanJsExpr = ({ text, start }: { text: string; start: number }): { chunk: string; end: number } | null => {
  const end = findBalancedBrace({ text, start })
  if (end < 0) return null
  const out: string[] = []
  let i = start
  while (i < end) {
    const ch = text[i]
    if (ch === '"' || ch === "'") {
      const next = Math.min(skipJsQuote({ text, start: i }), end)
      out.push(text.slice(i, next))
      i = next
    } else if (ch === '`') {
      const next = Math.min(skipTemplateLiteral({ text, start: i }), end)
      out.push(text.slice(i, next))
      i = next
    } else if (ch === '/' && text[i + 1] === '*') {
      const close = text.indexOf('*/', i + 2)
      const next = close >= 0 ? Math.min(close + 2, end) : end
      out.push(blank(text.slice(i, next)))
      i = next
    } else if (ch === '/' && text[i + 1] === '/') {
      const nl = text.indexOf('\n', i + 2)
      const next = nl >= 0 ? Math.min(nl, end) : end
      out.push(blank(text.slice(i, next)))
      i = next
    } else {
      out.push(ch)
      i += 1
    }
  }
  return { chunk: out.join(''), end }
}

/** 여는 태그(`<Tag …>`) 안의 속성 문자열과 `{…}`는 보존하되, 속성 사이의 주석만 제거한다 */
const cleanOpeningTag = ({ text, start }: { text: string; start: number }): { chunk: string; end: number } | null => {
  let i = start + 1
  if (i >= text.length || !/[A-Za-z]/.test(text[i])) return null
  while (i < text.length && /[A-Za-z0-9._:-]/.test(text[i])) i += 1
  const out: string[] = [text.slice(start, i)]
  while (i < text.length) {
    const ch = text[i]
    if (ch === '>') {
      out.push('>')
      return { chunk: out.join(''), end: i + 1 }
    }
    if (ch === '/' && text[i + 1] === '>') {
      out.push('/>')
      return { chunk: out.join(''), end: i + 2 }
    }
    if (ch === '"' || ch === "'") {
      const close = text.indexOf(ch, i + 1)
      if (close < 0) return null
      out.push(text.slice(i, close + 1))
      i = close + 1
      continue
    }
    if (ch === '{') {
      const cleaned = cleanJsExpr({ text, start: i })
      if (!cleaned) return null
      out.push(cleaned.chunk)
      i = cleaned.end
      continue
    }
    if (ch === '/' && text[i + 1] === '*') {
      const close = text.indexOf('*/', i + 2)
      if (close < 0) return null
      out.push(blank(text.slice(i, close + 2)))
      i = close + 2
      continue
    }
    if (ch === '/' && text[i + 1] === '/') {
      const nl = text.indexOf('\n', i + 2)
      const next = nl >= 0 ? nl : text.length
      out.push(blank(text.slice(i, next)))
      i = next
      continue
    }
    // 태그 속성으로 나올 수 없는 문자가 따옴표·중괄호 밖에 나오면 비교 연산자(`<`) 등으로 보고 중단한다
    if (/[;<&]/.test(ch)) return null
    out.push(ch)
    i += 1
  }
  return null
}

/**
 * 주석(<!-- -->, {/* *\/}, /* *\/, 줄 시작 //)과 style/script 블록을 제거한다.
 * 태그 속성 문자열과 JS 문자열을 먼저 건너뛰므로 `https://` URL이나 `'src/**\/*'` 같은 글롭 문자열이 망가지지 않는다.
 */
const stripComments = ({ file, text }: PreserveSource): string => {
  let src = text.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, blank)
  if (SFC_OR_HTML_FILE.test(file)) {
    src = src.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, blank)
  }

  const out: string[] = []
  let i = 0
  let lineStart = true

  while (i < src.length) {
    const ch = src[i]

    // HTML 주석
    if (src.startsWith('<!--', i)) {
      const close = src.indexOf('-->', i + 4)
      const end = close >= 0 ? close + 3 : src.length
      out.push(blank(src.slice(i, end)))
      lineStart = false
      i = end
      continue
    }

    // JSX 주석 `{/* ... */}`
    if (ch === '{') {
      let j = i + 1
      while (j < src.length && /\s/.test(src[j])) j += 1
      if (src.startsWith('/*', j)) {
        const close = src.indexOf('*/', j + 2)
        if (close >= 0) {
          let k = close + 2
          while (k < src.length && /\s/.test(src[k])) k += 1
          if (src[k] === '}') {
            out.push(blank(src.slice(i, k + 1)))
            lineStart = false
            i = k + 1
            continue
          }
        }
      }
    }

    // 여는 태그 안의 속성 따옴표·{…}를 보호하면서 주석만 제거한다
    if (ch === '<' && i + 1 < src.length && /[A-Za-z]/.test(src[i + 1])) {
      const cleaned = cleanOpeningTag({ text: src, start: i })
      if (cleaned) {
        out.push(cleaned.chunk)
        lineStart = false
        i = cleaned.end
        continue
      }
    }

    // 태그 밖 JS 문자열(같은 줄에 닫히는 리터럴) — 영문 축약형(`It's` 등 앞글자가 식별자)은 제외한다
    if (
      ch === '"' ||
      ch === '`' ||
      (ch === "'" && !(i > 0 && /[A-Za-z0-9_$]/.test(src[i - 1])))
    ) {
      const end = findSameLineQuoteEnd({ text: src, start: i })
      if (end > i) {
        out.push(src.slice(i, end))
        lineStart = false
        i = end
        continue
      }
    }

    // JS 블록 주석 `/* ... */` — 닫는 `*/`가 없으면 파일 끝까지 삼키지 않고 그대로 둔다
    if (ch === '/' && src[i + 1] === '*') {
      const close = src.indexOf('*/', i + 2)
      if (close >= 0) {
        const end = close + 2
        out.push(blank(src.slice(i, end)))
        lineStart = false
        i = end
        continue
      }
    }

    // 줄 시작 한 줄 주석 `// ...` — `https://`나 프로토콜 상대 URL을 건드리지 않기 위해 줄 머리만 지운다
    if (lineStart && ch === '/' && src[i + 1] === '/') {
      const nl = src.indexOf('\n', i + 2)
      const end = nl >= 0 ? nl : src.length
      out.push(blank(src.slice(i, end)))
      lineStart = false
      i = end
      continue
    }

    out.push(ch)
    if (ch === '\n' || ch === '\r') lineStart = true
    else if (ch !== ' ' && ch !== '\t') lineStart = false
    i += 1
  }

  return out.join('')
}

/* ---------------- 태그 토크나이저 ---------------- */

/** 닫는 태그 `</tag>` 파싱 — 유효하지 않으면 null */
const parseClosingTag = ({ text, start }: { text: string; start: number }): TagToken | null => {
  let i = start + 2
  if (i >= text.length || !/[A-Za-z]/.test(text[i])) return null
  const nameStart = i
  while (i < text.length && /[A-Za-z0-9._:-]/.test(text[i])) i += 1
  const name = text.slice(nameStart, i)
  while (i < text.length && /\s/.test(text[i])) i += 1
  if (text[i] !== '>') return null
  return {
    kind: 'close',
    name,
    lowerName: name.toLowerCase(),
    selfClosing: false,
    attrs: [],
    start,
    end: i + 1,
  }
}

/** 여는 태그 `<tag attr="v" onClick={() => fn()}>` 파싱 — `>` 포함 JSX 식을 안전히 건너뛴다 */
const parseOpeningTag = ({ text, start }: { text: string; start: number }): TagToken | null => {
  let i = start + 1
  if (i >= text.length || !/[A-Za-z]/.test(text[i])) return null
  const nameStart = i
  while (i < text.length && /[A-Za-z0-9._:-]/.test(text[i])) i += 1
  const name = text.slice(nameStart, i)
  const attrs: Attr[] = []

  while (i < text.length) {
    while (i < text.length && /\s/.test(text[i])) i += 1
    if (i >= text.length) return null

    if (text[i] === '>') {
      return {
        kind: 'open',
        name,
        lowerName: name.toLowerCase(),
        selfClosing: false,
        attrs,
        start,
        end: i + 1,
      }
    }
    if (text[i] === '/' && text[i + 1] === '>') {
      return {
        kind: 'open',
        name,
        lowerName: name.toLowerCase(),
        selfClosing: true,
        attrs,
        start,
        end: i + 2,
      }
    }

    // JSX 스프레드 `{...props}`는 건너뛴다
    if (text[i] === '{') {
      const end = findBalancedBrace({ text, start: i })
      if (end < 0) return null
      i = end
      continue
    }

    if (!/[A-Za-z_:@#]/.test(text[i])) return null
    const attrStart = i
    while (i < text.length && /[A-Za-z0-9_.:|@-]/.test(text[i])) i += 1
    const attrName = text.slice(attrStart, i)

    while (i < text.length && /\s/.test(text[i])) i += 1
    if (text[i] !== '=') {
      attrs.push({ name: attrName, value: null, kind: 'boolean' })
      continue
    }

    i += 1
    while (i < text.length && /\s/.test(text[i])) i += 1
    if (i >= text.length) return null

    const ch = text[i]
    if (ch === '"' || ch === "'") {
      const close = text.indexOf(ch, i + 1)
      if (close < 0) return null
      attrs.push({ name: attrName, value: text.slice(i + 1, close), kind: 'quoted' })
      i = close + 1
    } else if (ch === '{') {
      const end = findBalancedBrace({ text, start: i })
      if (end < 0) return null
      attrs.push({ name: attrName, value: text.slice(i + 1, end - 1).trim(), kind: 'expr' })
      i = end
    } else {
      const valStart = i
      while (i < text.length && !/[\s"'=<>`]/.test(text[i])) i += 1
      attrs.push({ name: attrName, value: text.slice(valStart, i), kind: 'bare' })
    }
  }
  return null
}

/** 주석이 제거된 소스에서 모든 여는/닫는 태그 토큰을 순서대로 모은다 */
const scanTags = (text: string): TagToken[] => {
  const tags: TagToken[] = []
  let i = 0
  while (i < text.length) {
    if (text[i] === '<') {
      const token =
        text[i + 1] === '/'
          ? parseClosingTag({ text, start: i })
          : parseOpeningTag({ text, start: i })
      if (token) {
        tags.push(token)
        i = token.end
        continue
      }
    }
    i += 1
  }
  return tags
}

/* ---------------- 속성 값 정규화 및 본문 추출 ---------------- */

/** JS 문자열·템플릿 리터럴 하나만으로 이루어진 식이면 바깥 따옴표/백틱을 벗긴다 */
const unwrapJsLiteral = (expr: string): string => {
  const trimmed = expr.trim()
  if (trimmed.length < 2) return trimmed
  const first = trimmed[0]
  if (first === '"' || first === "'") {
    if (skipJsQuote({ text: trimmed, start: 0 }) === trimmed.length) {
      return trimmed.slice(1, -1).trim()
    }
  } else if (first === '`') {
    if (skipTemplateLiteral({ text: trimmed, start: 0 }) === trimmed.length) {
      return trimmed.slice(1, -1).trim()
    }
  }
  return collapseSpace(trimmed)
}

/** 속성에서 문자열 값을 뽑는다 — JSX `{...}`나 Vue 바인딩(`:href`·`v-bind:`) 안의 문자열 리터럴을 함께 푼다 */
const attrStringValue = ({ attr, isVueBind = false }: { attr: Attr; isVueBind?: boolean }): string => {
  if (attr.value == null) return ''
  if (attr.kind === 'expr' || isVueBind) return unwrapJsLiteral(attr.value)
  return attr.value.trim()
}

/** React·HTML·Vue·Svelte 이벤트 속성 이름을 표준 `onClick`·`onSubmit` 형태로 통일한다 */
const normalizeEventAttr = (attrName: string): string | null => {
  let rawEvent: string | null = null
  const vueShort = attrName.match(/^@([A-Za-z]+)(?:\.|$)/)
  if (vueShort) rawEvent = vueShort[1].toLowerCase()
  else {
    const vueFull = attrName.match(/^v-on:([A-Za-z]+)(?:\.|$)/i)
    if (vueFull) rawEvent = vueFull[1].toLowerCase()
    else {
      const svelte = attrName.match(/^on:([A-Za-z]+)(?:\||$)/i)
      if (svelte) rawEvent = svelte[1].toLowerCase()
      else {
        const domOrReact = attrName.match(/^on([A-Za-z]+)$/i)
        if (domOrReact) rawEvent = domOrReact[1].toLowerCase()
      }
    }
  }
  if (!rawEvent || !ACTION_EVENTS.has(rawEvent)) return null
  return `on${rawEvent[0].toUpperCase()}${rawEvent.slice(1)}`
}

const decodeHtmlEntities = (text: string): string =>
  text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")

/** 중첩 태그와 `<svg>…</svg>` 아이콘을 벗겨 사람이 읽는 평문만 남긴다 */
const plainTextOf = (rawInner: string): string => {
  const innerTags = scanTags(rawInner)
  const parts: string[] = []
  let cursor = 0
  let svgDepth = 0

  for (const tag of innerTags) {
    if (svgDepth === 0 && tag.start > cursor) {
      parts.push(rawInner.slice(cursor, tag.start))
    }
    if (tag.lowerName === 'svg') {
      if (tag.kind === 'open' && !tag.selfClosing) svgDepth += 1
      else if (tag.kind === 'close') svgDepth = Math.max(0, svgDepth - 1)
    } else if (svgDepth === 0 && tag.lowerName === 'br') {
      // 줄바꿈 태그는 앞뒤 단어가 붙지 않게 공백 하나로 바꾼다
      parts.push(' ')
    }
    cursor = tag.end
  }

  if (svgDepth === 0 && cursor < rawInner.length) {
    parts.push(rawInner.slice(cursor))
  }

  const joined = parts
    .join('')
    // 단순 JSX 문자열 표현식 `{'주문하기'}`는 평문으로 푼다
    .replace(/\{\s*(['"])((?:\\.|(?!\1)[^\\])*)\1\s*\}/g, '$2')

  return collapseSpace(decodeHtmlEntities(joined))
}

/** 여는 태그와 짝을 이루는 닫는 태그 사이 원문을 찾는다 — 짝이 없으면 null */
const findInnerHtml = ({
  text,
  tags,
  openIndex,
}: {
  text: string
  tags: TagToken[]
  openIndex: number
}): string | null => {
  const openTag = tags[openIndex]
  if (openTag.selfClosing) return ''
  let depth = 1
  for (let j = openIndex + 1; j < tags.length; j += 1) {
    const candidate = tags[j]
    if (candidate.lowerName !== openTag.lowerName) continue
    if (candidate.kind === 'open' && !candidate.selfClosing) depth += 1
    else if (candidate.kind === 'close') {
      depth -= 1
      if (depth === 0) return text.slice(openTag.end, candidate.start)
    }
  }
  return null
}

/** 유효한 링크 값인지 판정한다 — 빈 값·단독 `#`·`javascript:`는 제외한다 */
const isMeaningfulLink = (value: string): boolean => {
  if (!value || value === '#') return false
  if (/^javascript:/i.test(value)) return false
  return true
}

const isHtmlStylesheetLink = (tag: TagToken): boolean => {
  if (tag.lowerName !== 'link') return false
  // React Router의 `<Link>`(대문자 L)는 내비게이션 링크지만, 소문자 `<link>` 또는 `rel`이 붙은 태그는 문서 메타데이터다
  if (tag.name === 'link') return true
  return tag.attrs.some((attr) => attr.name.toLowerCase() === 'rel')
}

const extractFileDetails = (source: PreserveSource): FileDetails => {
  const clean = stripComments(source)
  const tags = scanTags(clean)

  const links = new Set<string>()
  const fields = new Set<string>()
  const actions = new Set<string>()
  const definedIds = new Set<string>()
  const idRefs = new Set<string>()
  const headings = new Set<string>()
  const buttons = new Set<string>()

  for (let idx = 0; idx < tags.length; idx += 1) {
    const tag = tags[idx]
    if (tag.kind !== 'open') continue

    const skipLinkTag = isHtmlStylesheetLink(tag)
    let ariaLabel = ''

    for (const attr of tag.attrs) {
      const lowerAttr = attr.name.toLowerCase()
      const isVueBind = lowerAttr.startsWith(':') || lowerAttr.startsWith('v-bind:')
      const baseAttr = lowerAttr.replace(/^(?:v-bind)?:|^:/, '')

      // 1. 링크(href · to)와 인페이지 앵커 참조(#id)
      if (!skipLinkTag && (baseAttr === 'href' || baseAttr === 'to')) {
        const val = attrStringValue({ attr, isVueBind })
        if (isMeaningfulLink(val)) {
          links.add(val)
          if (val.startsWith('#') && val.length > 1) idRefs.add(val.slice(1))
        }
        continue
      }

      // 2. 폼 필드(input · select · textarea의 name)
      if (FIELD_TAGS.has(tag.lowerName) && baseAttr === 'name') {
        const val = attrStringValue({ attr, isVueBind })
        if (val) fields.add(val)
        continue
      }

      // 3. 폼 action
      if (tag.lowerName === 'form' && baseAttr === 'action') {
        const val = attrStringValue({ attr, isVueBind })
        if (isMeaningfulLink(val)) actions.add(`action:${val}`)
        continue
      }

      // 4. ID 정의
      if (baseAttr === 'id') {
        const val = attrStringValue({ attr, isVueBind })
        if (val) definedIds.add(val)
        continue
      }

      // 5. ID 참조(for · htmlFor · ARIA ID 목록)
      if (baseAttr === 'for' || baseAttr === 'htmlfor') {
        const val = attrStringValue({ attr, isVueBind })
        if (val) idRefs.add(val)
        continue
      }
      if (baseAttr === 'aria-labelledby' || baseAttr === 'aria-describedby' || baseAttr === 'aria-controls') {
        const val = attrStringValue({ attr, isVueBind })
        for (const token of val.split(/\s+/)) {
          if (token) idRefs.add(token)
        }
        continue
      }

      // 6. 아이콘 전용 버튼 폴백용 aria-label
      if (baseAttr === 'aria-label') {
        ariaLabel = attrStringValue({ attr, isVueBind })
        continue
      }

      // 7. 이벤트 핸들러(React · HTML · Vue · Svelte)
      const normalizedEvent = normalizeEventAttr(attr.name)
      if (normalizedEvent && attr.value != null) {
        const handler = collapseSpace(attr.value)
        if (handler) actions.add(`${normalizedEvent}:${handler}`)
      }
    }

    // 8. 제목(h1~h6)
    if (HEADING_TAG.test(tag.lowerName)) {
      const rawInner = findInnerHtml({ text: clean, tags, openIndex: idx })
      if (rawInner != null) {
        const text = plainTextOf(rawInner)
        if (text) headings.add(text)
      }
    }

    // 9. 버튼(평문 우선, 아이콘 전용이면 aria-label)
    if (tag.lowerName === 'button') {
      const rawInner = findInnerHtml({ text: clean, tags, openIndex: idx })
      if (rawInner != null) {
        const label = plainTextOf(rawInner) || collapseSpace(ariaLabel)
        if (label) buttons.add(label)
      }
    }
  }

  return { links, fields, actions, definedIds, idRefs, headings, buttons }
}

/* ---------------- 공개 API ---------------- */

/** 단일 소스 파일에서 기능 계약(링크·필드·액션·참조/미참조 ID·제목·버튼)을 추출한다 */
export const extractContracts = (source: PreserveSource): ExtractedContracts => {
  const details = extractFileDetails(source)
  const referencedIds: string[] = []
  const unreferencedIds: string[] = []
  for (const id of details.definedIds) {
    if (details.idRefs.has(id)) referencedIds.push(id)
    else unreferencedIds.push(id)
  }
  return {
    links: sortedValues(details.links),
    fields: sortedValues(details.fields),
    actions: sortedValues(details.actions),
    referencedIds: sortedValues(referencedIds),
    unreferencedIds: sortedValues(unreferencedIds),
    headings: sortedValues(details.headings),
    buttons: sortedValues(details.buttons),
  }
}

const recordEntries = ({
  bucket,
  values,
  file,
}: {
  bucket: Map<string, Set<string>>
  values: Iterable<string>
  file: string
}) => {
  for (const value of values) {
    let files = bucket.get(value)
    if (!files) {
      files = new Set<string>()
      bucket.set(value, files)
    }
    files.add(file)
  }
}

const toContractItems = (bucket: Map<string, Set<string>>): ContractItem[] =>
  [...bucket.entries()]
    .sort(([a], [b]) => compareStrings(a, b))
    .map(([value, files]) => ({ value, files: sortedValues(files) }))

/** 여러 소스 파일을 묶어 리모델링 기준 스냅샷을 만든다 — 파일 간 교차 ID 참조(예: Header → Pricing #id)도 함께 판정한다 */
export const createSnapshot = (sources: PreserveSource[]): PreserveSnapshot => {
  const linkMap = new Map<string, Set<string>>()
  const fieldMap = new Map<string, Set<string>>()
  const actionMap = new Map<string, Set<string>>()
  const definedIdMap = new Map<string, Set<string>>()
  const headingMap = new Map<string, Set<string>>()
  const buttonMap = new Map<string, Set<string>>()
  const allIdRefs = new Set<string>()

  for (const source of sources) {
    const details = extractFileDetails(source)
    recordEntries({ bucket: linkMap, values: details.links, file: source.file })
    recordEntries({ bucket: fieldMap, values: details.fields, file: source.file })
    recordEntries({ bucket: actionMap, values: details.actions, file: source.file })
    recordEntries({ bucket: definedIdMap, values: details.definedIds, file: source.file })
    recordEntries({ bucket: headingMap, values: details.headings, file: source.file })
    recordEntries({ bucket: buttonMap, values: details.buttons, file: source.file })
    for (const ref of details.idRefs) allIdRefs.add(ref)
  }

  const referencedIdMap = new Map<string, Set<string>>()
  const unreferencedIdMap = new Map<string, Set<string>>()
  for (const [id, files] of definedIdMap.entries()) {
    if (allIdRefs.has(id)) referencedIdMap.set(id, files)
    else unreferencedIdMap.set(id, files)
  }

  return {
    version: 1,
    files: sortedValues(sources.map((s) => s.file)),
    contracts: {
      links: toContractItems(linkMap),
      fields: toContractItems(fieldMap),
      actions: toContractItems(actionMap),
      referencedIds: toContractItems(referencedIdMap),
      unreferencedIds: toContractItems(unreferencedIdMap),
      headings: toContractItems(headingMap),
      buttons: toContractItems(buttonMap),
    },
  }
}

const collectMissing = ({
  items,
  present,
  kind,
  severity,
  ignored,
}: {
  items: ContractItem[]
  present: ReadonlySet<string>
  kind: ContractKind
  severity: 'error' | 'warn'
  ignored: ReadonlySet<string>
}): MissingItem[] => {
  const missing: MissingItem[] = []
  for (const item of items) {
    if (present.has(item.value)) continue
    if (ignored.has(`${kind}:${item.value}`)) continue
    missing.push({ kind, severity, value: item.value, files: [...item.files] })
  }
  return missing
}

/**
 * 리모델링 전후 스냅샷을 비교한다.
 * 값 집합 기준이므로 클래스 변경·카드 래퍼 정리·섹션 이동·중복 링크 통합은 통과하고,
 * 기존 기능이 사라졌을 때만 error(필수 계약) 또는 warn(참고 항목)으로 돌려준다.
 */
export const compareSnapshots = ({
  before,
  after,
  ignore = [],
}: {
  before: PreserveSnapshot
  after: PreserveSnapshot
  ignore?: string[]
}): CompareResult => {
  const ignored = new Set(ignore.map((entry) => entry.trim()).filter(Boolean))

  const afterLinks = new Set(after.contracts.links.map((item) => item.value))
  const afterFields = new Set(after.contracts.fields.map((item) => item.value))
  const afterActions = new Set(after.contracts.actions.map((item) => item.value))
  // 미참조 ID가 리모델링 후 참조 ID로 승격되어도 DOM에 남아 있으므로 전체 ID 집합으로 확인한다
  const afterAllIds = new Set([
    ...after.contracts.referencedIds.map((item) => item.value),
    ...after.contracts.unreferencedIds.map((item) => item.value),
  ])
  const afterHeadings = new Set(after.contracts.headings.map((item) => item.value))
  const afterButtons = new Set(after.contracts.buttons.map((item) => item.value))

  const errors: MissingItem[] = [
    ...collectMissing({ items: before.contracts.links, present: afterLinks, kind: 'link', severity: 'error', ignored }),
    ...collectMissing({ items: before.contracts.fields, present: afterFields, kind: 'field', severity: 'error', ignored }),
    ...collectMissing({ items: before.contracts.actions, present: afterActions, kind: 'action', severity: 'error', ignored }),
    ...collectMissing({ items: before.contracts.referencedIds, present: afterAllIds, kind: 'id', severity: 'error', ignored }),
  ]

  const warnings: MissingItem[] = [
    ...collectMissing({ items: before.contracts.unreferencedIds, present: afterAllIds, kind: 'id', severity: 'warn', ignored }),
    ...collectMissing({ items: before.contracts.headings, present: afterHeadings, kind: 'heading', severity: 'warn', ignored }),
    ...collectMissing({ items: before.contracts.buttons, present: afterButtons, kind: 'button', severity: 'warn', ignored }),
  ]

  return {
    ok: errors.length === 0,
    errors,
    warnings,
  }
}

const formatLine = (item: MissingItem): string =>
  `- [${item.severity}] ${KIND_LABEL[item.kind]}(${item.kind}) ${item.value}  (${item.files.join(', ')})`

/** 비교 결과를 사람이 읽기 쉬운 한국어 요약으로 바꾼다 */
export const formatComparison = (result: CompareResult): string => {
  if (result.errors.length === 0 && result.warnings.length === 0) {
    return '보존 검증 통과 — 누락된 필수 계약과 변경된 참고 항목이 없다.'
  }

  const sections: string[] = []
  if (result.errors.length > 0) {
    sections.push(
      `누락된 필수 계약 ${result.errors.length}건 (error — 복구하거나 의도된 삭제면 --ignore로 면제):\n` +
        result.errors.map(formatLine).join('\n'),
    )
  }
  if (result.warnings.length > 0) {
    sections.push(
      `변경·제거된 참고 항목 ${result.warnings.length}건 (warn — 의도된 문구·ID 정리인지 확인):\n` +
        result.warnings.map(formatLine).join('\n'),
    )
  }
  return sections.join('\n\n')
}

const CONTRACT_KEYS = [
  'links',
  'fields',
  'actions',
  'referencedIds',
  'unreferencedIds',
  'headings',
  'buttons',
] as const

const isContractItemList = (value: unknown): value is ContractItem[] =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as Record<string, unknown>).value === 'string' &&
      Array.isArray((item as Record<string, unknown>).files) &&
      ((item as Record<string, unknown>).files as unknown[]).every((f) => typeof f === 'string'),
  )

/** JSON에서 읽은 객체가 유효한 PreserveSnapshot(v1) 형식인지 검증한다 */
export const isPreserveSnapshot = (value: unknown): value is PreserveSnapshot => {
  if (typeof value !== 'object' || value === null) return false
  const obj = value as Record<string, unknown>
  if (obj.version !== 1) return false
  if (!Array.isArray(obj.files) || !obj.files.every((f) => typeof f === 'string')) return false
  if (typeof obj.contracts !== 'object' || obj.contracts === null) return false
  const contracts = obj.contracts as Record<string, unknown>
  return CONTRACT_KEYS.every((key) => isContractItemList(contracts[key]))
}

