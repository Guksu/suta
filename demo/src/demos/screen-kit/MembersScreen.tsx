import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { CellSelect, DeskHead, DeskShell, RowMenu } from '@skills/screen-kit/assets/ScreenKitDesk'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'

/* 직원 계정 — 국수집 본점에서 관리자 화면에 들어올 수 있는 사람들. 데스크톱 업무 도구 부품으로만 그린다:
 * 옆 메뉴 224 · 쪽 제목 20/600 + 인원수 · 초대 버튼 하나 · 폭을 정한 표(이름 · 이메일 · 역할 · 마지막 접속 · 행 메뉴).
 * 굵기는 이름만 500, 나머지 칸은 400이다. 역할은 테두리 없이 글자 + 꺾쇠(CellSelect) — 행 열두 개에 상자를 세우지 않는다.
 * 초대만 받은 사람은 이름이 아직 없다: 이름 칸은 "가입 전", 이메일은 한 번만, 마지막 접속 자리에 "초대됨" 칩 하나(이 표의 유일한 칩).
 * 내 역할은 글자다 — 스스로 낮추면 관리자가 없어질 수 있어 이 화면에서 바꾸지 않는다. 휴대폰 틀은 두 줄 행 68 */

type Role = 'admin' | 'manager' | 'staff'
type Seen = { unit: 'now' | 'minute' | 'hour' | 'yesterday' | 'day'; n?: number } | { unit: 'date'; iso: string }
type Member = { id: string; name: { ko: string; en: string } | null; email: string; role: Role; seen: Seen | null }

const START: Member[] = [
  { id: 'm1', name: { ko: '윤미경', en: 'Yoon Mi-kyung' }, email: 'mikyung.yoon@example.com', role: 'admin', seen: { unit: 'now' } },
  { id: 'm2', name: { ko: '권미숙', en: 'Kwon Mi-sook' }, email: 'misook.kwon@example.com', role: 'manager', seen: { unit: 'minute', n: 25 } },
  { id: 'm3', name: { ko: '신동훈', en: 'Shin Dong-hoon' }, email: 'donghoon.shin@example.com', role: 'manager', seen: { unit: 'hour', n: 1 } },
  { id: 'm4', name: { ko: '조경희', en: 'Cho Kyung-hee' }, email: 'kyunghee.cho@example.com', role: 'staff', seen: { unit: 'hour', n: 3 } },
  { id: 'm5', name: { ko: '서민철', en: 'Seo Min-chul' }, email: 'minchul.seo@example.com', role: 'staff', seen: { unit: 'yesterday' } },
  { id: 'm6', name: { ko: '임정아', en: 'Lim Jung-a' }, email: 'junga.lim@example.com', role: 'staff', seen: { unit: 'yesterday' } },
  { id: 'm7', name: { ko: '허윤정', en: 'Heo Yoon-jung' }, email: 'yoonjung.heo@example.com', role: 'staff', seen: { unit: 'day', n: 2 } },
  { id: 'm8', name: { ko: '남궁성진', en: 'Namgung Sung-jin' }, email: 'sungjin.namgung@example.com', role: 'staff', seen: { unit: 'day', n: 3 } },
  { id: 'm9', name: { ko: '송미란', en: 'Song Mi-ran' }, email: 'miran.song@example.com', role: 'staff', seen: { unit: 'day', n: 5 } },
  { id: 'm10', name: { ko: '배진우', en: 'Bae Jin-woo' }, email: 'jinwoo.bae@example.com', role: 'staff', seen: { unit: 'date', iso: '2026-11-20' } },
  { id: 'm11', name: null, email: 'haneul.ryu@example.com', role: 'staff', seen: null },
  { id: 'm12', name: null, email: 'sora.min@example.com', role: 'staff', seen: null },
]
const ME = 'm1'
const ROLES: Role[] = ['admin', 'manager', 'staff']

