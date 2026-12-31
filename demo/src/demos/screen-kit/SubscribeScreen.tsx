import { useState } from 'react'
import { SiteApply, SiteApplyBar, SiteChoices, SiteFaq, SiteNotice, useSiteOrder } from '@skills/screen-kit/assets/ScreenKitSite'
import { SiteHeroScene } from '@skills/screen-kit/assets/ScreenKitSiteHeroes'
import { SiteAnswer, SiteClosing, SiteDates, SiteNames } from '@skills/screen-kit/assets/ScreenKitSiteSections'
import { defineCopy, useDemoLang } from '../../demoLang'
import type { SiteSpotId } from '../../shared/sitePhotos'
import { ARRIVALS, boilOf, BOX, COOK, COOK_OTHER, DELIVERY, DELIVERY_FAQ, deliveryAfter, PATH, price, SETS, WEEK, weekDay, WEEKLY } from './siteData'
import { sitePhoto, SiteScreen, type SiteFrame } from './siteShell'

/* 생면 정기배송 — 가게의 "삶는 시간"이 집으로 온다: 집에서도 3분.
 * 구역마다 큰 것 하나: 면 뽑는 손(첫 화면) | 3:00이 적힌 상자(상자) | 냄비 위의 0:00에서 3:00까지(삶는 법) | 도착하는 요일(요일) | 고른 국수의 봉지(신청 칸) | 질문 | 집 식탁(닫는 장면). */

const TOP_ID = 'subscribe-top'
const APPLY_ID = 'subscribe-start'

/** 공지 띠와 바닥글의 색 — 가게 홈의 첫 화면·바닥글과 같은 남색이라 두 쪽이 한 가게로 이어진다. 버튼은 거의 검정 그대로다 */
const PANEL = '#2d466b'

