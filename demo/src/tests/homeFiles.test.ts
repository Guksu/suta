import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, normalize, relative } from 'node:path'
import { demos } from '../demos'
import { readRunFonts, runFontFile } from '../../runFonts'

// 첫 화면이 쓰는 파일 — 여는 결과 여섯(public/runs)이 사이트 안에서 온전히 열리는지, 처음 받는 그림이 가벼운지

const open = join(__dirname, '../../public')
const runs = join(open, 'runs')
const NAMES = ['book', 'clay', 'dog', 'flower', 'oil', 'swim']

/** 도서관 앱은 만들어질 때부터 없는 사진 두 장을 부른다. 처음 나온 그대로 두므로 메우지 않는다 */
const MISSING_FROM_START = new Set(['book/photos/shelf-cat.webp', 'book/photos/shelf-train.webp'])

const files = readdirSync(runs, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative(runs, join(entry.parentPath, entry.name)))

const texts = files.filter((file) => /\.(html|css|js)$/.test(file)).map((file) => ({ file, text: readFileSync(join(runs, file), 'utf8') }))

describe('첫 화면에서 여는 결과 여섯', () => {
  it('여섯 폴더뿐이고 합쳐 6MB(6,291,456바이트)를 넘지 않는다', () => {
    expect(readdirSync(runs).sort()).toEqual(NAMES)
    expect(files.reduce((sum, file) => sum + statSync(join(runs, file)).size, 0)).toBeLessThanOrEqual(6 * 1024 * 1024)
  })

  it('밖의 주소를 부르지 않고, 사이트 뿌리(/)에서 시작하는 주소도 없다 — /suta/ 아래에서 열린다', () => {
    for (const { file, text } of texts) {
      // <a href>는 누를 때만 가는 링크다(출처 표시). 받아 오는 것만 본다
      const loads = text.replace(/<a\s[^>]*>/g, '')
      const calls = [...loads.matchAll(/(?:\ssrc|\shref|srcset|url|fetch|import)\s*[=(]\s*["'`]?((?:https?:)?\/[^"'`)\s]+)/g)].map((found) => found[1]).filter((url) => !url.includes('www.w3.org'))
      expect(calls, file).toEqual([])
    }
  })

  it('부르는 파일이 모두 있다', () => {
    const shared = new Set(readRunFonts(runs))
    for (const { file, text } of texts) {
      const wanted = [...text.matchAll(/url\(["']?([^"')$]+\.(?:webp|png|jpg|svg|woff2|css))["']?\)|(?:src|href)="([^"#?$]+\.(?:webp|png|jpg|svg|css|js|html))/g)].map((found) => found[1] ?? found[2])
      for (const url of wanted) {
        // 스크립트가 만든 태그의 주소는 스크립트가 아니라 페이지(<이름>/)에서 센다
        const target = normalize(join(file.endsWith('.js') ? file.split('/')[0] : dirname(file), url))
        if (MISSING_FROM_START.has(target)) continue
        expect(existsSync(join(runs, target)) || shared.has(target), `${file} → ${url}`).toBe(true)
      }
    }
  })

  it('함께 쓰는 글꼴은 패키지에 있다 — 없으면 배포한 화면의 글꼴이 바뀐다', () => {
    const fonts = readRunFonts(runs)
    expect(fonts.length).toBeGreaterThan(100)
    for (const path of fonts) expect(existsSync(runFontFile(path) ?? ''), path).toBe(true)
    expect(runFontFile('runs/fonts/unknown/a.woff2')).toBeUndefined()
  })
})

describe('첫 화면의 그림', () => {
  const size = (name: string) => statSync(join(open, 'home', name)).size
  const picks = NAMES.reduce((sum, name) => sum + size(`t-${name}.webp`), 0)

  it('열자마자 받는 그림이 400KB를 넘지 않는다(1440 화면과 폰)', () => {
    expect(picks + size('flower-1440.webp')).toBeLessThanOrEqual(400 * 1024)
    expect(picks + size('flower-phone.webp')).toBeLessThanOrEqual(400 * 1024)
  })

  it('패턴 미리 보기는 모든 패턴에, 한국어와 영어로 찍은 것이 한 벌씩 있다', () => {
    const shots = (folder: string) => readdirSync(join(open, 'home', folder)).filter((name) => /\.(webp|mp4)$/.test(name)).sort()
    const korean = shots('patterns')
    expect(korean.filter((name) => name.endsWith('.webp')).sort()).toEqual(demos.map(({ slug }) => `${slug}.webp`).sort())
    expect(shots('patterns/en')).toEqual(korean)
  })
})
