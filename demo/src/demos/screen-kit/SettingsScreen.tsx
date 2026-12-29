import { useState } from 'react'
import { TopBar } from '@skills/screen-kit/assets/ScreenKitApp'
import { ProfileRow, SettingsGroup, SettingsRow } from '@skills/screen-kit/assets/ScreenKitSettings'
import { Switch } from '@skills/switch/assets/Switch'
import { defineCopy, useDemoLang } from '../../demoLang'
import { sitePhotoSrc } from '../../shared/sitePhotos'

/* 사장님 앱의 설정 — 사장님이 여기서 가장 자주 하는 일은 "지금 주문을 받을지 말지" 하나다. 그 스위치가 가장 크다.
 * 상단 바 → 가게(사진 48 + 이름) → 선 → "주문 받기" 큰 스위치 → 띠 한 번 → 묶음 넷(이름 14/500 회색 + 행 56, 묶음 사이는 간격) → 글자 링크.
 * 하위 화면이라 하단 탭 바는 두지 않는다. 스위치는 switch 패턴을 행 안에 넣는다. 켜진 스위치는 강조색 토큰(--color-accent)이다.
 * 주문 받기를 끄면 배달·포장·예약 주문도 함께 멈춘다(잠김 색 + 묶음 이름 옆 한마디). 저마다의 값은 그대로 두어, 다시 켜면 살아난다.
 * 영업 시간·쉬는 날·진행 중인 주문 수는 매출 대시보드(DashboardScreen)와 같은 가게다 */

type SwitchId = 'open' | 'delivery' | 'pickup' | 'preorder' | 'newOrder' | 'review'

const COPY = defineCopy({
  ko: {
    back: '뒤로',
    title: '설정',
    shop: '성수 국수집',
    owner: '김국수 사장님',
    names: { open: '주문 받기', delivery: '배달', pickup: '포장', preorder: '예약 주문', newOrder: '새 주문', review: '새 리뷰' } as Record<SwitchId, string>,
    open: '오늘 21:00까지, 4건 진행 중',
    closed: '새 주문 멈춤, 4건 진행 중',
    desc: { delivery: '3km까지, 15,000원부터', preorder: '하루 전까지 받는 주문', newOrder: '확인할 때까지 소리 반복' } as Partial<Record<SwitchId, string>>,
    turned: (name: string, on: boolean) => `${name} ${on ? '켜짐' : '꺼짐'}`,
    wayGroup: '주문 방식',
    wayPaused: '주문을 받지 않는 동안 멈춤',
    alertGroup: '알림',
    shopGroup: '가게',
    hours: '영업 시간',
    hoursValue: '11:00~21:00',
    dayOff: '쉬는 날',
    dayOffValue: '화요일',
    account: '정산 계좌',
    accountValue: '끝자리 2817',
    staff: '직원',
    staffValue: '3명',
    appGroup: '앱',
    theme: '화면 테마',
    themeValue: '기기 설정',
    textSize: '글자 크기',
    textSizeValue: '보통',
    help: '고객센터',
    terms: '약관 및 정책',
    version: '앱 버전',
    versionValue: '3.2.0 최신',
    logout: '로그아웃',
  },
  en: {
    back: 'Back',
    title: 'Settings',
    shop: 'Seongsu Noodle House',
    owner: 'Owner: Alex Kim',
    names: { open: 'Taking orders', delivery: 'Delivery', pickup: 'Pickup', preorder: 'Pre-orders', newOrder: 'New orders', review: 'New reviews' } as Record<SwitchId, string>,
    open: 'Until 9:00 PM today, 4 in progress',
    closed: 'New orders paused, 4 in progress',
    desc: { delivery: 'Up to 3 km, from ₩15,000', preorder: 'Up to a day ahead', newOrder: 'Repeats until you confirm' } as Partial<Record<SwitchId, string>>,
    turned: (name: string, on: boolean) => `${name} ${on ? 'on' : 'off'}`,
    wayGroup: 'Order types',
    wayPaused: 'Paused while orders are off',
    alertGroup: 'Notifications',
    shopGroup: 'Shop',
    hours: 'Opening hours',
    hoursValue: '11 AM – 9 PM',
    dayOff: 'Closed on',
    dayOffValue: 'Tuesdays',
    account: 'Payout account',
    accountValue: 'Ending in 2817',
    staff: 'Staff',
    staffValue: '3 people',
    appGroup: 'App',
    theme: 'Theme',
    themeValue: 'Match device',
    textSize: 'Text size',
    textSizeValue: 'Default',
    help: 'Help center',
    terms: 'Terms and policies',
    version: 'App version',
    versionValue: '3.2.0 (latest)',
    logout: 'Log out',
  },
})