const COPY = defineCopy({
  ko: {
    brand: '모아 국수 본점',
    navLabel: '직원 화면 관리 메뉴',
    menu: '메뉴 열기',
    nav: { orders: '주문', menu: '메뉴', customers: '고객', members: '직원 계정', settings: '설정' },
    title: '직원 계정',
    count: (n: number) => `${n}명`,
    invite: '직원 초대',
    columns: { name: '이름', email: '이메일', role: '역할', seen: '마지막 접속', more: '더 보기' },
    you: '나',
    pending: '가입 전',
    invited: '초대됨',
    roles: { admin: '관리자', manager: '매니저', staff: '직원' },
    roleOf: (who: string) => `${who} 역할`,
    // 받침에 따라 조사가 달라진다 — 이름에 붙이지 않고 통째로 적는다
    roleDone: (who: string, role: Role) => `${who.includes('@') ? who : `${who} 님`}의 역할을 ${{ admin: '관리자로', manager: '매니저로', staff: '직원으로' }[role]} 바꿨어요`,
    more: (who: string) => `${who} 더 보기`,
    items: { reset: '비밀번호 재설정 메일 보내기', remove: '계정 삭제', resend: '초대 다시 보내기', cancel: '초대 취소' },
    resetDone: (email: string) => `${email} 주소로 재설정 메일을 보냈어요`,
    resendDone: (email: string) => `${email} 주소로 초대를 다시 보냈어요`,
    removeDone: (who: string) => `${who} 님의 계정을 삭제했어요`,
    cancelDone: '초대를 취소했어요',
    undo: '되돌리기',
    seen: (seen: Seen) => {
      if (seen.unit === 'date') return seen.iso.replaceAll('-', '.')
      return { now: '방금 전', minute: `${seen.n}분 전`, hour: `${seen.n}시간 전`, yesterday: '어제', day: `${seen.n}일 전` }[seen.unit]
    },
  },
  en: {
    brand: 'Moa Noodles, main shop',
    navLabel: 'Admin menu, staff',
    menu: 'Open menu',
    nav: { orders: 'Orders', menu: 'Menu', customers: 'Customers', members: 'Staff accounts', settings: 'Settings' },
    title: 'Staff accounts',
    count: (n: number) => `${n}`,
    invite: 'Invite staff',
    columns: { name: 'Name', email: 'Email', role: 'Role', seen: 'Last active', more: 'More' },
    you: 'You',
    pending: 'Not joined yet',
    invited: 'Invited',
    roles: { admin: 'Admin', manager: 'Manager', staff: 'Staff' },
    roleOf: (who: string) => `Role for ${who}:`,
    roleDone: (who: string, role: Role) => `${who} is now ${{ admin: 'an admin', manager: 'a manager', staff: 'staff' }[role]}`,
    more: (who: string) => `More for ${who}`,
    items: { reset: 'Send password reset', remove: 'Delete account', resend: 'Resend invite', cancel: 'Cancel invite' },
    resetDone: (email: string) => `Password reset sent to ${email}`,
    resendDone: (email: string) => `Invite sent again to ${email}`,
    removeDone: (who: string) => `Deleted ${who}’s account`,
    cancelDone: 'Invite cancelled',
    undo: 'Undo',
    seen: (seen: Seen) => {
      if (seen.unit === 'date') return seen.iso
      return { now: 'Just now', minute: `${seen.n} min ago`, hour: `${seen.n} hr ago`, yesterday: 'Yesterday', day: `${seen.n} days ago` }[seen.unit]
    },
  },
})

/** bar — 화면 아래에 보이는 줄로 알릴지(바뀐 값이 칸에 바로 보이면 낭독만). undo — 되돌릴 목록 */
type Notice = { text: string; bar: boolean; undo?: { members: Member[]; id: string } }

