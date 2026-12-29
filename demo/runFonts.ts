import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'

/* 첫 화면에서 여는 결과 여섯(demo/public/runs)이 함께 쓰는 글꼴.
 * 결과마다 같은 글꼴이 들어 있어 그대로 올리면 21MB다. 파일이 npm 패키지의 것과 같은 바이트라서 저장소에 또 두지 않고,
 * 결과의 글꼴 주소만 runs/fonts/로 바꾼 뒤 빌드할 때 패키지에서 꺼내 놓는다. 화면의 글과 배치는 처음 나온 그대로다 */
const PACKAGES: Record<string, { name: string; files: string }> = {
  pretendard: { name: 'pretendard', files: 'dist/web/variable/woff2-dynamic-subset' },
  'ibm-plex-sans-kr': { name: '@fontsource/ibm-plex-sans-kr', files: 'files' },
  suit: { name: '@sun-typeface/suit', files: 'fonts/variable/woff2' },
}

const require = createRequire(import.meta.url)
const FONT = /fonts\/([a-z-]+)\/([A-Za-z0-9.-]+\.woff2)$/

/** runs/fonts/<글꼴>/<파일> → 패키지 안의 자리. 모르는 이름이면 undefined */
export const runFontFile = (path: string) => {
  const [, family, file] = path.match(FONT) ?? []
  const from = PACKAGES[family]
  return from && join(dirname(require.resolve(`${from.name}/package.json`)), from.files, file)
}

/** 결과들이 부르는 공용 글꼴의 목록 — runs/ 아래 CSS·HTML의 url()에서 읽는다 */
export const readRunFonts = (runs: string) => {
  const wanted = new Set<string>()
  for (const entry of readdirSync(runs, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.(css|html)$/.test(entry.name)) continue
    for (const [, path] of readFileSync(join(entry.parentPath, entry.name), 'utf8').matchAll(/url\(['"]?(?:\.\.\/)+(fonts\/[^/'")]+\/[^'")]+)['"]?\)/g)) wanted.add(path)
  }
  return [...wanted].sort()
}

/** 개발 서버에서는 요청이 올 때 내보내고, 빌드에서는 dist/runs/fonts에 쓴다 */
export const runFonts = (runs: string): Plugin => ({
  name: 'suta-run-fonts',
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      const path = (request.url ?? '').split('?')[0]
      const file = path.includes('/runs/fonts/') ? runFontFile(path) : undefined
      if (!file || !existsSync(file)) return next()
      response.setHeader('content-type', 'font/woff2')
      response.end(readFileSync(file))
    })
  },
  generateBundle() {
    for (const path of readRunFonts(runs)) {
      const file = runFontFile(path)
      // 글꼴이 빠진 채 배포되는 것보다 빌드가 멈추는 편이 낫다
      if (!file) throw new Error(`결과 화면이 부르는 글꼴을 모릅니다: ${path}`)
      this.emitFile({ type: 'asset', fileName: `runs/${path}`, source: readFileSync(file) })
    }
  },
})
