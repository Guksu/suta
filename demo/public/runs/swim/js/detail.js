/* 표 사기 — 고른 시간의 레인에, 고른 사람 수만큼 사람이 들어온다 */
{
  const { SESSIONS, PEOPLE, PER_BUY, MINUTES, params, now, clock, won, tickets, myTickets, buy, countOf, totalOf, peopleText, link } = Pool
  const $ = (id) => document.getElementById(id)
  const ICON = (d) => `<svg class="qty-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${d}</svg>`
  const MINUS = ICON('<path d="M5 12h14"/>')
  const PLUS = ICON('<path d="M5 12h14"/><path d="M12 5v14"/>')
  // 사진 속 네 사람. x·y는 레인 안의 자리(%), 들어오는 차례대로
  const SWIMMERS = [
    { file: 's2', width: 222, x: 100, y: 34 },
    { file: 's3', width: 140, x: 42, y: 100 },
    { file: 's1', width: 142, x: 100, y: 100 },
    { file: 's4', width: 134, x: 74, y: 0 },
  ]

  const open = SESSIONS.filter((session) => session.start > now)
  const canBuy = open.filter((session) => session.left > 0)
  const people = { adult: 1, teen: 0, child: 0, senior: 0 }
  let session = canBuy.find(({ id }) => id === params.get('time')) ?? canBuy[0]

  $('back').href = link('home.html')
  $('home').href = link('home.html')

  /* ---- 레인 ---- */
  const paintLane = ({ target, counts }) => {
    const sizes = PEOPLE.flatMap(({ id, size }) => Array(counts[id] ?? 0).fill(size))
    const box = $('swimmers')
    SWIMMERS.forEach(({ file, width, x, y }, index) => {
      let img = box.children[index]
      if (!img) {
        img = document.createElement('img')
        img.src = `photos/${file}.webp`
        img.alt = ''
        img.style.cssText = `--x: ${x}%; --y: ${y}%; --w: ${width}px`
        box.append(img)
      }
      img.toggleAttribute('data-in', index < sizes.length)
      if (sizes[index]) img.style.setProperty('--size', sizes[index])
    })
    $('lane-time').textContent = clock(target.start)
    $('lane-sub').textContent = `${clock(target.start + MINUTES)}까지, 레인 ${target.lanes}개`
  }

  /* ---- 시간 ---- */
  const slots = $('slots')
  slots.innerHTML = open.map(({ id, start, left }) => `<li><button type="button" class="kit-slot" data-id="${id}"${left ? '' : ' disabled'}>${clock(start)}<small>${left ? `${left}자리` : '매진'}</small></button></li>`).join('')
  slots.style.setProperty('--kit-slot-columns', Math.max(open.length, 1))
  slots.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-id]')
    if (!button) return
    session = SESSIONS.find(({ id }) => id === button.dataset.id)
    paint()
  })

  /* ---- 사람 수 ---- */
  $('people').innerHTML = PEOPLE.map(({ id, name, age, price }) => `<li class="person">
    <span class="person-text"><span class="person-name">${name}</span><small>${age}</small></span>
    <span class="person-price">${won(price)}</span>
    <span class="qty" role="group" aria-label="${name} 수" data-id="${id}"><button type="button" class="qty-button" data-step="-1">${MINUS}<span class="kit-sr">${name} 줄이기</span></button><output class="qty-value">0</output><button type="button" class="qty-button" data-step="1">${PLUS}<span class="kit-sr">${name} 늘리기</span></button></span></li>`).join('')
  const most = () => Math.min(PER_BUY, session.left)
  $('people').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-step]')
    if (!button) return
    const id = button.closest('.qty').dataset.id
    const step = Number(button.dataset.step)
    if (step > 0 ? countOf(people) >= most() : people[id] === 0) return
    people[id] += step
    const value = button.closest('.qty').querySelector('.qty-value')
    delete value.dataset.bump
    void value.offsetWidth // 같은 방향으로 이어 눌러도 다시 움직이게
    value.dataset.bump = step > 0 ? 'up' : 'down'
    paint()
  })

  /* ---- 입장 막대 부호 — 읽히는 진짜 Code 128 B ---- */
  const BARS = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232'.split(' ')
  const paintBarcode = (text) => {
    const codes = [104, ...[...text].map((letter) => letter.charCodeAt(0) - 32)]
    const check = codes.reduce((sum, code, index) => sum + code * Math.max(index, 1), 0) % 103
    let x = 0
    let path = ''
    for (const [index, width] of [...[...codes, check].map((code) => BARS[code]).join(''), ...'2331112'].entries()) {
      if (index % 2 === 0) path += `M${x} 0h${width}v40h-${width}z`
      x += Number(width)
    }
    $('barcode').setAttribute('viewBox', `0 0 ${x} 40`)
    $('barcode').querySelector('path').setAttribute('d', path)
  }

  /* ---- 화면 ---- */
  const pay = $('pay')
  const paint = () => {
    paintLane({ target: session, counts: people })
    for (const button of slots.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.id === session.id))
    const count = countOf(people)
    for (const group of $('people').querySelectorAll('.qty')) {
      const [less, more] = group.querySelectorAll('button')
      const value = people[group.dataset.id]
      group.querySelector('output').textContent = value
      less.setAttribute('aria-disabled', String(value === 0))
      more.setAttribute('aria-disabled', String(count >= most()))
      group.toggleAttribute('data-zero', value === 0)
    }
    // 더 못 늘리는 까닭은 끝에 닿은 순간 적는다 — 잠긴 +를 눌러 본 뒤에 알리지 않는다
    $('limit').textContent = count < most() ? '' : session.left < PER_BUY ? `남은 자리가 ${session.left}개예요` : `한 번에 ${PER_BUY}장까지 살 수 있어요`
    pay.disabled = count === 0
    pay.textContent = count === 0 ? '몇 명인지 골라 주세요' : `${count}장 ${won(totalOf(people))} 결제하기`
    $('rule-in').textContent = `${clock(session.start - 10)}부터`
    $('rule-refund').textContent = `${clock(session.start - 30)}까지 전부 돌려드려요`
  }

  const showTicket = ({ id, focus }) => {
    const target = SESSIONS.find((item) => item.id === id)
    const mine = tickets[id]
    paintLane({ target, counts: mine })
    $('screen').dataset.state = 'ticket'
    $('title').textContent = '내 표'
    document.title = '내 표 — 오리못 구립수영장'
    $('lane-left').innerHTML = `<b>표 ${countOf(mine)}장</b>`
    $('ticket-no').textContent = target.no
    paintBarcode(`ORM1229${target.no}`)
    $('ticket-in').textContent = `${clock(target.start - 10)}부터`
    $('ticket-people').textContent = peopleText(mine)
    $('ticket-paid').textContent = won(totalOf(mine))
    $('ticket-refund').textContent = `${clock(target.start - 30)}까지 전부 돌려드려요`
    // 산 시간이 둘 이상이면 같은 자리에서 바꿔 본다
    const all = myTickets()
    const row = $('my-slots')
    row.hidden = all.length < 2
    row.innerHTML = all.map((item) => `<li><button type="button" class="kit-slot" data-id="${item.id}" aria-pressed="${item.id === id}">${clock(item.start)}<small>${countOf(tickets[item.id])}장</small></button></li>`).join('')
    row.style.setProperty('--kit-slot-columns', 4)
    $('form').hidden = true
    $('ticket').hidden = false
    if (focus) {
      scrollTo(0, 0)
      $('title').focus({ preventScroll: true })
    }
  }
  $('my-slots').addEventListener('click', (event) => {
    const id = event.target.closest('button[data-id]')?.dataset.id
    if (!id) return
    showTicket({ id })
    $('my-slots').querySelector(`[data-id="${id}"]`).focus()
  })

  $('form').addEventListener('submit', (event) => {
    event.preventDefault()
    if (pay.getAttribute('aria-busy') === 'true' || countOf(people) === 0) return
    pay.setAttribute('aria-busy', 'true')
    pay.textContent = '결제하고 있어요'
    $('form').inert = true
    setTimeout(() => {
      buy({ id: session.id, people })
      // 새로 고치거나 뒤로 왔다 다시 와도 산 표가 보인다
      try {
        history.replaceState(null, '', link('detail.html', { ticket: session.id }))
      } catch {
        /* 파일로 연 화면에서 주소를 바꾸지 못해도 표는 보인다 */
      }
      showTicket({ id: session.id, focus: true })
    }, 900)
  })

  const saved = myTickets().find(({ id }) => id === params.get('ticket'))
  if (saved) showTicket({ id: saved.id })
  else if (session) paint()
  else location.replace(link('home.html')) // 오늘 남은 표가 없으면 살 것이 없다
}
