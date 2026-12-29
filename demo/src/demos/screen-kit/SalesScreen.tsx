import { useEffect, useRef, useState } from 'react'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { clockOf, minutesOf } from '@skills/screen-kit/assets/deskBoard'
import { SearchField } from '@skills/screen-kit/assets/ScreenKitApp'
import { CompareBars, CompareLegend, Trend } from '@skills/screen-kit/assets/ScreenKitDashboard'
import { ChoiceMenu } from '@skills/screen-kit/assets/ScreenKitDesk'
import { LanesBoard, type LaneItem } from '@skills/screen-kit/assets/ScreenKitDeskBoard'
import { BoardFoot, DeskFacts, DeskFrame, DeskLine, DeskStack, DeskSums, DeskWork, Kbd, SideBlock, UndoButton, useFollow, useHotkeys, usePressGate, useUndo, vars } from '@skills/screen-kit/assets/ScreenKitDeskFrame'
import { defineCopy, useDemoLang } from '../../demoLang'
import { daySums, kindOf, PROMISE, salesStart, SEND_AFTER, settle, sinceOf, TIMELINE, type Kind, type RejectWhy, type SalesDesk, type TodoRow } from './salesData'
import { amountOf, BOOKED, discountOf, dueOf, LAST_FRIDAY, listAmount, NOW, soldUntil, TODAY, type Order, type PayId } from './serviceDay'
import { CHANGE, linesText, placeName, span, tinyText } from './serviceText'
import { shortName } from './shopApp'
import { price, SHOP } from './siteData'

/* 오늘 주문 — 계산대 컴퓨터에 가게가 열려 있는 동안 켜 두는 화면이다.
 * 가장 많이 하는 처리 하나는 "멈춘 주문 하나를 푼다"(취소 요청에 답하기 · 늦은 주문을 주방에 부탁하기 · 다 된 포장 건네기),
 * 가장 큰 면의 축은 시각 × 주문이다 — 막대가 시킨 때에서 약속까지 가고, 지금 선에 닿은 것이 다음 손님이다.
 * 매출 숫자는 한 줄로 낮춘다. 영업 중에 이 자리에 앉은 사람은 숫자를 보러 온 것이 아니다. */