const COPY = defineCopy({
  ko: {
    screen: '생면 정기배송',
    notice: '배송 공지',
    title: '집에서도 3분',
    lead: '밤에 뽑은 생면과 육수, 고명을\n새벽에 문 앞에 두고 가요',
    lanes: '세트 고르기',
    weekly: '주 1회',
    aside: '2인 세트, 주 1회',
    box: '상자에는 이렇게 담겨요.\n집에서는 삶기만 하면 돼요.',
    boxLegend: '상자에 담기는 것',
    cook: '면을 넣고 3분',
    weekLegend: '신청하는 요일',
    weekRest: '요일',
    weekTail: '요일에 신청하면',
    weekWhen: (day: string) => `${day}에 신청하면`,
    weekAnswer: (day: string) => [`${day} 새벽`, '7시 전에 와요'],
    weekNote: '저녁 8시에 마감해요. 배송은 화·금 새벽이에요.',
    weekOff: '이번 금요일(1월 1일)은 쉬어서 5일 화요일에 와요',
    boil: (minutes: number) => `${minutes}분`,
    apply: '생면 정기배송',
    each: (price: string) => `한 번에 ${price}`,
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
    faq: '자주 묻는 질문',
    closing: '냉장고에서\n꺼내 3분',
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
    title: 'At home in\u00a03 minutes',
    lead: 'Noodles and broth at your door by 7 am',
    lanes: 'Choose a set',
    weekly: 'Weekly',
    aside: 'Set for two, once a week',
    box: 'Here is what comes in the box.\nAll you do is cook the noodles.',
    boxLegend: 'What’s in a box',
    cook: 'Noodles in,\n3 minutes',
    weekLegend: 'The day you order',
    weekRest: '',
    weekTail: '',
    weekWhen: (day: string) => `Order on ${day}`,
    weekAnswer: (day: string) => [`and it’s here by 7 am`, `on ${day}`],
    weekNote: 'Orders close at 8 pm. We deliver before dawn on Tuesdays and Fridays.',
    weekOff: 'We’re off this Friday, Jan 1, so it comes on Tuesday, Jan 5',
    boil: (minutes: number) => `${minutes} min`,
    apply: 'Fresh noodle delivery',
    each: (price: string) => `${price} a box`,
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
    faq: 'Common questions',
    closing: 'Fridge to table\nin 3 minutes',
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
  // 넓은 화면은 두 줄로 꺾고, 폰은 폭이 되는 대로 흐른다 — 태블릿에서 둘째 줄이 면 위로 내려가지 않게
  const [lead, leadMore] = t.lead.split('\n')
  const photo = ({ spot, alt }: { spot: SiteSpotId; alt?: string }) => sitePhoto({ spot, lang, frame, alt })

  // 고르는 칸의 영어 이름은 묶음 제목이 First noodles라 앞 낱말만 쓴다 — 사진 칸이 좁아 두 줄로 꺾인다
  const order = useSiteOrder({
    groups: [
      { name: 'site-set', options: SETS.map(({ value, label, people, amount }) => ({ value, label: label[lang], detail: won(amount), note: t.perPerson(won(amount / people)), price: amount })) },
      { name: 'site-noodle', options: WEEKLY.map(({ value, name, thumb }) => ({ value, label: lang === 'ko' ? name.ko : name.en.replace(' noodles', ''), detail: t.boil(boilOf(value)?.minutes ?? 3), photo: photo({ spot: thumb, alt: '' }) })) },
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
      over
      panel={PANEL}
      action={sent ? undefined : { label: t.submit(won(SETS[0].amount)), href: `#${APPLY_ID}` }}
      footer={{ note: DELIVERY.phone[lang] }}
      notice={
        <SiteNotice webOnly={DELIVERY.noticeWeb[lang]} label={t.notice}>
          {DELIVERY.notice[lang]}
        </SiteNotice>
      }
      // 신청한 뒤에는 폰 바도 접는다 — 이미 한 일을 다시 권하지 않는다
      bar={!sent && <SiteApplyBar afterId={TOP_ID} untilId={APPLY_ID} strong={t.from(won(SETS[0].amount))} sub={t.aside} action={{ label: t.barAction }} regionLabel={`${t.screen} ${t.bar}`} />}
    >
      <SiteHeroScene
        id={TOP_ID}
        photo={photo({ spot: 'subscribeHero' })}
        title={t.title}
        lead={
          <>
            {lead} {leadMore && <br className="kit-site-web" />}
            {leadMore}
          </>
        }
        at="22%"
        style={{ '--kit-site-hero-size': 'min(8.75cqi, 14svh, 136px)', '--kit-site-hero-size-phone': 'min(12.3cqi, 72px)', '--kit-site-hero-weight': 700, '--kit-site-hero-track': '-0.03em' }}
        action={{ label: t.submit(won(SETS[0].amount)), href: `#${APPLY_ID}` }}
        lanesLabel={t.lanes}
        lanes={SETS.map(({ value, label, amount }) => ({ name: label[lang], unit: t.weekly, value: won(amount), href: `#${APPLY_ID}`, onClick: () => choice('site-set').onChange(value) }))}
      />
      <SiteNames style={{ '--kit-site-space': '144px', '--kit-site-space-phone': '96px' }} title={t.box} legend={t.boxLegend} items={BOX.map(({ id, name, value, say, spot }) => ({ value: id, name: name[lang], detail: value[lang], say: say[lang], photo: photo({ spot }) }))} />
      <SiteDates
        style={{ '--kit-site-space': '104px', '--kit-site-space-phone': '72px' }}
        title={t.cook}
        photo={photo({ spot: 'cookPot' })}
        days={COOK.map(({ mark, time, note }) => ({ date: time, mark, note: note[lang] }))}
        notes={COOK_OTHER.map(({ label, value }) => ({ label: label[lang], value: value[lang] }))}
      />
      <SiteAnswer
        flip
        style={{ '--kit-site-space': '160px', '--kit-site-space-phone': '104px' }}
        legend={t.weekLegend}
        initial="sat"
        tail={t.weekTail}
        note={t.weekNote}
        photo={photo({ spot: 'weekDoor' })}
        options={WEEK.days.map(({ id, label, full }) => {
          const next = deliveryAfter(id)
          return { value: id, label: label[lang], labelRest: t.weekRest, when: t.weekWhen(full[lang]), answer: t.weekAnswer(weekDay(next.day).full[lang]), extra: next.off && t.weekOff }
        })}
      />
      <SiteApply
        id={APPLY_ID}
        style={{ '--kit-site-space': '112px', '--kit-site-space-phone': '80px' }}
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
      <SiteFaq
        title={
          <>
            {t.faq}
            <span className="kit-sr">{t.faqMore}</span>
          </>
        }
        items={DELIVERY_FAQ.map(({ question, answer }) => ({ question: question[lang], answer: answer[lang] }))}
      />
      <SiteClosing at="start" ink="dark" style={{ '--kit-site-space': '128px', '--kit-site-space-phone': '88px', '--kit-site-closing-size': 'min(7.4cqi, 110px)', '--kit-site-closing-size-phone': lang === 'ko' ? 'min(15.4cqi, 72px)' : 'min(13cqi, 64px)' }} title={t.closing} photo={photo({ spot: 'subscribeClosing' })} action={sent ? { label: t.mine, href: PATH.delivery } : { label: t.submit(won(order.total)), href: `#${APPLY_ID}` }} />
    </SiteScreen>
  )
}
