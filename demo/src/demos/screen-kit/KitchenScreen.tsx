import { useRef, useState } from 'react'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { clockOf } from '@skills/screen-kit/assets/deskBoard'
import { TicketsBoard, type TicketsHandle } from '@skills/screen-kit/assets/ScreenKitDeskBoard'
import { DeskFrame, DeskWork, FramePass, Kbd, UndoButton, useHotkeys, usePressGate, useUndo, vars } from '@skills/screen-kit/assets/ScreenKitDeskFrame'
import { defineCopy, useDemoLang } from '../../demoLang'
import { dueOf, inKitchen, LIMIT, NOW, ORDERS, POTS, potOf, potTally, type Order, type PotId } from './serviceDay'
import { CHANGE, LEFT_OUT, placeName, span, TINY } from './serviceText'
import { shortName } from './shopApp'
import { SHOP } from './siteData'

/* 주방 전표 — 주방 벽에 걸어 두고 하루 종일 켜 두는 화면이다.
 * 가장 많이 하는 처리 하나는 "전표 하나를 끝낸다", 가장 큰 면의 축은 들어온 차례다.
 * 이 가게의 조리대는 솥의 시간이다(3분·6분·8분·팬). 위의 띠가 솥마다 몇 그릇을 함께 넣을지 세고, 누르면 그 솥의 전표만 남는다.
 * 젖은 손으로 1미터 앞에서 보므로 띠는 어둡고 전표의 글자는 17~18이다. */

const COPY = defineCopy({
  ko: {
    board: '전표',
    title: '열린 전표',
    nav: ['주방 전표', '품절 관리', '지난 주문', '재료 주문'],
    navLabel: '주방 메뉴',
    pot: { all: '모두', 3: '3분', 6: '6분', 8: '8분', pan: '팬' } as Record<PotId | 'all', string>,
    unit: { all: '장', 3: '그릇', 6: '그릇', 8: '접시', pan: '접시' } as Record<PotId | 'all', string>,
    allSub: (count: number) => `15분 안에 ${count}장`,
    nothing: '넣을 것이 없어요',
    pickup: (time: string) => `${time}에 가지러 와요`,
    ask: '손님이 취소를 물었어요. 답이 올 때까지 넣지 마세요',
    oldest: '가장 오래',
    limit: `한도 ${LIMIT}분`,
    average: '평균',
    out: '나간 전표',
    recall: '되부르기',
    done: '완료',
    hold: '기다리는 중',
    just: '방금',
    act: (no: number) => `${no}번 완료`,
    undone: (label: string) => `${label}를 되돌렸어요`,
    none: ['열린 전표가 없어요', '새 주문이 들어오면 여기에 전표가 떠요'],
    more: ({ side, count, late }: { side: 'before' | 'after'; count: number; late?: string }) => `${side === 'before' ? '왼쪽' : '오른쪽'}에 ${count}장${late ? `, ${late} 지남` : ' 더'}`,
    seat: '주방',
    user: '위아람',
    settings: '설정',
    menu: '메뉴 열기',
    keysLabel: '단축키',
    keys: [['1–5', '솥 고르기'], ['Enter', '맨 앞 전표 완료'], ['Ctrl+Z', '되부르기']] as [string, string][],
  },
  en: {
    board: 'Tickets',
    title: 'Open tickets',
    nav: ['Kitchen', 'Sold out', 'Past orders', 'Supplies'],
    navLabel: 'Kitchen menu',
    pot: { all: 'All', 3: '3 min', 6: '6 min', 8: '8 min', pan: 'Pan' },
    unit: { all: 'tickets', 3: 'bowls', 6: 'bowls', 8: 'plates', pan: 'plates' },
    allSub: (count) => `${count} on time`,
    nothing: 'Nothing to put in',
    pickup: (time) => `Pickup at ${time}`,
    ask: 'Guest asked to cancel. Hold until the front desk answers',
    oldest: 'Oldest',
    limit: `Limit ${LIMIT}`,
    average: 'Average',
    out: 'Sent out',
    recall: 'Recall',
    done: 'Done',
    hold: 'On hold',
    just: 'just now',
    act: (no) => `ticket ${no}`,
    undone: (label) => `Brought back ${label}`,
    none: ['No open tickets', 'New orders show up here'],
    more: ({ side, count, late }) => `${count} ${late ? `to the ${side === 'before' ? 'left' : 'right'}, one ${late} old` : `more to the ${side === 'before' ? 'left' : 'right'}`}`,
    seat: 'Kitchen',
    user: 'Aram Wi',
    settings: 'Settings',
    menu: 'Open menu',
    keysLabel: 'Shortcuts',
    keys: [['1–5', 'Pick a pot'], ['Enter', 'Finish the first ticket'], ['Ctrl+Z', 'Recall']],
  },
})

type Slip = Order & { /** 방금 끝낸 전표 — 다음 것을 끝낼 때까지 제자리에 흐리게 남는다 */ gone?: boolean }
type Pass = { slips: Slip[]; out: number; spent: number }

const sent = ORDERS.filter((order) => order.out !== undefined)
const START: Pass = { slips: inKitchen(ORDERS), out: sent.length, spent: sent.reduce((sum, order) => sum + order.out! - order.at, 0) }

