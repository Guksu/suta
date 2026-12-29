const $ = (selector) => document.querySelector(selector)
const book = BOOKS.find(({ id }) => id === new URLSearchParams(location.search).get('b')) ?? BOOKS[0]
let extended = readExtended()

const ALT = { carpenter: '표지에 노을과 의자가 그려진 빨간 책', garden: '표지에 무가 그려진 초록 책', tofu: '표지에 두부 한 모가 그려진 옅은 회색 책', cat: '표지에 상자에 든 고양이가 그려진 노란 책', train: '표지에 밤 열차가 그려진 남색 책' }

const paint = () => {
  const undo = extended.includes(book.id)
  const loan = loanOf({ book, extendedNow: undo })
  const until = untilOf(loan.due)
  $('#back').href = `home.html${extended.length > 0 ? `?x=${extended.join(',')}` : ''}`
  if (loan.held) {
    $('#slip').dataset.kind = 'held'
    $('#s-from').previousElementSibling.textContent = '들어온 날'
    $('#s-from').textContent = stampOf(book.arrived)
    $('#s-due').previousElementSibling.textContent = '맡아 두는 날'
    $('#s-due').textContent = stampOf(loan.due)
    $('#s-next-cell').hidden = true
    $('#say').innerHTML = `<b>${fullDate(loan.due)}까지 맡아 둬요</b>2층 안내대에서 빌려 가세요. 이 책까지 다섯 권이에요`
    $('#bar').toggleAttribute('data-bare', true)
    $('#extend').hidden = true
    return
  }
  $('#s-from').textContent = stampOf(book.borrowed)
  $('#s-due').textContent = stampOf(loan.base)
  $('#s-next').textContent = stampOf(loan.next)
  $('#slip').toggleAttribute('data-extended', loan.extended)
  $('#s-next-cell').toggleAttribute('data-empty', !loan.extended)
  $('#say').innerHTML = loan.extended
    ? `<b>${fullDate(loan.due)}까지예요</b>한 번 연장해서 더 늘릴 수 없어요`
    : `<b>${until === '내일까지' ? until : `${fullDate(loan.due)}까지`}예요</b>연장은 한 번, 7일이 늘어요`
  $('#extend').hidden = loan.extended && !undo
  $('#bar').toggleAttribute('data-bare', loan.extended && !undo)
  $('#extend').textContent = undo ? '연장 되돌리기' : `${dateOf(loan.next)}까지 연장`
  $('#extend').classList.toggle('kit-button-outline', undo)
}

if (book.id !== 'carpenter') {
  document.title = `${book.title} | 가람도서관`
  $('#cover').src = `photos/cover-${book.id}.webp`
  $('#cover').alt = ALT[book.id]
  $('#title').textContent = book.title
  $('#byline').textContent = `${book.author} ${book.kind}`
  $('#about').replaceChildren(...book.about.map((text) => Object.assign(document.createElement('p'), { textContent: text })))
  $('#f-shelf').textContent = book.shelf
  $('#s-call').textContent = book.call
  $('#f-pub').textContent = `${book.publisher}, ${book.year}년`
  $('#f-pages').textContent = `${book.pages}쪽`
}

$('#extend').addEventListener(
  'click',
  oncePress(() => {
    const undo = extended.includes(book.id)
    extended = undo ? extended.filter((id) => id !== book.id) : [...extended, book.id]
    writeExtended(extended)
    $('#slip').toggleAttribute('data-stamping', !undo)
    paint()
    $('#said').textContent = undo ? '연장을 되돌렸어요' : `7일 연장했어요. ${$('#say').firstElementChild.textContent}`
  }),
)
addEventListener('pageshow', () => {
  extended = readExtended()
  paint()
})
paint()
