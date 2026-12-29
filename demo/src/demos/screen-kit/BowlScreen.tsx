import { IssueCover, IssuePages, type IssuePage } from '@skills/screen-kit/assets/ScreenKitMediaCover'
import { defineCopy, useDemoLang } from '../../demoLang'
import { journalCoverSrc, JOURNAL_COVER, journalPhoto } from '../../shared/journalPhotos'
import { SITE_PHOTOS, sitePhotoAlt, sitePhotoSrc, type SitePhotoId } from '../../shared/sitePhotos'
import { JOURNAL_PATH, JournalShell } from './journalShell'
import { Lines, type SiteFrame } from './siteShell'

/* 별책 「한 그릇」 — 매체의 이름이 표지다. 이름이 "면 삶는 동안"이라 물이 끓는 냄비가 글자 앞에 서고, 김이 글자를 지나 올라간다.
 * 이름이 가리키는 때(물이 끓는 순간)가 호를 둘로 가른다: 불을 켜기 전의 글 셋은 흰 바탕, 물이 끓은 뒤의 글 둘은 냄비 사진에서 딴 어두운 바탕이다.
 * 달마다 나오는 홈(JournalScreen)은 글을 읽는 시간으로 나누고, 별책은 한 그릇을 이루는 것 다섯을 저마다 다른 지면에 놓는다. */

const COPY = defineCopy({
  ko: {
    name: '별책',
    issue: '2026년 별책, 한 그릇',
    menu: '별책 주 메뉴',
    links: { now: '12월호', backs: '지난 호', shop: '국수집' },
    lead: { title: ['같은 면인데', '집에서는 왜 다를까'], lead: '같은 면과 같은 육수를 들고 여섯 집의 부엌에 갔다. 다른 것은 냄비였다.' },
    more: '대표 글 읽기',
    others: '별책의 다른 글',
    before: ['불을', '켜기 전에'],
    boiling: ['물이', '끓으면'],
    broth: {
      title: '멸치는 찬물에 넣는다',
      body: [
        '찬물에 멸치와 다시마를 함께 넣고 불을 켠다. 다시마는 끓기 직전에 건지고 멸치는 10분을 더 둔다. 물이 끓은 뒤에 넣은 날에는 국물이 싱거웠다.',
        '내장을 떼지 않은 날에는 쓴맛이 남았다. 그 뒤로는 전날 밤에 떼어 둔다.',
      ],
      by: '글 서하린',
    },
    greens: {
      title: '채소는 세 가지면 된다',
      items: [
        { name: '대파', note: '흰 쪽은 육수에 넣고 푸른 쪽은 고명으로 얹는다' },
        { name: '애호박', note: '소금에 10분 두었다가 센 불에 볶는다' },
        { name: '무', note: '동치미로 담가 두면 겨울 한 철을 먹는다' },
      ],
    },
    dough: { title: '새벽 네 시의 반죽', quote: '저울보다 손이 먼저 알아요. 비 오는 날은 물을 한 숟갈 덜 넣어요.', who: '한지우, 성수 국수집 주방' },
    water: {
      title: '면이 헤엄칠 만큼의 물',
      facts: [
        { name: '면 100그램', text: '한 사람이 먹는 양이다. 소면이면 500원짜리 동전만 한 굵기로 쥔다.' },
        { name: '물 1리터', text: '면이 서로 붙지 않는 양이다. 여섯 집 가운데 네 집은 이 절반에 삶고 있었다.' },
      ],
      by: '글 서하린',
    },
    ready: { title: '면을 넣기 전에 꺼내 둘 것', items: ['긴 나무젓가락', '넘칠 때 부을 찬물 한 컵', '체와 큰 그릇', '얼음물 1리터', '3분을 잴 시계'] },
  },
  en: {
    name: 'Special issue',
    issue: 'Special 2026, One Bowl',
    menu: 'Special issue: main menu',
    links: { now: 'December', backs: 'Past issues', shop: 'The shop' },
    lead: { title: ['Same noodles.', 'Why not at home?'], lead: 'We took the same noodles and broth to six home kitchens. The only thing that changed was the pot.' },
    more: 'Read the lead story',
    others: 'Also in this special',
    before: ['Before', 'the flame'],
    boiling: ['Once', 'it boils'],
    broth: {
      title: 'Anchovies go into cold water',
      body: [
        'Anchovies and kelp go into cold water together, then the heat goes on. The kelp comes out just before the boil and the anchovies stay ten more minutes. On days we dropped them into boiling water, the broth came out thin.',
        'Leave the innards in and it turns bitter. Now we clean them the night before.',
      ],
      by: 'Words by Harin Seo',
    },
    greens: {
      title: 'Three vegetables are enough',
      items: [
        { name: 'Scallions', note: 'White ends for the broth, green tops for the bowl' },
        { name: 'Zucchini', note: 'Salt for ten minutes, then fry over high heat' },
        { name: 'Radish', note: 'As water kimchi it lasts all winter' },
      ],
    },
    dough: { title: 'Dough at four in the morning', quote: 'My hands know before the scale does. On rainy days I leave out a spoonful of water.', who: 'Jiwoo Han, Seongsu Noodle House kitchen' },
    water: {
      title: 'Enough water to swim in',
      facts: [
        { name: '100 g of noodles', text: 'One person’s share. For thin noodles, a bundle about as thick as a large coin.' },
        { name: '1 liter of water', text: 'Enough to keep them from sticking. Four of the six kitchens were using half of that.' },
      ],
      by: 'Words by Harin Seo',
    },
    ready: { title: 'Set these out before the noodles go in', items: ['Long wooden chopsticks', 'A cup of cold water for when it foams up', 'A strainer and a big bowl', 'A liter of ice water', 'Something to time three minutes'] },
  },
})

