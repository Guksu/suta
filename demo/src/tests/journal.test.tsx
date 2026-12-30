import { cleanup, render, screen, within } from '@testing-library/react'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { IssueShares } from '@skills/screen-kit/assets/ScreenKitMedia'
import { ArticleLegs, MediaFigure } from '@skills/screen-kit/assets/ScreenKitMediaArticle'
import { App } from '../App'
import { BOIL } from '../demos/screen-kit/journalShell'
import { HEIGHTS, READ_SPEED, STORY, STORY_FACTS, bindWords, dayParts, dayText, storyWords } from '../demos/screen-kit/journalStory'
import { StoryScreen } from '../demos/screen-kit/StoryScreen'
import { JOURNAL_BARS, JOURNAL_COVER, JOURNAL_CREDITS, JOURNAL_PHONE, JOURNAL_PHOTOS } from '../shared/journalPhotos'

const PHOTO_DIR = join(__dirname, '../../public/photos/journal')
const LANGS = ['ko', 'en'] as const

/** 글이 읽히는 양 — 한국어는 빈칸을 뺀 글자, 영어는 낱말 */
const amount = (lang: 'ko' | 'en') => {
  const text = storyWords(lang).join(' ')
  return lang === 'ko' ? text.replace(/\s/g, '').length : text.split(/\s+/).length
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
  it.each(LANGS)('%s — 다 읽는 데 손만두가 쪄지는 8분이 걸린다', (lang) => {
    const minutes = amount(lang) / READ_SPEED[lang]
    expect(BOIL.dumplings).toBe(8)
    expect(Math.abs(minutes - BOIL.dumplings), `${minutes.toFixed(2)}분`).toBeLessThan(0.25)
  })

  it('줄 끝에서 이름과 씨, 홀로 남는 I가 떨어지지 않는다', () => {
    expect(bindWords({ text: '정순호 씨는 박영자 씨가 씨를 뿌린다.', lang: 'ko' })).toBe('정순호\u00a0씨는 박영자\u00a0씨가 씨를 뿌린다.')
    expect(bindWords({ text: 'So I waited. “I did six.”', lang: 'en' })).toBe('So I\u00a0waited. “I\u00a0did six.”')
  })

  it('영어 날짜는 글 곁에서 달을 줄이지 않고, 좁은 칸에서만 줄인다', () => {
    expect(dayText({ date: '2026-06-11', lang: 'en' })).toBe('June 11')
    expect(dayText({ date: '2026-06-11', lang: 'ko' })).toBe('6월 11일')
    expect(dayParts({ date: '2025-12-28', lang: 'en' })).toEqual({ month: 'Dec', day: '28' })
  })

  it.each(LANGS)('%s — 글에 적은 수가 셈과 맞는다', (lang) => {
    const { field, rows, harvest, flourRate, sack, perPlate, platesPerDay, openDays } = STORY_FACTS
    const count = field.width / field.step
    const wheat = harvest.left + harvest.trod
    const flour = Math.round(wheat * flourRate)
    const sacks = flour / sack
    expect(count).toBe(200)
    expect(rows.each * 2 + rows.mine).toBe(count - rows.left) // 부부와 글쓴이가 밟은 줄
    expect(wheat).toBe(1400)
    expect(flour).toBe(980)
    expect(sacks).toBe(49)
    expect(Math.round(perPlate * platesPerDay * openDays)).toBe(sack) // 한 주에 한 포대
    const text = storyWords(lang).join(' ')
    const words =
      lang === 'ko'
        ? ['80미터', '50미터', '25센티미터', '이백 줄', '백아흔여덟 줄', '아흔여섯 줄씩', '여섯 줄을 밟았다', '1,400킬로그램', '6킬로그램', '980킬로그램', '마흔아홉 개', '마흔아홉 주', '예순 접시']
        : ['80 meters', '50 wide', '25 centimeters', 'two hundred rows', 'one hundred and ninety-eight', 'ninety-six rows each', 'I did six', '1,400 kilograms', 'gave 6', '980 kilograms', 'forty-nine sacks', 'forty-nine weeks', 'sixty plates']
    for (const word of words) expect(text).toContain(word)
  })

  it.each(LANGS)('%s — 글 속의 키가 잰 값과 같고, 앞서던 두 줄이 마지막에 뒤집힌다', (lang) => {
    const at = (date: string) => HEIGHTS.find((row) => row.date === date)!
    const story = STORY[lang]
    const unit = lang === 'ko' ? '센티미터' : ' centimeters'
    const said = (date: string) => story.spring.find((month) => month.date === date)!.text
    expect(story.opening.join(' ')).toContain(`${at('2025-12-28').left}${unit}`)
    expect(story.rows.text.join(' ')).toContain(`${at('2025-12-28').trod}${unit}`)
    for (const date of ['2026-03-28', '2026-05-28']) expect(said(date)).toContain(`${at(date).left - at(date).trod}${unit}`)
    expect(story.after[0]).toContain(`${at('2026-05-28').left}${unit}`)
    expect(at('2026-06-11').left).toBe(at('2026-03-28').left) // "3월 28일의 키와 같은 숫자"
    expect(story.after[0]).toMatch(new RegExp(`\\b${at('2026-06-11').left}\\b`))
    const signs = HEIGHTS.map(({ left, trod }) => Math.sign(left - trod))
    expect(signs).toEqual([0, 0, 1, 1, 1, 1, 1, 1, -1])
  })

  it('두 언어의 글은 문단의 수와 날짜가 같다', () => {
    const shape = (lang: 'ko' | 'en') => {
      const { opening, frost, rows, spring, rain, after, flour, record } = STORY[lang]
      return [opening.length, frost.kitchen.text.length, frost.field.text.length, rows.text.length, spring.map(({ date }) => date), rain.text.length, after.length, flour.text.length, Object.keys(record.did)]
    }
    expect(shape('en')).toEqual(shape('ko'))
    const dates = HEIGHTS.map(({ date }) => date)
    for (const date of [...STORY.ko.spring.map((month) => month.date), ...Object.keys(STORY.ko.record.did)]) expect(dates).toContain(date)
  })

  it('첫 화면은 결말의 값을 말하지 않는다 — 마지막 칸은 날짜만 있다', () => {
    window.history.replaceState(null, '', '/suta/?lang=ko#/screen-kit')
    render(<StoryScreen />)
    const cells = [...document.querySelectorAll<HTMLElement>('.kit-peak-line li')]
    expect(cells).toHaveLength(HEIGHTS.length)
    expect(cells.at(-1)).toHaveTextContent('아직 비어 있음')
    expect(cells.at(-1)).toHaveTextContent('6월 11일')
    expect(cells.at(-1)).not.toHaveTextContent('31')
    expect(cells.at(-1)!.querySelector('.kit-peak-bar')).toBeNull()
  })

  it('기록표의 차이와 한 줄의 무게는 자료에서 셈한다', () => {
    window.history.replaceState(null, '', '/suta/?lang=ko#/screen-kit')
    render(<StoryScreen />)
    const [heights, harvest] = screen.getAllByRole('table')
    const row = (table: HTMLElement, name: RegExp) => within(within(table).getByRole('row', { name })).getAllByRole('cell').map((cell) => cell.textContent)
    expect(row(heights, /^12월 28일/)).toEqual(['14', '4', '+10'])
    expect(row(heights, /^6월 11일/)).toEqual(['31', '91', '−60'])
    expect(row(harvest, /^모두/)).toEqual(['6kg', '1,394kg', '1,400kg'])
    expect(row(harvest, /^한 줄에/)).toEqual(['3.0kg', '7.0kg', '7.0kg'])
  })
})

