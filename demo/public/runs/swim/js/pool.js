/* 오리못 구립수영장 — 견본 자료 한 곳. 두 화면의 시각·자리·요금은 모두 여기서 나온다 */
const Pool = (() => {
  const NAME = '오리못 구립수영장'
  const TODAY = { month: 12, date: 29, week: '화' }
  const MINUTES = 50 // 한 번에 헤엄치는 시간(분)
  const PER_BUY = 4 // 한 번에 살 수 있는 표

  // start·now는 자정부터 센 분. photo는 그 시간의 레인 사진
  const SESSIONS = [
    { id: '0600', no: '0121', start: 360, left: 0, lanes: 3 },
    { id: '1200', no: '0308', start: 720, left: 0, lanes: 4 },
    { id: '1400', no: '0417', start: 840, left: 18, lanes: 4 },
    { id: '1600', no: '0532', start: 960, left: 31, lanes: 6 },
    { id: '1900', no: '0716', start: 1140, left: 0, lanes: 2 },
    { id: '2000', no: '0845', start: 1200, left: 6, lanes: 3 },
  ]
  const WEEK = [
    { date: 30, week: '수', times: ['06:00', '12:00', '14:00', '20:00'] },
    { date: 31, week: '목', times: ['06:00', '12:00', '14:00'] },
    { date: 1, week: '금', off: '새해 첫날, 쉬어요' },
    { date: 2, week: '토', times: ['10:00', '13:00', '15:00', '17:00'] },
    { date: 3, week: '일', times: ['10:00', '13:00', '15:00'] },
  ]
  const PEOPLE = [
    { id: 'adult', name: '어른', age: '19~64세', price: 4200, size: 1 },
    { id: 'teen', name: '청소년', age: '13~18세', price: 3200, size: 0.92 },
    { id: 'child', name: '어린이', age: '7~12세', price: 2600, size: 0.76 },
    { id: 'senior', name: '어르신', age: '65세부터', price: 2100, size: 0.96 },
  ]

  const params = new URLSearchParams(location.search)
  const now = (() => {
    const raw = /^([01]\d|2[0-3])([0-5]\d)$/.exec(params.get('now') ?? '')
    return raw ? Number(raw[1]) * 60 + Number(raw[2]) : 13 * 60 + 24
  })()

  const clock = (minute) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`
  const won = (value) => `${value.toLocaleString('ko-KR')}원`
  const until = (minute) => {
    const left = minute - now
    if (left < 60) return `${left}분 뒤`
    return left % 60 ? `${Math.floor(left / 60)}시간 ${left % 60}분 뒤` : `${left / 60}시간 뒤`
  }
  const upcoming = () => SESSIONS.filter((session) => session.start > now)
  // 아직 끝나지 않은 내 표
  const myTickets = () => SESSIONS.filter((session) => tickets[session.id] && session.start + MINUTES > now)

  // 산 표 — { 시간: { 어른: 2, … } }. 홈의 레인과 "내 표"가 함께 읽는다.
  // 저장이 막힌 브라우저에서는 이 화면에서만 산 것으로 남는다
  const KEY = 'orimot-tickets'
  const readTickets = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}
    } catch {
      return {}
    }
  }
  const tickets = readTickets()
  const buy = ({ id, people }) => {
    const mine = tickets[id] ?? {}
    // 같은 시간을 또 사면 장수를 더한다
    tickets[id] = Object.fromEntries(PEOPLE.map((person) => [person.id, (mine[person.id] ?? 0) + (people[person.id] ?? 0)]))
    try {
      localStorage.setItem(KEY, JSON.stringify(tickets))
    } catch {
      /* 저장이 막혀도 표 화면은 그대로 보인다 */
    }
  }
  const countOf = (people) => PEOPLE.reduce((sum, { id }) => sum + (people[id] ?? 0), 0)
  const totalOf = (people) => PEOPLE.reduce((sum, { id, price }) => sum + (people[id] ?? 0) * price, 0)
  const peopleText = (people) => PEOPLE.filter(({ id }) => people[id]).map(({ id, name }) => `${name} ${people[id]}명`).join(', ')
  // 시각을 바꿔 보는 주소(?now=2130)는 화면을 옮겨도 따라간다
  const link = (page, extra = {}) => {
    const next = new URLSearchParams(extra)
    if (params.has('now')) next.set('now', params.get('now'))
    const query = next.toString()
    return query ? `${page}?${query}` : page
  }

  for (const session of SESSIONS) session.left -= Math.min(session.left, countOf(tickets[session.id] ?? {}))
  for (const slot of document.querySelectorAll('[data-clock]')) slot.textContent = clock(now)

  return { NAME, TODAY, MINUTES, PER_BUY, SESSIONS, WEEK, PEOPLE, params, now, clock, won, until, upcoming, tickets, myTickets, buy, countOf, totalOf, peopleText, link }
})()
