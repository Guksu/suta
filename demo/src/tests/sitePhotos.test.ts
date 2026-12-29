import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { SITE_CREDITS, SITE_PHOTOS, SITE_SPOTS, siteCreditPhotos, sitePhotoAlt, sitePhotoSrc, type SiteCredit, type SiteCreditId, type SitePhotoId } from '../shared/sitePhotos'

const PUBLIC = resolve(__dirname, '../../public')
const DIR = resolve(PUBLIC, 'photos/site')
const ids = Object.keys(SITE_PHOTOS) as SitePhotoId[]
const creditIds = Object.keys(SITE_CREDITS) as SiteCreditId[]
const spots = Object.entries(SITE_SPOTS)
const HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]/

/** WebP 머리에서 가로·세로를 읽는다(손실 압축 VP8 — 이 폴더의 파일은 모두 이 꼴이다) */
const webpSize = (path: string) => {
  const bytes = readFileSync(path)
  expect(bytes.toString('latin1', 0, 4) + bytes.toString('latin1', 8, 12)).toBe('RIFFWEBP')
  const kind = bytes.toString('latin1', 12, 16)
  // 배경을 딴 사진은 투명 채널이 있는 확장 형식이다 — 크기가 24비트로 적힌다(값은 1 작다)
  if (kind === 'VP8X') return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 }
  expect(kind).toBe('VP8 ')
  return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff }
}

describe('소비자용 웹 사진 — 파일과 목록', () => {
  it('목록과 폴더의 파일이 하나도 어긋나지 않는다', () => {
    expect(readdirSync(DIR).sort()).toEqual(ids.map((id) => `${id}.webp`).sort())
  })

  it.each(ids)('%s — 적어 둔 크기가 파일의 실제 크기와 같다', (id) => {
    const { width, height } = SITE_PHOTOS[id]
    expect(webpSize(resolve(DIR, `${id}.webp`))).toEqual({ width, height })
  })

  it('첫 화면 큰 사진은 200KB, 나머지는 90KB, 모두 합쳐 2MB를 넘지 않는다', () => {
    // 첫 화면 자리에 놓이는 사진만 큰 한도를 쓴다
    const heroes = new Set<string>(spots.filter(([name]) => name.endsWith('Hero')).flatMap(([, spot]) => [spot.photo, spot.phonePhoto ?? spot.photo]))
    const sizes = ids.map((id) => ({ id, bytes: statSync(resolve(DIR, `${id}.webp`)).size }))
    expect(sizes.filter(({ id, bytes }) => bytes > (heroes.has(id) ? 200_000 : 90_000))).toEqual([])
    expect(sizes.reduce((sum, { bytes }) => sum + bytes, 0)).toBeLessThanOrEqual(2_000_000)
  })

  it('주소는 배포 경로 뒤에 붙는다', () => {
    expect(sitePhotoSrc('kal')).toBe(`${import.meta.env.BASE_URL}photos/site/kal.webp`)
  })
})

describe('소비자용 웹 사진 — 대체 글', () => {
  it.each(ids)('%s — 한국어와 영어가 모두 있고 영어에 한글이 없다', (id) => {
    expect(sitePhotoAlt({ id, lang: 'ko' })).toMatch(HANGUL)
    expect(sitePhotoAlt({ id, lang: 'en' }).length).toBeGreaterThan(5)
    expect(sitePhotoAlt({ id, lang: 'en' })).not.toMatch(HANGUL)
  })
})

describe('소비자용 웹 사진 — 화면의 자리', () => {
  it('자리마다 있는 사진을 가리키고 초점이 퍼센트 두 개다', () => {
    spots.forEach(([, spot]) => {
      expect(ids).toContain(spot.photo)
      if (spot.phonePhoto) expect(ids).toContain(spot.phonePhoto)
      ;[spot.focus, spot.phoneFocus ?? spot.focus].forEach((focus) => expect(focus).toMatch(/^\d{1,3}% \d{1,3}%$/))
    })
  })

  it('어느 화면에도 쓰지 않는 사진은 두지 않는다', () => {
    const used = new Set<string>(spots.flatMap(([, spot]) => [spot.photo, spot.phonePhoto ?? spot.photo]))
    expect(ids.filter((id) => !used.has(id))).toEqual([])
  })
})

describe('소비자용 웹 사진 — 출처', () => {
  it('사진마다 출처가 있고, 쓰지 않는 출처는 없다', () => {
    expect(creditIds.filter((id) => siteCreditPhotos(id).length === 0)).toEqual([])
    expect(creditIds.flatMap(siteCreditPhotos).sort()).toEqual([...ids].sort())
  })

  it('남의 사진은 CC0이나 CC BY이고 작가·원본·라이선스 주소가 모두 있다', () => {
    creditIds.forEach((id) => {
      const credit = SITE_CREDITS[id]
      if (credit.kind === 'render') return
      expect(credit.license).toMatch(/^CC(0| BY )/)
      expect(credit.licenseUrl).toMatch(/^https:\/\/creativecommons\.org\//)
      expect(credit.source).toMatch(/^https:\/\//)
      // CC BY는 작가 이름을 꼭 적어야 한다. CC0은 원본 쪽에 이름이 없을 때만 비운다
      if (credit.license !== 'CC0') expect(credit.author).toBeTruthy()
    })
  })

  it.each([
    ['rooms', 12],
    ['box', 5],
  ] as const)('%s — 직접 만든 3D 그림으로 적고 재질의 출처를 함께 둔다', (id, count) => {
    const credit: SiteCredit = SITE_CREDITS[id]
    expect(credit.kind).toBe('render')
    expect(siteCreditPhotos(id)).toHaveLength(count)
    if (credit.kind !== 'render') return
    credit.assets.forEach(({ author, source }) => {
      expect(author).toBeTruthy()
      expect(source).toMatch(/^https:\/\/polyhaven\.com\/a\/[a-z0-9_]+$/)
    })
  })
})

describe('가게 이름 글꼴', () => {
  it('이름에 쓰는 글자만 남긴 작은 파일이고 라이선스를 함께 둔다', () => {
    const font = resolve(PUBLIC, 'fonts/site-mark.woff2')
    expect(existsSync(font)).toBe(true)
    expect(readFileSync(font).toString('latin1', 0, 4)).toBe('wOF2')
    expect(statSync(font).size).toBeLessThan(6_000)
    expect(readFileSync(resolve(PUBLIC, 'licenses/fonts-OFL.txt'), 'utf8')).toContain('The Hahmlet Project Authors')
  })
})