describe('매체 데모 — 사진과 출처', () => {
  const files = Object.entries({ ...JOURNAL_PHOTOS, ...JOURNAL_BARS, ...Object.fromEntries(Object.values(JOURNAL_PHONE).map(({ file, ...size }) => [file, size])) })

  it('사진마다 파일이 있고 적은 크기가 맞으며, 쓰지 않는 파일이 없다', () => {
    const covers = Object.values(JOURNAL_COVER).map(({ file }) => file)
    expect(readdirSync(PHOTO_DIR).sort()).toEqual([...files.map(([id]) => id), ...covers].map((id) => `${id}.webp`).sort())
    for (const [id, { width, height }] of files) {
      const path = join(PHOTO_DIR, `${id}.webp`)
      expect(webpSize(path), id).toEqual({ width, height })
      expect(statSync(path).size, id).toBeLessThanOrEqual(150 * 1024)
    }
  })

  it.each(LANGS)('%s — 출처 페이지에 사진마다 원본·라이선스와 저작자가 있고 글꼴을 밝힌다', (lang) => {
    window.history.replaceState(null, '', `/suta/?lang=${lang}#/credits`)
    render(<App />)
    expect(JOURNAL_CREDITS.flatMap(({ photo, also = [] }) => [photo, ...also]).sort()).toEqual([...Object.keys(JOURNAL_PHOTOS), ...Object.keys(JOURNAL_BARS)].sort())
    for (const credit of JOURNAL_CREDITS) {
      // 같은 원본을 가게 화면에서도 쓰면 줄이 둘이다 — 고친 내용이 이 사진의 것인 줄을 본다
      const change = lang === 'en' ? credit.changesEn : credit.changes
      const rows = [...document.querySelectorAll<HTMLElement>(`a[href="${credit.source}"]`)].map((link) => link.closest('li'))
      const row = rows.find((item) => item?.textContent?.includes(change))
      expect(row, credit.source).toBeTruthy()
      expect(within(row!).getByRole('link', { name: credit.license })).toHaveAttribute('href', credit.licenseUrl)
      if (credit.license !== 'CC0') expect(row).toHaveTextContent(credit.author!)
    }
    expect(screen.getByText(lang === 'en' ? /Gowun Batang/ : /고운바탕/)).toHaveTextContent('Noto Serif KR')
  })

  it('쓰는 글꼴 파일이 라이선스 문서에 적혀 있다', () => {
    const license = readFileSync(join(__dirname, '../../public/licenses/fonts-OFL.txt'), 'utf8')
    const css = readFileSync(join(__dirname, '../demos/screen-kit/journal-demo.css'), 'utf8')
    const files = [...css.matchAll(/fonts\/(journal-[\w-]+\.woff2)/g)].map(([, file]) => file)
    expect(new Set(files).size).toBe(3)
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
