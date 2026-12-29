const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => [...document.querySelectorAll(selector)]
const bookOf = (id) => BOOKS.find((book) => book.id === id)

let picked = 'carpenter'
let extended = readExtended()
const stateOf = (book) => loanOf({ book, extendedNow: extended.includes(book.id) })
const linkOf = (id) => `detail.html?b=${id}${extended.length > 0 ? `&x=${extended.join(',')}` : ''}`

// 책장의 그림 — 고른 책이 앞으로 나온 사진으로 바꾼다. 처음 것 말고는 화면이 다 뜬 뒤에 받는다
const photoOf = (id) => {
  const found = $(`.bay-photo[data-book="${id}"]`)
  if (found) return found
  const photo = new Image(1170, 1320)
  photo.className = 'bay-photo'
  photo.dataset.book = id
  photo.alt = ''
  photo.src = `photos/shelf-${id}.webp`
  $$('.bay-photo').at(-1).after(photo)
  return photo
}
const showPhoto = async (id) => {
  const photo = photoOf(id)
  const ready = await photo.decode().then(() => true, () => false)
  if (!ready || picked !== id) return // 그림이 늦거나 오지 않으면 보던 책장을 그대로 둔다
  $$('.bay-photo').forEach((other) => other.toggleAttribute('data-on', other === photo))
}

const paint = () => {
  for (const button of $$('.bay-book')) {
    const book = bookOf(button.dataset.book)
    const loan = stateOf(book)
    button.setAttribute('aria-pressed', String(book.id === picked))
    if (!loan.held) button.querySelector('[data-day]').textContent = untilOf(loan.due) === '내일까지' ? '내일' : dayOf(loan.due)
  }
  const book = bookOf(picked)
  const loan = stateOf(book)
  const until = untilOf(loan.due)
  const name = $('#due-name')
  name.href = linkOf(book.id)
  name.firstElementChild.textContent = book.title
  $('#due-until').textContent = until
  $('#due-until').toggleAttribute('data-short', until.length < 6)
  $('#due-note').textContent = loan.held
    ? `오늘 들어왔어요. ${book.shelf}에 있어요`
    : loan.extended && !extended.includes(book.id)
      ? '한 번 연장한 책이라 더 늘릴 수 없어요'
      : loan.extended
        ? `${WEEK[toDate(loan.due).getUTCDay()]}에 돌려주세요`
        : `${until === '내일까지' ? fullDate(loan.due) : WEEK[toDate(loan.due).getUTCDay()]}에 돌려주세요`
  const action = $('#due-action')
  const undo = extended.includes(book.id)
  action.hidden = !loan.canExtend && !undo
  action.textContent = undo ? '되돌리기' : '7일 연장'
  action.classList.toggle('kit-button-outline', undo)
  $$('a.row-link').forEach((link) => (link.href = linkOf('train')))
}

$$('.bay-book').forEach((button) =>
  button.addEventListener('click', () => {
    picked = button.dataset.book
    paint()
    showPhoto(picked)
    $('#said').textContent = `${$('#due-name').textContent.trim()}, ${$('#due-until').textContent}`
  }),
)

$('#due-action').addEventListener(
  'click',
  oncePress(() => {
    const book = bookOf(picked)
    const undo = extended.includes(picked)
    extended = undo ? extended.filter((id) => id !== picked) : [...extended, picked]
    writeExtended(extended)
    paint()
    const until = fullDate(stateOf(book).due)
    $('#said').textContent = undo ? `연장을 되돌렸어요. ${until}까지예요` : `7일 연장했어요. ${until}까지예요`
  }),
)

const row = ({ lead, title, small, href }) => {
  const item = document.createElement('li')
  item.className = 'kit-next-row'
  if (lead) {
    const time = document.createElement('time')
    time.className = 'kit-next-lead'
    time.textContent = lead
    item.append(time)
  }
  const text = document.createElement('span')
  text.className = 'kit-next-text'
  const name = document.createElement(href ? 'a' : 'span')
  name.className = href ? 'kit-next-name row-link' : 'kit-next-name'
  if (href) name.href = href
  name.textContent = title
  const line = document.createElement('small')
  line.textContent = small
  text.append(name, line)
  item.append(text)
  return item
}

$$('[data-records]').forEach((list) => {
  const count = list.dataset.records === 'all' ? RECORDS.length : Number(list.dataset.records)
  list.replaceChildren(...RECORDS.slice(0, count).map(({ title, author, returned }) => row({ lead: dateOf(returned), title, small: author })))
})

// 책 찾기 — 이름과 지은이에서 찾는다
const find = () => {
  const word = $('#q').value.trim().replace(/\s+/g, '').toLowerCase()
  const mine = BOOKS.map((book) => ({ ...book, id: book.id, small: book.arrived ? '예약한 책, 오늘 들어왔어요' : `내가 빌린 책, ${untilOf(stateOf(book).due)}` }))
  const others = SHELF.map((book) => ({ ...book, small: book.back ? `빌려 간 책, ${dateOf(book.back)}에 돌아와요` : `${book.shelf}, ${book.call}` }))
  const found = [...others, ...mine].filter(({ title, author }) => `${title}${author}`.replace(/\s+/g, '').toLowerCase().includes(word))
  $('#find-list').replaceChildren(...found.map(({ id, title, author, small }) => row({ title, small: `${author}. ${small}`, href: id ? linkOf(id) : undefined })))
  $('#find-count').textContent = found.length > 0 ? `${found.length}권` : '찾는 책이 없어요. 띄어쓰기나 지은이 이름을 바꿔서 찾아보세요'
}
$('#q').addEventListener('input', find)

// 아래 메뉴 — 주소의 #이 어느 화면인지 정한다. 뒤로 가기가 그대로 듣는다
const showView = ({ focus }) => {
  const tab = ['search', 'records'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home'
  $$('.view').forEach((view) => (view.hidden = view.id !== `view-${tab}`))
  $$('.bottom-nav-link').forEach((link) => (link.dataset.tab === tab ? link.setAttribute('aria-current', 'page') : link.removeAttribute('aria-current')))
  document.title = { home: '가람도서관', search: '책 찾기 | 가람도서관', records: '지난 기록 | 가람도서관' }[tab]
  if (tab === 'search') find()
  if (!focus) return
  scrollTo(0, 0)
  const title = $(`#view-${tab} h1`)
  title.tabIndex = -1
  title.focus({ preventScroll: true })
}
addEventListener('hashchange', () => showView({ focus: true }))
// 상세에서 연장하고 뒤로 왔을 때 — 저장해 둔 화면(bfcache)이 옛 날짜를 보이지 않게 다시 읽는다
addEventListener('pageshow', () => {
  extended = readExtended()
  paint()
})
showView({ focus: false })
paint()
addEventListener('load', () => BOOKS.forEach(({ id }) => photoOf(id)))
