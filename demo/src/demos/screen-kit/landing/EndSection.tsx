import { Fragment, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { LandingClosing, LandingEndFooter, LandingSignRow } from '@skills/screen-kit/assets/ScreenKitLandingSections'
import { defineCopy, useDemoLang } from '../../../demoLang'
import { SHOP } from '../siteData'
import { Hand, Parts, Seal, Stamp } from './ink'
import { loadMorePen, penCovers, penNeedsMore } from './penGlyphs'

/* 닫는 장면 — 첫 화면의 명세서가 신청서로 돌아온다. 우리가 보내는 명세서도 한 줄이고, 요금이 곧 그 줄이다.
 * 신청 칸에 적는 가게 이름이 위의 "귀하" 앞에 볼펜으로 적히고, 보내면 빈 줄에 "개시" 도장이 찍힌다.
 * 한 줄에는 한 글꼴만 쓴다 — 볼펜 글꼴에 없는 글자가 섞인 이름은 그 줄 전체가 명조로 바뀐다 */

const COPY = defineCopy({
  ko: {
    title: '저희 명세서는\n한 줄이에요',
    lead: ['한 달 19,000원, 처음 30일은 무료예요.', '직원이 몇 명이든 값은 같고,', '웹과 폰에서 같은 장부를 봐요.'],
    slip: '거래명세표',
    copy: '공급받는자 보관용',
    date: '2026년 12월 26일',
    noName: '사장님 가게',
    dear: '귀하',
    from: '공급자',
    seal: '소반\n장부',
    where: '웹 · 폰',
    cols: ['월일', '품목', '수량', '단가', '금액', '비고'],
    row: ['1/25', '소반장부 한 달', '1', '19,000', '19,000', '처음 30일 무료'],
    rest: '이하 여백',
    open: '개시',
    shop: '가게 이름',
    shopWrong: '가게 이름을 적어 주세요',
    tel: '휴대폰 번호',
    telWrong: '휴대폰 번호를 끝까지 적어 주세요',
    start: '30일 무료로 시작하기',
    done: (shop: string) => `${shop} 장부를 열었어요`,
    sent: '앱을 받을 주소를 문자로 보냈어요',
    again: '고쳐 적기',
    fine: ['오늘 시작하면 1월 25일에 처음 결제해요.', '그 전에 그만두면 돈을 내지 않아요.'],
    brandLinks: '소반장부 바로 가기',
    links: ['글씨 확인', '장부', '단가 알림', '요금'],
    help: ['고객센터 평일 오전 9시 ~ 오후 6시', 'help@soban.example'],
    policies: ['이용약관', '개인정보처리방침'],
    policiesLabel: '소반장부 약관',
    /* layout-audit-ignore: meta-copy — 실제로 있는 서비스로 읽히지 않게 견본임을 알려야 한다 */
    legal: '견본으로 그린 화면이에요. 소반장부와 명세서의 거래처, 값은 모두 지어낸 것이에요.',
  },
  en: {
    title: 'Our own bill\nis one line',
    lead: ['₩19,000 a month, first 30 days free.', 'Same price for any number of staff,', 'same books on web and phone.'],
    slip: 'DELIVERY NOTE',
    copy: 'Customer copy',
    date: 'Dec 26 2026',
    noName: 'Your shop',
    dear: '',
    from: 'FROM',
    seal: 'SO',
    where: 'Web and phone',
    cols: ['Date', 'Item', 'Qty', 'Price', 'Amount', 'Note'],
    row: ['1/25', 'Soban, 1 month', '1', '19,000', '19,000', '30 days free'],
    rest: 'Nothing else',
    open: 'OPEN',
    shop: 'Shop name',
    shopWrong: 'Enter your shop name',
    tel: 'Mobile number',
    telWrong: 'Enter the whole number',
    start: 'Start free for 30 days',
    done: (shop: string) => `The books for ${shop} are open`,
    sent: 'We texted you a link to get the app',
    again: 'Edit',
    fine: ['Start today, pay from January 25.', 'Stop before then and you pay nothing.'],
    brandLinks: 'Soban Orders links',
    links: ['Handwriting', 'Books', 'Price alerts', 'Pricing'],
    help: ['Support, weekdays 9 am to 6 pm', 'help@soban.example'],
    policies: ['Terms', 'Privacy policy'],
    policiesLabel: 'Soban Orders policies',
    /* layout-audit-ignore: meta-copy — 실제로 있는 서비스로 읽히지 않게 견본임을 알려야 한다 */
    legal: 'This is a sample page. Soban Orders, the suppliers and the prices on the notes are made up.',
  },
})

const BRAND = { ko: '소반장부', en: 'Soban Orders' }
export const SPOTS = ['#soban-ask', '#soban-book', '#soban-price', '#soban-start']

/** 보낸 결과가 보이는 동안에만 도장이 찍혀 있다 — 고쳐 적으러 돌아가면 도장도 걷힌다 */
const Sent = ({ shop, onOpen }: { shop: string; onOpen: (open: boolean) => void }) => {
  const t = COPY[useDemoLang()]
  const said = t.done(shop)
  useEffect(
    function stampWhileSent() {
      onOpen(true)
      return () => onOpen(false)
    },
    [onOpen],
  )
  return (
    <span className="skd-sent">
      <span className="kit-sr">{said}. </span>
      <span aria-hidden="true">
        {penCovers(said) ? said.split(' ').map((word, index) => <Fragment key={index}><Hand salt={index}>{word}</Hand> </Fragment>) : <Hand>{said}</Hand>}
      </span>
      <small>{t.sent}</small>
    </span>
  )
}

export const EndSection = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [shop, setShop] = useState<string>(SHOP.name[lang])
  const [open, setOpen] = useState(false)

  // 신청 줄은 제 값을 스스로 들고 있다 — 적는 대로 위의 이름도 바뀌게 올라오는 입력만 듣는다
  const mirror = (event: FormEvent<HTMLDivElement>) => {
    const box = event.target as HTMLInputElement
    if (box.name === 'shop') setShop(box.value)
  }

  /** 신청 칸의 글꼴 — 위 칸의 이름과 같은 손으로 적힌다 */
  const pen = !penCovers(shop) ? 'typed' : penNeedsMore(shop) ? 'more' : undefined

  return (
    <LandingClosing id="soban-start" title={t.title} lead={<Parts of={t.lead} />} fine={<Parts of={t.fine} />} className="skd-end">
      <div className="skd-bill" data-pen={pen} onInput={mirror} onFocus={(event) => event.target instanceof HTMLInputElement && loadMorePen()}>
        <div aria-hidden="true">
          <div className="skd-note-top">
            <span>No.</span>
            <span className="skd-note-no"><Hand>0001</Hand></span>
            <span className="skd-form">{t.slip}</span>
            <span className="skd-bill-copy">{t.copy}</span>
          </div>
          <div className="skd-note-info">
            <div className="skd-note-to">
              <Hand>{t.date}</Hand>
              <span className="skd-bill-shop"><Hand>{shop.trim() || t.noName}</Hand>{t.dear && <b>{t.dear}</b>}</span>
            </div>
            <div className="skd-note-from">
              <span className="skd-note-side">{t.from}</span>
              <Stamp name={BRAND[lang]} seal={t.seal}>{t.where}</Stamp>
            </div>
          </div>
        </div>
        <div className="skd-bill-body">
          <div className="skd-note-r is-head" aria-hidden="true">{t.cols.map((col) => <span key={col}>{col}</span>)}</div>
          <div className="skd-note-r" aria-hidden="true">
            {t.row.map((text, index) => <span key={index} className={index > 1 && index < 5 ? 'is-num' : undefined}><Hand salt={index}>{text}</Hand></span>)}
          </div>
          <div className="skd-bill-rest" aria-hidden="true">
            <svg preserveAspectRatio="none" viewBox="0 0 100 100"><path d="M0 100 100 0" vectorEffect="non-scaling-stroke" /></svg>
            <span><Hand>{t.rest}</Hand></span>
            {open && <Seal className="skd-bill-open">{t.open}</Seal>}
          </div>
          <LandingSignRow
            key={lang}
            fields={[
              { name: 'shop', label: t.shop, value: SHOP.name[lang], autoComplete: 'organization', check: (text) => (text.trim() ? undefined : t.shopWrong) },
              { name: 'tel', label: t.tel, value: '010-0000-0000', type: 'tel', autoComplete: 'tel', check: (text) => (text.replace(/\D/g, '').length >= 10 ? undefined : t.telWrong) },
            ]}
            action={t.start}
            done={(values) => <Sent shop={values.shop.trim()} onOpen={setOpen} />}
            againLabel={t.again}
          />
        </div>
      </div>
    </LandingClosing>
  )
}

export const EndFooter = ({ brand }: { brand: ReactNode }) => {
  const t = COPY[useDemoLang()]
  return (
    <LandingEndFooter
      className="skd-foot"
      face="accent"
      brand={brand}
      brandHref="#soban-top"
      links={t.links.map((label, index) => ({ label, href: SPOTS[index] }))}
      linksLabel={t.brandLinks}
      help={t.help}
      policies={t.policies.map((label, index) => ({ label, href: '#/screen-kit', strong: index === 1 }))}
      policiesLabel={t.policiesLabel}
      legal={t.legal}
    />
  )
}
