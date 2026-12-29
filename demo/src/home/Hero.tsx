import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import type { Lang } from '../i18n'
import { bringToView } from './bringToView'
import { ASKS, HOME_COPY, INSTALL_COMMANDS, runUrl, type AskId } from './homeCopy'
import { RichText } from './RichText'
import { Stage } from './Stage'
import { CALM, useMedia } from './useMedia'

const HOME_IMAGES = `${import.meta.env.BASE_URL}home`
/** 이보다 긴 요청은 글자를 조금 줄여 한 줄에 세운다 */
const LONG_ASK = 34
/** 이보다 긴 나머지 요청은 네 줄이 되어 고르는 줄보다 길어진다 */
const LONG_REST = 170

/** 영어 요청문에 한 번 나오는 한글 이름(아침꽃)은 한국어로 읽히게 한다. 결과 화면의 큰 글자와 같은 이름이다 */
const withKorean = ({ text, lang }: { text: string; lang: Lang }): ReactNode =>
  lang === 'ko'
    ? text
    : text.split(/([가-힣]+)/).map((part, index) =>
        index % 2 ? (
          <span key={index} lang="ko">
            {part}
          </span>
        ) : (
          part
        ),
      )

/** 요청문의 첫 문장. 고르면 한 글자씩 적히고, 아직 적지 않은 글자도 자리를 차지해 아래 화면이 밀리지 않는다 */
const AskTitle = ({ id, text, typing, lang, onTyped }: { id: AskId; text: string; typing: boolean; lang: Lang; onTyped: () => void }) => {
  // 다 적은 뒤에는 끝이 없는 수로 둔다 — 언어를 바꿔 글이 길어져도 다시 적지 않는다
  const [count, setCount] = useState(typing ? 0 : Infinity)

  useEffect(
    function typeNextLetter() {
      if (count === Infinity) return
      const timer = setTimeout(
        () => {
          const typed = count + 1
          if (typed < text.length) return setCount(typed)
          setCount(Infinity)
          onTyped()
        },
        lang === 'en' ? 11 : 18,
      )
      return () => clearTimeout(timer)
    },
    [count, text, lang, onTyped],
  )

  const shown = Math.min(count, text.length)
  return (
    <h1 id="ask" className={`ask is-${id}${text.length > LONG_ASK ? ' is-long' : ''}`}>
      <span className="sr">{withKorean({ text, lang })}</span>
      <span aria-hidden="true">
        {withKorean({ text: text.slice(0, Math.max(shown - 1, 0)), lang })}
        {shown > 0 && <i className="caret">{text[shown - 1]}</i>}
        <span className="yet">{withKorean({ text: text.slice(shown), lang })}</span>
      </span>
    </h1>
  )
}

type Props = { lang: Lang; asked: AskId; onAsk: (id: AskId) => void; stage: RefObject<HTMLDivElement | null> }

/** 첫 화면 — 적은 말이 제목이고, 바로 아래가 그 말로 나온 화면이다 */
export const Hero = ({ lang, asked, onAsk, stage }: Props) => {
  const t = HOME_COPY[lang]
  const text = t.asks[asked]
  const web = ASKS.find((ask) => ask.id === asked)?.web
  const calm = useMedia(CALM)
  const picks = useRef<HTMLDivElement>(null)
  // 고른 뒤에만 한 글자씩 적는다. 처음 열었을 때는 다 적힌 채로 보인다
  const [picked, setPicked] = useState(false)
  // 적는 동안에는 읽지 않고, 다 적은 다음 한 번만 읽어 준다
  const [told, setTold] = useState<AskId | null>(null)

  const pick = ({ id, button }: { id: AskId; button: HTMLElement }) => {
    if (id === asked) return
    setPicked(true)
    setTold(calm ? id : null)
    onAsk(id)
    // 폰에서는 고르는 줄이 옆으로 넘친다. 고른 것이 보이는 자리로 데려온다
    bringToView({ row: picks.current, item: button, calm })
  }

  return (
    <section className="hero" aria-labelledby="ask">
      <div className="hero-words">
        <div className="hero-ask">
          <AskTitle key={asked} id={asked} text={text.ask} typing={picked && !calm} lang={lang} onTyped={() => setTold(asked)} />
          <p className="phone-note">
            {t.phoneNote} <a href="#ask-rest">{t.seeAll}</a>
          </p>
        </div>
        <div className="hero-row">
          <p className={`ask-rest${text.rest.length > LONG_REST ? ' is-long' : ''}`} id="ask-rest" tabIndex={-1}>
            <RichText text={text.rest} />
            {t.translated && ` ${t.translated}`}
          </p>
          <div className="picks" role="group" aria-label={t.picksLabel} ref={picks}>
            {ASKS.map(({ id }) => (
              <button key={id} type="button" className="pick" aria-pressed={id === asked} onClick={(event) => pick({ id, button: event.currentTarget })}>
                <img src={`${HOME_IMAGES}/t-${id}.webp`} width={264} height={176} alt="" />
                {t.asks[id].name}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="sr" role="status">
        {told === asked ? withKorean({ text: text.ask, lang }) : ''}
      </p>
      <Stage asked={asked} lang={lang} calm={calm} boxRef={stage} />
      <div className="hero-note">
        <div className="hero-made">
          <p className="stage-say">
            {/* 결과 화면은 어느 언어에서 열어도 한국어다 */}
            <a href={runUrl(asked)} target="_blank" rel="noopener" hrefLang="ko">
              {web ? t.openWeb : t.openApp}
            </a>
            {text.say && <span>{text.say}</span>}
          </p>
          <p>{t.made}</p>
        </div>
        <pre className="hero-cmd" role="group" tabIndex={0} aria-label={t.commandsLabel}>
          <code>{INSTALL_COMMANDS}</code>
        </pre>
      </div>
    </section>
  )
}
