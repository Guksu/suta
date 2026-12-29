import { peakMax } from '@skills/screen-kit/assets/mediaPeak'
import { Article, ArticleLegs, ArticleNext, ArticleQuote, MediaFigure } from '@skills/screen-kit/assets/ScreenKitMediaArticle'
import { PeakHead, PeakPart, PeakRecord, PeakRow, PeakScene, PeakStand, PeakSteps } from '@skills/screen-kit/assets/ScreenKitMediaPeak'
import { defineCopy, useDemoLang } from '../../demoLang'
import { journalBar, journalPhoto } from '../../shared/journalPhotos'
import { BOIL, JOURNAL_PATH, JournalShell } from './journalShell'
import { HEIGHTS, STORY, STORY_FACTS, bindWords, dayParts, dayText } from './journalStory'

/* 기사 — 손만두가 쪄지는 동안 읽는 8분짜리 글. 밟지 않고 남긴 두 줄의 키가 첫 화면의 막대이고, 마지막 칸은 비어 있다.
 * 앞서 가던 두 줄이 유월에 뒤집힌다. 그 두 값(31과 91)이 글 없이 잇달아 서고, 까닭은 그 뒤의 글이 말한다. */

const COPY = defineCopy({
  ko: {
    name: '기사',
    by: '글 한지우',
    read: (minutes: number) => `손만두가 쪄지는 동안 ${minutes}분`,
    blank: '아직 비어 있음',
    makers: '글 한지우, 편집 윤도경. 구례의 정순호, 박영자 부부가 도왔어요. 다음 호는 1월 4일에 나와요.',
    next: '12월호의 다른 글',
    before: { title: '고추장은 뚜껑을 여는 사람이 만든다', note: '글 서하린, 칼국수가 나올 때까지 6분' },
    after: { title: '동치미는 무가 반이다', note: '글 한지우, 잔치국수가 나올 때까지 3분' },
  },
  en: {
    name: 'Article',
    by: 'Words by Jiwoo Han',
    read: (minutes: number) => `${minutes} minutes, while our dumplings steam`,
    blank: 'still blank',
    makers: 'Words by Jiwoo Han, edited by Dokyung Yoon, with help from Jeong Sunho and Park Youngja in Gurye. The next issue is out January 4.',
    next: 'More from December',
    before: { title: 'Gochujang is made by whoever opens the lid', note: 'Words by Harin Seo, 6\u00a0minutes, for knife-cut noodles' },
    after: { title: 'Water kimchi is half radish', note: 'Words by Jiwoo Han, 3\u00a0minutes, for feast noodles' },
  },
})

const TROD = '2025-12-28'
const CUT = '2026-06-11'
const at = (date: string) => HEIGHTS.find((row) => row.date === date)!
/** 결말의 값은 첫 화면에서 비워 둔다 */
const OPEN = HEIGHTS.map(({ date, left }) => (date === CUT ? undefined : left))

