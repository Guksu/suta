import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { HISTORY_SCRIPT, keepHistory, readBenchmarkRuns } from '../../benchmarkRuns'
import { CASES, CONDITIONS, runFileName } from '../compare/cases'
import { COMPARE_COPY } from '../compare/compareCopy'
import { CompareRuns } from '../compare/CompareRuns'
import { FACTS } from '../compare/facts'
import { canShowDesktop, paneLayout } from '../compare/paneLayout'

// 첫 화면의 "같은 요청, 두 결과" — 미리 만들어 둔 결과를 직접 눌러 비교한다. 이 사이트는 모델을 부르지 않는다

const HANGUL = /[가-힣]/
const repo = join(__dirname, '../../..')
type RunRow = { prompt: string; condition: string; rep: number; axe: { all: number }; tinyText: number; boxes: number; seconds: number; costUsd: number }
type Kept = { kept: number; of: number }
type Results = { runs: RunRow[]; interactions?: { summary: Record<string, Kept>; byRun: Record<string, Kept>; failed: { run: string; check: string; target: string }[] } }
const readResults = (name: string) => JSON.parse(readFileSync(join(repo, `evals/benchmark/${name}.json`), 'utf8')) as Results
/** 묶음 → 그 묶음을 잰 집계 파일 */
const RESULTS: Record<string, Results> = {
  'product-hero': readResults('product-hero-results'),
  'interaction-v0350': readResults('interaction-results'),
  'real-app-v0360': readResults('real-app-results'),
  'interaction-v0360': readResults('interaction-v0360-results'),
}

afterEach(cleanup)