const COPY = defineCopy({
  ko: {
    title: '주문',
    nav: ['주문', '별실', '메뉴', '정산', '직원'],
    navLabel: '계산대 메뉴',
    find: '주문 찾기',
    findHint: '번호, 자리, 메뉴',
    date: '12월 18일 금요일',
    seat: '계산대',
    user: '노은결',
    settings: '설정',
    menu: '메뉴 열기',
    keysLabel: '단축키',
    keys: [['↑ ↓', '주문 고르기'], ['Enter', '고른 줄 처리'], ['Ctrl+Enter', '환불하기'], ['Ctrl+Z', '되돌리기'], ['Ctrl+K', '찾기']] as [string, string][],
    kinds: { all: '모두', hall: '홀', togo: '포장', room: '별실' } as Record<Kind, string>,
    filter: '주문 종류',
    undo: '되돌리기',
    todo: (count: number) => (count > 0 ? `지금 손댈 것 ${count}` : '지금 손댈 것이 없어요'),
    since: (minutes: number) => `${minutes}분째`,
    why: {
      cancel: { name: '취소해 달라고 해요', sub: (time: string) => `${time}에 물었어요. 지점을 잘못 골랐대요` },
      late: { name: '약속보다 늦었어요', sub: (time: string, left: string) => `${time}에 시켰어요. ${left} 남았어요` },
      ready: { name: '다 된 포장을 안 가져갔어요', sub: (time: string, pickup: string) => `${time}에 다 됐어요. ${pickup}에 온다고 했어요` },
    },
    ask: (amount: string) => `${amount}을 돌려줄까요?`,
    askSub: (time: string) => `앱 결제를 취소하고 손님에게 알려요. ${time}에 나가요`,
    approve: '승인하기',
    refund: '환불하기',
    stop: '그만두기',
    reject: '거절하기',
    rejectLabel: '거절하는 까닭',
    rejects: { started: '이미 만들기 시작했어요', late: '받아 갈 때가 지났어요' } as Record<RejectWhy, string>,
    kitchen: '주방에 부탁하기',
    handed: '건넸어요',
    did: {
      refunded: (time: string) => `취소했어요. 환불은 ${time}에 나가요`,
      started: (time: string) => `거절했어요. "이미 만들기 시작했어요"를 ${time}에 보내요`,
      late: (time: string) => `거절했어요. "받아 갈 때가 지났어요"를 ${time}에 보내요`,
      asked: (time: string) => `주방에 부탁했어요. ${time}까지 나가요`,
      handed: () => '손님에게 건넸어요',
    } as Record<NonNullable<TodoRow['did']>, (time: string) => string>,
    act: { refunded: '취소', started: '거절', late: '거절', asked: '부탁', handed: '건넴' } as Record<NonNullable<TodoRow['did']>, string>,
    no: (no: number) => `${no}번`,
    sums: { total: '오늘 매출', than: '지난 금요일 이맘때보다', up: '늘어남', down: '줄어듦', count: '주문', average: '한 건 평균', took: '나가는 데 평균' },
    countUnit: (count: number) => `${count}건`,
    board: '열린 주문 시간표',
    until: (minutes: number) => (minutes < 0 ? `${-minutes}분 지남` : minutes === 0 ? '지금' : `${minutes}분 남음`),
    ready: '다 됐어요',
    canceled: '취소함',
    given: '건넴',
    states: { done: '다 됨', now: '만드는 중', booked: '아직 안 넣음', late: '늦음' },
    legend: ['만드는 중', '아직 안 넣음', '약속을 넘긴 만큼'],
    legendLabel: '막대 견본',
    pickLabel: '고른 주문',
    facts: { ordered: '주문', pay: '결제', kitchen: '주방' },
    pays: { card: '카드', app: '앱 결제', cash: '현금' } as Record<PayId, string>,
    ordered: (at: string, due: string) => `${at}, 약속 ${due}`,
    kitchenState: { none: '아직 솥에 안 넣었어요', some: (left: string) => `${left} 남았어요`, done: (time: string) => `${time}에 다 됐어요` },
    receipt: '영수증 뽑기',
    call: '주방에 부탁하기',
    printed: '영수증을 뽑았어요',
    discount: '포장 할인',
    total: '합계',
    hourly: '시간대별 매출',
    chart: '시간대별 매출 막대 그래프',
    names: { now: '오늘', base: '지난 금요일', partial: '12:24까지' },
    hour: (hour: number) => `${hour}시`,
    head: '시간',
    noneYet: '아직 없음',
    man: (amount: number) => (amount === 0 ? '0' : `${amount / 10000}만`),
    emptyKind: '이 종류의 열린 주문이 없어요',
  },
  en: {
    title: 'Orders',
    nav: ['Orders', 'Rooms', 'Menu', 'Closing', 'Staff'],
    navLabel: 'Register menu',
    find: 'Find an order',
    findHint: 'Number, table or dish',
    date: 'Fri, Dec 18',
    seat: 'Register',
    user: 'Eungyeol Noh',
    settings: 'Settings',
    menu: 'Open menu',
    keysLabel: 'Shortcuts',
    keys: [['↑ ↓', 'Pick an order'], ['Enter', 'Handle the picked row'], ['Ctrl+Enter', 'Refund'], ['Ctrl+Z', 'Undo'], ['Ctrl+K', 'Find']],
    kinds: { all: 'All', hall: 'Tables', togo: 'Pickup', room: 'Rooms' },
    filter: 'Order type',
    undo: 'Undo',
    todo: (count) => (count > 0 ? `Needs you now ${count}` : 'Nothing needs you now'),
    since: (minutes) => `${minutes} min`,
    why: {
      cancel: { name: 'wants to cancel', sub: (time) => `Asked at ${time}. Picked the wrong branch` },
      late: { name: 'past its promised time', sub: (time, left) => `Ordered at ${time}. ${left} left` },
      ready: { name: 'ready but not picked up', sub: (time, pickup) => `Ready at ${time}. Due at ${pickup}` },
    },
    ask: (amount) => `Refund ${amount}?`,
    askSub: (time) => `Cancels the app payment. Text at ${time}`,
    approve: 'Approve',
    refund: 'Refund',
    stop: 'Go back',
    reject: 'Decline',
    rejectLabel: 'Reason for declining',
    rejects: { started: 'Already being cooked', late: 'Past the pickup time' },
    kitchen: 'Ask the kitchen',
    handed: 'Handed over',
    did: {
      refunded: (time) => `Canceled. The refund goes out at ${time}`,
      started: (time) => `Declined. "Already being cooked" goes out at ${time}`,
      late: (time) => `Declined. "Past the pickup time" goes out at ${time}`,
      asked: (time) => `Kitchen asked. Out by ${time}`,
      handed: () => 'Handed to the guest',
    },
    act: { refunded: 'cancel', started: 'decline', late: 'decline', asked: 'request', handed: 'handover' },
    no: (no) => `No. ${no}`,
    sums: { total: 'Sales today', than: 'vs last Friday by now', up: 'Up', down: 'Down', count: 'Orders', average: 'Per order', took: 'Average to serve' },
    countUnit: (count) => String(count),
    board: 'Open orders timeline',
    until: (minutes) => (minutes < 0 ? `${-minutes} min over` : minutes === 0 ? 'due now' : `${minutes} min left`),
    ready: 'Ready',
    canceled: 'Canceled',
    given: 'Picked up',
    states: { done: 'ready', now: 'cooking', booked: 'not started', late: 'late' },
    legend: ['Cooking', 'Not started', 'Time over the promise'],
    legendLabel: 'What the bars mean',
    pickLabel: 'Picked order',
    facts: { ordered: 'Ordered', pay: 'Payment', kitchen: 'Kitchen' },
    pays: { card: 'Card', app: 'App', cash: 'Cash' },
    ordered: (at, due) => `${at}, due ${due}`,
    kitchenState: { none: 'Not in the pot yet', some: (left) => `${left} left`, done: (time) => `Ready at ${time}` },
    receipt: 'Print receipt',
    call: 'Ask the kitchen',
    printed: 'Receipt printed',
    discount: 'Pickup discount',
    total: 'Total',
    hourly: 'Sales by hour',
    chart: 'Bar chart of sales by hour',
    names: { now: 'Today', base: 'Last Friday', partial: 'Until 12:24' },
    hour: (hour) => `${hour}:00`,
    head: 'Hour',
    noneYet: 'Not yet',
    man: (amount) => (amount === 0 ? '0' : amount >= 1_000_000 ? `${amount / 1_000_000}M` : `${amount / 1000}k`),
    emptyKind: 'No open orders of this type',
  },
})

