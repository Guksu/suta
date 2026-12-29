import { execFileSync, spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pickIdentity } from '@skills/layout-principles/assets/identity'
import { DESK_FRAMES, DESK_LOOKS, deskAttributes, deskFramesFor, formatDeskNote, pickDesk, type DeskTool } from '@skills/layout-principles/assets/identityDesk'

const cli = resolve(process.cwd(), '../skills/suta/scripts/identity.mjs')
const NAMES = Array.from({ length: 400 }, (_, i) => `서비스${i * 7919}`)
const share = <T,>({ list, test }: { list: T[]; test: (item: T) => boolean }) => list.filter(test).length / list.length

describe('identityDesk — 일의 조건으로 거른다', () => {
  it('메뉴가 여섯 이하면 늘 셋 이상에서 고른다 — 둘인 도구가 모두 같은 틀로 가지 않게', () => {
    for (const side of [true, false]) for (let menus = 1; menus <= 6; menus += 1) expect(deskFramesFor({ menus, side }).length, `메뉴 ${menus}, 옆 칸 ${side}`).toBeGreaterThanOrEqual(3)
  })

  it('어두운 곳이나 오늘의 회차·지점이 있으면 어두운 띠뿐이다 — 그 밖에는 어두운 띠를 고르지 않는다', () => {
    expect(deskFramesFor({ menus: 4, dark: true })).toEqual(['dark-top'])
    expect(deskFramesFor({ menus: 9, passes: true })).toEqual(['dark-top'])
    for (let menus = 1; menus <= 12; menus += 1) expect(deskFramesFor({ menus, side: true })).not.toContain('dark-top')
  })

  it('메뉴 수가 틀의 자리를 넘지 않는다', () => {
    expect(deskFramesFor({ menus: 2, side: true })).toEqual(['top', 'spine', 'panel', 'dock'])
    expect(deskFramesFor({ menus: 2 })).not.toContain('rail') // 아이콘 둘만 선 56 칸은 비어 보인다
    expect(deskFramesFor({ menus: 5, side: true })).not.toContain('panel') // 옆 칸 폭에 글자 메뉴 다섯이 들지 않는다
    expect(deskFramesFor({ menus: 6 })).not.toContain('dock')
    expect(deskFramesFor({ menus: 7 })).toEqual(['side', 'spine'])
    expect(deskFramesFor({ menus: 11 })).toEqual(['side'])
  })

  it('옆 칸이 없는 도구에는 옆 칸의 머리를 주지 않는다', () => {
    expect(deskFramesFor({ menus: 3 })).not.toContain('panel')
    expect(deskFramesFor({ menus: 3, side: true })).toContain('panel')
  })
})

describe('identityDesk — 남은 것 가운데 이름이 고른다', () => {
  const salon: DeskTool = { menus: 2, side: true }

  it('같은 이름은 늘 같은 틀과 꼴이다 — 띄어쓰기·대소문자가 달라도', () => {
    expect(pickDesk({ name: '성수 국수집', tool: salon })).toEqual(pickDesk({ name: '성수국수집', tool: salon }))
    expect(pickDesk({ name: 'Moa Desk', tool: salon })).toEqual(pickDesk({ name: ' moa desk ', tool: salon }))
  })

  it('어느 틀도 절반을 넘지 않고 어느 틀도 사라지지 않는다', () => {
    for (const tool of [salon, { menus: 4, side: true }, { menus: 5 }, { menus: 2 }]) {
      const picks = NAMES.map((name) => pickDesk({ name, tool }).frame)
      for (const frame of deskFramesFor(tool)) {
        const part = share({ list: picks, test: (one) => one === frame })
        expect(part, `${JSON.stringify(tool)} ${frame}`).toBeGreaterThan(0.08)
        expect(part, `${JSON.stringify(tool)} ${frame}`).toBeLessThan(0.5)
      }
    }
  })

  it('조건이 하나 바뀌어도 고른 틀이 아직 남아 있으면 그대로다 — 메뉴가 하나 늘었다고 다른 회사가 되지 않는다', () => {
    for (const name of NAMES.slice(0, 200)) {
      const before = pickDesk({ name, tool: { menus: 3, side: true } }).frame
      const after = pickDesk({ name, tool: { menus: 3 } }).frame // 옆 칸의 머리만 빠진다
      if (before !== 'panel') expect(after, name).toBe(before)
    }
  })

  it('틀과 꼴은 서로 묶이지 않고, 모서리와도 묶이지 않는다', () => {
    const picks = NAMES.map((name) => ({ ...pickDesk({ name, tool: salon }), corner: pickIdentity({ name }).corner }))
    for (const look of Object.keys(DESK_LOOKS)) {
      for (const frame of deskFramesFor(salon)) expect(share({ list: picks.filter((one) => one.frame === frame), test: (one) => one.look === look }), `${frame} ${look}`).toBeGreaterThan(0.08)
      for (const corner of ['square', 'soft', 'round']) expect(share({ list: picks.filter((one) => one.corner === corner), test: (one) => one.look === look }), `${corner} ${look}`).toBeGreaterThan(0.08)
    }
  })

  it('이름이 다른 두 도구가 틀도 꼴도 같은 일은 열에 하나쯤이다', () => {
    const picks = NAMES.map((name) => JSON.stringify(pickDesk({ name, tool: salon })))
    const same = picks.slice(1).filter((one, i) => one === picks[i]).length / (picks.length - 1)
    expect(same).toBeLessThan(0.12)
  })

  it('다른 후보(variant)는 틀도 꼴도 앞 후보와 다르다', () => {
    for (const name of NAMES.slice(0, 40)) {
      const [one, two, three] = [1, 2, 3].map((variant) => pickDesk({ name, tool: salon, variant }))
      expect(new Set([one.frame, two.frame, three.frame]).size).toBe(3)
      expect(new Set([one.look, two.look, three.look]).size).toBe(3)
    }
  })

  it('받은 근거는 그대로 둔다', () => {
    for (const name of NAMES.slice(0, 20)) {
      expect(pickDesk({ name, tool: salon, fixed: { frame: 'top' } })).toEqual({ ...pickDesk({ name, tool: salon }), frame: 'top' })
      expect(pickDesk({ name, tool: salon, fixed: { look: 'ring' } }).look).toBe('ring')
    }
  })
})

