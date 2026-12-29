import { cleanup, render, screen, within } from '@testing-library/react'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { IssueShares } from '@skills/screen-kit/assets/ScreenKitMedia'
import { ArticleLegs, MediaFigure } from '@skills/screen-kit/assets/ScreenKitMediaArticle'
import { App } from '../App'
import { READ_SPEED, STORY, STORY_FACTS, type StoryBlock } from '../demos/screen-kit/journalStory'
import { JOURNAL_COVER, JOURNAL_CREDITS, JOURNAL_PHOTOS, type JournalPhotoId } from '../shared/journalPhotos'

const PHOTO_DIR = join(__dirname, '../../public/photos/journal')
const LANGS = ['ko', 'en'] as const

/** 글이 읽히는 양 — 한국어는 빈칸을 뺀 글자, 영어는 낱말 */
const amount = ({ block, lang }: { block: StoryBlock; lang: 'ko' | 'en' }) => {
  if (block.kind !== 'p' && block.kind !== 'h2') return 0
  return lang === 'ko' ? block.text.replace(/\s/g, '').length : block.text.split(/\s+/).length
}

/** WebP의 폭과 높이 — VP8·VP8L·VP8X 머리만 읽는다 */
const webpSize = (path: string) => {
  const data = readFileSync(path)
  const kind = data.toString('ascii', 12, 16)
  if (kind === 'VP8 ') return { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff }
  if (kind === 'VP8L') {
    const bits = data.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  return { width: data.readUIntLE(24, 3) + 1, height: data.readUIntLE(27, 3) + 1 }
}

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
})

afterEach(cleanup)

describe('매체 데모 — 8분 글', () => {
  it.each(LANGS)('%s — 다 읽는 데 8분이고, 3분과 6분 자리에서 그 음식이 나온다', (lang) => {
    const marks: Record<number, number> = {}
    let read = 0
    for (const block of STORY[lang]) {
      if (block.kind === 'served') marks[block.minutes] = read / READ_SPEED[lang]
      read += amount({ block, lang })
    }
    expect(Object.keys(marks)).toEqual(['3', '6', '8'])
    for (const [minutes, at] of Object.entries(marks)) expect(Math.abs(at - Number(minutes)), `${minutes}분 자리 ${at.toFixed(2)}`).toBeLessThan(0.25)
    expect(STORY[lang].at(-1)).toEqual({ kind: 'served', minutes: 8 })
  })

  it.each(LANGS)('%s — 글에 적은 수가 셈과 맞는다', (lang) => {
    const { field, wheat, flourRate, sack, perPlate, platesPerDay, openDays, myRows } = STORY_FACTS
    const rows = field.width / field.step
    const flour = Math.round(wheat * flourRate)
    const sacks = flour / sack
    const platesPerRow = flour / rows / perPlate
    expect(rows).toBe(200)
    expect((rows * field.length) / 1000).toBe(16)
    expect(flour).toBe(980)
    expect(sacks).toBe(49)
    expect(Math.round(perPlate * platesPerDay * openDays)).toBe(sack) // 한 주에 한 포대
    expect(Math.round(platesPerRow / 10) * 10).toBe(90)
    expect((90 * myRows) / platesPerDay).toBe(9)
    expect((myRows * field.length * field.step) / (field.length * field.width)).toBe(0.03)
    const text = STORY[lang].map((block) => ('text' in block ? block.text : '')).join(' ')
    const words = lang === 'ko' ? ['이백 줄', '16킬로미터', '980킬로그램', '마흔아홉 개', '아흐레', '120제곱미터', '백분의 삼'] : ['two hundred rows', '16 kilometers', '980 kilograms', 'forty-nine sacks', 'nine days', '120 square meters', 'three percent']
    for (const word of words) expect(text).toContain(word)
  })

  it('두 언어의 글은 문단과 사진의 차례가 같다', () => {
    const shape = (blocks: StoryBlock[]) => blocks.map((block) => (block.kind === 'photo' ? `${block.photo} ${block.width}` : block.kind === 'served' ? block.minutes : block.kind))
    expect(shape(STORY.en)).toEqual(shape(STORY.ko))
  })
})

