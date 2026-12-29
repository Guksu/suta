import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { HISTORY_SCRIPT, keepHistory, readBenchmarkRuns } from '../../benchmarkRuns'
import { CASES, CONDITIONS, runFileName } from '../compare/cases'
import { COMPARE_COPY } from '../compare/compareCopy'
import { CompareRuns } from '../compare/CompareRuns'
import { FACTS } from '../compare/facts'
import { desktopFit } from '../compare/paneLayout'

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

describe('데스크톱 화면의 크기', () => {
  it('자리가 1280보다 좁으면 1280으로 그려 줄이고, 넓으면 자리 폭 그대로 그린다', () => {
    expect(desktopFit(640)).toEqual({ width: 1280, height: expect.closeTo(753, 0), scale: 0.5 })
    expect(desktopFit(1360)).toEqual({ width: 1360, height: 800, scale: 1 })
  })
})

/** 폰(720px 이하)이 아닌 폭인지 — 데스크톱을 말한 요청은 그때만 데스크톱 화면을 보인다 */
const setWide = (wide: boolean) => {
  window.matchMedia = ((query: string) => ({ matches: wide && query.includes('min-width'), media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia
}

describe('비교 섹션', () => {
  const frames = () => Array.from(document.querySelectorAll('iframe'))
  const live = () => fireEvent.click(screen.getByRole('button', { name: '두 화면 직접 눌러 보기' }))
  const pick = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  /** 화면 위 이름표 — suta 쪽에는 만든 판을 붙인다. 첫 구역의 화면(새 개발판)과 같은 판으로 읽히지 않게 */
  const label = (condition: (typeof CONDITIONS)[number]) => (condition === 'suta' ? COMPARE_COPY.ko.names[CASES[0].archives.suta] : COMPARE_COPY.ko.baseline)

  beforeEach(() => setWide(true))

  it('처음에는 두 화면의 캡처를 보이고, 누르면 두 화면이 함께 살아난다', () => {
    render(<CompareRuns lang="ko" />)
    expect(frames()).toEqual([])
    expect(screen.getAllByRole('img').map((shot) => shot.getAttribute('src'))).toEqual(CONDITIONS.map((condition) => expect.stringMatching(new RegExp(`home/run-${CASES[0].id}-${condition}\\.webp$`))))
    live()
    expect(frames().map((frame) => frame.getAttribute('src'))).toEqual(CONDITIONS.map((condition) => expect.stringContaining(runFileName({ id: CASES[0].id, condition }))))
    expect(frames().map((frame) => frame.title)).toEqual(['주문 앱 홈, suta 없이', '주문 앱 홈, suta 0.36.0 개발판'])
  })

  it('캡처를 눌러도 살아나고, 초점은 누른 화면 바로 앞의 건너뛰기로 간다', () => {
    render(<CompareRuns lang="ko" />)
    fireEvent.click(screen.getByRole('button', { name: /^주문 앱 홈 화면, suta 0\.36\.0 개발판\. 누르면/ }))
    expect(frames()).toHaveLength(2)
    expect(document.activeElement).toHaveTextContent('화면 건너뛰기')
    expect(document.activeElement!.nextElementSibling).toBe(frames()[1])
  })

  it('두 화면의 이름표에 suta의 판이 적혀 있다', () => {
    for (const lang of ['ko', 'en'] as const) for (const { archives } of CASES) expect(COMPARE_COPY[lang].names[archives.suta], `${lang} ${archives.suta}`).toMatch(/^suta 0\.36\.0/)
    render(<CompareRuns lang="ko" />)
    expect([...document.querySelectorAll('.pane-name')].map((name) => name.textContent)).toEqual(CONDITIONS.map(label))
  })

  it('요청마다 캡처 파일이 있다', () => {
    for (const { id, desktop } of CASES)
      for (const condition of CONDITIONS)
        for (const kind of desktop ? ['run', 'wide'] : ['run']) expect(existsSync(join(repo, `demo/public/home/${kind}-${id}-${condition}.webp`)), `${kind} ${id} ${condition}`).toBe(true)
  })

  it('만든 화면을 가둔다 — 이 사이트의 출처를 주지 않는다', () => {
    render(<CompareRuns lang="ko" />)
    live()
    for (const frame of frames()) {
      expect(frame.getAttribute('sandbox')).toContain('allow-scripts')
      expect(frame.getAttribute('sandbox')).not.toContain('allow-same-origin')
      expect(frame.getAttribute('sandbox')).not.toContain('allow-top-navigation')
    }
  })

  it('두 화면을 새 탭으로도 열 수 있다', () => {
    render(<CompareRuns lang="ko" />)
    for (const condition of CONDITIONS) {
      const link = screen.getByRole('link', { name: COMPARE_COPY.ko.openLabel(label(condition)) })
      expect(link).toHaveAttribute('href', expect.stringContaining(runFileName({ id: CASES[0].id, condition })))
      expect(link).toHaveAttribute('target', '_blank')
    }
  })

  it('다른 요청을 고르면 요청문·화면·잰 값이 함께 바뀌고, 다시 캡처부터 보인다', () => {
    const picked: string[] = []
    render(<CompareRuns lang="ko" onPick={(id) => picked.push(id)} />)
    live()
    pick('가계부 요약')
    expect(picked).toEqual(['budget-month'])
    expect(screen.getByRole('button', { name: '가계부 요약' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/‘이번 달 요약’ 화면을/)).toBeTruthy()
    expect(frames()).toEqual([])
    live()
    expect(frames()[1].getAttribute('src')).toContain('run-budget-month-suta.html')
    const row = screen.getByRole('row', { name: /12px 미만 글자/ })
    expect(within(row).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['5', '0'])
  })

  it('두 쪽 모두 0인 값은 표에서 빼고 문장으로 적는다 — 0이 아니면 표에 남는다', () => {
    render(<CompareRuns lang="ko" />)
    for (const { id } of CASES) {
      pick(COMPARE_COPY.ko.cases[id].name)
      const said = document.querySelector('.facts-say')!.textContent!
      const { baseline, suta } = FACTS[id]
      for (const [key, name] of [['axe', '접근성 위반(axe)'], ['tinyText', '12px 미만 글자']] as const) {
        const zero = baseline[key] === 0 && suta[key] === 0
        expect(said.includes(name), `${id} ${name} 문장`).toBe(zero)
        expect(screen.queryByRole('row', { name: new RegExp(name.replace(/[()]/g, '\\$&')) }) === null, `${id} ${name} 표`).toBe(zero)
      }
    }
  })

  it('suta 화면이 놓친 것도 suta 없는 화면과 똑같이 보인다', () => {
    render(<CompareRuns lang="ko" />)
    const lists = () => [...document.querySelectorAll('.missed ul')].map((list) => ({ label: list.previousElementSibling!.textContent, count: list.children.length }))
    pick('장바구니')
    expect(lists()).toEqual([{ label: 'suta 없는 화면이 놓친 것', count: 2 }, { label: 'suta 화면이 놓친 것', count: 1 }])
    pick('팀원 관리')
    expect(lists()).toEqual([])
  })

  it('조작을 잰 요청에만 조작 점검 줄과 그 설명이 있다', () => {
    render(<CompareRuns lang="ko" />)
    expect(screen.queryByRole('row', { name: /조작 점검 통과/ })).toBeNull()
    expect(document.querySelector('.missed')).toBeNull()
    pick('장바구니')
    expect(within(screen.getByRole('row', { name: /조작 점검 통과/ })).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['17/19', '18/19'])
    expect(document.querySelector('.missed')).toHaveTextContent(COMPARE_COPY.ko.checksNote)
  })

  it('데스크톱을 말한 요청은 하나씩 크게 보이고, 바꿔 봐도 누르던 상태가 남는다', () => {
    render(<CompareRuns lang="ko" />)
    expect(screen.queryByRole('group', { name: '볼 화면' })).toBeNull()
    pick('판매자 대시보드')
    const sides = within(screen.getByRole('group', { name: '볼 화면' }))
    fireEvent.click(sides.getByRole('button', { name: 'suta 없이' }))
    live()
    const [before, after] = frames()
    expect(before.closest('[data-condition]')).not.toHaveAttribute('hidden')
    expect(after.closest('[data-condition]')).toHaveAttribute('hidden')
    fireEvent.click(sides.getByRole('button', { name: /^suta 0\.36\.0/ }))
    // 바꿔 봐도 같은 창이다 — 누르던 상태가 남는다
    expect(frames()).toEqual([before, after])
    expect(before.closest('[data-condition]')).toHaveAttribute('hidden')
    expect(after.closest('[data-condition]')).not.toHaveAttribute('hidden')
  })

  it('폰에서는 데스크톱을 말한 요청도 휴대폰 화면 둘이다', () => {
    setWide(false)
    render(<CompareRuns lang="ko" initial="dashboard" />)
    expect(screen.queryByRole('group', { name: '볼 화면' })).toBeNull()
    expect(screen.getAllByRole('img').every((shot) => shot.getAttribute('src')!.includes('/run-dashboard-'))).toBe(true)
  })

  it('해 볼 것은 화면보다 먼저 나온다 — 만지기 전에 읽게', () => {
    render(<CompareRuns lang="ko" />)
    live()
    const tip = screen.getByText(COMPARE_COPY.ko.cases[CASES[0].id].tryIt.text)
    expect(tip.compareDocumentPosition(frames()[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('데스크톱 화면을 줄여 보일 때 얼마나 줄였는지 적는다', () => {
    const observer = window.ResizeObserver
    window.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
    const width = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(784)
    render(<CompareRuns lang="ko" initial="team-members" />)
    expect(screen.queryByText(/줄여 보여/)).toBeNull()
    live()
    expect(screen.getByText(/1280px 화면을 61%로 줄여 보여/)).toBeTruthy()
    width.mockRestore()
    window.ResizeObserver = observer
  })

  it('화면마다 바로 앞에 건너뛰는 단추가 있어 키보드로 잰 값에 갈 수 있다', () => {
    render(<CompareRuns lang="ko" />)
    expect(screen.queryByRole('button', { name: '화면 건너뛰기' })).toBeNull()
    live()
    const skips = screen.getAllByRole('button', { name: '화면 건너뛰기' })
    expect(skips.map((skip) => skip.nextElementSibling)).toEqual(frames())
    for (const skip of skips) {
      fireEvent.click(skip)
      expect(document.activeElement).toBe(screen.getByRole('table', { name: '잰 값' }))
      skip.focus()
    }
  })

  it('살아난 뒤에는 이제 눌러 볼 수 있다고 알린다', () => {
    render(<CompareRuns lang="ko" />)
    const said = () => document.querySelector('.two-now')!
    expect(said()).toHaveAttribute('role', 'status')
    expect(said()).toHaveTextContent(/^$/)
    live()
    expect(said()).toHaveTextContent(COMPARE_COPY.ko.liveNow)
  })

  it('만든 suta의 판과 만든 때를 적는다', () => {
    render(<CompareRuns lang="ko" />)
    const section = screen.getByRole('region', { name: '같은 요청, 두 결과' })
    pick('장바구니')
    expect(section.textContent).toMatch(/2026년 12월/)
    expect(section.textContent).toMatch(/suta 0\.36\.0입니다/)
    // 결함이 나온 개발판을 고쳐 다시 만든 요청에는 그 사실을 적는다
    expect(section.textContent).toMatch(/61\/67/)
    pick('주문 앱 홈')
    expect(section.textContent).toMatch(/suta 0\.36\.0 개발판입니다/)
    expect(section.textContent).not.toMatch(/61\/67/)
  })

  it('"처음 상태로 되돌리기"는 두 화면을 닫고, 다시 누르면 새로 연다', () => {
    render(<CompareRuns lang="ko" />)
    live()
    const old = frames()
    pick('처음 상태로 되돌리기')
    expect(frames()).toEqual([])
    live()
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

  it.each([
    ['ko', 'docs/comparisons.md', '걷기 리워드 앱을 두 번씩 만든 비교(suta 0.11.0)'],
    ['en', 'docs/comparisons.en.md', 'A walking rewards app, built twice per side (suta 0.11.0)'],
  ] as const)('%s — 측정 문서와 걷기 리워드 비교로 이어지고, 그 절이 문서에 있다', (lang, file, name) => {
    render(<CompareRuns lang={lang} />)
    expect(screen.getByRole('link', { name: COMPARE_COPY[lang].sourceLink })).toHaveAttribute('href', expect.stringMatching(new RegExp(`${file}$`)))
    const [path, anchor] = screen.getByRole('link', { name }).getAttribute('href')!.split('#')
    expect(path.endsWith(file)).toBe(true)
    // GitHub이 제목으로 만드는 주소: 소문자로, 부호는 지우고, 빈칸은 붙임표로
    const anchors = [...readFileSync(join(repo, file), 'utf8').matchAll(/^#+ (.+)$/gm)].map(([, title]) => title.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-'))
    expect(anchors).toContain(anchor)
  })

  it('영어 화면에는 한국어가 새지 않는다(누를 단추의 한국어 이름은 lang="ko"로 표시)', () => {
    render(<CompareRuns lang="en" />)
    for (const { id } of CASES) {
      pick(COMPARE_COPY.en.cases[id].name)
      fireEvent.click(screen.getByRole('button', { name: 'Show the rest of the request' }))
      for (const shot of document.querySelectorAll('.two img')) expect(shot.getAttribute('alt')).not.toMatch(HANGUL)
      fireEvent.click(screen.getByRole('button', { name: 'Try both screens' }))
      const section = document.querySelector('.two')!.cloneNode(true) as HTMLElement
      section.querySelectorAll('[lang="ko"]').forEach((node) => node.remove())
      expect(section.textContent, id).not.toMatch(HANGUL)
      for (const frame of frames()) expect(frame.title).not.toMatch(HANGUL)
    }
  })
})
