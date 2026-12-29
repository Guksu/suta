/**
 * layout-audit — 검사 범위 밖(같은 프로젝트의 다른 파일)에서 토큰 선언을 찾는다. 규칙 unknown-token만 쓴다.
 *
 * 왜 필요한가: 파일 하나만 검사하면(편집 후 훅은 늘 그렇다) 토큰의 선언은 거의 언제나 다른 파일에 있다. 찾아보지 않고 "없다"고 하면 틀린 말이 된다.
 *
 * 여는 파일: 스타일 파일, 마크업·컴포넌트 파일, 그리고 화면 코드가 있는 폴더의 스크립트뿐이다. 설정이나 서버 코드처럼 화면과 상관없는 파일은 열지 않는다.
 * 비용을 줄이는 순서: 가려낼 이름이 없으면 아무것도 읽지 않는다 → 스타일 파일을 먼저 읽는다 → 그래도 없는 이름이 남을 때만 나머지를 읽는다.
 * 한도(파일 수·크기·시간)에 걸리면 partial로 알린다. 다 보지 못했으니 판단 쪽이 더 조심한다.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { basename, dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { declaredTokens, mergeDeclarations, missingTokens } from './tokenNames.ts'

const STYLE = new Set(['.css', '.scss', '.sass', '.less', '.styl', '.pcss', '.postcss'])
const MARKUP = new Set(['.html', '.htm', '.vue', '.svelte', '.astro', '.mdx', '.tsx', '.jsx', '.php', '.erb', '.ejs', '.hbs', '.liquid', '.njk', '.twig'])
const SCRIPT = new Set(['.ts', '.js', '.mjs', '.cjs', '.mts'])
/** 화면 코드가 흔히 놓이는 폴더 — 여기 없더라도 스타일·마크업 파일이 함께 있으면 화면 코드가 있는 폴더로 본다 */
const SCREEN_FOLDER = /^(?:src|app|client|web|ui|lib|libs|utils?|helpers?|hooks|composables|shared|common|core|components?|features?|pages|views|providers?|scripts?|js|ts|assets|public|static|styles?|themes?|tokens?|design(?:-system)?|motion|animations?)$/i
// 점으로 시작하는 폴더(.git·.next·설치한 스킬이 있는 .claude)도 건너뛴다
const SKIPPED = /^(?:\..*|node_modules|dist|build|out|coverage|vendor)$/i
const MAX_FILES = 3000
const MAX_BYTES = 1_000_000
const MAX_MS = 1500
/** 이 파일이 든 스킬 폴더 — suta 토큰을 모두 선언하고 있어 프로젝트의 것으로 세면 안 된다 */
const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')

const ancestorsOf = (dir) => (dirname(dir) === dir ? [dir] : [dir, ...ancestorsOf(dirname(dir))])
const hasPage = (dir) => {
  try {
    return readdirSync(dir).some((name) => /\.html?$/i.test(name))
  } catch {
    return false
  }
}

/** 프로젝트의 맨 위 폴더 — 저장소, 없으면 가장 위의 package.json, 그것도 없으면 가까운 화면(HTML)이 있는 폴더 */
const projectRootOf = (file) => {
  const dirs = ancestorsOf(dirname(resolve(file)))
  return dirs.find((dir) => existsSync(join(dir, '.git'))) ?? dirs.findLast((dir) => existsSync(join(dir, 'package.json'))) ?? dirs.slice(0, 4).find(hasPage) ?? dirs[0]
}

/** 폴더 아래의 스타일 파일과 화면 코드 — 한도에 걸리면 partial */
const listFiles = ({ root, skipSkill, until }) => {
  const found = { styles: [], code: [], partial: false }
  const queue = [root]
  while (queue.length > 0) {
    if (Date.now() > until || found.styles.length + found.code.length > MAX_FILES) return { ...found, partial: true }
    const dir = queue.shift()
    let entries = []
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      continue
    }
    const kept = entries.filter((entry) => !SKIPPED.test(entry.name)).map((entry) => ({ entry, path: join(dir, entry.name), ext: extname(entry.name).toLowerCase() }))
    const isScreenFolder = SCREEN_FOLDER.test(basename(dir)) || kept.some(({ entry, ext }) => !entry.isDirectory() && (STYLE.has(ext) || MARKUP.has(ext)))
    for (const { entry, path, ext } of kept) {
      if (entry.isDirectory()) {
        if (!skipSkill || path !== SKILL) queue.push(path)
      } else if (STYLE.has(ext)) found.styles.push(path)
      else if (MARKUP.has(ext) || (isScreenFolder && SCRIPT.has(ext))) found.code.push(path)
    }
  }
  return found
}

const declarationsIn = ({ paths, until }) => {
  const all = []
  for (const path of paths) {
    if (Date.now() > until) return { all, partial: true }
    try {
      if (statSync(path).size <= MAX_BYTES) all.push(declaredTokens(readFileSync(path, 'utf8')))
    } catch {
      // 읽을 수 없는 파일은 건너뛴다
    }
  }
  return { all, partial: false }
}

/**
 * 검사한 파일이 쓴 이름 가운데 선언을 찾지 못한 것이 있으면, 프로젝트에서 찾아 돌려준다. 찾을 것이 없으면 null.
 * sources의 path는 읽을 수 있는 경로다(없으면 file)
 */
export const findProjectTokens = (sources) => {
  const texts = sources.map(({ text }) => text)
  if (missingTokens({ texts }).absent.length === 0) return null
  const until = Date.now() + MAX_MS
  const paths = sources.map(({ path, file }) => resolve(path ?? file))
  const skipSkill = !paths.some((path) => path.startsWith(SKILL + sep))
  const roots = [...new Set(paths.map(projectRootOf))]
  const lists = roots.filter((root) => !roots.some((other) => other !== root && root.startsWith(other + sep))).map((root) => listFiles({ root, skipSkill, until }))

  const styles = declarationsIn({ paths: lists.flatMap((list) => list.styles), until })
  const found = { ...mergeDeclarations(styles.all), partial: styles.partial || lists.some(({ partial }) => partial) }
  if (missingTokens({ texts, project: found }).missing.size === 0) return found
  const code = declarationsIn({ paths: lists.flatMap((list) => list.code), until })
  return { ...mergeDeclarations([found, ...code.all]), partial: found.partial || code.partial }
}