describe('비교 화면 파일', () => {
  const pages = readBenchmarkRuns(repo)

  it('목록의 요청마다 두 조건의 화면이 하나씩 나온다', () => {
    expect([...pages.keys()].sort()).toEqual(CASES.flatMap(({ id }) => CONDITIONS.map((condition) => runFileName({ id, condition }))).sort())
    for (const html of pages.values()) expect(html).toMatch(/^\s*<!doctype html>/i)
  })

  it('파일마다 제 조건·제 요청의 HTML이 들어 있다 — 두 조건이 뒤바뀌면 비교가 거짓이 된다', () => {
    const bundle = (name: string) => JSON.parse(gunzipSync(readFileSync(join(repo, `evals/benchmark/artifacts/${name}.json.gz`))).toString('utf8')) as { runs: { condition: string; id: string; files: Record<string, string> }[] }
    for (const { id, archives } of CASES) {
      for (const condition of CONDITIONS) {
        const run = bundle(archives[condition]).runs.find((entry) => entry.condition === condition && entry.id === `${id}-1`)!
        expect(pages.get(runFileName({ id, condition }))!.replace(HISTORY_SCRIPT, '') === run.files['index.html'], `${condition}/${id}`).toBe(true)
      }
    }
  })

  it('가둔 창 안에서 멈추지 않는다 — 저장소를 쓰지 않고(출처가 없어 예외가 난다) 밖의 주소를 부르지 않는다', () => {
    for (const [name, html] of pages) {
      expect(html, name).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/)
      const outside = [...html.matchAll(/(?:src|href|url|fetch|import)\s*[=(]\s*["']?(https?:)?\/\/[^"')\s]+/g)].map((m) => m[0]).filter((url) => !url.includes('www.w3.org'))
      expect(outside, name).toEqual([])
    }
  })
})

describe('창 안의 화면이 쌓는 기록', () => {
  it('모델이 만든 HTML은 그대로 두고 주소 기록을 쌓지 않게 하는 스크립트 하나만 붙인다', () => {
    const page = '<!doctype html><html><body><a href="#a">가</a><script>const t = "</body>"</script></body></html>'
    const framed = keepHistory(page)
    expect(framed.replace(HISTORY_SCRIPT, '')).toBe(page)
    // 글자 안의 </body>가 아니라 문서의 마지막 </body> 앞이다
    expect(framed.endsWith(`${HISTORY_SCRIPT}</body></html>`)).toBe(true)
  })

  it('가둔 창 안에서만 기록을 막는다 — 새 탭으로 연 화면의 뒤로 가기는 원본 그대로다', () => {
    const run = ({ framed }: { framed: boolean }) => {
      const listeners: ((e: unknown) => void)[] = []
      const replaced: string[] = []
      const moved: string[] = []
      const history = { pushState: () => moved.push('push'), back: () => moved.push('back') }
      const self = {}
      const code = HISTORY_SCRIPT.replace(/<\/?script>/g, '')
      new Function('self', 'top', 'location', 'history', 'addEventListener', code)(self, framed ? {} : self, { replace: (hash: string) => replaced.push(hash) }, history, (_: string, fn: (e: unknown) => void) => listeners.push(fn))
      // 시트를 열 때 기록을 쌓고 닫을 때 걷는 화면 — 연 채로 창이 사라지면 걷을 사람이 없다
      history.pushState()
      history.back()
      let prevented = false
      const link = { getAttribute: () => '#stats' }
      for (const listen of listeners) listen({ target: { closest: () => link }, button: 0, defaultPrevented: false, preventDefault: () => { prevented = true } })
      return { prevented, replaced, moved }
    }
    expect(run({ framed: true })).toEqual({ prevented: true, replaced: ['#stats'], moved: [] })
    expect(run({ framed: false })).toEqual({ prevented: false, replaced: [], moved: ['push', 'back'] })
  })

  it('내보내는 화면마다 붙어 있다', () => {
    for (const [name, html] of readBenchmarkRuns(repo)) expect(html.split(HISTORY_SCRIPT), name).toHaveLength(2)
  })
})

describe('잰 값', () => {
  it('조작 점검의 합계와 어긴 항목 수가 집계 파일과 같다', () => {
    // 조작을 조건마다 다른 묶음에서 쟀으므로, 화면에 싣는 실행만 골라 더한다
    const measured = CONDITIONS.map((condition) => {
      const kept = CASES.map(({ id, archives }) => (FACTS[id][condition].checks ? RESULTS[archives[condition]].interactions!.byRun[`${condition}/${id}-1`] : undefined)).filter((run) => run !== undefined)
      return { condition, kept: kept.reduce((sum, run) => sum + run.kept, 0), of: kept.reduce((sum, run) => sum + run.of, 0) }
    })
    expect(measured.map(({ of }) => of)).toEqual([67, 67])
    // 숫자만 찾으면 두 조건이 뒤바뀌어도 모른다 — 조건 이름과 붙여서 본다
    const [baseline, suta] = measured.map(({ kept, of }) => `${kept}/${of}`)
    expect(COMPARE_COPY.ko.checksNote).toContain(`suta 없이 ${baseline}, suta ${suta}`)
    expect(COMPARE_COPY.en.checksNote).toContain(`${baseline} passed without suta and ${suta} with suta`)
    // 고치기 전 개발판의 합계
    const { kept, of } = RESULTS['real-app-v0360'].interactions!.summary.suta
    for (const lang of ['ko', 'en'] as const) expect(COMPARE_COPY[lang].remade['interaction-v0360'], lang).toContain(`${kept}/${of}`)
  })

  it('놓친 것마다 무엇을 놓쳤는지 집계와 같은 내용으로 적는다 — 어느 쪽이 어겼든 똑같이', () => {
    const WORDS = {
      ko: { reopen: /다시 누르면 열리지 않습니다/, 'long-text': /60자 이름/ },
      en: { reopen: /within 0\.2 seconds of closing/, 'long-text': /60-character name/ },
    } as const
    for (const lang of ['ko', 'en'] as const) {
      for (const { id, archives } of CASES) {
        for (const condition of CONDITIONS) {
          const failed = FACTS[id][condition].checks ? RESULTS[archives[condition]].interactions!.failed.filter(({ run }) => run === `${condition}/${id}-1`) : []
          const lines = COMPARE_COPY[lang].cases[id].missed?.[condition] ?? []
          expect(lines, `${lang} ${condition}/${id}`).toHaveLength(failed.length)
          for (const check of ['reopen', 'long-text'] as const)
            expect(lines.filter((line) => WORDS[lang][check].test(line)), `${lang} ${condition}/${id} ${check}`).toHaveLength(failed.filter((entry) => entry.check === check).length)
        }
      }
    }
  })

  it('두 조건의 이름표와 suta의 판을 한국어·영어 모두 맞게 적는다', () => {
    expect(COMPARE_COPY.ko.missedLabel).toEqual({ baseline: expect.stringContaining('suta 없는'), suta: expect.not.stringContaining('없는') })
    expect(COMPARE_COPY.en.missedLabel).toEqual({ baseline: expect.stringContaining('without suta'), suta: expect.not.stringContaining('without') })
    for (const lang of ['ko', 'en'] as const) for (const { archives } of CASES) expect(COMPARE_COPY[lang].versions[archives.suta], `${lang} ${archives.suta}`).toMatch(/0\.36\.0/)
  })

  it('화면에 적은 값이 집계 파일과 같다', () => {
    for (const { id, archives } of CASES) {
      for (const condition of CONDITIONS) {
        const { runs, interactions } = RESULTS[archives[condition]]
        const run = runs.find((row) => row.prompt === id && row.condition === condition && row.rep === 1)!
        const facts = FACTS[id][condition]
        expect({ axe: facts.axe, tinyText: facts.tinyText, boxes: facts.boxes, seconds: facts.seconds, costUsd: facts.costUsd }, `${condition}/${id}`).toEqual({
          axe: run.axe.all,
          tinyText: run.tinyText,
          boxes: run.boxes,
          seconds: run.seconds,
          costUsd: run.costUsd,
        })
        const kept = interactions?.byRun[`${condition}/${id}-1`]
        expect(facts.checks, `${condition}/${id} 조작 점검`).toEqual(kept && [kept.kept, kept.of])
      }
    }
  })
})

describe('칸 배치', () => {
  it('자리가 넓으면 휴대폰 화면 둘을 나란히, 좁으면 하나씩 보인다', () => {
    expect(paneLayout({ width: 784, desktop: false, view: 'phone' })).toEqual({ view: 'phone', sideBySide: true, scale: 1 })
    expect(paneLayout({ width: 664, desktop: false, view: 'phone' }).sideBySide).toBe(true)
    expect(paneLayout({ width: 663, desktop: false, view: 'phone' }).sideBySide).toBe(false)
  })

  it('데스크톱 화면은 하나씩, 자리에 맞게 줄여 보인다', () => {
    expect(paneLayout({ width: 640 * 1.25, desktop: true, view: 'desktop' })).toEqual({ view: 'desktop', sideBySide: false, scale: 0.625 })
    expect(paneLayout({ width: 1600, desktop: true, view: 'desktop' }).scale).toBe(1)
  })

  it('데스크톱을 말하지 않은 요청이나 좁은 자리에서는 데스크톱을 골라 두었어도 휴대폰 화면이다', () => {
    expect(paneLayout({ width: 784, desktop: false, view: 'desktop' }).view).toBe('phone')
    expect(paneLayout({ width: 343, desktop: true, view: 'desktop' })).toEqual({ view: 'phone', sideBySide: false, scale: 1 })
    expect(canShowDesktop({ width: 343, desktop: true })).toBe(false)
    expect(canShowDesktop({ width: 784, desktop: true })).toBe(true)
  })
})

describe('비교 섹션', () => {
  const frames = () => Array.from(document.querySelectorAll('iframe'))

  it('첫 요청의 두 화면이 나란히 열리고, 이름으로 어느 쪽인지 알 수 있다', () => {
    render(<CompareRuns lang="ko" />)
    expect(frames().map((frame) => frame.getAttribute('src'))).toEqual(CONDITIONS.map((condition) => expect.stringContaining(runFileName({ id: CASES[0].id, condition }))))
    expect(frames().map((frame) => frame.title)).toEqual(['장바구니, suta 없이', '장바구니, suta'])
  })

  it('만든 화면을 가둔다 — 이 사이트의 출처를 주지 않는다', () => {
    render(<CompareRuns lang="ko" />)
    for (const frame of frames()) {
      expect(frame.getAttribute('sandbox')).toContain('allow-scripts')
      expect(frame.getAttribute('sandbox')).not.toContain('allow-same-origin')
      expect(frame.getAttribute('sandbox')).not.toContain('allow-top-navigation')
    }
  })

  it('다른 요청을 고르면 요청문·화면·잰 값이 함께 바뀐다', () => {
    render(<CompareRuns lang="ko" />)
    fireEvent.click(screen.getByRole('button', { name: '가계부 요약' }))
    expect(screen.getByRole('button', { name: '가계부 요약' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText(/'이번 달 요약' 화면을/)).toBeTruthy()
    expect(frames()[1].getAttribute('src')).toContain('run-budget-month-suta.html')
    const row = screen.getByRole('row', { name: /12px 미만 글자/ })
    expect(within(row).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['5', '0'])
  })

  it('suta 화면이 놓친 것도 suta 없는 화면과 똑같이 보인다', () => {
    render(<CompareRuns lang="ko" />)
    const lists = () => [...document.querySelectorAll('.compare-about ul')].map((list) => ({ label: list.previousElementSibling!.textContent, count: list.children.length }))
    expect(lists()).toEqual([{ label: 'suta 없는 화면이 놓친 것:', count: 2 }, { label: 'suta 화면이 놓친 것:', count: 1 }])
    fireEvent.click(screen.getByRole('button', { name: '팀원 관리' }))
    expect(lists()).toEqual([])
  })

  it('조작을 잰 요청에만 조작 점검 줄이 있다', () => {
    render(<CompareRuns lang="ko" />)
    expect(within(screen.getByRole('row', { name: /조작 점검 통과/ })).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['17/19', '18/19'])
    fireEvent.click(screen.getByRole('button', { name: '가계부 요약' }))
    expect(screen.queryByRole('row', { name: /조작 점검 통과/ })).toBeNull()
  })

  it('데스크톱을 말한 요청에서만 화면 폭을 고를 수 있고, 데스크톱에서는 하나씩 바꿔 본다', () => {
    render(<CompareRuns lang="ko" />)
    expect(screen.queryByRole('radiogroup', { name: '화면 폭' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '판매자 대시보드' }))
    expect(screen.queryByRole('radiogroup', { name: '볼 화면' })).toBeNull()
    fireEvent.click(screen.getByRole('radio', { name: '데스크톱' }))
    const [before, after] = frames()
    expect(before.closest('figure')!.hidden).toBe(false)
    expect(after.closest('figure')!.hidden).toBe(true)
    fireEvent.click(screen.getByRole('radio', { name: 'suta' }))
    // 바꿔 봐도 같은 창이다 — 누르던 상태가 남는다
    expect(frames()).toEqual([before, after])
    expect(before.closest('figure')!.hidden).toBe(true)
    expect(after.closest('figure')!.hidden).toBe(false)
  })

  it('해 볼 것은 창보다 먼저 나온다 — 만지기 전에 읽게', () => {
    render(<CompareRuns lang="ko" />)
    const tries = screen.getByRole('heading', { name: '두 화면에서 해 볼 것' })
    expect(tries.compareDocumentPosition(frames()[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('데스크톱 화면을 줄여 보일 때 얼마나 줄였는지 적는다', () => {
    render(<CompareRuns lang="ko" />)
    fireEvent.click(screen.getByRole('button', { name: '팀원 관리' }))
    expect(screen.queryByText(/줄여 보여/)).toBeNull()
    fireEvent.click(screen.getByRole('radio', { name: '데스크톱' }))
    // 테스트 환경의 자리 폭은 784px이다
    expect(screen.getByText(/1280px 화면을 61%로 줄여 보여/)).toBeTruthy()
  })

  it('키보드로 두 창을 건너뛰어 잰 값으로 갈 수 있다', () => {
    render(<CompareRuns lang="ko" />)
    const skip = screen.getByRole('button', { name: '화면 건너뛰기' })
    expect(skip.compareDocumentPosition(frames()[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    fireEvent.click(skip)
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: '잰 값' }))
  })

  it('만든 suta의 판과 만든 때를 적는다', () => {
    render(<CompareRuns lang="ko" />)
    const section = screen.getByRole('region', { name: '같은 요청, 두 결과' })
    expect(section.textContent).toMatch(/2026년 12월/)
    expect(section.textContent).toMatch(/suta 0\.36\.0입니다/)
    // 결함이 나온 개발판을 고쳐 다시 만든 요청에는 그 사실을 적는다
    expect(section.textContent).toMatch(/61\/67/)
    fireEvent.click(screen.getByRole('button', { name: '주문 앱 홈' }))
    expect(section.textContent).toMatch(/suta 0\.36\.0 개발판입니다/)
    expect(section.textContent).not.toMatch(/61\/67/)
  })

  it('"처음 상태로"는 두 화면을 새로 연다', () => {
    render(<CompareRuns lang="ko" />)
    const old = frames()
    fireEvent.click(screen.getByRole('button', { name: '처음 상태로' }))
    expect(frames()).toHaveLength(2)
    expect(frames()[0]).not.toBe(old[0])
    expect(frames()[1]).not.toBe(old[1])
  })

  it('미리 만들어 둔 결과라는 것과 한 번씩 만든 것이라는 한계를 밝힌다', () => {
    render(<CompareRuns lang="ko" />)
    const section = screen.getByRole('region', { name: '같은 요청, 두 결과' })
    expect(section.textContent).toMatch(/미리 만들어 둔 결과/)
    expect(section.textContent).toMatch(/조건마다 한 번씩/)
  })

  it('영어 화면에는 한국어가 새지 않는다(누를 단추의 한국어 이름은 lang="ko"로 표시)', () => {
    render(<CompareRuns lang="en" />)
    for (const { id } of CASES) {
      fireEvent.click(document.querySelectorAll<HTMLButtonElement>('.compare-cases button')[CASES.findIndex((entry) => entry.id === id)])
      const section = document.querySelector('.compare')!.cloneNode(true) as HTMLElement
      section.querySelectorAll('[lang="ko"]').forEach((node) => node.remove())
      expect(section.textContent, id).not.toMatch(HANGUL)
      for (const frame of frames()) expect(frame.title).not.toMatch(HANGUL)
    }
  })
})
