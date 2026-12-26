#!/usr/bin/env node
/**
 * suta 보존 검증 CLI — 기존 화면을 리모델링하기 전 기능 계약 스냅샷을 저장하고, 작업 후 누락 여부를 검사한다.
 *
 *   node preserve.mjs --snapshot src/ --out .suta-snapshot.json
 *   node preserve.mjs --snapshot src/App.tsx src/OrderForm.tsx
 *   node preserve.mjs --verify .suta-snapshot.json src/
 *   node preserve.mjs --verify .suta-snapshot.json src/ --strict --json
 *   node preserve.mjs --verify .suta-snapshot.json src/ --ignore link:/old --ignore action:onClick:legacy
 *
 * 종료 코드: 통과 0, 누락·위반 1(--strict에서는 warn도 1), 사용법·경로·JSON 오류 2.
 * 요구: Node 22.18 이상(코어 .ts를 그대로 import한다). 그 이하는 `node --experimental-strip-types preserve.mjs …`.
 * 의존성·빌드 폴더(node_modules·dist·build·.next 등)와 테스트·타입 선언·압축 HTML은 건너뛴다.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import {
  compareSnapshots,
  createSnapshot,
  formatComparison,
  isPreserveSnapshot,
  isPreserveTarget,
  isSkippedDir,
} from './preserveCore.ts'

const USAGE = [
  '사용:',
  '  node preserve.mjs --snapshot <경로...> [--out <파일.json>]',
  '  node preserve.mjs --verify <스냅샷.json> <경로...> [--json] [--strict] [--ignore <kind:value>]...',
].join('\n')

const failUsage = (message) => {
  if (message) console.error(message)
  console.error(USAGE)
  process.exit(2)
}

/** CLI 인자를 순회하며 모드·옵션·대상 경로를 분리한다 */
const parseArgs = (argv) => {
  let mode = null
  let snapshotPath = ''
  let outPath = ''
  let json = false
  let strict = false
  const ignores = []
  const targets = []

  const takeValue = ({ flag, index, inline }) => {
    if (inline !== undefined) {
      if (!inline) failUsage(`${flag} 값이 비어 있다.`)
      return { value: inline, nextIndex: index }
    }
    const next = argv[index + 1]
    if (!next || next.startsWith('--')) failUsage(`${flag} 뒤에 값이 필요하다.`)
    return { value: next, nextIndex: index + 1 }
  }

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--snapshot') {
      if (mode && mode !== 'snapshot') failUsage('--snapshot과 --verify는 함께 쓸 수 없다.')
      mode = 'snapshot'
    } else if (arg === '--verify' || arg.startsWith('--verify=')) {
      if (mode && mode !== 'verify') failUsage('--snapshot과 --verify는 함께 쓸 수 없다.')
      mode = 'verify'
      const inline = arg.startsWith('--verify=') ? arg.slice('--verify='.length) : undefined
      const taken = takeValue({ flag: '--verify', index: i, inline })
      snapshotPath = taken.value
      i = taken.nextIndex
    } else if (arg === '--out' || arg.startsWith('--out=')) {
      const inline = arg.startsWith('--out=') ? arg.slice('--out='.length) : undefined
      const taken = takeValue({ flag: '--out', index: i, inline })
      outPath = taken.value
      i = taken.nextIndex
    } else if (arg === '--ignore' || arg.startsWith('--ignore=')) {
      const inline = arg.startsWith('--ignore=') ? arg.slice('--ignore='.length) : undefined
      const taken = takeValue({ flag: '--ignore', index: i, inline })
      ignores.push(taken.value)
      i = taken.nextIndex
    } else if (arg === '--json') {
      json = true
    } else if (arg === '--strict') {
      strict = true
    } else if (arg.startsWith('--')) {
      failUsage(`알 수 없는 옵션: ${arg}`)
    } else {
      targets.push(arg)
    }
  }

  if (!mode) failUsage('--snapshot 또는 --verify 중 하나를 지정해야 한다.')
  if (targets.length === 0) failUsage('검사할 파일 또는 폴더 경로가 필요하다.')
  if (mode === 'verify' && outPath) failUsage('--out은 --snapshot 모드에서만 쓸 수 있다.')

  return { mode, snapshotPath, outPath, json, strict, ignores, targets }
}

