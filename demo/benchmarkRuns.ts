import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import type { Plugin } from 'vite'
import { CASES, CONDITIONS, runFileName } from './src/compare/cases'

type Bundle = { runs: { condition: string; id: string; files: Record<string, string> }[] }

/**
 * 창 안에서 #메뉴를 누르면 브라우저 기록이 한 칸씩 쌓여, 사이트의 뒤로 가기가 그 횟수만큼 먹지 않는다.
 * 같은 이동을 기록 없이 한다. 시트를 열 때 기록을 한 칸 쌓는 화면도 있다(pushState, 닫을 때 back으로 걷는다) — 연 채로 다른 요청을 고르면 걷을 화면이 사라져 칸이 남으므로 둘 다 막는다. 새 탭으로 연 화면은 원본 그대로 둔다(뒤로 가기가 화면 안의 앞 자리로 돌아간다). 화면이 스스로 막은 클릭과 새 탭으로 여는 클릭은 건드리지 않는다
 */
export const HISTORY_SCRIPT =
  '<script>if(top!==self){history.pushState=history.back=()=>{};addEventListener("click",(e)=>{const a=e.target.closest?.(\'a[href^="#"]\');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();location.replace(a.getAttribute("href"))})}</script>'

/** 모델이 만든 HTML에 더하는 것은 이것 하나다 — 문서의 마지막 </body> 앞에 붙인다 */
export const keepHistory = (html: string) => {
  const at = html.toLowerCase().lastIndexOf('</body>')
  return at < 0 ? html + HISTORY_SCRIPT : html.slice(0, at) + HISTORY_SCRIPT + html.slice(at)
}

/** 보존 묶음에서 비교 화면을 꺼낸다 — 파일 이름 → 모델이 만든 HTML(위의 스크립트 하나만 더함). repo는 저장소 뿌리 */
export const readBenchmarkRuns = (repo: string): Map<string, string> => {
  const bundles = new Map<string, Bundle>()
  const pages = new Map<string, string>()
  for (const { id, archives } of CASES) {
    for (const condition of CONDITIONS) {
      const archive = archives[condition]
      if (!bundles.has(archive)) {
        const file = join(repo, 'evals/benchmark/artifacts', `${archive}.json.gz`)
        bundles.set(archive, JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')) as Bundle)
      }
      const run = bundles.get(archive)?.runs.find((r) => r.condition === condition && r.id === `${id}-1`)
      const html = run?.files['index.html']
      // 빈 화면이 배포되는 것보다 빌드가 멈추는 편이 낫다
      if (!html) throw new Error(`비교 화면이 묶음에 없습니다: ${archive} ${condition}/${id}-1`)
      pages.set(runFileName({ id, condition }), keepHistory(html))
    }
  }
  return pages
}

/** 개발 서버에서는 요청이 올 때 내보내고, 빌드에서는 dist 뿌리에 파일로 쓴다 */
export const benchmarkRuns = (repo: string): Plugin => ({
  name: 'suta-benchmark-runs',
  configureServer(server) {
    const pages = readBenchmarkRuns(repo)
    server.middlewares.use((request, response, next) => {
      const name = (request.url ?? '').split('?')[0].split('/').pop() ?? ''
      const html = pages.get(name)
      if (html === undefined) return next()
      response.setHeader('content-type', 'text/html; charset=utf-8')
      response.end(html)
    })
  },
  generateBundle() {
    for (const [fileName, source] of readBenchmarkRuns(repo)) this.emitFile({ type: 'asset', fileName, source })
  },
})
