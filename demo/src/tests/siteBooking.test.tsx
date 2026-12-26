import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { DemoLangContext } from '../demoLang'
import type { Lang } from '../i18n'
import { BookedScreen } from '../demos/screen-kit/BookedScreen'
import { DishScreen } from '../demos/screen-kit/DishScreen'
import { RoomScreen } from '../demos/screen-kit/RoomScreen'
import { StoreScreen } from '../demos/screen-kit/StoreScreen'
import { SubscribeScreen } from '../demos/screen-kit/SubscribeScreen'
import { codeOf, dayText, freeUntil, hourText, isFreeToCancel, resetBooked } from '../demos/screen-kit/siteBooking'
import { SiteCartProvider } from '../demos/screen-kit/siteShell'

/* 별실 예약 → 예약 완료, 정기배송 신청, 담기와 픽업 시간 — 고른 것이 값과 다음 화면까지 이어지는가 */

beforeAll(() => {
  window.matchMedia ??= (() => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia
  Element.prototype.scrollTo ??= () => {}
  Element.prototype.scrollIntoView ??= () => {}
  // jsdom에는 창(dialog)을 여닫는 일이 없다 — open 속성만 옮긴다
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false
  }
})

afterEach(() => {
  cleanup()
  resetBooked()
})

const show = (lang: Lang = 'ko') => {
  render(
    <DemoLangContext value={lang}>
      <SiteCartProvider>
        <section aria-label="예약">
          <RoomScreen frame="wide" />
        </section>
        <section aria-label="완료">
          <BookedScreen frame="wide" />
        </section>
      </SiteCartProvider>
    </DemoLangContext>,
  )
  return { room: screen.getByRole('region', { name: '예약' }), done: screen.getByRole('region', { name: '완료' }) }
}
const panelOf = (room: HTMLElement) => room.querySelector<HTMLElement>('.kit-room-panel')!
const slot = ({ room, time }: { room: HTMLElement; time: string }) => within(room.querySelector<HTMLElement>('.kit-room-slots')!).getByRole('button', { name: time })
const day = ({ room, name }: { room: HTMLElement; name: RegExp }) => within(room.querySelector<HTMLElement>('.kit-room-cal')!).getByRole('button', { name })

describe('날짜를 적는 법', () => {
  it('한국어와 영어', () => {
    expect(dayText({ date: '2027-01-09', lang: 'ko' })).toEqual({ day: '1월 9일', short: '1월 9일 (토)', long: '1월 9일 토요일' })
    expect(dayText({ date: '2027-01-09', lang: 'en' })).toEqual({ day: 'Jan 9', short: 'Sat, Jan 9', long: 'Saturday, January 9' })
    expect(['11:00', '12:00', '16:00', '18:00'].map((time) => hourText({ time, lang: 'ko' }))).toEqual(['오전 11시', '낮 12시', '낮 4시', '저녁 6시'])
    expect(['11:00', '12:00', '18:00'].map((time) => hourText({ time, lang: 'en' }))).toEqual(['11 am', '12 pm', '6 pm'])
  })

  it('무료 취소는 전날까지 — 달을 넘겨도 맞고, 오늘 예약은 무료가 아니다', () => {
    expect(freeUntil({ date: '2027-02-01', lang: 'ko' })).toBe('1월 31일')
    expect(isFreeToCancel('2027-01-09')).toBe(true)
    expect(isFreeToCancel('2026-12-26')).toBe(false)
    expect(codeOf('2027-02-05')).toBe('0205-1842')
  })
})

