import { useState } from 'react'
import {
  SiteApply,
  SiteApplyBar,
  SiteBand,
  SiteChoices,
  SiteFaq,
  SiteHero,
  SiteNotes,
  SiteNotice,
  SiteParts,
  SiteSpecs,
  SiteSplit,
  SiteTrio,
  SiteWeek,
  useSiteOrder,
} from '@skills/screen-kit/assets/ScreenKitSite'
import { defineCopy, useDemoLang } from '../../demoLang'
import type { SiteSpotId } from '../../shared/sitePhotos'
import { ARRIVALS, BOX, DELIVERY, DELIVERY_FAQ, PATH, price, SETS, WEEK, WEEKLY } from './siteData'
import { Lines, sitePhoto, SiteScreen, type SiteFrame } from './siteShell'

/* 생면 정기배송 — 파는 물건이 첫 화면을 채우고, 무엇이 오는지 · 언제 오는지 · 신청 칸이 차례로 선다.
 * 이웃한 두 구역이 같은 배치를 잇지 않는다: 색 면 | 사진 셋 | 글과 사진 반반 | 폭 전체 띠 | 신청 칸 | 글 줄 | 질문. */

const TOP_ID = 'subscribe-top'
const APPLY_ID = 'subscribe-start'

/** 소개 구역의 순서 — 첫째가 큰 사진이라 색이 가장 센 비빔국수를 앞에 둔다. 고르는 칸은 WEEKLY의 순서 그대로다 */
const SHOWN = ['bibim', 'janchi', 'kal'].map((value) => WEEKLY.find((noodle) => noodle.value === value) ?? WEEKLY[0])

const COPY = defineCopy({
  ko: {
    screen: '생면 정기배송',
    notice: '배송 공지',
    title: ['갓 뽑은 생면이', '새벽에 와요'],
    lead: '면과 육수, 고명을 1인분씩 담아 보내 드려요.',
    start: '정기배송 시작하기',
    each: (price: string) => `한 번에 ${price}`,
    aside: '2인 세트, 주 1회',
    weekly: '매주 고르는 국수 세 가지',
    weeklyLead: '배송 전날까지 다음에 받을 국수를 고르면 돼요.',
    box: '한 상자에 담기는 것',
    boil: '삶는 시간',
    keep: '보관',
    dough: ['아침에 반죽하고', '밤에 뽑아요'],
    doughLead: ['뽑은 면은 바로 담아', '새벽에 문 앞에 둬요.'],
    week: '신청과 도착 요일',
    apply: '생면 정기배송',
    cadence: '주 1회 배송',
    set: '세트',
    perPerson: (price: string) => `1인분에 ${price}`,
    noodle: '첫 국수',
    day: '받는 요일',
    first: '첫 배송',
    fee: '배송비',
    submit: (price: string) => `${price}으로 시작하기`,
    done: (set: string) => `${set}를 신청했어요`,
    doneBody: (first: string) => `${first}에 첫 상자를 문 앞에 둘게요.`,
    mine: '내 정기배송 보기',
    away: ['집을 비우는 주에는', '건너뛰세요'],
    skip: '한 주만 쉴 때',
    stop: '그만 받을 때',
    faq: '자주 묻는 질문',
    // 홈의 정기배송 구역·랜딩의 질문과 이름이 같으면 구역 목록에서 가릴 수 없다 — 낭독 글자로만 나눈다
    applyMore: ' 신청',
    faqMore: ', 정기배송',
    bar: '신청',
    from: (price: string) => `${price}부터`,
    barAction: '시작하기',
  },
  en: {
    screen: 'Noodle delivery',
    notice: 'Delivery notice',
    title: ['Fresh noodles', 'before dawn'],
    lead: 'Noodles, broth and toppings, packed one serving at a time.',
    start: 'Start delivery',
    each: (price: string) => `${price} a box`,
    aside: 'Set for two, once a week',
    weekly: 'Pick from three noodles',
    weeklyLead: 'Choose your next one any time until the day before.',
    box: 'What’s in a box',
    boil: 'Cooking',
    keep: 'Storing',
    dough: ['Dough by day,', 'noodles by night'],
    doughLead: ['Packed as soon as they are cut,', 'at your door before dawn.'],
    week: 'Order and delivery days',
    apply: 'Fresh noodle delivery',
    cadence: 'Once a week',
    set: 'Set',
    perPerson: (price: string) => `${price} a serving`,
    noodle: 'First noodles',
    day: 'Delivery day',
    first: 'First delivery',
    fee: 'Delivery fee',
    submit: (price: string) => `Start for ${price}`,
    done: (set: string) => `You’re signed up for the ${set.toLowerCase()}`,
    doneBody: (first: string) => `Your first box arrives ${first}.`,
    mine: 'View my delivery',
    away: ['Away for a week?', 'Skip it'],
    skip: 'To skip one week',
    stop: 'To stop',
    faq: 'Common questions',
    applyMore: ' sign-up',
    faqMore: ' about delivery',
    bar: 'sign-up',
    from: (price: string) => `From ${price}`,
    barAction: 'Start',
  },
})

