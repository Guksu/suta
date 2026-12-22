import { useState } from 'react'
import { TONE_PRESETS, type TonePresetId } from '@skills/layout-principles/assets/tonePresets'
import '@skills/layout-principles/assets/tone-presets.css'
import { defineCopy, useDemoLang } from '../../demoLang'
import './tone-presets-showcase.css'

const PRESET_IDS: TonePresetId[] = ['warm-everyday', 'clean-product', 'editorial-calm', 'crisp-commerce']
const TIME_SLOTS = ['12:00', '12:30', '13:00', '13:30'] as const

const COPY = defineCopy({
  ko: {
    title: '편안한 비주얼 톤 프리셋 4종',
    subtitle: '브랜드색이 없을 때 무조건 흑백에 갇히지 않고, 사진 유무와 화면 성격에 맞는 검증된 톤으로 라이트·다크 온기와 위계를 잡습니다.',
    pickerLabel: '톤 프리셋 선택',
    themeLabel: '화면 밝기',
    light: '라이트',
    dark: '다크',
    asIsLabel: 'AS-IS · 사진 없는 화면에 흑백 강제 (crisp-commerce)',
    toBeLabel: (label: string) => `TO-BE · 편안한 톤 프리셋 (${label})`,
    shopName: '성수동 골목 국수집',
    badge: '지금 웨이팅 3팀',
    waitTime: '예상 대기 약 15분',
    seatLabel: '좌석',
    seats: ['홀 테이블', '창가 바', '상관없음'],
    timeLabel: '방문 시간',
    partyLabel: '인원',
    partyValue: '성인 2명',
    note: '호출 후 5분 안에 입장해 주세요.',
    cta: '자리 예약하기',
    selected: '선택됨',
  },
  en: {
    title: 'Four comfort-first visual tone presets',
    subtitle: 'When no brand color is given, pick a verified tone matched to the screen domain in both light and dark themes instead of forcing sterile monochrome.',
    pickerLabel: 'Choose tone preset',
    themeLabel: 'Appearance',
    light: 'Light',
    dark: 'Dark',
    asIsLabel: 'AS-IS · Monochrome forced on photo-free screen (crisp-commerce)',
    toBeLabel: (label: string) => `TO-BE · Comfort tone preset (${label})`,
    shopName: 'Seongsu Alley Noodles',
    badge: '3 parties waiting',
    waitTime: 'Est. wait 15 min',
    seatLabel: 'Seating',
    seats: ['Main hall', 'Window bar', 'Any seat'],
    timeLabel: 'Visit time',
    partyLabel: 'Party size',
    partyValue: '2 adults',
    note: 'Please arrive within 5 minutes of notification.',
    cta: 'Reserve table',
    selected: 'Selected',
  },
})

const BookingPreview = ({
  tone,
  theme,
  seatIndex,
  timeIndex,
  onSelectSeat,
  onSelectTime,
}: {
  tone: TonePresetId
  theme: 'light' | 'dark'
  seatIndex: number
  timeIndex: number
  onSelectSeat: (index: number) => void
  onSelectTime: (index: number) => void
}) => {
  const lang = useDemoLang()
  const t = COPY[lang]

  return (
    <div className="tp-card-stage" data-suta-tone={tone} data-theme={theme === 'dark' ? 'dark' : undefined}>
      <div className="tp-surface">
        <div className="tp-header">
          <div>
            <p className="tp-kicker">{t.shopName}</p>
            <h3 className="tp-heading">{t.badge}</h3>
            <p className="tp-sub">{t.waitTime}</p>
          </div>
          <span className="tp-pill">{t.partyValue}</span>
        </div>

        <div className="tp-group">
          <span className="tp-label">{t.seatLabel}</span>
          <div className="tp-chips" role="group" aria-label={t.seatLabel}>
            {t.seats.map((seat, idx) => (
              <button
                key={seat}
                type="button"
                className="tp-chip"
                aria-pressed={seatIndex === idx}
                onClick={() => onSelectSeat(idx)}
              >
                {seat}
              </button>
            ))}
          </div>
        </div>

        <div className="tp-group">
          <span className="tp-label">{t.timeLabel}</span>
          <div className="tp-slots" role="group" aria-label={t.timeLabel}>
            {TIME_SLOTS.map((slot, idx) => (
              <button
                key={slot}
                type="button"
                className="tp-slot"
                aria-pressed={timeIndex === idx}
                onClick={() => onSelectTime(idx)}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>

        <p className="tp-note">{t.note}</p>
        <button type="button" className="tp-cta">
          {t.cta}
        </button>
      </div>
    </div>
  )
}

export const TonePresetsShowcase = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [selected, setSelected] = useState<TonePresetId>('warm-everyday')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [seatIndex, setSeatIndex] = useState(0)
  const [timeIndex, setTimeIndex] = useState(1)
  const activePreset = TONE_PRESETS[selected]

  return (
    <section className="lp-example tp-showcase" aria-labelledby="tp-title">
      <div className="lp-example-head">
        <h2 id="tp-title">{t.title}</h2>
        <p>{t.subtitle}</p>
      </div>

      <div className="tp-controls-row">
        <div className="tp-preset-bar" role="group" aria-label={t.pickerLabel}>
          {PRESET_IDS.map((id) => {
            const preset = TONE_PRESETS[id]
            const swatch = theme === 'dark' ? preset.darkTokens['--color-accent'] : preset.tokens['--color-accent']
            return (
              <button
                key={id}
                type="button"
                className="tp-preset-btn"
                aria-pressed={selected === id}
                onClick={() => setSelected(id)}
              >
                <span className="tp-swatch" style={{ background: swatch }} aria-hidden="true" />
                <span>{preset.label[lang]}</span>
              </button>
            )
          })}
        </div>

        <div className="tp-theme-bar" role="group" aria-label={t.themeLabel}>
          <button type="button" className="tp-preset-btn" aria-pressed={theme === 'light'} onClick={() => setTheme('light')}>
            {t.light}
          </button>
          <button type="button" className="tp-preset-btn" aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}>
            {t.dark}
          </button>
        </div>
      </div>

      <p className="tp-fit-note">
        <code>
          data-suta-tone="{activePreset.id}"{theme === 'dark' ? ' data-theme="dark"' : ''}
        </code>{' '}
        — {activePreset.fit[lang]}
      </p>

      <div className="tp-compare-grid">
        <div className="tp-col">
          <p className="tp-col-label">{t.asIsLabel}</p>
          <BookingPreview
            tone="crisp-commerce"
            theme={theme}
            seatIndex={seatIndex}
            timeIndex={timeIndex}
            onSelectSeat={setSeatIndex}
            onSelectTime={setTimeIndex}
          />
        </div>
        <div className="tp-col">
          <p className="tp-col-label" data-highlight="true">
            {t.toBeLabel(activePreset.label[lang])}
          </p>
          <BookingPreview
            tone={selected}
            theme={theme}
            seatIndex={seatIndex}
            timeIndex={timeIndex}
            onSelectSeat={setSeatIndex}
            onSelectTime={setTimeIndex}
          />
        </div>
      </div>
    </section>
  )
}