export const KitchenScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const screenRef = useRef<HTMLDivElement>(null)
  const board = useRef<TicketsHandle>(null)
  const pass = useUndo<Pass>(START)
  const press = usePressGate()
  const [pot, setPot] = useState<PotId | 'all'>('all')
  const { slips, out, spent } = pass.state

  const linesFor = (slip: Slip, spot: PotId | 'all' = pot) => (spot === 'all' ? slip.lines : slip.lines.filter((line) => potOf(line.id) === spot))
  const seen = slips.filter((slip) => linesFor(slip).length > 0)
  const open = slips.filter((slip) => !slip.gone)
  const first = seen.find((slip) => !slip.gone && !slip.ask)
  const tally = potTally(open)
  const late = (slip: Slip) => dueOf(slip) < NOW

  // 먼저 끝낸 빈자리는 이번 완료 때 치운다 — 그 사이에는 아무 전표도 움직이지 않아 두 번째 누름이 다른 전표에 닿지 않는다
  const done = (no: number) =>
    press(() =>
      pass.act(t.act(no), (now) => ({
        out: now.out + 1,
        spent: now.spent + NOW - now.slips.find((slip) => slip.no === no)!.at,
        slips: now.slips.filter((slip) => !slip.gone).map((slip) => (slip.no === no ? { ...slip, gone: true } : slip)),
      })),
    )
  const recall = () => press(pass.undo)
  const toggle = ({ id, index }: { id: string; index: number }) => {
    const line = linesFor(slips.find((slip) => String(slip.no) === id)!)[index]
    pass.patch((now) => ({ ...now, slips: now.slips.map((slip) => ({ ...slip, lines: slip.lines.map((one) => (one === line ? { ...one, done: !one.done } : one)) })) }))
  }
  const spots = ['all', ...POTS] as const
  const count = (many: number, spot: PotId | 'all') => `${many}${lang === 'en' ? '\u00a0' : ''}${t.unit[spot]}`

  useHotkeys(
    {
      // 넘겨 놓고 다른 전표를 보고 있었으면 첫 누름은 맨 앞으로 데려오기만 한다 — 안 보이는 전표를 끝내지 않는다
      Enter: () => first && !board.current?.show(String(first.no)) && done(first.no),
      'Ctrl+Z': recall,
      ...Object.fromEntries(spots.map((spot, index) => [String(index + 1), () => setPot(spot)])),
    },
    { within: screenRef },
  )

  return (
    <div ref={screenRef} className="kit-screen kit-desk">
      <DeskFrame
        kind="dark-top"
        mainAs="div"
        brand={SHOP.name[lang]}
        place={SHOP.branch[lang]}
        navLabel={t.navLabel}
        nav={t.nav.map((label, index) => ({ label, current: index === 0, count: index === 1 ? 1 : undefined }))}
        passes={spots.map((spot) => {
          const now = tally.find((one) => one.pot === spot)
          return (
            <FramePass
              key={spot}
              anchor={t.pot[spot]}
              strong
              name={now ? now.dishes.map((dish) => `${TINY[dish.id][lang]}\u00a0${dish.count}`).join(', ') || t.nothing : count(open.length, spot)}
              sub={now ? count(now.count, spot) : t.allSub(open.filter((slip) => !late(slip)).length)}
              current={pot === spot}
              onSelect={() => setPot(spot)}
            />
          )
        })}
        clock={{ time: clockOf(NOW) }}
        user={{ seat: t.seat, name: t.user }}
        settings={{ label: t.settings, icon: <Icon name="settings" size={20} /> }}
        keys={t.keys}
        keysLabel={t.keysLabel}
        menu={{ label: t.menu, icon: <Icon name="menu" /> }}
      >
        <DeskWork title={t.title} bare style={lang === 'en' ? vars({ '--kit-ticket-rail': '96px' }) : undefined}>
          <TicketsBoard
            label={t.board}
            boardRef={board}
            result={pass.undone ? t.undone(pass.undone) : pass.last}
            none={
              <>
                <b>{t.none[0]}</b>
                {t.none[1]}
              </>
            }
            onLine={toggle}
            onDone={(id) => done(Number(id))}
            onRecall={recall}
            doneText={t.done}
            recallText={t.recall}
            holdText={t.hold}
            view={String(pot)}
            moreText={({ side, count, late: old }) => t.more({ side, count, late: old ? String(old.wait) : undefined })}
            doneKey={<Kbd>Enter</Kbd>}
            rail={
              <>
                <p>
                  {t.oldest}
                  <b className={first && late(first) ? 'kit-over' : undefined}>{span({ minutes: open.length > 0 ? NOW - open[0].at : 0, lang })}</b>
                  {t.limit}
                </p>
                <p>
                  {t.average}
                  <b>{span({ minutes: Math.round(spent / Math.max(out, 1)), lang })}</b>
                </p>
                <p>
                  {t.out}
                  <b>{out}</b>
                </p>
                <UndoButton label={t.recall} onUndo={recall} count={pass.count} last={pass.last} />
              </>
            }
            tickets={seen.map((slip) => ({
              id: String(slip.no),
              no: slip.no,
              where: placeName({ place: slip.place, lang }),
              note: slip.ask ? t.ask : slip.pickup !== undefined ? t.pickup(clockOf(slip.pickup)) : undefined,
              wait: slip.gone ? t.just : span({ minutes: NOW - slip.at, lang }),
              first: slip === first,
              state: slip.gone ? 'done' : slip.ask ? 'hold' : late(slip) ? 'late' : undefined,
              lines: linesFor(slip).map((line) => ({ qty: line.count, name: shortName({ id: line.id, lang }), change: line.change && CHANGE[line.change][lang], skip: line.change !== undefined && LEFT_OUT.includes(line.change), done: line.done })),
            }))}
          />
        </DeskWork>
      </DeskFrame>
    </div>
  )
}
