// 출석부 — 맡기는 날에 보리 얼굴이 붙는다. 누르면 붙고 다시 누르면 떨어진다.
const DAYS = [
  { d: 12, w: '월', state: 'past' },
  { d: 13, w: '화', state: 'none' },
  { d: 14, w: '수', state: 'today' },
  { d: 15, w: '목', state: 'open' },
  { d: 16, w: '금', state: 'booked' },
  { d: 19, w: '월', state: 'open' },
  { d: 20, w: '화', state: 'open' },
  { d: 21, w: '수', state: 'open' },
  { d: 22, w: '목', state: 'full' },
  { d: 23, w: '금', state: 'open' },
  { d: 26, w: '월', state: 'open' },
  { d: 27, w: '화', state: 'full' },
  { d: 28, w: '수', state: 'open' },
  { d: 29, w: '목', state: 'open' },
  { d: 30, w: '금', state: 'open' },
]
const COUNT = ['', '하루', '이틀', '사흘', '나흘', '닷새']
const picked = new Set([19]) // 가장 이른 월요일이 이미 골라져 있다
let lastBooked = []

const list = document.querySelector('#days')
const go = document.querySelector('#go')
const done = document.querySelector('#done')
const undo = document.querySelector('#undo')
const face = '<img src="photos/face.webp" width="216" height="216" alt="">'
const noteOf = { past: '다녀옴', today: '오늘', rest: '오늘', booked: '예약됨', full: '마감' }

const cellOf = ({ d, w, state }) => {
  const name = `<b>${d}</b><span class="kit-sr">일 ${w}요일</span>`
  const note = noteOf[state] ? `<small class="book-note">${noteOf[state]}</small>` : ''
  const seat = `<span class="book-seat">${['none', 'rest', 'full'].includes(state) ? '' : face}</span>`
  if (state === 'open')
    return `<li class="book-day" data-state="open"><button type="button" class="book-pick" data-day="${d}" aria-pressed="${picked.has(d)}">${name}${seat}</button></li>`
  return `<li class="book-day" data-state="${state}">${name}${seat}${note}</li>`
}

const dayOf = (d) => DAYS.find((day) => day.d === d)
const nameOf = (days) => (days.length === 1 ? `${days[0]}일 ${dayOf(days[0]).w}요일` : days.map((d) => `${d}일`).join(', '))

const paintButton = () => {
  const days = [...picked].sort((a, b) => a - b)
  go.disabled = days.length === 0
  if (days.length === 0) go.textContent = '맡길 날을 골라 주세요'
  else go.textContent = `${days.length < 4 ? nameOf(days) : (COUNT[days.length] ?? `${days.length}일`)} 맡기기`
}
const paint = () => {
  list.innerHTML = DAYS.map(cellOf).join('')
  paintButton()
}

list.addEventListener('click', (event) => {
  const button = event.target.closest('.book-pick')
  if (!button) return
  const d = Number(button.dataset.day)
  if (picked.has(d)) picked.delete(d)
  else picked.add(d)
  button.setAttribute('aria-pressed', picked.has(d))
  done.textContent = ''
  undo.hidden = true
  paintButton()
})

go.addEventListener('click', () => {
  if (picked.size === 0) return
  lastBooked = [...picked].sort((a, b) => a - b)
  lastBooked.forEach((d) => (dayOf(d).state = 'booked'))
  picked.clear()
  paint()
  done.textContent = `${nameOf(lastBooked)} 예약했어요`
  undo.hidden = false
  undo.focus({ preventScroll: true })
})

undo.addEventListener('click', () => {
  lastBooked.forEach((d) => {
    dayOf(d).state = 'open'
    picked.add(d)
  })
  lastBooked = []
  done.textContent = ''
  undo.hidden = true
  paint()
  go.focus({ preventScroll: true })
})

// 맡기지 않은 날(?day=off)과 집에 간 뒤(?day=done) — 큰 사진이 접히고 다음에 볼 날이 선다
const day = new URLSearchParams(location.search).get('day')
if (day === 'off') {
  dayOf(14).state = 'past'
  dayOf(15).state = 'rest'
}
paint()

if (day === 'off' || day === 'done') {
  const home = document.querySelector('.home')
  const past = `<a class="kit-first-done" href="detail.html"><img src="photos/face.webp" width="56" height="56" alt=""><span class="kit-first-done-text">${day === 'done' ? '오늘 하루 다시 보기' : '어제 하루 다시 보기'}<small>10월 14일, 사진 7장</small></span></a>`
  home.dataset.day = day
  document.querySelector('.now').outerHTML = `<section class="kit-first" data-layout="status" data-state="none" aria-label="다음에 만날 날"><p class="kit-first-label">${day === 'done' ? '보리는 집에 갔어요' : '오늘은 집에 있는 날'}</p><h2 class="kit-first-value" style="--kit-first-em: 6.6">금요일 8:30</h2><p class="kit-first-sub">10월 16일에 다시 만나요</p>${past}</section>`
  document.querySelectorAll('.did, .lines').forEach((part) => part.remove())
}

// 상태 표시줄 — 어두운 사진 위에서는 흰 글자, 지나면 검은 글자
const bar = document.querySelector('.statusbar')
const now = document.querySelector('.now')
const tint = () => (bar.dataset.on = now && now.getBoundingClientRect().bottom > 48 ? 'photo' : 'page')
addEventListener('scroll', tint, { passive: true })
tint()

// 예약 탭 — 같은 화면의 출석부로
document.querySelector('.bottom-nav a[href="#book"]').addEventListener('click', (event) => {
  event.preventDefault()
  const book = document.querySelector('#book')
  book.focus({ preventScroll: true })
  book.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
})
