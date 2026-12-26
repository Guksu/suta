import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

// 검사 CLI와 편집 후 훅을 실제로 띄운다 — 어느 폴더에 있는 프로젝트든 파일을 빠뜨리지 않는지 본다
const scripts = resolve(__dirname, '../../../skills/suta/scripts')
const BAD = '.menu { transition: all 0.2s; }\n'

describe('통합 검사 — 상위 폴더 이름 때문에 파일을 건너뛰지 않는다', () => {
  let root: string
  /** 상위 폴더 이름이 빌드 폴더와 같은 프로젝트(~/build/shop, ~/out/shop) */
  let project: string

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'suta-audit-'))
    project = join(root, 'out', 'shop')
    mkdirSync(join(project, 'src'), { recursive: true })
    mkdirSync(join(project, 'dist'), { recursive: true })
    writeFileSync(join(project, 'src', 'menu.css'), BAD)
    writeFileSync(join(project, 'dist', 'menu.css'), BAD)
  })
  afterEach(() => rmSync(root, { recursive: true, force: true }))

  const audit = (...args: string[]) => spawnSync(process.execPath, [join(scripts, 'audit.mjs'), ...args], { encoding: 'utf8' })

  it('out 폴더 아래의 프로젝트를 절대 경로로 줘도 검사한다. 프로젝트 안의 dist는 여전히 뺀다', () => {
    const { stdout, status } = audit(project)
    expect(stdout).toMatch(/검사한 파일 1개 — error [1-9]/)
    expect(status).toBe(1)
  })

  it('파일 하나를 직접 주면 어느 폴더에 있든 검사한다', () => {
    expect(audit(join(project, 'dist', 'menu.css')).stdout).toMatch(/검사한 파일 1개 — error [1-9]/)
  })

  it('검사할 파일이 하나도 없으면 통과로 보이지 않게 알리고 종료 코드 2로 끝낸다', () => {
    const empty = join(root, 'empty')
    mkdirSync(empty)
    const { stderr, stdout, status } = audit(empty)
    expect(stderr).toContain('검사할 파일이 없다')
    expect(stdout).not.toContain('error 0')
    expect(status).toBe(2)
  })

  it('편집 후 훅도 out 폴더 아래의 프로젝트에서 돈다', () => {
    const file = join(project, 'src', 'menu.css')
    const { stdout, stderr } = spawnSync(process.execPath, [join(scripts, 'post-edit-hook.mjs')], {
      encoding: 'utf8',
      cwd: project,
      input: JSON.stringify({ hook_event_name: 'PostToolUse', tool_name: 'Write', cwd: project, tool_input: { file_path: file, content: BAD } }),
    })
    expect(stdout + stderr).toContain('transition-all')
  })

  it('보존 검사도 같다 — out 폴더 아래의 화면을 스냅샷에 담고, 담을 것이 없으면 만들지 않는다', () => {
    writeFileSync(join(project, 'index.html'), '<main><h1>국수집</h1><button type="button">주문하기</button></main>')
    const preserve = (...args: string[]) => spawnSync(process.execPath, [join(scripts, 'preserve.mjs'), ...args], { encoding: 'utf8' })
    const snapshot = join(root, 'before.json')
    expect(preserve('--snapshot', '--out', snapshot, project).status).toBe(0)
    expect(readFileSync(snapshot, 'utf8')).toContain('주문하기')

    const empty = join(root, 'empty')
    mkdirSync(empty)
    const nothing = join(root, 'nothing.json')
    const { status, stderr } = preserve('--snapshot', '--out', nothing, empty)
    expect(status).toBe(2)
    expect(stderr).toContain('파일이 없다')
    expect(existsSync(nothing)).toBe(false)
  })
})
