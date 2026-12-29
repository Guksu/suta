import { useEffect, useRef, useState } from 'react'
import { Icon } from '@skills/layout-principles/assets/Icon'
import type { Lang } from '../i18n'
import { bringToView } from './bringToView'
import { DESKS, HOME_COPY, runUrl, type AskId, type DeskId } from './homeCopy'
import { LateImage } from './LateImage'
import { RichText } from './RichText'
import { Scroller } from './Scroller'
import { CALM, useMedia } from './useMedia'

const image = (name: string) => `${import.meta.env.BASE_URL}home/${name}.webp`

const Said = ({ text }: { text: string }) => (
  <blockquote className="said-text">
    <RichText text={text} />
  </blockquote>
)

/** 어느 요청의 결과인지와 그 화면을 여는 길. 바로 아래가 그 요청문의 한 문장이다 */
const From = ({ id, lang }: { id: AskId; lang: Lang }) => {
  const t = HOME_COPY[lang]
  const { name } = t.asks[id]
  return (
    <p className="from">
      <span>{name}</span>
      <a href={runUrl(id)} target="_blank" rel="noopener" hrefLang="ko">
        {t.openHere}
        <span className="sr"> {name}</span>
      </a>
    </p>
  )
}

/** 앱 셋 — 옆으로 넘기고, 앞뒤 단추로 하나씩 건넌다 */
const Apps = ({ lang }: { lang: Lang }) => {
  const t = HOME_COPY[lang]
  const calm = useMedia(CALM)
  const row = useRef<HTMLDivElement>(null)
  const [ends, setEnds] = useState({ start: true, end: false })

  const measureEnds = () => {
    const box = row.current
    if (box) setEnds({ start: box.scrollLeft < 2, end: box.scrollLeft >= box.scrollWidth - box.clientWidth - 2 })
  }

  useEffect(function followWindow() {
    measureEnds()
    window.addEventListener('resize', measureEnds)
    return () => window.removeEventListener('resize', measureEnds)
  }, [])

  const go = (step: 1 | -1) => {
    const box = row.current
    if (!box) return
    const starts = [...box.children].map((child) => (child as HTMLElement).offsetLeft - (box.children[0] as HTMLElement).offsetLeft)
    const gaps = starts.map((start) => Math.abs(start - box.scrollLeft))
    const next = Math.min(Math.max(gaps.indexOf(Math.min(...gaps)) + step, 0), starts.length - 1)
    box.scrollTo({ left: starts[next], behavior: calm ? 'instant' : 'smooth' })
  }

  const apps: { id: AskId; said: string; shots: { name: string; alt: string }[] }[] = [
    { id: 'book', said: t.quoteBook, shots: [{ name: 'book-1', alt: t.altBook[0] }, { name: 'book-3', alt: t.altBook[1] }] },
    { id: 'swim', said: t.quoteSwim, shots: [{ name: 'swim-1', alt: t.altSwim[0] }, { name: 'swim-3', alt: t.altSwim[1] }] },
    { id: 'dog', said: t.quoteDog, shots: [{ name: 'dog-1', alt: t.altDog[0] }, { name: 'dog-2', alt: t.altDog[1] }] },
  ]

  return (
    <div className="apps">
      <div className="apps-head">
        <h3 className="h-sec">{t.apps}</h3>
        <div className="arrows">
          {/* 끝에 닿아도 disabled로 두지 않는다 — 초점이 사라지면 키보드로 누르던 자리를 잃는다 */}
          <button type="button" aria-label={t.appBefore} aria-disabled={ends.start} onClick={() => ends.start || go(-1)}>
            <Icon name="chevron-left" size={24} />
          </button>
          <button type="button" aria-label={t.appAfter} aria-disabled={ends.end} onClick={() => ends.end || go(1)}>
            <Icon name="chevron-right" size={24} />
          </button>
        </div>
      </div>
      <Scroller className="apps-row" label={t.appsLabel} boxRef={row} onScroll={measureEnds}>
        {apps.map(({ id, said, shots }) => (
          <article key={id}>
            <From id={id} lang={lang} />
            <Said text={said} />
            <div className="two-up">
              {shots.map(({ name, alt }) => (
                <LateImage key={name} src={image(name)} width={780} height={1688} alt={alt} />
              ))}
            </div>
          </article>
        ))}
      </Scroller>
    </div>
  )
}

const Desk = ({ lang }: { lang: Lang }) => {
  const t = HOME_COPY[lang]
  const [desk, setDesk] = useState<DeskId>(DESKS[0])
  const calm = useMedia(CALM)
  const tabs = useRef<HTMLDivElement>(null)
  const view = useRef<HTMLDivElement>(null)
  const [, alt] = t.desks[desk]

  const pick = ({ id, tab }: { id: DeskId; tab: HTMLElement }) => {
    setDesk(id)
    bringToView({ row: tabs.current, item: tab, calm })
    if (view.current) view.current.scrollLeft = 0
  }

  return (
    <div className="desk">
      <div className="said-row desk-head">
        <h3 className="h-sec">{t.desk}</h3>
        <p>{t.deskSay}</p>
      </div>
      <div className="desk-tabs" role="group" aria-label={t.desksLabel} ref={tabs}>
        {DESKS.map((id) => (
          <button key={id} type="button" className="text-tab" aria-pressed={id === desk} onClick={(event) => pick({ id, tab: event.currentTarget })}>
            {t.desks[id][0]}
          </button>
        ))}
      </div>
      <Scroller className="desk-view" label={t.deskView} boxRef={view}>
        <LateImage
          className="desk-img"
          sizes="(max-width: 1000px) 1040px, 100vw"
          srcSet={`${image(`d-${desk}`)} 1440w, ${image(`d-${desk}-2x`)} 2400w`}
          src={image(`d-${desk}`)}
          width={1440}
          height={900}
          alt={alt}
        />
      </Scroller>
    </div>
  )
}

/** ① 만든 화면 — 요청문의 말이 화면 어디로 갔는지 */
export const Works = ({ lang }: { lang: Lang }) => {
  const t = HOME_COPY[lang]
  return (
    <section className="works" id="works" aria-labelledby="works-title">
      <article>
        <div className="works-head">
          <h2 id="works-title">{t.worksTitle}</h2>
          <Said text={t.quoteSizes} />
        </div>
        <LateImage
          className="bleed"
          src={image('w-sizes')}
          srcSet={`${image('w-sizes')} 1440w, ${image('w-sizes-2x')} 2160w`}
          sizes="100vw"
          width={1440}
          height={1058}
          alt={t.altSizes}
          phone={{ src: image('w-sizes-phone'), width: 780, height: 2740 }}
        />
      </article>

      <div className="pair">
        <article>
          <From id="clay" lang={lang} />
          <Said text={t.quotePlate} />
          <LateImage src={image('w-plate')} width={1760} height={1143} alt={t.altPlate} phone={{ src: image('w-plate-phone'), width: 780, height: 1330 }} />
        </article>
        <article>
          <From id="oil" lang={lang} />
          <Said text={t.quoteGram} />
          <LateImage src={image('w-gram')} width={760} height={843} alt={t.altGram} />
        </article>
      </div>

      <Apps lang={lang} />
      <Desk lang={lang} />
    </section>
  )
}