export const StoryScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const story = STORY[lang]
  const { rows, harvest, field } = STORY_FACTS
  const count = field.width / field.step
  const paragraphs = (text: string[]) => text.map((line, index) => <p key={index}>{bindWords({ text: line, lang })}</p>)
  const kg = (weight: string) => (lang === 'ko' ? `${weight}kg` : `${weight}\u00a0kg`)
  const gap = ({ left, trod }: { left: number; trod: number }) => (left === trod ? '0' : left > trod ? `+${left - trod}` : `−${trod - left}`)

  return (
    <JournalShell name={t.name} story makers={t.makers}>
      <Article layout="peak">
        <PeakHead
          title={story.title}
          say={bindWords({ text: story.say, lang })}
          credits={
            <>
              {t.by} <span>{t.read(BOIL.dumplings)}</span>
            </>
          }
          name={story.heights}
          unit="cm"
          blankLabel={t.blank}
          values={HEIGHTS.map(({ date, leftPhoto }, index) => {
            const { month, day } = dayParts({ date, lang })
            return { value: OPEN[index], when: month, detail: day, dateTime: date, photo: leftPhoto && journalBar(leftPhoto) }
          })}
        />
        <PeakPart>
          <PeakRow when={dayText({ date: TROD, lang })} dateTime={TROD} value={at(TROD).left} unit="cm">
            {paragraphs(story.opening)}
          </PeakRow>
        </PeakPart>
        <PeakPart title={story.frost.title}>
          <PeakRow when={story.frost.kitchen.when}>{paragraphs(story.frost.kitchen.text)}</PeakRow>
          <PeakRow when={story.frost.field.when} aside={<MediaFigure photo={journalPhoto({ id: 'hands', lang })} caption={story.frost.hand} />}>
            {paragraphs(story.frost.field.text)}
          </PeakRow>
        </PeakPart>
        <MediaFigure photo={journalPhoto({ id: 'half', lang })} width="wide" phoneRatio="39 / 24" caption={story.bare} />
        <PeakPart title={story.rows.title}>
          <PeakRow when={story.rows.when} columns={2}>
            {paragraphs(story.rows.text)}
          </PeakRow>
        </PeakPart>
        <ArticleQuote who={story.quote.who}>{story.quote.text}</ArticleQuote>
        <PeakSteps
          names={story.names}
          max={peakMax(OPEN)}
          steps={story.spring.map(({ date, text }) => {
            const { left, trod, leftPhoto, trodPhoto } = at(date)
            return { when: dayText({ date, lang }), dateTime: date, value: left, rival: trod, photo: leftPhoto && journalBar(leftPhoto), rivalPhoto: trodPhoto && journalBar(trodPhoto), text: bindWords({ text, lang }) }
          })}
        />
        <PeakPart>
          <PeakRow when={story.rain.when} dateTime="2026-06-08">
            {paragraphs(story.rain.text)}
          </PeakRow>
        </PeakPart>
        <PeakScene photo={journalPhoto({ id: 'peak', lang })} value={String(at(CUT).left)} unit="cm" when={dayText({ date: CUT, lang })} dateTime={CUT} note={story.peak.left} />
        <PeakStand value={String(at(CUT).trod)} unit="cm" note={story.peak.trod} photo={journalPhoto({ id: 'lodged', lang })} caption={story.peak.caption} />
        <PeakPart>
          <PeakRow when={dayText({ date: CUT, lang })} dateTime={CUT}>
            {paragraphs(story.after)}
          </PeakRow>
        </PeakPart>
        <PeakPart title={story.flour.title}>
          <PeakRow when={story.flour.when} dateTime="2026-12">
            {paragraphs(story.flour.text)}
          </PeakRow>
        </PeakPart>
        <PeakRecord title={story.record.title} note={story.record.note}>
          <ArticleLegs
            caption={story.record.caption}
            head={story.record.head}
            rows={HEIGHTS.map((row) => [
              <>
                {Object.values(dayParts({ date: row.date, lang })).join(' ')} {story.record.did[row.date] && <span>{story.record.did[row.date]}</span>}
              </>,
              row.left,
              row.trod,
              gap(row),
            ])}
          />
          <ArticleLegs
            caption={story.record.total.caption}
            head={[story.record.total.head, story.record.total.rows(rows.left), story.record.total.rows(count - rows.left), story.record.total.all]}
            rows={[
              [story.record.total.sum, ...[harvest.left, harvest.trod, harvest.left + harvest.trod].map((weight) => kg(weight.toLocaleString('en-US')))],
              [story.record.total.each, ...[harvest.left / rows.left, harvest.trod / (count - rows.left), (harvest.left + harvest.trod) / count].map((weight) => kg(weight.toFixed(1)))],
            ]}
          />
        </PeakRecord>
        <ArticleNext
          title={t.next}
          label={t.next}
          before={{ href: `${JOURNAL_PATH.home}/2026-12/jars`, title: t.before.title, mark: t.before.note, photo: journalPhoto({ id: 'jarsNear', lang }) }}
          after={{ href: `${JOURNAL_PATH.home}/2026-12/radish`, title: t.after.title, mark: t.after.note, photo: journalPhoto({ id: 'radish', lang }) }}
        />
      </Article>
    </JournalShell>
  )
}
