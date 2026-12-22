import { useState } from 'react'
import { TONE_PRESETS, type TonePresetId } from '@skills/layout-principles/assets/tonePresets'
import '@skills/layout-principles/assets/tone-presets.css'
import { defineCopy, useDemoLang } from '../../demoLang'
import './tone-presets-showcase.css'

const PRESET_IDS: TonePresetId[] = ['warm-everyday', 'clean-product', 'editorial-calm', 'crisp-commerce']
const TIME_SLOTS = ['12:00', '12:30', '13:00', '13:30'] as const

type SemanticState = 'info' | 'success' | 'warning' | 'danger'

const COPY = defineCopy({
  ko: {
    title: '편안한 비주얼 톤 프리셋 4종',
    subtitle: '브랜드색이 없을 때 무조건 흑백에 갇히지 않고, 4단 표면 계층·선 3단계·균일 명도 시맨틱 4종까지 라이트·다크 양쪽으로 온기와 위계를 잡습니다.',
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
    partyValue: '성인 2명',
    statusLabel: '매장 안내 (시맨틱 4종)',
    statuses: [
      { state: 'info' as SemanticState, text: '브레이크 15:00' },
      { state: 'success' as SemanticState, text: '홀 바로 입장' },
      { state: 'warning' as SemanticState, text: '웨이팅 혼잡' },
      { state: 'danger' as SemanticState, text: '창가 바 마감' },
    ],
    note: '호출 후 5분 안에 입장해 주세요.',
    menuSummary: '오늘의 면: 잔치국수 · 비빔국수 · 칼국수 · 손만두',
    viewMenu: '메뉴 보기',
    hideMenu: '안내 보기',
    cta: '자리 예약하기',
  },
  en: {
    title: 'Four comfort-first visual tone presets',
    subtitle: 'Avoid sterile monochrome when no brand color is given: 4-tier surfaces, 3-step lines, and OKLCH-uniform semantic states tuned for light and dark themes.',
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
    partyValue: '2 adults',
    statusLabel: 'Store status (4 semantic tokens)',
    statuses: [
      { state: 'info' as SemanticState, text: 'Break 15:00' },
      { state: 'success' as SemanticState, text: 'Hall open' },
      { state: 'warning' as SemanticState, text: 'Busy' },
      { state: 'danger' as SemanticState, text: 'Bar full' },
    ],
    note: 'Please arrive within 5 minutes of notification.',
    menuSummary: 'Today: Anchovy-broth · Spicy mixed · Knife-cut noodles · Dumplings',
    viewMenu: 'View menu',
    hideMenu: 'Back to notice',
    cta: 'Reserve table',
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
    <div className="tp-card-stage" data-suta-tone={tone} data-theme={theme === 'dark' ? 'dark' : undefined}>
      {/* layout-audit-ignore: nested-card — 프리셋 비교를 위해 페이지 바탕(canvas) 틀 안에 카드(surface)를 올린 시연이다 */}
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

        <div className="tp-group">
          <span className="tp-label">{t.statusLabel}</span>
          <div className="tp-status-row">
            {t.statuses.map((item) => (
              <span key={item.state} className="tp-sem" data-state={item.state}>
                <StatusIcon state={item.state} />
                <span>{item.text}</span>
              </span>
            ))}
          </div>
        </div>

        {/* layout-audit-ignore: nested-card — 카드(surface) 안의 안내 칸(surface-subtle) 4단 표면 계층 시연이다 */}
        <p className="tp-note">{menuOpen ? t.menuSummary : t.note}</p>

        <div className="tp-actions">
          <button type="button" className="tp-outline-btn" aria-pressed={menuOpen} onClick={onToggleMenu}>
            {menuOpen ? t.hideMenu : t.viewMenu}
          </button>
          <button type="button" className="tp-cta">
            {t.cta}
          </button>
        </div>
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
          <p className="tp-col-label">{t.asIsLabel}</p>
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
            {t.toBeLabel(activePreset.label[lang])}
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
    </section>
  )
}