/**
 * 대상 경로에서 마크업 파일을 재귀 수집한다 — node_modules·dist 등 제외 폴더는 진입 전에 건너뛴다.
 * 건너뛸지는 준 경로(root)부터 아래만 보고 정한다. 프로젝트가 ~/build나 ~/out 아래에 있어도 본다
 */
const collectFiles = ({ target, root = target, seen, out }) => {
  if (!existsSync(target)) failUsage(`경로를 찾을 수 없다: ${target}`)
  const stats = statSync(target)
  if (stats.isDirectory()) {
    const entries = readdirSync(target, { withFileTypes: true }).sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
    )
    for (const entry of entries) {
      const child = join(target, entry.name)
      if (entry.isDirectory()) {
        if (!isSkippedDir(relative(root, child))) collectFiles({ target: child, root, seen, out })
      } else if (entry.isFile() && isPreserveTarget(relative(root, child)) && !seen.has(child)) {
        seen.add(child)
        out.push({ file: child, text: readFileSync(child, 'utf8') })
      }
    }
    return
  }
  if (isPreserveTarget(relative(dirname(target), target)) && !seen.has(target)) {
    seen.add(target)
    out.push({ file: target, text: readFileSync(target, 'utf8') })
  }
}

const loadSources = (targets) => {
  const seen = new Set()
  const out = []
  for (const target of targets) collectFiles({ target, seen, out })
  // 빈 스냅샷은 무엇을 지워도 통과한다. 만들지 않고 알린다
  if (out.length === 0) failUsage(`마크업 파일이 없다: ${targets.join(' ')} (html·jsx·tsx·vue·svelte. 의존성·빌드 폴더와 테스트는 건너뛴다)`)
  return out
}

const readSnapshot = (path) => {
  if (!existsSync(path)) failUsage(`스냅샷 파일을 찾을 수 없다: ${path}`)
  let parsed
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    failUsage(`스냅샷 JSON을 읽지 못했다(${path}): ${detail}`)
  }
  if (!isPreserveSnapshot(parsed)) {
    failUsage(`올바른 suta 보존 스냅샷(v1) 형식이 아니다: ${path}`)
  }
  return parsed
}

const options = parseArgs(process.argv.slice(2))
const sources = loadSources(options.targets)

if (options.mode === 'snapshot') {
  const snapshot = createSnapshot(sources)
  const payload = `${JSON.stringify(snapshot, null, 2)}\n`
  if (options.outPath) {
    const parent = dirname(options.outPath)
    if (parent && parent !== '.') mkdirSync(parent, { recursive: true })
    writeFileSync(options.outPath, payload, 'utf8')
    const c = snapshot.contracts
    console.log(
      `스냅샷 저장: ${options.outPath} (파일 ${snapshot.files.length}개 — 링크 ${c.links.length}, 필드 ${c.fields.length}, 액션 ${c.actions.length}, 참조 ID ${c.referencedIds.length}, 미참조 ID ${c.unreferencedIds.length}, 제목 ${c.headings.length}, 버튼 ${c.buttons.length})`,
    )
  } else {
    process.stdout.write(payload)
  }
  process.exit(0)
}

const before = readSnapshot(options.snapshotPath)
const after = createSnapshot(sources)
const result = compareSnapshots({ before, after, ignore: options.ignores })
const passed = options.strict
  ? result.errors.length === 0 && result.warnings.length === 0
  : result.errors.length === 0

if (options.json) {
  console.log(
    JSON.stringify(
      {
        ok: passed,
        strict: options.strict,
        files: after.files.length,
        errors: result.errors,
        warnings: result.warnings,
      },
      null,
      2,
    ),
  )
} else {
  console.log(formatComparison(result))
  console.log(
    `\n검사한 파일 ${after.files.length}개 — error ${result.errors.length}, warn ${result.warnings.length}${options.strict ? ' (strict)' : ''}`,
  )
}
process.exit(passed ? 0 : 1)