export const MembersScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [members, setMembers] = useState(START)
  const [notice, setNotice] = useState<Notice | null>(null)
  const undoRef = useRef<HTMLButtonElement>(null)
  const restoreId = useRef<string | null>(null)
  const tableRef = useRef<HTMLTableElement>(null)

  // 지운 행의 버튼은 사라진다 — 포커스를 되돌리기로, 되돌리면 그 행의 메뉴 버튼으로 옮긴다(문서 처음으로 떨어지지 않게)
  useEffect(
    function 지운뒤포커스() {
      if (notice?.undo) {
        undoRef.current?.focus()
        return
      }
      if (!restoreId.current) return
      tableRef.current?.querySelector<HTMLButtonElement>(`tr[data-member="${restoreId.current}"] .kit-desk-icon`)?.focus()
      restoreId.current = null
    },
    [notice],
  )

  const changeRole = ({ member, who, role }: { member: Member; who: string; role: Role }) => {
    setMembers(members.map((item) => (item.id === member.id ? { ...item, role } : item)))
    setNotice({ text: t.roleDone(who, role), bar: false })
  }

  const remove = ({ member, text }: { member: Member; text: string }) => {
    setMembers(members.filter((item) => item.id !== member.id))
    setNotice({ text, bar: true, undo: { members, id: member.id } })
  }

  const undo = (saved: NonNullable<Notice['undo']>) => {
    setMembers(saved.members)
    restoreId.current = saved.id
    setNotice(null)
  }

  const renderRow = (member: Member) => {
    const who = member.name?.[lang] ?? member.email
    const me = member.id === ME
    return (
      <tr key={member.id} data-member={member.id}>
        <td className="kit-table-name">
          {member.name ? <span className="kit-desk-name">{member.name[lang]}</span> : <span className="kit-desk-pending">{t.pending}</span>}
          {me && (
            <>
              {' '}
              <span className="kit-desk-you">{t.you}</span>
            </>
          )}
        </td>
        <td>
          {/* 좁은 폭에서는 @ 앞에서 먼저 꺾인다 */}
          {member.email.split('@')[0]}
          <wbr />@{member.email.split('@')[1]}
        </td>
        <td>
          {me ? (
            <span className="kit-desk-cell-text">{t.roles[member.role]}</span>
          ) : (
            <CellSelect
              label={t.roleOf(who)}
              value={member.role}
              options={ROLES.map((role) => ({ value: role, label: t.roles[role] }))}
              onChange={(value) => changeRole({ member, who, role: value as Role })}
            />
          )}
        </td>
        <td>
          {member.seen ? (
            t.seen(member.seen)
          ) : (
            <span className="kit-status" data-attention="accent">
              {t.invited}
            </span>
          )}
        </td>
        <td className="kit-desk-menucell">
          <RowMenu
            label={t.more(who)}
            items={
              member.name
                ? [
                    { label: t.items.reset, onSelect: () => setNotice({ text: t.resetDone(member.email), bar: true }) },
                    // 내 계정은 여기서 지우지 않는다
                    ...(me ? [] : [{ label: t.items.remove, onSelect: () => remove({ member, text: t.removeDone(who) }), tone: 'danger' as const }]),
                  ]
                : [
                    { label: t.items.resend, onSelect: () => setNotice({ text: t.resendDone(member.email), bar: true }) },
                    { label: t.items.cancel, onSelect: () => remove({ member, text: t.cancelDone }), tone: 'danger' as const },
                  ]
            }
          />
        </td>
      </tr>
    )
  }

  return (
    <div className="kit-screen kit-desk">
      <DeskShell
        brand={t.brand}
        navLabel={t.navLabel}
        menuLabel={t.menu}
        mainAs="div"
        nav={[
          {
            items: [
              { href: '#/screen-kit', label: t.nav.orders, icon: <Icon name="receipt" size={18} /> },
              { href: '#/screen-kit', label: t.nav.menu, icon: <Icon name="bowl" size={18} /> },
              { href: '#/screen-kit', label: t.nav.customers, icon: <Icon name="user" size={18} /> },
              { href: '#/screen-kit', label: t.nav.members, icon: <Icon name="users" size={18} />, current: true },
              { href: '#/screen-kit', label: t.nav.settings, icon: <Icon name="settings" size={18} /> },
            ],
          },
        ]}
      >
        <DeskHead
          title={t.title}
          count={t.count(members.length)}
          level={2}
          actions={
            <button type="button" className="kit-button">
              <Icon name="plus" size={16} strokeWidth={2} />
              {t.invite}
            </button>
          }
        />
        <table ref={tableRef} className="kit-table kit-desk-table" data-narrow="menu">
          <colgroup>
            <col style={{ '--kit-desk-col': '168px' } as CSSProperties} />
            <col />
            <col style={{ '--kit-desk-col': '128px' } as CSSProperties} />
            <col style={{ '--kit-desk-col': '136px' } as CSSProperties} />
            <col style={{ '--kit-desk-col': '56px' } as CSSProperties} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">{t.columns.name}</th>
              <th scope="col">{t.columns.email}</th>
              <th scope="col">{t.columns.role}</th>
              <th scope="col">{t.columns.seen}</th>
              <th scope="col" className="kit-desk-menucell">
                <span className="kit-sr">{t.columns.more}</span>
              </th>
            </tr>
          </thead>
          <tbody>{members.map(renderRow)}</tbody>
        </table>
        {/* 낭독 영역은 늘 있어야 바뀐 글자가 읽힌다 — 보일 것이 없으면 낭독 전용으로 둔다 */}
        <div className={notice?.bar ? 'kit-desk-notice' : 'kit-sr'}>
          <span role="status">{notice?.text}</span>
          {notice?.undo && (
            <button ref={undoRef} type="button" className="kit-desk-text-button" onClick={() => notice.undo && undo(notice.undo)}>
              {t.undo}
            </button>
          )}
        </div>
      </DeskShell>
    </div>
  )
}