export const SettingsScreen = () => {
  const t = COPY[useDemoLang()]
  // 예시 상태는 켜짐·꺼짐을 섞는다 — 모두 켜져 있으면 스위치가 상태로 읽히지 않는다(화면 관례 "설정·마이")
  const [on, setOn] = useState<Record<SwitchId, boolean>>({ open: true, delivery: true, pickup: true, preorder: false, newOrder: true, review: false })
  const [status, setStatus] = useState('')

  const toggle = ({ id, next }: { id: SwitchId; next: boolean }) => {
    setOn((previous) => ({ ...previous, [id]: next }))
    setStatus(id === 'open' && !next ? `${t.turned(t.names[id], next)}. ${t.wayGroup}: ${t.wayPaused}` : t.turned(t.names[id], next))
  }
  const row = ({ id, disabled }: { id: SwitchId; disabled?: boolean }) => (
    <li key={id} className="kit-row">
      <Switch
        className="kit-row-switch"
        label={
          <>
            {t.names[id]}
            {t.desc[id] && <span className="kit-row-desc">{t.desc[id]}</span>}
          </>
        }
        checked={on[id]}
        disabled={disabled}
        onChange={(next) => toggle({ id, next })}
      />
    </li>
  )

  return (
    <div className="kit-screen kit-app skd-app">
      <div className="kit-column">
        <TopBar title={t.title} backHref="#/screen-kit" backLabel={t.back} level={2} />
        <ProfileRow name={t.shop} sub={t.owner} photo={sitePhotoSrc('inner-a')} shape="square" href="#/screen-kit" />
        <Switch
          className="kit-row-switch kit-switch-lead"
          label={
            <>
              {t.names.open}
              <span className="kit-row-desc">{on.open ? t.open : t.closed}</span>
            </>
          }
          checked={on.open}
          onChange={(next) => toggle({ id: 'open', next })}
        />
        <div className="kit-band" />

        <SettingsGroup label={t.wayGroup} aside={on.open ? undefined : t.wayPaused}>
          {(['delivery', 'pickup', 'preorder'] as const).map((id) => row({ id, disabled: !on.open }))}
        </SettingsGroup>
        <SettingsGroup label={t.alertGroup}>{(['newOrder', 'review'] as const).map((id) => row({ id }))}</SettingsGroup>
        <SettingsGroup label={t.shopGroup}>
          <SettingsRow label={t.hours} value={t.hoursValue} href="#/screen-kit" />
          <SettingsRow label={t.dayOff} value={t.dayOffValue} href="#/screen-kit" />
          <SettingsRow label={t.account} value={t.accountValue} href="#/screen-kit" />
          <SettingsRow label={t.staff} value={t.staffValue} href="#/screen-kit" />
        </SettingsGroup>
        <SettingsGroup label={t.appGroup}>
          <SettingsRow label={t.theme} value={t.themeValue} href="#/screen-kit" />
          <SettingsRow label={t.textSize} value={t.textSizeValue} href="#/screen-kit" />
          <SettingsRow label={t.help} href="#/screen-kit" />
          <SettingsRow label={t.terms} href="#/screen-kit" />
          <SettingsRow label={t.version} value={t.versionValue} />
        </SettingsGroup>

        <div className="kit-text-links">
          <button type="button" className="kit-text-link">
            {t.logout}
          </button>
        </div>
        <p className="kit-sr" role="status">
          {status}
        </p>
      </div>
    </div>
  )
}
