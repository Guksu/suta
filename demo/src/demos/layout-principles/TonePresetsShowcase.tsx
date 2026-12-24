import { useState } from 'react'
import { Icon as LineIcon } from '@skills/layout-principles/assets/Icon'
import { TONE_PRESETS, type TonePresetId } from '@skills/layout-principles/assets/tonePresets'
import '@skills/layout-principles/assets/tone-presets.css'
import { defineCopy, useDemoLang } from '../../demoLang'
import './tone-presets-showcase.css'

const PRESET_IDS: TonePresetId[] = ['clean-product', 'editorial-calm', 'crisp-commerce']
const TIME_SLOTS = ['12:00', '12:30', '13:00', '13:30'] as const

type SemanticState = 'info' | 'success' | 'warning' | 'danger'

const COPY = defineCopy({
  ko: {
    title: '톤 프리셋 3종',
    subtitle: '브랜드색을 받지 않았을 때 고르는 색 한 벌입니다. 근거가 없으면 맑은 파랑(clean-product)이고, 받은 사진이 색을 채우는 상품 화면만 흑백(crisp-commerce)입니다. 세 벌 모두 라이트·다크에서 글자 대비가 4.5:1을 넘습니다.',
    pickerLabel: '톤 프리셋 선택',
    themeLabel: '화면 밝기',
    light: '라이트',
    dark: '다크',
    compareLabel: '비교 · 사진이 없는 화면에 흑백을 고르면 (crisp-commerce)',
    pickedLabel: (label: string) => `고른 프리셋 · ${label}`,
    screenTitle: '자리 예약',
    shopName: '성수동 골목 국수집',
    badge: '지금 웨이팅 3팀',
    waitTime: '예상 대기 약 15분',
    seatLabel: '좌석',
    seats: ['홀 테이블', '창가 바', '상관없음'],
    timeLabel: '방문 시간',
    statusLabel: '상태 색 4종',
    statusNote: '예외를 알릴 때만 씁니다. 정상 상태는 색 없이 글자로 적습니다. 색만으로 뜻을 전하지 않게 아이콘과 글자를 함께 둡니다.',
    statuses: [
      { state: 'info' as SemanticState, text: '안내' },
      { state: 'success' as SemanticState, text: '완료' },
      { state: 'warning' as SemanticState, text: '주의' },
      { state: 'danger' as SemanticState, text: '오류' },
    ],
    note: '예약 시간 10분 전부터 들어올 수 있어요.',
    menuSummary: '오늘의 면: 잔치국수 · 비빔국수 · 칼국수 · 손만두',
    viewMenu: '메뉴 보기',
    hideMenu: '안내 보기',
    cta: '자리 예약하기',
  },
  en: {
    title: 'Three tone presets',
    subtitle: 'Color sets for when no brand color is given. Without other evidence, use clear blue (clean-product). Use monochrome (crisp-commerce) only where the product photos you were given carry the color. All three keep text above 4.5:1 in light and dark.',
    pickerLabel: 'Choose tone preset',
    themeLabel: 'Appearance',
    light: 'Light',
    dark: 'Dark',
    compareLabel: 'For comparison · Monochrome on a screen without photos (crisp-commerce)',
    pickedLabel: (label: string) => `Your pick · ${label}`,
    screenTitle: 'Reserve a table',
    shopName: 'Seongsu Alley Noodles',
    badge: '3 parties waiting',
    waitTime: 'Est. wait 15 min',
    seatLabel: 'Seating',
    seats: ['Main hall', 'Window bar', 'Any seat'],
    timeLabel: 'Visit time',
    statusLabel: 'Four status colors',
    statusNote: 'Use them only to flag an exception. A normal state is plain text with no color. Pair every color with an icon and a word, so meaning never rests on color alone.',
    statuses: [
      { state: 'info' as SemanticState, text: 'Info' },
      { state: 'success' as SemanticState, text: 'Done' },
      { state: 'warning' as SemanticState, text: 'Caution' },
      { state: 'danger' as SemanticState, text: 'Error' },
    ],
    note: 'You can come in from 10 minutes before your time.',
    menuSummary: 'Today: Anchovy-broth · Spicy mixed · Knife-cut noodles · Dumplings',
    viewMenu: 'View menu',
    hideMenu: 'Back to notice',
    cta: 'Reserve',
  },
})

/** 균일 명도 시맨틱 상태는 색만으로 구분되지 않도록 아이콘을 반드시 함께 둔다 */
const StatusIcon = ({ state }: { state: SemanticState }) => {
  if (state === 'info') {
    return (
      <svg className="tp-sem-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="8" cy="8" r="6" />
        <path d="M8 7.5v3.5M8 5.2h.01" />
      </svg>
    )
  }
  if (state === 'success') {
    return (
      <svg className="tp-sem-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="8" cy="8" r="6" />
        <path d="M5.5 8.2 7.2 10l3.3-3.6" />
      </svg>
    )
  }
  if (state === 'warning') {
    return (
      <svg className="tp-sem-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 2.5 14 13H2L8 2.5Z" />
        <path d="M8 6.5v3M8 11.2h.01" />
      </svg>
    )
  }
  return (
    <svg className="tp-sem-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8" cy="8" r="6" />
      <path d="M6 6l4 4M10 6l-4 4" />
    </svg>
  )
}