describe('별실 예약', () => {
  it('처음은 견본 예약 — 창가방 4명, 두 시간 20,000원', () => {
    const { room } = show()
    expect(panelOf(room)).toHaveTextContent('1월 9일 (토)')
    expect(panelOf(room)).toHaveTextContent('18:00–20:00')
    expect(panelOf(room)).toHaveTextContent('10,000원 × 2시간')
    expect(within(panelOf(room)).getByRole('link', { name: '예약하기' })).toHaveAttribute('href', '/bookings/0109-1842')
  })

  it('날짜를 바꾸면 시간을 다시 고르게 하고, 시간을 이으면 합계가 바뀐다', () => {
    const { room } = show()
    fireEvent.click(day({ room, name: /1월 14 ?일 목요일/ }))
    expect(panelOf(room)).toHaveTextContent('1월 14일 (목)')
    expect(panelOf(room)).toHaveTextContent('아직 고르지 않았어요')
    expect(within(panelOf(room)).getByRole('button', { name: '시간을 골라 주세요' })).toBeDisabled()
    expect(room.querySelector('.kit-room-total')).toBeNull()

    fireEvent.click(slot({ room, time: '15:00' }))
    expect(panelOf(room)).toHaveTextContent('10,000원 × 1시간')
    fireEvent.click(slot({ room, time: '17:00' }))
    expect(panelOf(room)).toHaveTextContent('15:00–18:00')
    expect(room.querySelector('.kit-room-total')).toHaveTextContent('30,000원')
  })

  it('오늘은 이미 지난 시간을 고를 수 없다', () => {
    const { room } = show()
    fireEvent.click(within(room).getByRole('button', { name: '이전 달' }))
    fireEvent.click(day({ room, name: /12월 26 ?일 토요일/ }))
    for (const time of [/^11:00/, /^12:00/]) expect(within(room.querySelector<HTMLElement>('.kit-room-slots')!).getByRole('button', { name: time })).toBeDisabled()
    expect(slot({ room, time: '13:00' })).toBeEnabled()
  })

  it('방을 바꾸면 이름·값·정원이 바뀌고, 작은 방으로 돌아오면 인원이 정원까지 준다', () => {
    const { room } = show()
    fireEvent.click(within(room).getByRole('radio', { name: /다락방/ }))
    expect(within(room).getByRole('heading', { level: 1 })).toHaveTextContent('다락방')
    expect(room.querySelector('.kit-room-total')).toHaveTextContent('60,000원')
    expect(within(room).getByRole('heading', { name: '다른 방도 있어요' })).toBeInTheDocument()
    const more = within(room).getByRole('button', { name: '한 명 늘리기' })
    for (let count = 0; count < 3; count += 1) fireEvent.click(more)
    expect(panelOf(room)).toHaveTextContent('7명')
    fireEvent.click(within(room).getByRole('radio', { name: /창가방/ }))
    expect(panelOf(room)).toHaveTextContent('4명')
  })

  it('다른 방 카드를 누르면 그 방으로 바뀐다', () => {
    const { room } = show()
    fireEvent.click(within(room.querySelector<HTMLElement>('.kit-room-others')!).getByRole('link', { name: /안쪽방/ }))
    expect(within(room).getByRole('heading', { level: 1 })).toHaveTextContent('안쪽방')
  })

  it('사진 다섯 장을 창으로 연다', () => {
    const { room } = show()
    fireEvent.click(within(room).getByRole('button', { name: '사진 5장 모두 보기' }))
    const album = within(room).getByRole('dialog', { name: '창가방 사진' })
    expect(within(album).getAllByRole('img')).toHaveLength(5)
    fireEvent.click(within(album).getByRole('button', { name: '닫기' }))
    expect(within(room).queryByRole('dialog')).toBeNull()
  })
})

describe('예약 완료', () => {
  it('고른 방·날짜·시간·인원·이용료를 그대로 받는다', () => {
    const { room, done } = show()
    expect(within(done).getByRole('heading', { level: 1 })).toHaveTextContent('1월 9일 토요일 저녁 6시에 만나요')
    fireEvent.click(within(room).getByRole('radio', { name: /안쪽방/ }))
    fireEvent.click(day({ room, name: /1월 14 ?일 목요일/ }))
    fireEvent.click(slot({ room, time: '14:00' }))
    fireEvent.click(within(panelOf(room)).getByRole('link', { name: '예약하기' }))
    expect(within(done).getByRole('heading', { level: 1 })).toHaveTextContent('1월 14일 목요일 낮 2시에 만나요')
    for (const text of ['0114-1842', '안쪽방, 4명', '14:00–15:00', '20,000원', '1월 13일 20:00까지 무료예요.']) expect(done).toHaveTextContent(text)
  })

  it('취소는 한 번 묻고, 취소한 뒤에는 다시 예약할 길을 남긴다', () => {
    const { done } = show()
    fireEvent.click(within(done).getByRole('button', { name: '예약 취소' }))
    const ask = within(done).getByRole('dialog', { name: '예약을 취소할까요?' })
    fireEvent.click(within(ask).getByRole('button', { name: '그대로 두기' }))
    expect(done).toHaveTextContent('예약했어요')

    fireEvent.click(within(done).getByRole('button', { name: '예약 취소' }))
    fireEvent.click(within(within(done).getByRole('dialog')).getByRole('button', { name: '예약 취소하기' }))
    // 가장 큰 글자가 바뀌어야 끝난 줄 안다 — 날짜는 아래 글로 내려가고, 가는 길과 늦을 때의 약속은 없어진다
    expect(within(done).getByRole('heading', { level: 1 })).toHaveTextContent(/^예약을 취소했어요$/)
    expect(done).toHaveTextContent('1월 9일 토요일 저녁 6시 예약이었어요.')
    expect(done).not.toHaveTextContent('늦으실 때')
    expect(within(done).queryByRole('button', { name: '예약 취소' })).toBeNull()
    expect(within(done).getByRole('link', { name: '다시 예약하기' })).toHaveFocus()
  })

  it('영어 화면', () => {
    const { done } = show('en')
    expect(within(done).getByRole('heading', { level: 1 })).toHaveTextContent('See you Saturday, January 9 at 6 pm')
    expect(done).toHaveTextContent('Free until 20:00 on Jan 8.')
  })
})

