import type { ReactNode } from 'react'
import { Article, ArticleBody, ArticleHead, ArticleNext, MediaFigure } from '@skills/screen-kit/assets/ScreenKitMediaArticle'
import { defineCopy, useDemoLang } from '../../demoLang'
import { journalPhoto } from '../../shared/journalPhotos'
import { BOIL, JOURNAL_PATH, JournalShell } from './journalShell'
import { STORY, type Served, type StoryBlock } from './journalStory'
import { sitePhoto, type SiteFrame } from './siteShell'

/* 기사 — 손만두를 시키고 읽기 시작한 8분짜리 글. 3분 자리에서 잔치국수, 6분 자리에서 칼국수, 끝에서 손만두가 나온다.
 * 음식 사진의 폭은 홈의 세 단과 같은 비(3 : 6 : 8)다. */

const SERVED_SPOT = { 3: 'thumbJanchi', 6: 'thumbKal', 8: 'menuMandu' } as const

const COPY = defineCopy({
  ko: {
    name: '기사',
    title: '겨울에는 밀을 밟는다',
    say: '서리가 뿌리를 들어 올리면 사람이 발로 되눌러 준다. 전남 구례의 밀밭에서 여섯 줄을 밟고 왔다.',
    by: '글 한지우',
    read: '손만두가 나올 때까지 8분',
    minutes: (count: number) => `${count}분`,
    served: { 3: '잔치국수 나왔어요', 6: '칼국수 나왔어요', 8: '손만두 나왔어요' } as Record<Served, string>,
    nextLabel: '이번 호의 다른 글',
    before: { label: '칼국수가 나올 때까지 6분', title: '고추장은 뚜껑을 여는 사람이 만든다' },
    after: { label: '잔치국수가 나올 때까지 3분', title: '동치미는 무가 반이다' },
  },
  en: {
    name: 'Article',
    title: 'In winter you walk on the wheat',
    say: 'Frost lifts the roots, and people push them back down with their feet. Six rows in a wheat field in Gurye.',
    by: 'Words by Jiwoo Han',
    read: '8 minutes, as long as our dumplings take',
    minutes: (count: number) => `${count} min`,
    served: { 3: 'Feast noodles are up', 6: 'Knife-cut noodles are up', 8: 'Your dumplings are up' } as Record<Served, string>,
    nextLabel: 'More from this issue',
    before: { label: '6 minutes, for knife-cut noodles', title: 'Gochujang is made by whoever opens the lid' },
    after: { label: '3 minutes, for feast noodles', title: 'Water kimchi is half radish' },
  },
})

export const StoryScreen = ({ frame }: { frame: SiteFrame }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const block = (item: StoryBlock, index: number): ReactNode => {
    if (item.kind === 'p') return <p key={index}>{item.text}</p>
    if (item.kind === 'h2') return <h2 key={index}>{item.text}</h2>
    if (item.kind === 'photo') return <MediaFigure key={index} photo={journalPhoto({ id: item.photo, lang })} width={item.width} caption={item.caption} />
    return (
      <MediaFigure
        key={index}
        photo={sitePhoto({ spot: SERVED_SPOT[item.minutes], lang, frame })}
        share={item.minutes / BOIL.dumplings}
        ratio="4 / 3"
        caption={
          <>
            <b>{t.minutes(item.minutes)}</b> {t.served[item.minutes]}
          </>
        }
      />
    )
  }
  return (
    <JournalShell name={t.name}>
      <Article layout="plates">
        <ArticleHead
          head="half"
          top
          title={t.title}
          say={t.say}
          credits={
            <>
              {t.by}
              <br />
              {t.read}
            </>
          }
          photo={journalPhoto({ id: 'hands', lang })}
        />
        <ArticleBody>{STORY[lang].map(block)}</ArticleBody>
        <ArticleNext
          label={t.nextLabel}
          beforeLabel={t.before.label}
          afterLabel={t.after.label}
          before={{ href: `${JOURNAL_PATH.home}/2026-12/jars`, title: t.before.title, photo: journalPhoto({ id: 'jars', lang }) }}
          after={{ href: `${JOURNAL_PATH.home}/2026-12/radish`, title: t.after.title, photo: journalPhoto({ id: 'radish', lang }) }}
        />
      </Article>
    </JournalShell>
  )
}
