import { useEffect, useRef, useState } from 'react'
import { LandingSay } from '@skills/screen-kit/assets/ScreenKitLandingSections'
import { defineCopy, useDemoLang } from '../../../demoLang'
import { sitePhotoSrc } from '../../../shared/sitePhotos'
import { price as money } from '../siteData'
import { oneOrSeven, Parts } from './ink'
import { num, Paper } from './Papers'
import { ASK, ITEMS, UNITS, VENDORS, slipOn } from './slips'

/* 계산대와 주방에서 생기는 세 장면 — 집게에 쌓인 종이(지금) · 알아볼 수 없는 글씨(물어본다) · 영수증을 찍는 순간(적힌다) */

const COPY = defineCopy({
  ko: {
    say: ['명세서는 하루에 한두 장씩 와요. 냉장고 옆 집게에 꽂아 두었다가 월말에 몰아서 적으면, 대파가 ', '언제 올랐는지는', ' 이미 지난 일이에요.'],
    ask: ['1인지 7인지', '모르겠으면', '물어봐요'],
    askWhy: '새벽에 급하게 쓴 글씨는 사람도 헷갈려요. 짐작해서 적지 않고, 금액 칸과 곱해 본 다음 사장님께 여쭤봐요.',
    askCols: ['품목', '수량'],
    askBig: { size: 290, next: 280, below: 712, squeeze: [1, 1] },
    askGroup: '쪽파 수량',
    unit: (qty: number) => `${qty}단`,
    askFirst: (written: string) => `금액 칸에는 ${written}이라고 적혀 있어요.`,
    right: { sum: '쪽파 7단 × 4,500원, 31,500원.', say: '명세서 금액과 맞아서 이대로 적었어요.' },
    wrong: { sum: '쪽파 1단 × 4,500원, 4,500원.', say: '명세서에는 31,500원이라 27,000원 차이가 나요.' },
    cam: ['계산대 영수증도,', '프린터 명세서도', '찍으면 돼요'],
    camWhy: ['직원은 몇 명을 불러도 요금이 같아서,', '주방에서도 홀에서도 찍어요.'],
    shutter: '영수증 찍어 보기',
    tip: '눌러 보세요',
    receipt: '푸른식자재 계산대 영수증, 12월 23일, 합계 125,500원',
    read: (count: number, total: string) => `${count}줄을 적었어요. 합계 ${total}`,
  },
  en: {
    say: ['One or two notes come in every day. Clip them by the fridge, type them up at month end, and you find out scallions went up ', 'weeks too late.', ''],
    ask: ['Is it a 1', 'or a 7?', 'It asks you'],
    askWhy: 'Notes scribbled at dawn confuse people too. Instead of guessing, it multiplies the line, checks the amount, then asks.',
    askCols: ['Item', 'Qty'],
    // 영어 글자는 한글보다 낮고 길다 — 크게 적되 옆으로 좁혀 품목 칸 안에 들이고, 아랫줄은 종이 끝에서 읽힐 만큼 올린다
    askBig: { size: 205, next: 195, below: 662, squeeze: [0.9, 0.75] },
    askGroup: 'Quantity of chives',
    unit: (qty: number) => (qty === 1 ? '1 bunch' : `${qty} bunches`),
    askFirst: (written: string) => `The amount column says ${written}.`,
    right: { sum: '7 bunches × ₩4,500 is ₩31,500.', say: 'It matches the note, so it went in as is.' },
    wrong: { sum: '1 bunch × ₩4,500 is ₩4,500.', say: 'The note says ₩31,500. That is ₩27,000 off.' },
    cam: ['Till receipts', 'and printouts', 'work too'],
    camWhy: ['Add as many staff as you like', 'for the same price. Snap from', 'the kitchen or the front.'],
    shutter: 'Try taking the photo',
    tip: 'Press it',
    receipt: 'Till receipt from Pureun Foods, December 23, total ₩125,500',
    read: (count: number, total: string) => `Added ${count} lines. Total ${total}`,
  },
})

/* ---------------- 숨 고르는 문장 ---------------- */

export const SaySection = () => {
  const lang = useDemoLang()
  const [before, together, after] = COPY[lang].say
  const hung = [slipOn({ vendor: 'daewon', day: 21 }), slipOn({ vendor: 'pureun', day: 16 }), slipOn({ vendor: 'sungho', day: 24 })]
  return (
    <section className="kit-land-section skd-say" data-face="canvas">
      <LandingSay title={<>{before}<em className="skd-keep">{together}</em>{after}</>} loud />
      <div className="skd-hang" aria-hidden="true">
        {hung.map((slip) => <div key={slip.id} className="skd-hang-sheet"><Paper slip={slip} lang={lang} /></div>)}
        <img src={sitePhotoSrc('land-clip')} alt="" width={440} height={507} loading="lazy" />
      </div>
    </section>
  )
}

/* ---------------- 글씨 확인 — 큰 것은 수량 칸 하나 ---------------- */