const FROM = minutesOf('12:00')
const TO = minutesOf('12:50')
const MARKS = Array.from({ length: 6 }, (_, index) => ({ at: FROM + index * 10, label: clockOf(FROM + index * 10) }))
const KINDS: Kind[] = ['all', 'hall', 'togo', 'room']
const SEND = clockOf(NOW + SEND_AFTER)
/** 열린 주문 열넷이 넘기지 않고 다 보이는 줄 높이 — 창이 높으면 44까지 키운다(456은 줄 밖의 것: 머리·손댈 줄·하루 셈·바닥) */
const ROW = `clamp(32px, (var(--kit-desk-frame-height, 100vh) - 456px) / ${TIMELINE.length}, 44px)`

export const SalesScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const screenRef = useRef<HTMLDivElement>(null)
  const stopRef = useRef<HTMLButtonElement>(null)
  const stackRef = useRef<HTMLDivElement>(null)
  const work = useUndo<SalesDesk>(salesStart)
  const press = usePressGate()
  const desk = work.state
  const [picked, setPicked] = useState(desk.rows[0].no)
  /** 환불할까를 묻는 줄 — 돈이 나가는 일은 한 번에 끝내지 않는다 */
  const [asking, setAsking] = useState<number | null>(null)
  const [kind, setKind] = useState<Kind>('all')
  const [find, setFind] = useState('')
  const [printed, setPrinted] = useState<number | null>(null)

  const orderOf = (no: number) => desk.orders.find((order) => order.no === no)!
  const order = orderOf(picked)
  const off = discountOf(order)
  const left = desk.rows.filter((row) => !row.did)
  const next = left[0]
  const lead = left.find((row) => row.no === picked) ?? next
  const walk = [...desk.rows.map((row) => row.no), ...TIMELINE.filter((no) => !desk.rows.some((row) => row.no === no))]

  const pick = (no: number) => {
    setPicked(no)
    setAsking(null)
  }
  const finish = (no: number, did: NonNullable<TodoRow['did']>) =>
    press(() => {
      work.act(`${t.no(no)} ${t.act[did]}`, (now) => settle({ desk: now, no, did }), String(no))
      const rest = desk.rows.filter((row) => !row.did && row.no !== no)
      pick(rest[0]?.no ?? no)
    })
  const ask = (no: number) =>
    press(() => {
      setPicked(no)
      setAsking(no)
    })
  const main = (row: TodoRow | undefined) => {
    if (!row || row.did) return
    if (row.why === 'cancel') ask(row.no)
    else finish(row.no, row.why === 'late' ? 'asked' : 'handed')
  }
  const undo = () => {
    const back = work.undo()
    if (back?.id) pick(Number(back.id))
  }
  const step = (by: number) => pick(walk[Math.min(Math.max(walk.indexOf(picked) + by, 0), walk.length - 1)])
  const focusFind = () => screenRef.current?.querySelector<HTMLInputElement>('.kit-search-input')?.focus()

  // 초점도 "그만두기"로 — 누르고 있던 Enter가 돈을 내보내지 않는다
  useEffect(
    function 그만두기에초점() {
      if (asking !== null && screenRef.current?.contains(document.activeElement)) stopRef.current?.focus()
    },
    [asking],
  )
  useHotkeys(
    {
      // 채운 버튼과 늘 같은 줄이다 — 끝난 줄이나 시간표의 다른 주문을 보고 있어도 Enter가 죽지 않는다
      Enter: asking === null ? () => main(lead) : undefined,
      'Ctrl+Enter': asking === null ? undefined : () => finish(asking, 'refunded'),
      Escape: asking === null ? undefined : () => setAsking(null),
      'Ctrl+Z': undo,
      ArrowDown: () => step(1),
      ArrowUp: () => step(-1),
      'Ctrl+K': focusFind,
    },
    { within: screenRef },
  )

  useFollow({ ref: stackRef, current: String(picked) })

  const money = (amount: number) => price({ amount, lang })
  const sums = daySums(desk)
  // 지금부터 두 시간 뒤까지만 — 저녁까지 열 칸을 그리면 막대가 실처럼 가늘어지고, 지금 앉은 사람이 준비할 것은 다음 두 시간이다
  const hours = sums.hours.filter(({ hour }) => hour * 60 <= NOW + 120)
  const before = soldUntil({ hours: LAST_FRIDAY, now: NOW })
  const change = ((sums.total - before) / before) * 100
  const undone = (one: Order) => one.lines.filter((line) => !line.done)

  const seen = TIMELINE.map(orderOf).filter((one) => kind === 'all' || kindOf(one) === kind)
  const isOpen = (one: Order) => desk.closed[one.no] === undefined
  const countOf = (one: Kind) => TIMELINE.map(orderOf).filter((each) => isOpen(each) && (one === 'all' || kindOf(each) === one)).length
  const words = find.trim().toLowerCase()
  const hit = (one: Order) => !words || `${one.no} ${placeName({ place: one.place, lang })} ${linesText({ lines: one.lines, lang })}`.toLowerCase().includes(words)

  const bars: LaneItem[] = seen.map((one) => {
    const closed = desk.closed[one.no]
    const due = dueOf(one)
    const base = { id: String(one.no), lane: String(one.no), start: one.at, quiet: !hit(one), what: tinyText({ lines: one.lines, lang }) }
    if (closed === 'canceled') return { ...base, end: NOW, state: 'done' }
    if (one.out !== undefined) return { ...base, end: one.out, state: 'done' }
    if (due < NOW) return { ...base, end: due, state: 'late', what: tinyText({ lines: undone(one), lang }) }
    return { ...base, end: due, state: one.started ? 'now' : 'booked' }
  })

  /** 줄 머리의 말 — 줄은 약속이 가까운 차례다. 값도 약속까지 남은 때라야 차례가 읽힌다 */
  const standing = (one: Order) => {
    const closed = desk.closed[one.no]
    if (closed) return closed === 'canceled' ? t.canceled : t.given
    return one.out !== undefined ? t.ready : t.until(dueOf(one) - NOW)
  }

  const buttonsOf = (row: TodoRow) => {
    // 채운 버튼은 하나 — 고른 줄의 것. 고른 줄이 다 끝난 것이면 다음 줄의 것
    const style = row === lead ? 'kit-button kit-button-small' : 'kit-button kit-button-outline kit-button-small'
    if (row.why !== 'cancel')
      return (
        <button type="button" className={style} onClick={() => main(row)}>
          {row.why === 'late' ? t.kitchen : t.handed}
          {row === lead && <Kbd>Enter</Kbd>}
        </button>
      )
    if (asking === row.no)
      return (
        <>
          <button key="go" type="button" className={style} aria-keyshortcuts="Control+Enter" onClick={() => finish(row.no, 'refunded')}>
            {t.refund}
            <Kbd>Ctrl+Enter</Kbd>
          </button>
          {/* 승인을 누른 손가락 아래에는 그만두기가 온다 — 천천히 두 번 눌러도 돈이 나가지 않는다 */}
          <button ref={stopRef} type="button" className="kit-button kit-button-outline kit-button-small" style={{ minInlineSize: 120 }} onClick={() => setAsking(null)}>
            {t.stop}
          </button>
        </>
      )
    return (
      <>
        <ChoiceMenu
          label={t.rejectLabel}
          className="kit-button kit-button-outline kit-button-small"
          value=""
          srLabel={false}
          onChange={(why) => finish(row.no, why as RejectWhy)}
          options={(['started', 'late'] as const).map((why) => ({ value: why, label: t.rejects[why] }))}
        >
          {t.reject}
        </ChoiceMenu>
        <button key="ask" type="button" className={style} onClick={() => ask(row.no)}>
          {t.approve}
          {row === lead && <Kbd>Enter</Kbd>}
        </button>
      </>
    )
  }

  const todoText = (row: TodoRow) => {
    const one = orderOf(row.no)
    if (row.did) return { name: t.did[row.did](row.did === 'asked' ? clockOf(NOW + PROMISE) : SEND), sub: undefined }
    if (asking === row.no) return { name: t.ask(money(amountOf(one))), sub: t.askSub(SEND) }
    const text = t.why[row.why]
    return { name: text.name, sub: row.why === 'late' ? t.why.late.sub(clockOf(one.at), linesText({ lines: undone(one), lang })) : row.why === 'ready' ? t.why.ready.sub(clockOf(one.out!), clockOf(one.pickup!)) : t.why.cancel.sub(clockOf(one.ask!.at)) }
  }
  return (
    <div ref={screenRef} className="kit-screen kit-desk">
      <DeskFrame
        kind="top"
        mainAs="div"
        brand={SHOP.name[lang]}
        place={SHOP.branch[lang]}
        navLabel={t.navLabel}
        nav={t.nav.map((label, index) => ({ label, current: index === 0, count: index === 0 ? countOf('all') : index === 1 ? BOOKED.filter((one) => one.day === TODAY && one.state !== 'done').length : undefined }))}
        lead={<SearchField label={t.find} placeholder={t.findHint} value={find} onChange={setFind} onSubmit={() => words && seen.some(hit) && pick(seen.find(hit)!.no)} />}
        clock={{ date: t.date, time: clockOf(NOW) }}
        user={{ seat: t.seat, name: t.user }}
        settings={{ label: t.settings, icon: <Icon name="settings" size={20} /> }}
        keys={t.keys}
        keysLabel={t.keysLabel}
        menu={{ label: t.menu, icon: <Icon name="menu" /> }}
      >
        <DeskWork
          title={t.title}
          count={countOf('all')}
          sideLabel={t.pickLabel}
          style={vars({ '--kit-lanes-min': '520px', '--kit-lanes-head': '176px', '--kit-lane-row': ROW, '--kit-lane-row-max': ROW, '--kit-compare-height': '160px', '--kit-compare-bar-width': '12px', '--kit-compare-base-width': '8px' })}
          tools={
            <>
              <div className="kit-chips" role="group" aria-label={t.filter}>
                {KINDS.map((one) => (
                  <button key={one} type="button" className="kit-chip" aria-pressed={kind === one} onClick={() => setKind(one)}>
                    {t.kinds[one]} {countOf(one)}
                  </button>
                ))}
              </div>
              <span className="kit-work-end">
                <UndoButton label={t.undo} onUndo={undo} count={work.count} last={work.last} />
              </span>
            </>
          }
          side={
            <>
              <section className="kit-side" aria-label={t.pickLabel}>
                <p className="kit-pick-name">
                  {t.no(order.no)} <small>{placeName({ place: order.place, pickup: order.pickup, lang })}</small>
                </p>
                <DeskFacts
                  items={[
                    [t.facts.ordered, t.ordered(clockOf(order.at), clockOf(dueOf(order)))],
                    [t.facts.pay, t.pays[order.pay]],
                    [t.facts.kitchen, order.out !== undefined ? t.kitchenState.done(clockOf(order.out)) : order.started ? t.kitchenState.some(linesText({ lines: undone(order), lang })) : t.kitchenState.none, 2],
                  ]}
                />
                <div className="kit-act-more">
                  <button type="button" className="kit-button kit-button-outline" onClick={() => setPrinted(order.no)}>
                    {printed === order.no ? t.printed : t.receipt}
                  </button>
                </div>
              </section>
              <section className="kit-side" data-flush="" aria-label={t.receipt}>
                <ul className="kit-lines">
                  {order.lines.map((line, index) => (
                    <DeskLine key={index} anchor={line.count} name={shortName({ id: line.id, lang })} sub={line.change && CHANGE[line.change][lang]} end={money(listAmount(line))} />
                  ))}
                  {off > 0 && <DeskLine name={t.discount} end={`−${money(off)}`} />}
                  <DeskLine name={<b>{t.total}</b>} end={<b>{money(amountOf(order))}</b>} />
                </ul>
              </section>
              <SideBlock title={t.hourly} bottom>
                <CompareLegend names={t.names} />
                <CompareBars
                  label={t.chart}
                  data={hours.map(({ hour, amount }, index) => ({ label: String(hour), name: t.hour(hour), now: amount, base: LAST_FRIDAY[index].amount }))}
                  names={t.names}
                  partial={1}
                  format={money}
                  axisFormat={t.man}
                  table={{ caption: t.hourly, head: t.head, none: t.noneYet }}
                />
              </SideBlock>
            </>
          }
          foot={<BoardFoot legendLabel={t.legendLabel} legend={[{ mark: 'busy', label: t.legend[0] }, { mark: 'open', label: t.legend[1] }, { mark: 'rest', label: t.legend[2] }]} />}
        >
          <DeskStack boxRef={stackRef}>
            <SideBlock title={t.todo(left.length)} flush>
              <ul className="kit-lines" style={vars({ '--kit-line': '56px', '--kit-line-anchor': '64px' })}>
                {desk.rows.map((row) => {
                  const text = todoText(row)
                  return (
                    <DeskLine
                      key={row.no}
                      id={String(row.no)}
                      anchor={<b className={row.why === 'late' && !row.did ? 'kit-over' : undefined}>{t.since(NOW - sinceOf({ order: orderOf(row.no), why: row.why }))}</b>}
                      name={
                        <>
                          <b>{t.no(row.no)}</b> {placeName({ place: orderOf(row.no).place, lang })}, {text.name}
                        </>
                      }
                      sub={text.sub}
                      done={row.did !== undefined}
                      current={row.no === picked && !row.did}
                      through={row.no === picked || row.did !== undefined}
                      onSelect={() => pick(row.no)}
                      acts={row.did ? undefined : buttonsOf(row)}
                    />
                  )
                })}
              </ul>
            </SideBlock>
            <DeskSums
              items={[
                {
                  label: t.sums.total,
                  value: money(sums.total),
                  sub: (
                    <>
                      {t.sums.than} <Trend dir={change >= 0 ? 'up' : 'down'} spoken={change >= 0 ? t.sums.up : t.sums.down}>{`${Math.abs(change).toFixed(1)}%`}</Trend>
                    </>
                  ),
                },
                { label: t.sums.count, value: t.countUnit(sums.count) },
                { label: t.sums.average, value: money(sums.average) },
                { label: t.sums.took, value: span({ minutes: sums.took, lang }) },
              ]}
            />
            {seen.length === 0 ? (
              <p className="kit-desk-board-none">{t.emptyKind}</p>
            ) : (
              <LanesBoard
                label={t.board}
                axis="rows"
                narrowList
                from={FROM}
                to={TO}
                now={NOW}
                marks={MARKS}
                picked={String(picked)}
                onPick={(id) => pick(Number(id))}
                stateText={t.states}
                items={bars}
                lanes={seen.map((one) => ({
                  id: String(one.no),
                  no: one.no,
                  name: placeName({ place: one.place, lang }),
                  until: standing(one),
                  foot: money(amountOf(one)),
                }))}
              />
            )}
          </DeskStack>
        </DeskWork>
      </DeskFrame>
    </div>
  )
}