export const SubscribeScreen = ({ frame }: { frame: SiteFrame }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [sent, setSent] = useState(false)
  const won = (amount: number) => price({ amount, lang })
  const photo = ({ spot, alt }: { spot: SiteSpotId; alt?: string }) => sitePhoto({ spot, lang, frame, alt })

  // 고르는 칸의 영어 이름은 묶음 제목이 First noodles라 앞 낱말만 쓴다 — 사진 칸이 좁아 두 줄로 꺾인다
  const order = useSiteOrder({
    groups: [
      { name: 'site-set', options: SETS.map(({ value, label, people, amount }) => ({ value, label: label[lang], detail: won(amount), note: t.perPerson(won(amount / people)), price: amount })) },
      { name: 'site-noodle', options: WEEKLY.map(({ value, name, thumb }) => ({ value, label: lang === 'ko' ? name.ko : name.en.replace(' noodles', ''), photo: photo({ spot: thumb, alt: '' }) })) },
      { name: 'site-day', options: ARRIVALS.map(({ value, label }) => ({ value, label: label[lang] })) },
    ],
  })
  const set = SETS.find(({ value }) => value === order.picked['site-set']) ?? SETS[0]
  const noodle = WEEKLY.find(({ value }) => value === order.picked['site-noodle']) ?? WEEKLY[0]
  const arrival = ARRIVALS.find(({ value }) => value === order.picked['site-day']) ?? ARRIVALS[0]

  /** 신청한 뒤에 고른 것을 바꾸면 아직 신청하지 않은 새 내용이다 — 버튼으로 되돌린다 */
  const choice = (name: string) => {
    const { onChange, ...rest } = order.choice(name)
    return {
      ...rest,
      onChange: (value: string) => {
        setSent(false)
        onChange(value)
      },
    }
  }

  return (
    <SiteScreen
      name={t.screen}
      current="subscribe"
      header={{ line: false }}
      footer={{ note: DELIVERY.phone[lang] }}
      notice={
        <SiteNotice webOnly={DELIVERY.noticeWeb[lang]} label={t.notice}>
          {DELIVERY.notice[lang]}
        </SiteNotice>
      }
      // 신청한 뒤에는 폰 바도 접는다 — 이미 한 일을 다시 권하지 않는다
      bar={!sent && <SiteApplyBar afterId={TOP_ID} untilId={APPLY_ID} strong={t.from(won(SETS[0].amount))} sub={t.aside} action={{ label: t.barAction }} regionLabel={`${t.screen} ${t.bar}`} />}
    >
      <SiteHero
        id={TOP_ID}
        layout="panel"
        photo={photo({ spot: 'subscribeHero' })}
        title={<Lines of={t.title} />}
        lead={t.lead}
        action={{ label: t.start, href: `#${APPLY_ID}` }}
        aside={{ strong: t.each(won(SETS[0].amount)), sub: t.aside }}
      />
      <SiteTrio title={t.weekly} lead={t.weeklyLead} items={SHOWN.map(({ name, note, weekly }) => ({ photo: photo({ spot: weekly }), name: name[lang], note: note[lang] }))} />
      <SiteSplit flip copy="wide" photo={photo({ spot: 'boxNoodles' })} title={t.box}>
        <SiteParts items={BOX.map(({ name, detail, value }) => ({ name: name[lang], detail: detail?.[lang], value: value[lang] }))} note={DELIVERY.box[lang]} />
        <SiteSpecs
          end
          items={[
            { label: t.boil, value: DELIVERY.boil[lang] },
            { label: t.keep, value: DELIVERY.keep[lang] },
          ]}
        />
      </SiteSplit>
      <SiteBand photo={photo({ spot: 'doughBand' })} title={<Lines of={t.dough} />} lead={<Lines of={t.doughLead} />}>
        <SiteWeek days={WEEK.days.map(({ id, label }) => ({ id, label: label[lang] }))} arrive={WEEK.arrive} cutLabel={WEEK.cut[lang]} comeLabel={WEEK.come[lang]} label={t.week} />
      </SiteBand>
      <SiteApply
        id={APPLY_ID}
        photo={photo({ spot: noodle.pick })}
        title={
          <>
            {t.apply}
            <span className="kit-sr">{t.applyMore}</span>
          </>
        }
        price={t.each(won(order.total))}
        cadence={t.cadence}
        facts={[
          { label: t.first, value: arrival.first[lang] },
          { label: t.fee, value: DELIVERY.fee[lang] },
        ]}
        submitLabel={t.submit(won(order.total))}
        done={sent ? { title: t.done(set.label[lang]), body: t.doneBody(arrival.first[lang]), link: { label: t.mine, href: PATH.delivery } } : undefined}
        onSubmit={() => setSent(true)}
      >
        <SiteChoices legend={t.set} kind="stack" {...choice('site-set')} />
        <SiteChoices legend={t.noodle} kind="photo" {...choice('site-noodle')} />
        <SiteChoices legend={t.day} kind="center" {...choice('site-day')} />
      </SiteApply>
      <SiteNotes
        title={<Lines of={t.away} />}
        items={[
          { title: t.skip, body: DELIVERY.skip[lang] },
          { title: t.stop, body: DELIVERY.stop[lang] },
        ]}
      />
      <SiteFaq
        title={
          <>
            {t.faq}
            <span className="kit-sr">{t.faqMore}</span>
          </>
        }
        items={DELIVERY_FAQ.map(({ question, answer }) => ({ question: question[lang], answer: answer[lang] }))}
      />
    </SiteScreen>
  )
}
