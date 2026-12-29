/* 흙손 — 수업 하나, 빚는 날 하나를 고르면 가마에서 나오는 날이 정해진다. 화면의 모든 날짜와 값은 아래 state 하나에서 나온다. */
(() => {
  'use strict'

  /* ---------------- 견본 데이터 — 공방이 정한 값은 여기에만 있다 ---------------- */
  const CLASSES = {
    wheel: { name: '물레 수업', price: 48000, seats: 6, minutes: 120, dayLabel: '흙손에서 물레를 배우는 날', kilnLabel: '그 사발이 가마에서 나오는 날', until: '사발이 되기까지', photo: 'photos/wheel-kiln.webp' },
    plate: { name: '접시 만들기', price: 39000, seats: 8, minutes: 90, dayLabel: '흙손에서 접시를 빚는 날', kilnLabel: '그 접시가 가마에서 나오는 날', until: '접시가 되기까지', photo: 'photos/plate-kiln.webp' },
  }
  const TIMES = ['10:30', '14:00', '17:00']
  const CLOSED_WEEKDAYS = [1, 2] // 월·화
  const CLOSED_DATES = ['2027-01-01', '2027-02-06', '2027-02-07', '2027-02-08'] // 신정·설 연휴
  const DRY_DAYS = 21 // 빚은 지 3주가 지나야 가마에 들어간다
  const OPEN_DAYS_AHEAD = 62

  /* ---------------- 날짜 — screen-kit/monthGrid.ts를 순수 JS로 옮긴 것. 날짜는 늘 'YYYY-MM-DD' 글자이고 UTC로만 센다 ---------------- */
  const DAY = 86400000
  const two = (value) => String(value).padStart(2, '0')
  const toUtc = (date) => { const [y, m, d] = date.split('-').map(Number); return Date.UTC(y, m - 1, d) }
  const fromUtc = (time) => { const at = new Date(time); return `${at.getUTCFullYear()}-${two(at.getUTCMonth() + 1)}-${two(at.getUTCDate())}` }
  const parts = (date) => { const [year, month, day] = date.split('-').map(Number); return { year, month, day, weekday: new Date(toUtc(date)).getUTCDay() } }
  const calendarDay = ({ at, timeZone }) => {
    const found = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at)
    const part = (type) => found.find((item) => item.type === type).value
    return `${part('year')}-${part('month')}-${part('day')}`
  }
  const monthOf = (date) => date.slice(0, 7)
  const shiftMonth = ({ month, by }) => { const [y, m] = month.split('-').map(Number); return monthOf(fromUtc(Date.UTC(y, m - 1 + by, 1))) }
  const addDays = ({ date, days }) => fromUtc(toUtc(date) + days * DAY)
  const daysBetween = ({ from, to }) => Math.round((toUtc(to) - toUtc(from)) / DAY)
  const daysIn = (month) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate() }
  const monthWeeks = (month) => {
    const days = Array.from({ length: daysIn(month) }, (_, index) => `${month}-${two(index + 1)}`)
    const cells = [...Array(parts(days[0]).weekday).fill(null), ...days]
    while (cells.length % 7) cells.push(null)
    return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7))
  }

  /* ---------------- 가마 — 둘째·넷째 토요일. 빚은 지 3주가 지난 첫 가마에 들어간다 ---------------- */
  const saturdays = (month) => Array.from({ length: daysIn(month) }, (_, index) => `${month}-${two(index + 1)}`).filter((date) => parts(date).weekday === 6)
  const kilnFor = (date) => {
    const ready = addDays({ date, days: DRY_DAYS })
    for (let month = monthOf(ready); ; month = shiftMonth({ month, by: 1 })) {
      const all = saturdays(month)
      const found = [all[1], all[3]].find((day) => day >= ready)
      if (found) return found
    }
  }
  const lastDayFor = (kiln) => addDays({ date: kiln, days: -DRY_DAYS })

  /* ---------------- 남은 자리 — 견본이라 날짜에서 늘 같은 값을 만든다 ---------------- */
  const hash = (text) => { let h = 2166136261; for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return (h >>> 0) }
  const seatsLeft = ({ cls, date, time }) => {
    const { seats } = CLASSES[cls]
    const weekend = [0, 6].includes(parts(date).weekday)
    const taken = hash(`${cls}/${date}/${time}/흙`) % (seats + (weekend ? 3 : 2))
    return Math.max(0, seats - taken)
  }
  const mostSeats = ({ cls, date }) => Math.max(...TIMES.map((time) => seatsLeft({ cls, date, time })))

  const today = calendarDay({ at: new Date(), timeZone: 'Asia/Seoul' })
  const firstDay = addDays({ date: today, days: 1 })
  const finalDay = addDays({ date: today, days: OPEN_DAYS_AHEAD })
  const stateOf = ({ cls, date }) => {
    if (date < firstDay) return 'past'
    if (date > finalDay) return 'beyond'
    if (CLOSED_WEEKDAYS.includes(parts(date).weekday) || CLOSED_DATES.includes(date)) return 'closed'
    return mostSeats({ cls, date }) === 0 ? 'full' : 'open'
  }
  const nextOpen = ({ cls, date, by }) => {
    for (let day = addDays({ date, days: by }); day >= firstDay && day <= finalDay; day = addDays({ date: day, days: by })) if (stateOf({ cls, date: day }) === 'open') return day
    return null
  }
  const firstSaturday = (cls) => {
    let day = nextOpen({ cls, date: today, by: 1 })
    const start = day
    while (day && parts(day).weekday !== 6) day = nextOpen({ cls, date: day, by: 1 })
    return day ?? start
  }

  /* ---------------- 글 ---------------- */
  const WEEKDAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일']
  const md = (date) => { const { month, day } = parts(date); return `${month}월 ${day}일` }
  const mdw = (date) => `${md(date)} ${WEEKDAYS[parts(date).weekday]}`
  const clock = (time) => { const [h, m] = time.split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${h > 12 ? h - 12 : h}:${two(m)}` }
  const won = (value) => `${value.toLocaleString('ko-KR')}원`

  /* ---------------- 상태 ---------------- */
  const state = { cls: 'wheel', date: firstSaturday('wheel'), time: null, people: 2, month: '', focus: null, busy: false }
  state.month = monthOf(state.date)

  const $ = (selector) => document.querySelector(selector)
  const $$ = (selector) => [...document.querySelectorAll(selector)]
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const out = (name, text) => $$(`[data-out="${name}"]`).forEach((node) => { if (node.textContent !== text) node.textContent = text })
  const say = (text) => { const node = $('[data-say]'); node.textContent = ''; requestAnimationFrame(() => { node.textContent = text }) }

  /* 한 번에 앉을 수 있는 수 — 시간을 골랐으면 그 시간, 아니면 그날 가장 넉넉한 시간 */
  const maxPeople = () => (state.time ? seatsLeft({ cls: state.cls, date: state.date, time: state.time }) : mostSeats(state))

  const setDate = ({ date, keepMonth = false }) => {
    state.date = date
    state.time = null
    state.focus = null
    if (!keepMonth) state.month = monthOf(date)
    state.people = Math.min(state.people, maxPeople())
    render()
  }
  const setClass = (cls) => {
    if (cls === state.cls) return
    state.cls = cls
    if (stateOf(state) !== 'open') {
      const moved = nextOpen({ cls, date: state.date, by: 1 }) ?? nextOpen({ cls, date: state.date, by: -1 })
      say(`${md(state.date)}은 ${CLASSES[cls].name} 자리가 다 차서 ${mdw(moved)}로 옮겼어요`)
      state.date = moved
      state.month = monthOf(moved)
    }
    state.time = null
    state.people = Math.min(state.people, maxPeople())
    render()
  }
  const setPeople = (by) => {
    const next = state.people + by
    if (next < 1) return
    if (next > maxPeople()) { say(`이 ${state.time ? '시간' : '날'}은 ${maxPeople()}자리까지 남았어요`); return }
    state.people = next
    render()
  }

  /* ---------------- 그리기 ---------------- */
  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`

  const drawDate = ({ side, date }) => {
    const node = $(`[data-date="${side}"]`)
    if (node.dateTime === date) return
    const first = !node.dateTime
    const { month, day } = parts(date)
    node.dateTime = date
    node.innerHTML = `<span>${month}월</span> <span>${day}일</span>`
    if (first || calm.matches) return
    node.animate([{ opacity: 0, transform: 'translateY(0.12em)' }, { opacity: 1, transform: 'none' }], { duration: 250, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', delay: side === 'kiln' ? 60 : 0, fill: 'backwards' })
  }

  const STATE_NAMES = { past: '지난 날', beyond: '아직 예약을 받지 않아요', closed: '쉬는 날', full: '예약 마감' }
  const drawCalendar = () => {
    const weeks = monthWeeks(state.month)
    // 주마다 어느 가마에 드는지 — 마감이 늘 토요일이라 한 주는 반드시 한 가마다
    const kilns = weeks.map((week) => kilnFor(week.findLast(Boolean)))
    const stop = [state.focus, state.date].find((date) => date && monthOf(date) === state.month) ?? (monthOf(firstDay) === state.month ? firstDay : `${state.month}-01`)
    const chosen = kilnFor(state.date)
    let html = ''
    weeks.forEach((week, row) => {
      const turns = row > 0 && kilns[row] !== kilns[row - 1] && ![kilns[row], kilns[row - 1]].includes(chosen)
      html += `<tr${turns ? ' data-turn' : ''}>`
      week.forEach((date) => {
        if (!date) { html += '<td></td>'; return }
        const { month, day, weekday } = parts(date)
        const kind = stateOf({ cls: state.cls, date })
        const open = kind === 'open'
        html += `<td><button type="button" class="kit-room-day" data-pick-day="${date}" data-state="${kind}" tabindex="${date === stop ? 0 : -1}"${open ? ` aria-pressed="${date === state.date}"` : ' aria-disabled="true"'}${date === today ? ' aria-current="date"' : ''}><span class="kit-sr">${month}월 </span><span class="kit-room-day-number">${day}</span><span class="kit-sr">일 ${WEEKDAYS[weekday]}${open ? '' : `, ${STATE_NAMES[kind]}`}</span></button></td>`
      })
      if (row === 0 || kilns[row] !== kilns[row - 1]) {
        const span = kilns.filter((kiln) => kiln === kilns[row]).length
        const live = weeks.slice(row, row + span).flat().some((date) => date && date >= firstDay && date <= finalDay)
        const kiln = kilns[row]
        html += `<td class="cal-kiln" rowspan="${span}"${kiln === chosen ? ' data-on' : ''}${live ? '' : ' data-past'}>${live ? `<b>${md(kiln)}</b><span>${md(lastDayFor(kiln))}까지 빚은 그릇</span>` : ''}</td>`
      }
      html += '</tr>'
    })
    const body = $('[data-days]')
    const held = body.contains(document.activeElement)
    body.innerHTML = html
    if (held) body.querySelector('[tabindex="0"]')?.focus()

    const band = $('[data-band]')
    const from = kilns.indexOf(chosen)
    band.hidden = from < 0
    band.style.setProperty('--from', from)
    band.style.setProperty('--skip', from < 0 ? 0 : weeks[from].findIndex(Boolean))
    band.style.setProperty('--span', kilns.filter((kiln) => kiln === chosen).length)

    const { year, month } = parts(`${state.month}-01`)
    out('month', `${year}년 ${month}월`)
    $$('[data-month]').forEach((button) => {
      const to = shiftMonth({ month: state.month, by: Number(button.dataset.month) })
      button.toggleAttribute('aria-disabled', false)
      if (to < monthOf(firstDay) || to > monthOf(finalDay)) button.setAttribute('aria-disabled', 'true')
    })
  }

  const drawTimes = () => {
    const box = $('[data-times]')
    const held = box.contains(document.activeElement) ? document.activeElement.dataset.time : null
    box.innerHTML = TIMES.map((time) => {
      const left = seatsLeft({ cls: state.cls, date: state.date, time })
      const short = left > 0 && left < state.people
      const note = left === 0 ? '마감' : `${left}자리 남음`
      return `<button type="button" class="time" data-time="${time}" aria-pressed="${state.time === time}"${left === 0 || short ? ' disabled' : ''}><b>${clock(time)}</b> <span>${note}</span></button>`
    }).join('')
    if (held) box.querySelector(`[data-time="${held}"]`)?.focus()
  }

  /* 빚는 날부터 나오는 날까지를 하루 한 칸으로 잰 자. 말리는 날이 며칠인지가 고른 날마다 다르다 */
  const FIRST_FIRE = 9 // 가마 여는 날의 9일 전부터 이틀 초벌
  const LAST_FIRE = 2 // 이틀 전부터 재벌
  const drawSteps = ({ kiln }) => {
    const whole = daysBetween({ from: state.date, to: kiln })
    const dry = whole - FIRST_FIRE
    const kindOf = (index) => {
      if (index === 0 || index === whole) return 'end'
      return [whole - FIRST_FIRE, whole - FIRST_FIRE + 1, whole - LAST_FIRE, whole - LAST_FIRE + 1].includes(index) ? 'fire' : 'wait'
    }
    const ruler = $('[data-ruler]')
    ruler.style.setProperty('--days', whole + 1)
    ruler.innerHTML = Array.from({ length: whole + 1 }, (_, index) => {
      const { month, day } = parts(addDays({ date: state.date, days: index }))
      return `<span data-kind="${kindOf(index)}"${index > 0 && day === 1 ? ` data-month="${month}월"` : ''}>${day}</span>`
    }).join('')
    out('kilnDry', `그중 ${dry}일은 선반에서 천천히 말라요. 가마는 둘째, 넷째 토요일에 열어요.`)
    const rows = [
      [state.date, '빚고 이름을 새겨요', '밑면에 새긴 이름으로 가마에서 내 그릇을 찾아요.'],
      [addDays({ date: kiln, days: -FIRST_FIRE }), '800도로 초벌해요', '이틀 굽고 식혀서 유약을 바르고 다시 말려요.'],
      [kiln, '가마를 열어요', '1,250도에서 이틀 구운 그릇이 12% 줄어서 나와요. 오후 1시부터 찾아가세요.'],
    ]
    const list = $('[data-steps]')
    list.style.setProperty('--dry', dry / (whole + 1))
    list.innerHTML = rows.map(([date, title, text]) => `<li><time datetime="${date}">${md(date)}</time><div><h3>${title}</h3><p>${text}</p></div></li>`).join('')
  }

  const render = () => {
    const cls = CLASSES[state.cls]
    const kiln = kilnFor(state.date)
    const total = cls.price * state.people
    document.documentElement.dataset.class = state.cls
    drawDate({ side: 'day', date: state.date })
    drawDate({ side: 'kiln', date: kiln })
    out('dayLabel', cls.dayLabel)
    out('kilnLabel', cls.kilnLabel)
    out('dateFull', mdw(state.date))
    out('people', `${state.people}명`)
    out('whenShort', state.time ? `${md(state.date)} ${clock(state.time)}` : mdw(state.date))
    out('whenFull', state.time ? `${mdw(state.date)} ${clock(state.time)}` : mdw(state.date))
    out('classPeople', `${cls.name}, ${state.people}명`)
    out('total', won(total))
    out('sum', state.time ? `${won(cls.price)} × ${state.people}명` : `한 사람 ${won(cls.price)}`)
    $('[data-total]').hidden = !state.time // 시간까지 골라야 합계가 나온다
    out('kilnFrom', `${mdw(kiln)}부터`)
    out('kilnTitle', `${cls.until} ${daysBetween({ from: state.date, to: kiln })}일`)
    if (!state.busy) out('submit', state.time ? '예약하기' : '시간을 골라 주세요')
    $('[data-submit]').toggleAttribute('data-wait', !state.time)
    $$('input[name="hero-class"], input[name="book-class"]').forEach((input) => { input.checked = input.value === state.cls })
    $$('.pair-photo picture').forEach((node) => { node.toggleAttribute('data-on', node.dataset.for === state.cls); node.querySelector('img').toggleAttribute('aria-hidden', false); if (node.dataset.for !== state.cls) node.querySelector('img').setAttribute('aria-hidden', 'true') })
    $$('[data-people]').forEach((button) => {
      const next = state.people + Number(button.dataset.people)
      if (next < 1 || next > maxPeople()) button.setAttribute('aria-disabled', 'true')
      else button.removeAttribute('aria-disabled')
    })
    $$('[data-day]').forEach((button) => {
      if (nextOpen({ cls: state.cls, date: state.date, by: Number(button.dataset.day) })) button.removeAttribute('aria-disabled')
      else button.setAttribute('aria-disabled', 'true')
    })
    drawCalendar()
    drawTimes()
    drawSteps({ kiln })
  }

  /* 닫는 장면 — 지금 예약할 수 있는 가장 빠른 가마. 고른 날과 상관없이 오늘 기준이다 */
  const drawClosing = () => {
    const kiln = kilnFor(nextOpen({ cls: 'wheel', date: today, by: 1 }))
    const last = lastDayFor(kiln)
    out('closeA', `${md(last < firstDay ? firstDay : last)}까지 빚으면`)
    out('closeB', `${md(kiln)}에 나와요`)
    // 폰에서는 앞줄이 화면 폭을 꽉 채운다 — 날짜 자릿수가 늘면 그만큼 작아진다
    $('#closing-title').style.setProperty('--em', 7.4 + 0.6 * ($('[data-out="closeA"]').textContent.replace(/\D/g, '').length - 2))
  }

  /* ---------------- 조작 ---------------- */
  document.addEventListener('change', (event) => {
    if (event.target.matches('input[name="hero-class"], input[name="book-class"]')) setClass(event.target.value)
  })

  document.addEventListener('click', (event) => {
    const button = event.target.closest('button, a')
    if (!button) return
    const { day, people, month, pickDay, time, pick } = button.dataset
    if (button.getAttribute('aria-disabled') === 'true') {
      if (people) setPeople(Number(people))
      if (pickDay) say(`${mdw(pickDay)}, ${STATE_NAMES[button.dataset.state]}`)
      return
    }
    if (day) { setDate({ date: nextOpen({ cls: state.cls, date: state.date, by: Number(day) }) }); say(`${mdw(state.date)}에 빚으면 ${md(kilnFor(state.date))}에 나와요`) }
    if (people) setPeople(Number(people))
    if (month) { state.month = shiftMonth({ month: state.month, by: Number(month) }); state.focus = null; render() }
    if (pickDay) { setDate({ date: pickDay }); say(`${mdw(pickDay)}에 빚으면 ${md(kilnFor(pickDay))}에 나와요`) }
    if (time) { state.time = state.time === time ? null : time; render() }
    if (pick) setClass(pick)
  })

  /* 달력의 방향키 — 못 고르는 날에도 선다. 건너뛰면 까닭을 들을 길이 없다 */
  $('[data-days]').addEventListener('keydown', (event) => {
    const from = event.target.dataset?.pickDay
    if (!from) return
    const weekday = parts(from).weekday
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -weekday, End: 6 - weekday, PageUp: -28, PageDown: 28 }
    if (!Object.hasOwn(steps, event.key)) return
    event.preventDefault()
    let to = addDays({ date: from, days: steps[event.key] })
    const min = `${monthOf(firstDay)}-01`
    if (to < min) to = min
    if (to > finalDay) to = finalDay
    state.focus = to
    state.month = monthOf(to)
    drawCalendar()
  })

  /* 폰 메뉴 */
  const menuButton = $('[data-menu]')
  const menu = $('#menu')
  const setMenu = (open) => { menu.hidden = !open; menuButton.setAttribute('aria-expanded', String(open)) }
  menuButton.addEventListener('click', () => setMenu(menu.hidden))
  menu.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false) })
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !menu.hidden) { setMenu(false); menuButton.focus() } })

  /* ---------------- 보내기 ---------------- */
  const form = $('[data-form]')
  const phoneOk = (value) => /^01[016789]\d{7,8}$/.test(value.replace(/\D/g, ''))
  const check = ({ input, ok }) => {
    document.getElementById(`${input.id}-error`).hidden = ok
    if (ok) input.removeAttribute('aria-invalid')
    else input.setAttribute('aria-invalid', 'true')
    return ok
  }
  const checks = { name: (input) => input.value.trim().length > 0, phone: (input) => phoneOk(input.value) }
  form.addEventListener('input', (event) => { const { target } = event; if (target.getAttribute('aria-invalid')) check({ input: target, ok: checks[target.id](target) }) })
  $('#phone').addEventListener('blur', (event) => {
    const digits = event.target.value.replace(/\D/g, '')
    if (phoneOk(digits)) event.target.value = digits.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3')
  })

  const show = (view) => $$('[data-view]').forEach((node) => { node.hidden = node.dataset.view !== view })
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (state.busy) return
    if (!state.time) {
      $('#when-title').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'center' })
      $('[data-time]:not(:disabled)')?.focus({ preventScroll: true })
      say('시간을 먼저 골라 주세요')
      return
    }
    const wrong = ['name', 'phone'].map((id) => document.getElementById(id)).filter((input) => !check({ input, ok: checks[input.id](input) }))
    if (wrong.length) { wrong[0].focus(); return }
    const button = $('[data-submit]')
    state.busy = true
    button.setAttribute('aria-busy', 'true')
    out('submit', '예약하는 중')
    await new Promise((resolve) => setTimeout(resolve, 700)) // 견본이라 서버 대신 잠깐 기다린다
    state.busy = false
    button.removeAttribute('aria-busy')
    const kiln = kilnFor(state.date)
    $('[data-done-title]').textContent = `${mdw(state.date)} ${clock(state.time)}`
    out('doneLead', `${state.cls === 'wheel' ? '사발은' : '접시는'} ${mdw(kiln)}, 오후 1시부터 찾아가세요.`)
    out('number', `H${state.date.slice(5).replace('-', '')}-${String(hash(`${state.date}${state.time}${$('#phone').value}`) % 900 + 100)}`)
    out('doneClass', `${CLASSES[state.cls].name}, ${state.people}명`)
    out('doneName', $('#name').value.trim())
    $('[data-done-photo]').src = CLASSES[state.cls].photo
    show('done')
    $('[data-done-title]').focus({ preventScroll: true })
    $('#book').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' })
    watch()
  })

  $('[data-again]').addEventListener('click', () => { show('form'); render(); $('#when-title').focus(); watch() })
  $('[data-ics]').addEventListener('click', () => {
    const plain = (date) => date.replaceAll('-', '')
    const kiln = kilnFor(state.date)
    const [h, m] = state.time.split(':').map(Number)
    const end = h * 60 + m + CLASSES[state.cls].minutes
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//heukson//KO',
      'BEGIN:VEVENT', `UID:class-${state.date}@heukson.example`, `DTSTART;TZID=Asia/Seoul:${plain(state.date)}T${two(h)}${two(m)}00`, `DTEND;TZID=Asia/Seoul:${plain(state.date)}T${two(Math.floor(end / 60))}${two(end % 60)}00`, `SUMMARY:흙손 ${CLASSES[state.cls].name}`, 'END:VEVENT',
      'BEGIN:VEVENT', `UID:kiln-${kiln}@heukson.example`, `DTSTART;VALUE=DATE:${plain(kiln)}`, 'SUMMARY:흙손 가마 여는 날, 그릇 찾기', 'END:VEVENT', 'END:VCALENDAR']
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }))
    link.download = 'heukson.ics'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    say('일정 파일을 내려받았어요')
  })

  /* ---------------- 첫 화면을 지나면 고른 것을 머리(폰은 아래 바)로 이어 간다. 예약 구역에서는 사라진다 ---------------- */
  const seen = { hero: true, book: false, close: false }
  const watch = () => {
    const done = $('[data-view="form"]').hidden
    const on = !seen.hero && !seen.book && !seen.close && !done // 닫는 장면에는 같은 버튼이 있다
    $('[data-carry]').hidden = !on
    $('.head-hours').hidden = on
    $('[data-bar]').hidden = !on
  }
  const eyes = new IntersectionObserver((entries) => {
    entries.forEach((entry) => { seen[entry.target.dataset.eye] = entry.isIntersecting })
    watch()
  }, { rootMargin: '-80px 0px -10% 0px' })
  $$('[data-eye]').forEach((node) => eyes.observe(node))

  render()
  drawClosing()
})()
