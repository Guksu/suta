#!/usr/bin/env node
/**
 * suta 통합 검사 CLI — 모션과 레이아웃 규칙을 한 번에 돌려 file:line으로 출력한다. 화면을 고친 뒤 이 명령 하나로 확인한다.
 *
 *   node audit.mjs src/                  # 폴더 재귀 (css·scss·less·ts·tsx·js·jsx·mjs·vue·svelte·html)
 *   node audit.mjs src/App.tsx src/app.css
 *   node audit.mjs src/ --json           # 기계가 읽을 JSON
 *   node audit.mjs src/ --warn-only      # warn만 — 기존 코드에 단계적으로 적용할 때(종료 코드 0)
 *   node audit.mjs src/ --errors-only    # error만 출력 — CI 로그를 짧게(요약 줄에는 warn 수도 나온다)
 *   node audit.mjs --url <URL|HTML파일>  # 브라우저 렌더 검사(audit-render.mjs로 위임, --widths·--locale·--wait·--click·--json 전달)
 *
 * 종료 코드: error가 하나라도 있으면 1, 사용법 오류·검사할 파일 없음(또는 렌더 브라우저 미설치) 2, 아니면 0.
 * 요구: Node 22.18 이상(코어 .ts를 그대로 import한다). 그 이하는 `node --experimental-strip-types audit.mjs …`.
 * 의존성·빌드 폴더(node_modules·dist·build 등)와 테스트·타입 선언·압축 파일은 건너뛴다.
 */
import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { findProjectTokens } from '../patterns/layout-audit/assets/projectTokens.mjs'
import { auditAll, formatFindings, isAuditTarget, summarize } from './auditAll.ts'

const args = process.argv.slice(2)

// --url 옵션이 있으면 브라우저 렌더 검사 CLI(audit-render.mjs)에 나머지 인자를 그대로 위임한다
const extractUrlDelegate = (argv) => {
  let url = null
  const passthrough = []
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--url') {
      const next = argv[i + 1]
      if (!next || next.startsWith('--')) {
        console.error('--url 뒤에 검사할 URL 또는 HTML 파일 경로가 필요하다.')
        console.error('사용: node audit.mjs --url <URL|HTML파일> [--widths 320,390,1280] [--locale ko-KR] [--wait 250] [--click <선택자>] [--json]')
        process.exit(2)
      }
      url = next
      i += 1
    } else if (arg.startsWith('--url=')) {
      const inline = arg.slice('--url='.length)
      if (!inline) {
        console.error('--url 값이 비어 있다.')
        console.error('사용: node audit.mjs --url <URL|HTML파일> [--widths 320,390,1280] [--locale ko-KR] [--wait 250] [--click <선택자>] [--json]')
        process.exit(2)
      }
      url = inline
    } else {
      passthrough.push(arg)
    }
  }
  return url !== null ? { url, passthrough } : null
}

const renderDelegate = extractUrlDelegate(args)
if (renderDelegate) {
  const renderScript = fileURLToPath(new URL('./audit-render.mjs', import.meta.url))
  const child = spawnSync(process.execPath, [renderScript, renderDelegate.url, ...renderDelegate.passthrough], {
    stdio: 'inherit',
  })
  process.exit(child.status ?? 2)
}

const json = args.includes('--json')
const warnOnly = args.includes('--warn-only')
const errorsOnly = args.includes('--errors-only')
const targets = args.filter((a) => !a.startsWith('--'))
if (targets.length === 0) {
  console.error('사용: node audit.mjs <폴더|파일> … [--json] [--warn-only] [--errors-only]')
  console.error('      node audit.mjs --url <URL|HTML파일> [--widths 320,390,1280] [--locale ko-KR] [--wait 250] [--click <선택자>] [--json]')
  process.exit(2)
}

// 건너뛸 폴더인지는 준 경로부터 아래만 보고 정한다 — 프로젝트가 ~/build나 ~/out 아래에 있어도 검사한다
const collect = (path, root = statSync(path).isDirectory() ? path : dirname(path), out = []) => {
  if (statSync(path).isDirectory()) {
    for (const name of readdirSync(path)) {
      const child = join(path, name)
      if (statSync(child).isDirectory() || isAuditTarget(relative(root, child))) collect(child, root, out)
    }
  } else if (isAuditTarget(relative(root, path))) {
    out.push({ file: path, text: readFileSync(path, 'utf8') })
  }
  return out
}

const sources = targets.flatMap((target) => collect(target))
// "error 0"만 보이면 통과로 읽는다 — 아무것도 보지 않았다고 알린다
if (sources.length === 0) {
  console.error(`검사할 파일이 없다: ${targets.join(' ')}`)
  console.error('CSS·마크업·스크립트 파일이 있는 폴더나 파일을 준다. 의존성·빌드 폴더와 테스트·타입 선언·압축 파일은 건너뛴다.')
  process.exit(2)
}
const all = auditAll(sources, { project: findProjectTokens(sources) })
const summary = summarize(all)
const shown = warnOnly ? all.filter((f) => f.severity === 'warn') : errorsOnly ? all.filter((f) => f.severity === 'error') : all

if (json) {
  console.log(JSON.stringify({ files: sources.length, ...summary, findings: shown }, null, 2))
} else {
  if (shown.length > 0) console.log(formatFindings(shown))
  console.log(`\n검사한 파일 ${sources.length}개 — error ${summary.errors}, warn ${summary.warnings}`)
}
process.exit(summary.errors > 0 && !warnOnly ? 1 : 0)