const CloseUp = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  return (
    <svg viewBox="0 0 755 650" preserveAspectRatio="xMinYMin slice">
      <g className="skd-close-rule">
        <rect y="96" width="2000" height="3" />
        <rect y="492" width="2000" height="3" />
        <rect x="440" y="28" width="3" height="900" />
        <rect x="722" y="28" width="3" height="900" />
      </g>
      <rect className="skd-close-ink" y="28" width="2000" height="4" />
      <g className="skd-close-cols">
        <text x="220" y="72">{t.askCols[0]}</text>
        <text x="582" y="72">{t.askCols[1]}</text>
      </g>
      <g className="skd-close-pen" filter="url(#skd-ballpen)">
        <text fontSize={t.askBig.size} transform={`rotate(-2 200 360) translate(40 396) scale(${t.askBig.squeeze[0]} 1)`}>{ITEMS.jjokpa.name[lang]}</text>
        <text fontSize={t.askBig.next} transform={`rotate(1 200 600) translate(46 ${t.askBig.below}) scale(${t.askBig.squeeze[1]} 1)`}>{ITEMS.daepa.name[lang]}</text>
        <text x="514" y="706" fontSize="265">5</text>
      </g>
      <path className="skd-close-pen" d={oneOrSeven} filter="url(#skd-ballpen)" />
      <rect className="skd-close-cell" x="451" y="107" width="262" height="378" />
    </svg>
  )
}

export const AskSection = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [picked, setPicked] = useState<number>()
  const won = (amount: number) => money({ amount, lang })
  const answer = picked === 7 ? t.right : t.wrong
  return (
    <section className="skd-ask-one" id="soban-ask" aria-labelledby="soban-ask-title">
      <div className="skd-close" aria-hidden="true"><CloseUp /></div>
      <div className="skd-ask-side">
        <h2 id="soban-ask-title" className="skd-big">{t.ask.map((line) => <span key={line}>{line} </span>)}</h2>
        <p className="skd-why">{t.askWhy}</p>
        <div className="skd-pick" role="group" aria-label={t.askGroup}>
          {[1, 7].map((qty) => (
            <button key={qty} type="button" aria-pressed={picked === qty} onClick={() => setPicked(qty)}>
              <b>{t.unit(qty)}</b>
              <span>{won(ASK.price * qty)}</span>
            </button>
          ))}
        </div>
        <p className="skd-pick-say" role="status">
          {picked === undefined ? t.askFirst(num(ASK.written)) : <><b>{answer.sum}</b> <span>{answer.say}</span></>}
        </p>
      </div>
    </section>
  )
}

/* ---------------- 찍는 순간 — 큰 것은 조리대 위의 영수증 ---------------- */

const SHOT = slipOn({ vendor: 'pureun', day: 23 })
const BEHIND = slipOn({ vendor: 'daewon', day: 24 })
/** 번쩍인 뒤 첫 줄까지, 그리고 줄마다 */
const FIRST = 420
const EACH = 320

export const CamSection = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const won = (amount: number) => money({ amount, lang })
  const [shot, setShot] = useState(0)
  const [step, setStep] = useState<number>()
  const timers = useRef<number[]>([])

  useEffect(function stopTimers() {
    const running = timers.current
    return () => running.forEach((timer) => window.clearTimeout(timer))
  }, [])

  const steps = SHOT.lines.length + 1
  const shoot = () => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current.length = 0
    setShot((count) => count + 1)
    // 움직임을 줄인 사람에게는 번쩍임도 차례도 없이 다 적힌 결과가 그대로 있다
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    setStep(-1)
    for (let index = 0; index <= steps; index += 1) {
      timers.current.push(window.setTimeout(() => setStep(index < steps ? index : undefined), FIRST + index * EACH))
    }
  }

  const written = (index: number) => step === undefined || index <= step
  return (
    <section className="skd-cam" id="soban-cam" aria-labelledby="soban-cam-title">
      <img className="skd-cam-photo" src={sitePhotoSrc('land-counter')} alt="" width={2000} height={933} loading="lazy" />
      <div className="skd-cam-view">
        <div className="skd-cam-stage">
          <div className="skd-cam-back" aria-hidden="true"><Paper slip={BEHIND} lang={lang} /></div>
          <div className="skd-cam-front" role="img" aria-label={t.receipt}><Paper slip={SHOT} lang={lang} hit={step} /></div>
          <span className="skd-cam-frame" aria-hidden="true"><i /><i /><i /><i /></span>
        </div>
        {shot > 0 && <span key={shot} className="skd-flash" aria-hidden="true" />}
        <div className="skd-shutter">
          <span aria-hidden="true">{t.tip}</span>
          <button type="button" aria-label={t.shutter} onClick={shoot}><i /></button>
        </div>
      </div>
      <div className="skd-cam-side">
        <h2 id="soban-cam-title">{t.cam.map((line) => <span key={line}>{line} </span>)}</h2>
        <p className="skd-cam-why"><Parts of={t.camWhy} /></p>
        <ol className="skd-cam-out">
          {SHOT.lines.map(({ item, qty, sum, diff }, index) => (
            <li key={item} data-on={written(index) || undefined}>
              <span>{ITEMS[item].name[lang]}<small>{lang === 'ko' ? `${qty}${UNITS[ITEMS[item].unit].pen.ko}` : `× ${qty}`}</small></span>
              <span>{diff > 0 && <em>+{num(diff)}</em>}{won(sum)}</span>
            </li>
          ))}
          <li data-on={written(SHOT.lines.length) || undefined}>
            <span>{VENDORS[SHOT.vendor].name[lang]}</span>
            <span>{won(SHOT.total)}</span>
          </li>
        </ol>
        <p className="kit-sr" role="status">{shot > 0 && step === undefined ? t.read(SHOT.lines.length, won(SHOT.total)) : ''}</p>
      </div>
    </section>
  )
}