describe('정기배송 신청', () => {
  const open = () => {
    render(
      <SiteCartProvider>
        <SubscribeScreen frame="wide" />
      </SiteCartProvider>,
    )
    return document.querySelector<HTMLElement>('.kit-site-apply')!
  }

  it('세트를 바꾸면 값이, 요일을 바꾸면 첫 배송이, 국수를 바꾸면 사진이 바뀐다', () => {
    const apply = open()
    const main = () => apply.querySelector('img')!.getAttribute('alt')
    const before = main()
    expect(within(apply).getByRole('button')).toHaveTextContent('14,900원으로 시작하기')
    expect(apply).toHaveTextContent('12월 29일 화요일 새벽')
    fireEvent.click(within(apply).getByRole('radio', { name: /4인 세트/ }))
    fireEvent.click(within(apply).getByRole('radio', { name: '금요일 새벽' }))
    fireEvent.click(within(apply).getByRole('radio', { name: '비빔국수' }))
    expect(within(apply).getByRole('button')).toHaveTextContent('26,900원으로 시작하기')
    expect(apply).toHaveTextContent('한 번에 26,900원')
    expect(apply).toHaveTextContent('1월 8일 금요일 새벽')
    expect(main()).not.toBe(before)
  })

  it('신청하면 버튼 자리에 끝난 일과 바꿀 곳이 서고, 고른 것을 바꾸면 다시 신청할 수 있다', () => {
    const apply = open()
    expect(document.querySelector('.kit-site-bar')).not.toBeNull()
    fireEvent.submit(apply.querySelector('form')!)
    const done = within(apply).getByRole('group', { name: '2인 세트를 신청했어요' })
    expect(done).toHaveFocus()
    expect(done).toHaveTextContent('12월 29일 화요일 새벽에 첫 상자를 문 앞에 둘게요.')
    expect(within(done).getByRole('link', { name: '내 정기배송 보기' })).toBeInTheDocument()
    expect(within(apply).queryByRole('button')).toBeNull()
    expect(document.querySelector('.kit-site-bar')).toBeNull()
    fireEvent.click(within(apply).getByRole('radio', { name: '금요일 새벽' }))
    expect(within(apply).getByRole('button')).toBeEnabled()
  })
})

describe('담기와 픽업 시간', () => {
  const open = () => {
    render(
      <SiteCartProvider>
        <section aria-label="홈">
          <StoreScreen frame="wide" />
        </section>
        <section aria-label="상세">
          <DishScreen frame="wide" />
        </section>
      </SiteCartProvider>,
    )
    return { home: screen.getByRole('region', { name: '홈' }), dish: screen.getByRole('region', { name: '상세' }) }
  }
  const added = (where: HTMLElement) => where.querySelector<HTMLElement>('.kit-site-added')

  it('담으면 그 화면의 장바구니 아래에 무엇을 담았는지 보인다', () => {
    const { home, dish } = open()
    fireEvent.click(within(home).getByRole('button', { name: '바지락칼국수 담기' }))
    expect(added(home)).toHaveTextContent('바지락칼국수 담았어요. 모두 3개예요. 장바구니 보기')
    expect(added(dish)).toBeNull()
    fireEvent.submit(dish.querySelector('form')!)
    expect(added(dish)).toHaveTextContent('닭칼국수 1그릇 담았어요. 모두 4개예요.')
  })

  it('픽업 시간을 바꾸면 두 화면의 칩과 상세의 안내가 함께 바뀐다', () => {
    const { home, dish } = open()
    fireEvent.click(within(home).getByRole('button', { name: '성수점 오늘 12:40 픽업 바꾸기' }))
    fireEvent.click(within(home).getByRole('button', { name: '13:20' }))
    expect(within(home).getByRole('button', { name: '성수점 오늘 13:20 픽업 바꾸기' })).toHaveFocus()
    expect(within(dish).getByRole('button', { name: '성수점 오늘 13:20 픽업 바꾸기' })).toBeInTheDocument()
    expect(dish).toHaveTextContent('성수점에서 오늘 13:20에 받아요')
  })
})
