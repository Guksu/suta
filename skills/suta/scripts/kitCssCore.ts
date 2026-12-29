/**
 * 부품 CSS에서 화면이 쓰는 규칙만 뽑는 순수 로직 — 의존성 0, DOM 없음.
 *
 * 부품 파일은 화면 유형 하나에 필요한 꼴을 모두 담아 한 벌이 수십 KB다. 한 화면은 그중 몇 가지만 쓴다.
 * 빠진 규칙은 화면이 깨지고 남은 규칙은 몇 KB일 뿐이라, 헷갈리면 남긴다:
 *  - 클래스 이름이 화면 파일 어디엔가 글로 적혀 있으면 쓴 것이다(스크립트·주석 포함). `kit-row-${kind}`처럼 이어 붙이면 앞부분이 같은 것을 모두 남긴다.
 *  - [data-layout='shelf'] 같은 값은 그 값이 따옴표로 적혀 있어야 쓴 것이다. true·false·숫자는 스크립트가 만들므로 늘 남긴다.
 *  - :not()·:nth-child() 안은 따지지 않고, :is()·:where()·:has()는 하나라도 쓰면 남긴다.
 * 주석은 검사 예외(layout-audit-ignore·motion-audit-ignore)만 남긴다. 빠지면 부품의 값이 다시 지적된다.
 */

export type Words = { names: Set<string>; prefixes: string[]; values: Set<string> }

type Comment = { kind: 'comment'; text: string; sameLine: boolean }
type Statement = { kind: 'statement'; text: string }
type Block = { kind: 'block'; head: string; body: string }
type Item = Comment | Statement | Block
/** 고른 뒤의 나무 — 움직임 이름을 모두 모은 다음에 @keyframes를 거른다 */
type Kept = { text: string; keyframes?: string; children?: Kept[]; sameLine?: boolean; note?: boolean }

const EXEMPTION = /(?:layout|motion)-audit-ignore/
const GROUP_RULES = /^@(?:media|container|supports|layer|scope|starting-style|document)\b/i
const KEYFRAMES = /^@(?:-webkit-)?keyframes\s+(\S+)/i

