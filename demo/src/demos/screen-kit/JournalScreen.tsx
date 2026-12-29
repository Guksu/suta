import { IssueComing, IssueRows, IssueSection, IssueShares, type MediaStory } from '@skills/screen-kit/assets/ScreenKitMedia'
import { defineCopy, useDemoLang } from '../../demoLang'
import { journalPhoto, type JournalPhotoId } from '../../shared/journalPhotos'
import { BOIL, JOURNAL_PATH, JournalShell } from './journalShell'

/* 매체 홈 — 이달의 차례가 삶는 시간의 비(8 : 6 : 3)로 선다. 사진도 숫자도 같은 비다. 아래 지난 호는 사진 없이 큰 제목만, 닫는 장면은 다음 달의 바다. */

type Item = { slug: string; title: string; lead?: string; by?: string; photo: JournalPhotoId }
type Back = { mark: string; title: string; place: string }

const COPY = defineCopy({
  ko: {
    name: '매체 홈',
    title: '면 삶는 동안, 2026년 12월',
    minutes: (count: number) => `${count}분`,
    until: { dumplings: '손만두가 나올 때까지', knife: '칼국수가 나올 때까지', feast: '잔치국수가 나올 때까지' },
    long: [
      { slug: 'wheat', title: '겨울에는 밀을 밟는다', lead: '서리가 뿌리를 들어 올리면 사람이 발로 되눌러 준다. 지난겨울 구례에서 여섯 줄을 밟았고, 그 밀이 지금 만두피가 되었다. 밭 하나에서 밀가루 마흔아홉 포대가 나왔고, 만두를 빚으면 한 주에 한 포대씩 비어 간다.', by: '글 한지우', photo: 'field' },
    ] as Item[],
    middle: [
      { slug: 'jars', title: '고추장은 뚜껑을 여는 사람이 만든다', lead: '볕이 드는 아침에 열고 해가 지기 전에 닫는다. 산청의 돌담 아래에 우리 항아리가 아홉 개 있다.', by: '글 서하린', photo: 'jars' },
      { slug: 'bowl', title: '국수 그릇은 굽이 높다', lead: '뜨거운 그릇을 맨손으로 들려면 바닥에서 얼마나 떠 있어야 할까. 굽을 다섯 번 고쳤다.', by: '글 한지우', photo: 'foot' },
    ] as Item[],
    short: [
      { slug: 'radish', title: '동치미는 무가 반이다', photo: 'radish' },
      { slug: 'salt', title: '소금은 세 번 넣는다', photo: 'salt' },
      { slug: 'garlic', title: '마늘은 빻지 않고 썬다', photo: 'garlic' },
    ] as Item[],
    backsTitle: '지난 호의 8분',
    backsMore: '지난 호 모두',
    backs: [
      { mark: '11월', title: '파는 서리를 맞아야 달다', place: '전남 진도' },
      { mark: '10월', title: '참깨 터는 날에는 말을 아낀다', place: '경북 예천' },
      { mark: '9월', title: '소면을 바람에 말리는 집', place: '충북 괴산' },
      { mark: '8월', title: '냉국수 얼음은 육수로 얼린다', place: '성수동 주방' },
      { mark: '7월', title: '애호박은 아침에만 딴다', place: '강원 화천' },
      { mark: '6월', title: '밀 베는 날', place: '전남 구례' },
    ] as Back[],
    next: '1월호는 바다로 가요',
    when: '육수에 넣는 멸치를 보러 남해에서 배를 탔어요. 1월 4일 월요일, 가게 식탁에 먼저 놓여요.',
  },
  en: {
    name: 'Magazine home',
    title: 'While It Boils, December 2026',
    minutes: (count: number) => `${count} min`,
    until: { dumplings: 'for handmade dumplings', knife: 'for knife-cut noodles', feast: 'for feast noodles' },
    long: [
      { slug: 'wheat', title: 'In winter you walk on the wheat', lead: 'Frost lifts the roots, and people push them back down with their feet. I trod six rows in Gurye last winter, and that wheat is now our dumpling skins. One field gave forty-nine sacks of flour, and we empty one a week.', by: 'Words by Jiwoo Han', photo: 'field' },
    ] as Item[],
    middle: [
      { slug: 'jars', title: 'Gochujang is made by whoever opens the lid', lead: 'Open on a sunny morning, closed before sunset. Nine of our jars stand under a stone wall in Sancheong.', by: 'Words by Harin Seo', photo: 'jars' },
      { slug: 'bowl', title: 'Why a noodle bowl stands on a tall foot', lead: 'How far off the table must a hot bowl be before you can lift it bare-handed? It took us five tries.', by: 'Words by Jiwoo Han', photo: 'foot' },
    ] as Item[],
    short: [
      { slug: 'radish', title: 'Water kimchi is half radish', photo: 'radish' },
      { slug: 'salt', title: 'Salt goes in three times', photo: 'salt' },
      { slug: 'garlic', title: 'Slice the garlic, don’t crush it', photo: 'garlic' },
    ] as Item[],
    backsTitle: 'Past 8-minute reads',
    backsMore: 'All past issues',
    backs: [
      { mark: 'November', title: 'Scallions turn sweet after frost', place: 'Jindo' },
      { mark: 'October', title: 'Nobody talks on sesame day', place: 'Yecheon' },
      { mark: 'September', title: 'The house that dries noodles in the wind', place: 'Goesan' },
      { mark: 'August', title: 'The ice in cold noodles is frozen broth', place: 'Our kitchen' },
      { mark: 'July', title: 'Zucchini is picked only in the morning', place: 'Hwacheon' },
      { mark: 'June', title: 'The day the wheat was cut', place: 'Gurye' },
    ] as Back[],
    next: 'In January we go to sea',
    when: 'We took a boat off Namhae to see the anchovies in our broth. Monday, January 4, on the shop tables first.',
  },
})

export const JournalScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const story = ({ slug, title, lead, by, photo }: Item): MediaStory => ({
    href: slug === 'wheat' ? JOURNAL_PATH.wheat : `${JOURNAL_PATH.home}/2026-12/${slug}`,
    title,
    lead,
    by,
    photo: journalPhoto({ id: photo, lang }),
  })
  return (
    <JournalShell name={t.name} home>
      <IssueShares
        title={t.title}
        shares={[
          { amount: BOIL.dumplings, name: t.minutes(BOIL.dumplings), note: t.until.dumplings, stories: t.long.map(story) },
          { amount: BOIL.knife, name: t.minutes(BOIL.knife), note: t.until.knife, stories: t.middle.map(story) },
          { amount: BOIL.feast, name: t.minutes(BOIL.feast), note: t.until.feast, stories: t.short.map(story) },
        ]}
      />
      <IssueSection id="backs" side title={t.backsTitle} more={{ label: t.backsMore, href: `${JOURNAL_PATH.home}/issues` }}>
        <IssueRows size="large" stories={t.backs.map(({ mark, title, place }, index) => ({ mark, title, note: place, href: `${JOURNAL_PATH.home}/2026-${String(11 - index).padStart(2, '0')}` }))} />
      </IssueSection>
      <IssueComing photo={journalPhoto({ id: 'shoal', lang })} title={t.next} when={t.when} wide />
    </JournalShell>
  )
}
