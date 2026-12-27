import type { MouseEvent } from 'react'
import { LandingNav } from '@skills/screen-kit/assets/ScreenKitLanding'
import { defineCopy, useDemoLang } from '../../demoLang'
import { BookSection } from './landing/BookSection'
import { AskSection, CamSection, SaySection } from './landing/CounterSections'
import { EndFooter, EndSection, SPOTS } from './landing/EndSection'
import { HeroSection } from './landing/HeroSection'
import { InkFilters } from './landing/ink'
import { PriceSection } from './landing/PriceSection'
import './landing/landing-paper.css'
import './landing/landing-base.css'
import './landing/landing-hero.css'
import './landing/landing-counter.css'
import './landing/landing-book.css'
import './landing/landing-price.css'
import './landing/landing-end.css'

/* 소프트웨어 소개 — 가게가 받는 종이 명세서를 찍어 장부로 만드는 "소반장부"(지어낸 이름). 화면 속 가게는 성수 국수집이다.
 * 생각 하나: 종이의 한 줄이 장부의 한 줄이 된다. 첫 화면은 두 줄을 같은 높이로 맞물리고, 끝의 신청서도 명세서 한 줄이다.
 * 물건을 파는 가게의 소개는 사진이 주인공인 SubscribeScreen이고, 이 화면은 제품이 무엇을 하는지 보여 줘야 하는 소프트웨어의 소개다.
 * 자료와 셈은 landing/slips.ts 하나에서 나온다 */

const COPY = defineCopy({
  ko: { brand: '소반장부', nav: '소반장부 주요 메뉴', links: ['글씨 확인', '장부', '단가 알림', '요금'], start: '시작하기', startWide: '30일 무료로 시작' },
  en: { brand: 'Soban Orders', nav: 'Soban Orders main', links: ['Handwriting', 'Books', 'Price alerts', 'Pricing'], start: 'Start free', startWide: 'Start free for 30 days' },
})

/** 소반 — 상판과 휘어진 다리 둘 */
const Mark = () => (
  <svg viewBox="0 0 27 22" width="27" height="22" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
    <path d="M1.600 3.400c0 2.600 1.400 3.900 3.800 3.900h16.200c2.400 0 3.800-1.300 3.800-3.900M7 7.600c.6 4.200-.2 8.200-2.600 12.600M20 7.600c-.6 4.200.2 8.200 2.600 12.600M6.600 13.700h13.800" />
  </svg>
)

/** 이 화면을 굴리는 칸 — 폰 틀이면 틀, 넓은 틀이면 창 */
const scrollerOf = (node: HTMLElement) => {
  let box = node.parentElement
  while (box && box !== document.body && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement
  return box && box !== document.body ? box : document.documentElement
}

export const LandingScreen = () => {
  const t = COPY[useDemoLang()]
  const brand = <><Mark />{t.brand}</>

  // 데모는 주소의 #으로 쪽을 나눈다 — 쪽 안의 링크는 주소를 바꾸지 않고 그 구역으로 데려간다
  const follow = (event: MouseEvent<HTMLElement>) => {
    const link = (event.target as HTMLElement).closest('a')
    const href = link?.getAttribute('href')
    if (!href?.startsWith('#')) return
    event.preventDefault()
    if (!href.startsWith('#soban-')) return
    const target = event.currentTarget.querySelector<HTMLElement>(href)
    if (!target) return
    // 이 화면의 머리는 붙어 있지 않다 — 같은 쪽의 다른 화면이 붙은 머리 몫으로 준 여백(scroll-padding)을 되돌려 구역이 맨 위에 선다
    target.style.scrollMarginTop = `${-(parseFloat(getComputedStyle(scrollerOf(target)).scrollPaddingTop) || 0)}px`
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
    target.tabIndex = -1
    target.focus({ preventScroll: true })
  }

  return (
    <div className="kit-screen skd-land" onClick={follow}>
      <InkFilters />
      <LandingNav
        className="kit-land-nav-over"
        brand={brand}
        brandHref="#soban-top"
        links={t.links.map((label, index) => ({ label, href: SPOTS[index] }))}
        action={
          <a className="kit-button kit-button-small" href="#soban-start">
            <span className="skd-on-phone">{t.start}</span>
            <span className="skd-on-web">{t.startWide}</span>
          </a>
        }
        navLabel={t.nav}
      />
      <HeroSection />
      <SaySection />
      <AskSection />
      <CamSection />
      <BookSection />
      <PriceSection />
      <EndSection />
      <EndFooter brand={brand} />
    </div>
  )
}