/** 사진 아래 끝에서 딴 색 — 폰에서 글이 사진 밑으로 이어지는 바탕이다 */
const POT_GROUND = '#1d2222'
const COUNTER_GROUND = '#3a3b3d'

export const BowlScreen = ({ frame }: { frame: SiteFrame }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const phone = frame === 'phone'
  const cover = journalPhoto({ id: 'pot', lang })
  const at = (id: string) => `${JOURNAL_PATH.bowl}#bowl-${id}`
  const site = (id: SitePhotoId) => ({ src: sitePhotoSrc(id), width: SITE_PHOTOS[id].width, height: SITE_PHOTOS[id].height, alt: sitePhotoAlt({ id, lang }) })
  const before: IssuePage[] = [
    { kind: 'photo', id: 'bowl-broth', href: `${JOURNAL_PATH.bowl}/broth`, ...t.broth, photo: site('broth') },
    {
      kind: 'set',
      id: 'bowl-greens',
      href: `${JOURNAL_PATH.bowl}/greens`,
      title: t.greens.title,
      items: t.greens.items.map((item, index) => ({ ...item, photo: [site('land-scallion'), site('land-zucchini'), journalPhoto({ id: 'radish', lang })][index] })),
    },
    { kind: 'quote', id: 'bowl-dough', href: `${JOURNAL_PATH.bowl}/dough`, ...t.dough, photo: site('pull-phone') },
  ]
  const boiling: IssuePage[] = [
    { kind: 'figure', id: 'bowl-water', href: `${JOURNAL_PATH.bowl}/water`, value: '1 : 10', ...t.water },
    { kind: 'list', id: 'bowl-ready', href: `${JOURNAL_PATH.bowl}/ready`, ...t.ready, photo: { ...site('land-counter'), position: '100% 0%' }, ground: COUNTER_GROUND, over: true },
  ]
  return (
    <JournalShell name={t.name} head={false}>
      <IssueCover
        name={lang === 'en' ? 'While It Boils' : '면 삶는 동안'}
        phoneLines={1}
        issue={t.issue}
        photo={phone ? { ...cover, src: journalCoverSrc('phone'), width: JOURNAL_COVER.phone.width, height: JOURNAL_COVER.phone.height } : { ...cover, phoneSrc: journalCoverSrc('phone') }}
        front={phone ? { src: journalCoverSrc('phoneFront') } : { src: journalCoverSrc('front'), phoneSrc: journalCoverSrc('phoneFront') }}
        ground={POT_GROUND}
        links={[
          { label: t.links.now, href: JOURNAL_PATH.home },
          { label: t.links.backs, href: JOURNAL_PATH.backs },
        ]}
        linksLabel={t.menu}
        lead={{ href: `${JOURNAL_PATH.bowl}/six-kitchens`, title: <Lines of={t.lead.title} />, lead: t.lead.lead }}
        leadMore={t.more}
        stories={(['broth', 'greens', 'dough', 'water', 'ready'] as const).map((id) => ({ href: at(id), title: t[id].title }))}
        storiesLabel={t.others}
      />
      <IssuePages title={<Lines of={t.before} />} pages={before} />
      <IssuePages title={<Lines of={t.boiling} />} ground={POT_GROUND} ink="light" pages={boiling} />
    </JournalShell>
  )
}