describe('매체 데모 — 사진과 출처', () => {
  const ids = Object.keys(JOURNAL_PHOTOS) as JournalPhotoId[]

  it('사진마다 파일이 있고 적은 크기가 맞으며, 쓰지 않는 파일이 없다', () => {
    const covers = Object.values(JOURNAL_COVER).map(({ file }) => file)
    expect(readdirSync(PHOTO_DIR).sort()).toEqual([...ids, ...covers].map((id) => `${id}.webp`).sort())
    for (const id of ids) {
      const path = join(PHOTO_DIR, `${id}.webp`)
      const { width, height } = JOURNAL_PHOTOS[id]
      expect(webpSize(path), id).toEqual({ width, height })
      expect(statSync(path).size, id).toBeLessThanOrEqual(150 * 1024)
    }
  })

  it.each(LANGS)('%s — 출처 페이지에 사진마다 원본·라이선스와 저작자가 있고 글꼴을 밝힌다', (lang) => {
    window.history.replaceState(null, '', `/suta/?lang=${lang}#/credits`)
    render(<App />)
    expect(JOURNAL_CREDITS.map(({ photo }) => photo).sort()).toEqual([...ids].sort())
    for (const credit of JOURNAL_CREDITS) {
      // 같은 원본을 가게 화면에서도 쓰면 줄이 둘이다 — 고친 내용이 이 사진의 것인 줄을 본다
      const change = lang === 'en' ? credit.changesEn : credit.changes
      const rows = [...document.querySelectorAll<HTMLElement>(`a[href="${credit.source}"]`)].map((link) => link.closest('li'))
      const row = rows.find((item) => item?.textContent?.includes(change))
      expect(row, credit.source).toBeTruthy()
      expect(within(row!).getByRole('link', { name: credit.license })).toHaveAttribute('href', credit.licenseUrl)
      if (credit.license !== 'CC0') expect(row).toHaveTextContent(credit.author!)
    }
    expect(screen.getByText(lang === 'en' ? /Gowun Batang/ : /고운바탕/)).toBeInTheDocument()
  })

  it('쓰는 글꼴 파일이 라이선스 문서에 적혀 있다', () => {
    const license = readFileSync(join(__dirname, '../../public/licenses/fonts-OFL.txt'), 'utf8')
    const css = readFileSync(join(__dirname, '../demos/screen-kit/journal-demo.css'), 'utf8')
    const files = [...css.matchAll(/fonts\/(journal-[\w-]+\.woff2)/g)].map(([, file]) => file)
    expect(new Set(files).size).toBe(2)
    for (const file of files) {
      expect(license).toContain(file)
      expect(existsSync(join(__dirname, '../../public/fonts', file))).toBe(true)
    }
  })
})

describe('매체 부품 — 값의 비로 나눈 단', () => {
  const pic = { src: '/a.webp', width: 480, height: 480, alt: '무' }

  it('단의 폭과 숫자의 크기가 값의 비이고, 제목은 쪽에 하나다', () => {
    render(
      <IssueShares
        title="12월호"
        shares={[
          { amount: 8, name: '8분', note: '손만두가 나올 때까지', stories: [{ href: '/a', title: '밀', photo: pic }] },
          { amount: 6, name: '6분', stories: [{ href: '/b', title: '장', photo: pic }] },
          { amount: 3, name: '3분', stories: [{ href: '/c', title: '무', photo: pic }] },
        ]}
      />,
    )
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('12월호')
    expect(screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent!.trim())).toEqual(['8분 손만두가 나올 때까지', '6분', '3분'])
    const grid = document.querySelector<HTMLElement>('.kit-issue-shares')!
    expect(grid.style.getPropertyValue('--shares')).toBe('minmax(0, 8fr) minmax(0, 6fr) minmax(0, 3fr)')
    const columns = [...document.querySelectorAll<HTMLElement>('.kit-issue-share')]
    expect(columns.map(({ dataset }) => dataset.size)).toEqual(['large', 'middle', 'small'])
    expect(columns.map(({ style }) => Number(style.getPropertyValue('--share')))).toEqual([1, 0.75, 0.375])
    // 사진 곁에 제목이 글자로 있으니 그림은 낭독에서 빠진다
    expect(screen.getByRole('link', { name: '무' })).toBeInTheDocument()
  })

  it('기사 사진은 본문 폭의 일부만 쓴다 — 반을 넘으면 폰에서 설명이 아래로 내려간다', () => {
    render(
      <>
        <MediaFigure photo={pic} share={3 / 8} caption={<b>3분</b>} />
        <MediaFigure photo={pic} share={6 / 8} caption={<b>6분</b>} />
        <MediaFigure photo={pic} share={1} caption={<b>8분</b>} />
      </>,
    )
    const figures = [...document.querySelectorAll<HTMLElement>('.kit-media-photo')]
    expect(figures.map(({ dataset }) => dataset.share)).toEqual(['part', 'most', 'whole'])
    expect(figures[0].style.getPropertyValue('--share')).toBe('0.375')
  })

  it('구간의 셈에서 글자뿐인 열은 왼쪽에, 숫자가 든 열은 오른쪽에 맞춘다', () => {
    render(<ArticleLegs caption="구간" head={['구간', '본 것', '거리']} rows={[['시작', '논', '0.6km'], ['둑', '강', '1.2km']]} />)
    const marked = (role: 'columnheader' | 'cell') => screen.getAllByRole(role).map((cell) => cell.hasAttribute('data-text'))
    expect(marked('columnheader')).toEqual([true, true, false])
    expect(marked('cell')).toEqual([true, false, true, false])
  })

  it('폰에서만 다르게 자를 비율을 따로 준다 — 옆으로 긴 사진이 얇은 띠가 되지 않게', () => {
    const photo = { src: '/a.webp', alt: '밀밭', width: 2100, height: 672 }
    const { container } = render(<MediaFigure photo={photo} width="full" phoneRatio="4 / 3" />)
    const figure = container.querySelector('figure')!
    expect(figure.style.getPropertyValue('--crop-phone')).toBe('4 / 3')
    expect(figure.style.getPropertyValue('--crop')).toBe('')
  })
})
