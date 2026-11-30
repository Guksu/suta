import { useState } from 'react'
import { AppBar } from '@skills/screen-kit/assets/ScreenKitApp'
import { ProfileRow, SettingsGroup, SettingsRow } from '@skills/screen-kit/assets/ScreenKitSettings'
import { Switch } from '@skills/switch/assets/Switch'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'
import { ShopTabs } from './AppTabs'

/* 설정 — 회색 바탕 · 뒤로 + 제목(20/800) · 프로필 카드(내 정보 수정) · 묶음 이름(15/700) + 흰 둥근 묶음(행 사이 선 없음, 56) ·
 * 맨 아래 글자 링크 · 하단 탭 바. 스위치는 switch 패턴을 행 안에 넣는다. 켜진 스위치는 강조색 토큰(거의 검정) — 받은 브랜드색이 없다 */

type AlertId = 'order' | 'review' | 'promo'
const ALERTS: AlertId[] = ['order', 'review', 'promo']

const COPY = defineCopy({
  ko: {
    back: '뒤로',
    title: '설정',
    name: '김국수',
    phone: '010-****-2817',
    edit: '내 정보 수정',
    alertGroup: '알림',
    alerts: { order: '주문 알림', review: '리뷰 답글 알림', promo: '혜택·이벤트 알림' } as Record<AlertId, string>,
    alertDesc: { order: '접수·조리·픽업 준비를 알려 드려요', promo: '밤 9시부터 아침 8시까지는 보내지 않아요' } as Partial<Record<AlertId, string>>,
    turned: (name: string, on: boolean) => `${name}을 ${on ? '켰어요' : '껐어요'}`,
    payGroup: '결제',
    payment: '결제 수단',
    paymentValue: '카드 2개',
    receipt: '현금영수증',
    receiptValue: '휴대폰 번호',
    appGroup: '앱 설정',
    theme: '화면 테마',
    themeValue: '기기 설정',
    textSize: '글자 크기',
    textSizeValue: '보통',
    helpGroup: '도움말',
    help: '고객센터',
    terms: '약관 및 정책',
    version: '앱 버전',
    versionValue: '3.2.0 최신',
    logout: '로그아웃',
    leave: '탈퇴하기',
  },
  en: {
    back: 'Back',
    title: 'Settings',
    name: 'Alex Kim',
    phone: '010-****-2817',
    edit: 'Edit profile',
    alertGroup: 'Notifications',
    alerts: { order: 'Order updates', review: 'Review replies', promo: 'Offers and events' } as Record<AlertId, string>,
    alertDesc: { order: 'Received, cooking and ready for pickup', promo: 'Never between 9 PM and 8 AM' } as Partial<Record<AlertId, string>>,
    turned: (name: string, on: boolean) => `${name} turned ${on ? 'on' : 'off'}`,
    payGroup: 'Payment',
    payment: 'Payment methods',
    paymentValue: '2 cards',
    receipt: 'Cash receipts',
    receiptValue: 'Phone number',
    appGroup: 'App',
    theme: 'Theme',
    themeValue: 'Match device',
    textSize: 'Text size',
    textSizeValue: 'Default',
    helpGroup: 'Help',
    help: 'Help center',
    terms: 'Terms and policies',
    version: 'App version',
    versionValue: '3.2.0 (latest)',
    logout: 'Log out',
    leave: 'Delete account',
  },
})

export const SettingsScreen = () => {
  const t = COPY[useDemoLang()]
  // 예시 상태는 켜짐·꺼짐을 섞는다 — 모두 켜져 있으면 스위치가 상태로 읽히지 않는다(화면 관례 "설정·마이")
  const [alerts, setAlerts] = useState<Record<AlertId, boolean>>({ order: true, review: true, promo: false })
  const [status, setStatus] = useState('')

  const toggle = ({ id, on }: { id: AlertId; on: boolean }) => {
    setAlerts((previous) => ({ ...previous, [id]: on }))
    setStatus(t.turned(t.alerts[id], on))
  }

  return (
    <div className="kit-screen kit-app kit-canvas skd-app">
      <div className="kit-column">
        <AppBar
          title={t.title}
          size="sub"
          leading={
            <a className="kit-icon-button" href="#/screen-kit" aria-label={t.back}>
              <Icon name="chevron-left" />
            </a>
          }
        />
        <ProfileRow
          name={t.name}
          sub={t.phone}
          avatar={<Icon name="user" size={32} filled />}
          action={
            <a className="kit-profile-action" href="#/screen-kit">
              {t.edit}
            </a>
          }
        />

        <SettingsGroup label={t.alertGroup}>
          {ALERTS.map((id) => (
            <li key={id} className="kit-row">
              <Switch
                className="kit-row-switch"
                label={
                  <>
                    {t.alerts[id]}
                    {t.alertDesc[id] && <span className="kit-row-desc">{t.alertDesc[id]}</span>}
                  </>
                }
                checked={alerts[id]}
                onChange={(on) => toggle({ id, on })}
              />
            </li>
          ))}
        </SettingsGroup>

        <SettingsGroup label={t.payGroup}>
          <SettingsRow label={t.payment} value={t.paymentValue} href="#/screen-kit" />
          <SettingsRow label={t.receipt} value={t.receiptValue} href="#/screen-kit" />
        </SettingsGroup>

        <SettingsGroup label={t.appGroup}>
          <SettingsRow label={t.theme} value={t.themeValue} href="#/screen-kit" />
          <SettingsRow label={t.textSize} value={t.textSizeValue} href="#/screen-kit" />
        </SettingsGroup>

        <SettingsGroup label={t.helpGroup}>
          <SettingsRow label={t.help} href="#/screen-kit" />
          <SettingsRow label={t.terms} href="#/screen-kit" />
          <SettingsRow label={t.version} value={t.versionValue} />
        </SettingsGroup>

        <div className="kit-text-links">
          <button type="button" className="kit-text-link">
            {t.logout}
          </button>
          <a className="kit-text-link kit-text-link-danger" href="#/screen-kit">
            {t.leave}
          </a>
        </div>
        <p className="kit-sr" role="status">
          {status}
        </p>
        <ShopTabs current="my" />
      </div>
    </div>
  )
}