const BookingPreview = ({
  tone,
  theme,
  seatIndex,
  timeIndex,
  menuOpen,
  onSelectSeat,
  onSelectTime,
  onToggleMenu,
}: {
  tone: TonePresetId
  theme: 'light' | 'dark'
  seatIndex: number
  timeIndex: number
  menuOpen: boolean
  onSelectSeat: (index: number) => void
  onSelectTime: (index: number) => void
  onToggleMenu: () => void
}) => {
  const lang = useDemoLang()
  const t = COPY[lang]

  return (
    <div className="tp-screen" data-suta-tone={tone} data-theme={theme === 'dark' ? 'dark' : undefined}>
      {/* 하위 화면의 머리 — 붙박이 52, 왼쪽 뒤로 + 가운데 제목. 화면 그림이라 뒤로는 모양만 둔다 */}
      <div className="tp-topbar">
        <LineIcon name="chevron-left" />
        <p className="tp-topbar-title">{t.screenTitle}</p>
      </div>

      <div className="tp-section">
        <h3 className="tp-answer">{t.badge}</h3>
        <p className="tp-sub">
          {t.shopName} · {t.waitTime}
        </p>
      </div>

      <div className="tp-section tp-choices">
        <div className="tp-group">
          <span className="tp-label">{t.seatLabel}</span>
          <div className="tp-chips" role="group" aria-label={t.seatLabel}>
            {t.seats.map((seat, idx) => (
              <button key={seat} type="button" className="tp-chip" aria-pressed={seatIndex === idx} onClick={() => onSelectSeat(idx)}>
                {seat}
              </button>
            ))}
          </div>
        </div>
        <div className="tp-group">
          <span className="tp-label">{t.timeLabel}</span>
          <div className="tp-slots" role="group" aria-label={t.timeLabel}>
            {TIME_SLOTS.map((slot, idx) => (
              <button key={slot} type="button" className="tp-slot" aria-pressed={timeIndex === idx} onClick={() => onSelectTime(idx)}>
                {slot}
              </button>
            ))}
          </div>
        </div>
        <p className="tp-note">{menuOpen ? t.menuSummary : t.note}</p>
      </div>

      <div className="tp-actions">
        <button type="button" className="tp-outline-btn" aria-pressed={menuOpen} onClick={onToggleMenu}>
          {menuOpen ? t.hideMenu : t.viewMenu}
        </button>
        <button type="button" className="tp-cta">
          {t.cta}
        </button>
      </div>
    </div>
  )
}

/** 상태 색은 화면 안에 네 개를 늘어놓지 않는다 — 색 견본이라 화면 그림 밖에 따로 둔다 */
const StatusLegend = ({ tone, theme }: { tone: TonePresetId; theme: 'light' | 'dark' }) => {
  const t = COPY[useDemoLang()]
  return (
    <div className="tp-legend">
      <p className="tp-col-label" data-highlight="true">
        {t.statusLabel}
      </p>
      <p className="tp-fit-note">{t.statusNote}</p>
      <div className="tp-status-row" data-suta-tone={tone} data-theme={theme === 'dark' ? 'dark' : undefined}>
        {t.statuses.map((item) => (
          <span key={item.state} className="tp-sem" data-state={item.state}>
            <StatusIcon state={item.state} />
            <span>{item.text}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export const TonePresetsShowcase = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [selected, setSelected] = useState<TonePresetId>('clean-product')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [seatIndex, setSeatIndex] = useState(0)
  const [timeIndex, setTimeIndex] = useState(1)
  const [menuOpen, setMenuOpen] = useState(false)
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
          <p className="tp-col-label">{t.compareLabel}</p>
          <BookingPreview
            tone="crisp-commerce"
            theme={theme}
            seatIndex={seatIndex}
            timeIndex={timeIndex}
            menuOpen={menuOpen}
            onSelectSeat={setSeatIndex}
            onSelectTime={setTimeIndex}
            onToggleMenu={() => setMenuOpen((prev) => !prev)}
          />
        </div>
        <div className="tp-col">
          <p className="tp-col-label" data-highlight="true">
            {t.pickedLabel(activePreset.label[lang])}
          </p>
          <BookingPreview
            tone={selected}
            theme={theme}
            seatIndex={seatIndex}
            timeIndex={timeIndex}
            menuOpen={menuOpen}
            onSelectSeat={setSeatIndex}
            onSelectTime={setTimeIndex}
            onToggleMenu={() => setMenuOpen((prev) => !prev)}
          />
        </div>
      </div>

      <StatusLegend tone={selected} theme={theme} />
    </section>
  )
}