/** 화면 파일들에 글로 적힌 이름과 따옴표 안의 값 */
export const wordsOf = (texts: string[]): Words => {
  const names = new Set<string>()
  const values = new Set<string>()
  for (const raw of texts) {
    // 스크립트 문자열 속 마크업은 따옴표가 \"로 적혀 있다 — 풀어 읽어야 data-layout=\"card\"의 값이 낱말로 잡힌다
    const text = raw.replace(/\\(["'`])/g, '$1')
    for (const [word] of text.matchAll(/[A-Za-z_][\w-]*/g)) names.add(word)
    for (const [, value] of text.matchAll(/=\s*([\w-]+)[\s>/]/g)) values.add(value)
    for (const [, , value] of text.matchAll(/(["'`])([^"'`\n]{1,60}?)\1/g)) values.add(value)
    // 따옴표가 엇갈려 위에서 놓친 값까지 — 바로 앞뒤가 따옴표인 낱말
    for (const [, value] of text.matchAll(/["'`]([\w-]+)(?=["'`])/g)) values.add(value)
  }
  return { names, prefixes: [...names].filter((name) => name.endsWith('-') && name.length > 3), values }
}

/** from에서 시작하는 문자열·주석·괄호의 끝 다음 자리. 아니면 from 그대로 */
const skipOpaque = ({ css, from }: { css: string; from: number }): number => {
  const char = css[from]
  if (char === '"' || char === "'") {
    let at = from + 1
    while (at < css.length && css[at] !== char) at += css[at] === '\\' ? 2 : 1
    return at + 1
  }
  if (char === '/' && css[from + 1] === '*') {
    const end = css.indexOf('*/', from + 2)
    return end < 0 ? css.length : end + 2
  }
  if (char === '(' || char === '[') {
    const close = char === '(' ? ')' : ']'
    let at = from + 1
    while (at < css.length && css[at] !== close) at = Math.max(at + 1, skipOpaque({ css, from: at }))
    return at + 1
  }
  return from
}

const blockEnd = ({ css, from }: { css: string; from: number }): number => {
  let depth = 1
  let at = from
  while (at < css.length) {
    const next = skipOpaque({ css, from: at })
    if (next > at) {
      at = next
      continue
    }
    if (css[at] === '{') depth += 1
    if (css[at] === '}' && (depth -= 1) === 0) return at
    at += 1
  }
  return css.length
}

const itemsOf = (css: string): Item[] => {
  const items: Item[] = []
  let start = 0
  let at = 0
  const flush = (end: number) => {
    const text = css.slice(start, end).trim()
    if (text) items.push({ kind: 'statement', text })
  }
  while (at < css.length) {
    if (css.startsWith('/*', at) && css.slice(start, at).trim() === '') {
      const end = skipOpaque({ css, from: at })
      items.push({ kind: 'comment', text: css.slice(at, end), sameLine: items.length > 0 && !css.slice(start, at).includes('\n') })
      start = at = end
      continue
    }
    const next = skipOpaque({ css, from: at })
    if (next > at) {
      at = next
      continue
    }
    if (css[at] === ';') {
      flush(at + 1)
      start = at + 1
    } else if (css[at] === '{') {
      const end = blockEnd({ css, from: at + 1 })
      items.push({ kind: 'block', head: css.slice(start, at).trim(), body: css.slice(at + 1, end) })
      start = at = end + 1
      continue
    }
    at += 1
  }
  flush(css.length)
  return items
}

/** 괄호 밖의 쉼표로 나눈다 */
const splitList = (text: string): string[] => {
  const parts: string[] = []
  let start = 0
  let at = 0
  while (at < text.length) {
    const next = skipOpaque({ css: text, from: at })
    if (next > at) {
      at = next
      continue
    }
    if (text[at] === ',') {
      parts.push(text.slice(start, at))
      start = at + 1
    }
    at += 1
  }
  parts.push(text.slice(start))
  return parts.map((part) => part.trim()).filter(Boolean)
}

const isNameUsed = ({ name, words }: { name: string; words: Words }) => words.names.has(name) || words.prefixes.some((prefix) => name.startsWith(prefix))
const isValueUsed = ({ value, words }: { value: string; words: Words }) => /^(?:true|false|\d+)$/.test(value) || words.values.has(value)

const isSelectorUsed = ({ selector, words }: { selector: string; words: Words }): boolean => {
  let plain = ''
  let at = 0
  while (at < selector.length) {
    if (selector[at] === '(') {
      const end = skipOpaque({ css: selector, from: at })
      const pseudo = /:([\w-]+)$/.exec(plain)?.[1]
      if (pseudo && ['is', 'where', 'has'].includes(pseudo) && !splitList(selector.slice(at + 1, end - 1)).some((part) => isSelectorUsed({ selector: part, words }))) return false
      at = end
      continue
    }
    if (selector[at] === '[') {
      const end = skipOpaque({ css: selector, from: at })
      const value = /^\[data-[\w-]+\s*=\s*(["']?)(.*?)\1\s*[is]?\]$/.exec(selector.slice(at, end))?.[2]
      if (value != null && !isValueUsed({ value, words })) return false
      at = end
      continue
    }
    plain += selector[at]
    at += 1
  }
  return [...plain.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].every(([, name]) => isNameUsed({ name, words }))
}

const isEmpty = (kept: Kept[]) => kept.every((node) => node.note)

const keepFrom = ({ css, words }: { css: string; words: Words }): Kept[] => {
  const kept: Kept[] = []
  let notes: Kept[] = []
  let lastKept = true
  const push = (node: Kept | null) => {
    lastKept = node != null
    if (node) kept.push(...notes, node)
    notes = []
  }
  for (const item of itemsOf(css)) {
    if (item.kind === 'comment') {
      if (!EXEMPTION.test(item.text)) continue
      const note: Kept = { text: item.text, note: true, sameLine: item.sameLine }
      if (/audit-ignore-file/.test(item.text)) kept.push(note)
      else if (!item.sameLine) notes.push(note)
      else if (lastKept) kept.push(note)
      continue
    }
    if (item.kind === 'statement') {
      push({ text: item.text })
      continue
    }
    const head = item.head.replace(/\/\*[\s\S]*?\*\//g, '').trim()
    const keyframes = KEYFRAMES.exec(head)?.[1]
    if (keyframes || (head.startsWith('@') && !GROUP_RULES.test(head))) {
      push({ text: `${head} {${item.body}}`, keyframes })
      continue
    }
    const selectors = head.startsWith('@') ? null : splitList(head).filter((selector) => isSelectorUsed({ selector, words }))
    const children = selectors?.length === 0 ? [] : keepFrom({ css: item.body, words })
    push(isEmpty(children) ? null : { text: selectors?.join(',\n') ?? head, children })
  }
  return kept
}

const textOf = (nodes: Kept[]): string => nodes.map((node) => (node.keyframes ? '' : `${node.text}\n${textOf(node.children ?? [])}`)).join('\n')

const print = ({ nodes, depth, moving }: { nodes: Kept[]; depth: number; moving: (name: string) => boolean }): string => {
  const pad = '  '.repeat(depth)
  let out = ''
  for (const node of nodes) {
    if (node.keyframes && !moving(node.keyframes)) continue
    if (node.sameLine && out.endsWith('\n')) {
      out = `${out.trimEnd()} ${node.text}\n`
      continue
    }
    const text = node.children ? node.text.replace(/\n\s*/g, `\n${pad}`) : node.text
    out += node.children ? `${pad}${text} {\n${print({ nodes: node.children, depth: depth + 1, moving })}${pad}}\n` : `${pad}${text}\n`
  }
  return out
}

const animationsIn = (nodes: Kept[]): string => [...textOf(nodes).matchAll(/animation(?:-name)?\s*:[^;]+/g)].map(([text]) => text).join(' ')

/** css에서 words가 쓰는 규칙이 부르는 움직임 — 한 부품 파일이 정한 @keyframes를 다른 파일이 빌려 쓰기도 해서 파일을 고르기 전에 모아 둔다 */
export const movingOf = ({ css, words }: { css: string; words: Words }): string => animationsIn(keepFrom({ css, words }))

/** css에서 words가 쓰는 규칙만 남긴 CSS. moving은 함께 내는 다른 파일들이 부르는 움직임(movingOf) */
export const pickCss = ({ css, words, moving = '' }: { css: string; words: Words; moving?: string }): string => {
  const nodes = keepFrom({ css, words })
  const animations = `${animationsIn(nodes)} ${moving}`
  // 화면이 제 CSS나 스크립트에서 부품의 움직임을 이름으로 부르기도 한다
  return print({ nodes, depth: 0, moving: (name) => words.names.has(name) || new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(animations) })
}

/** css의 선택자에 나오는 클래스 — 값이 true면 이 파일이 그 클래스를 정한다(`.kit-app-search`처럼 홀로 선 선택자가 있다) */
export const classesOf = (css: string): Map<string, boolean> => {
  const found = new Map<string, boolean>()
  const walk = (text: string) => {
    for (const item of itemsOf(text)) {
      if (item.kind !== 'block' || KEYFRAMES.test(item.head)) continue
      if (!item.head.startsWith('@')) {
        for (const selector of splitList(item.head.replace(/\/\*[\s\S]*?\*\//g, ''))) {
          const alone = /^\.(-?[A-Za-z_][\w-]*)$/.exec(selector)?.[1]
          for (const [, name] of selector.replace(/\[[^\]]*\]/g, '').matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) found.set(name, found.get(name) || name === alone)
        }
      }
      walk(item.body)
    }
  }
  walk(css)
  return found
}

/** 클래스 하나와 data 값으로 꼴을 정하는 선택자(`.kit-site-hero[data-layout='card']`) — 스크립트가 만드는 값(true·false·숫자)은 꼴이 아니라 상태다.
 * 서비스의 꼴은 화면 전체에 붙는 속성이라 클래스 없이도 선다(`[data-suta-desk='edge']`) */
const layoutsOf = (css: string): string[] =>
  itemsOf(css).flatMap((item) => {
    if (item.kind !== 'block' || KEYFRAMES.test(item.head)) return []
    const head = item.head.replace(/\/\*[\s\S]*?\*\//g, '')
    const own = head.trim().startsWith('@') ? [] : splitList(head).filter((selector) => /^(?:\.[\w-]+|(?=\[data-suta-))(?:\[data-[\w-]+=(["']?)(?!(?:true|false|\d+)\1\])[\w-]+\1\])+$/.test(selector))
    return [...own, ...layoutsOf(item.body)]
  })

/** 이 파일이 그 클래스의 공통 규칙을 값 없는 속성 하나로 두었나 — `.kit-desk-board[data-layout] { … }` */
const sharesRule = ({ css, name }: { css: string; name: string }): boolean =>
  itemsOf(css).some((item) => item.kind === 'block' && splitList(item.head.replace(/\/\*[\s\S]*?\*\//g, '')).some((selector) => new RegExp(`^\\.${name}\\[data-[\\w-]+\\]$`).test(selector)))

/**
 * 화면이 쓰는 부품 파일만 고른다 — 쓴 클래스를 정하는 파일이다. 여러 파일이 정하는 클래스(.kit-screen처럼 파일마다 제 변수를 얹는 것)는
 * 맨 앞(바탕) 파일만 부르고, 아무 파일도 홀로 정하지 않은 클래스는 그것이 나오는 파일을 부른다.
 * 홀로 정하지 않고 값 없는 속성을 단 선택자(`.kit-desk-board[data-layout]`)로 공통 규칙을 두었으면 그 파일이 바탕이다.
 * 클래스는 바탕 파일이 정하고 값마다의 꼴은 다른 파일에 있기도 하다(첫 화면 열한 꼴) — 쓴 값의 꼴을 정하는 파일도 부른다.
 * 공용 부품을 고쳐 쓰는 다른 화면의 파일이 딸려 오지 않게 한다. 순서는 받은 그대로다
 */
export const usedFiles = <T extends { css: string }>({ files, words }: { files: T[]; words: Words }): T[] => {
  const listed = files.map((file) => classesOf(file.css))
  const chosen = new Set<number>()
  const loose: number[][] = []
  for (const name of new Set(listed.flatMap((classes) => [...classes.keys()]))) {
    if (!isNameUsed({ name, words })) continue
    const homes = listed.flatMap((classes, index) => (classes.get(name) ? [index] : []))
    const shared = homes.length > 0 ? -1 : files.findIndex((file, index) => listed[index].has(name) && sharesRule({ css: file.css, name }))
    if (homes.length > 0) chosen.add(homes[0])
    else if (shared >= 0) chosen.add(shared)
    else loose.push(listed.flatMap((classes, index) => (classes.has(name) ? [index] : [])))
  }
  files.forEach(({ css }, index) => {
    if (!chosen.has(index) && layoutsOf(css).some((selector) => isSelectorUsed({ selector, words }))) chosen.add(index)
  })
  for (const at of loose) if (!at.some((index) => chosen.has(index))) at.forEach((index) => chosen.add(index))
  return files.filter((_, index) => chosen.has(index))
}