describe('identityDesk — 적는 말', () => {
  it('속성은 기본 꼴이면 붙이지 않는다 — 지금 화면이 그대로다', () => {
    expect(deskAttributes({ frame: 'top', look: 'face' })).toEqual({})
    expect(deskAttributes({ frame: 'spine', look: 'edge' })).toEqual({ 'data-suta-desk': 'edge' })
  })

  it('색과 px를 말하지 않는다 — 틀 이름과 붙일 속성만', () => {
    for (const frame of Object.keys(DESK_FRAMES) as Array<keyof typeof DESK_FRAMES>) {
      for (const look of Object.keys(DESK_LOOKS) as Array<keyof typeof DESK_LOOKS>) {
        const note = formatDeskNote({ frame, look })
        expect(note).toContain(`data-frame="${frame}"`)
        expect(note).not.toMatch(/#[0-9a-f]{3,8}\b|파랑|--color-/i)
      }
    }
  })
})

describe('identity.mjs --menus', () => {
  const run = (...args: string[]) => execFileSync('node', [cli, ...args], { encoding: 'utf8' })

  it('메뉴 수를 주면 업무 틀도 알려 준다 — 모서리·글꼴은 그대로다', () => {
    const desk = pickDesk({ name: '성수 국수집', tool: { menus: 3, side: true } })
    const plain = JSON.parse(run('성수 국수집', '--json'))
    const withDesk = JSON.parse(run('성수 국수집', '--json', '--menus', '3', '--side'))
    expect(withDesk.identity).toEqual(plain.identity)
    expect(withDesk.tokens).toEqual(plain.tokens)
    expect(withDesk.desk).toMatchObject(desk)
    expect(withDesk.attributes).toEqual({ ...plain.attributes, ...deskAttributes(desk) })
    expect(run('성수 국수집', '--design', '--menus', '3', '--side')).toContain(formatDeskNote(desk).trim())
    expect(run('성수 국수집', '--menus', '3', '--side')).toContain(`data-frame="${desk.frame}"`)
  })

  it('조건에 맞지 않는 틀을 고정하면 알린다', () => {
    const out = spawnSync('node', [cli, '성수 국수집', '--menus', '9', '--frame', 'panel'], { encoding: 'utf8' })
    expect(out.status).toBe(0)
    expect(out.stderr).toMatch(/panel/)
  })

  it('메뉴 수 없이 업무 조건만 주면 멈춘다', () => {
    expect(spawnSync('node', [cli, '성수 국수집', '--side'], { encoding: 'utf8' }).status).toBe(2)
    expect(spawnSync('node', [cli, '성수 국수집', '--menus', '0'], { encoding: 'utf8' }).status).toBe(2)
  })
})
