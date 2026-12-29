/* 홈 — 레인 하나가 자유수영 한 번이다 */
{
  const { SESSIONS, WEEK, TODAY, MINUTES, clock, until, upcoming, tickets, myTickets, countOf, link } = Pool
  const CHEVRON = '<svg class="lane-go" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>'
  const PHOTO = { 1400: 'lane-1', 1600: 'lane-2', 1900: 'lane-3', 2000: 'lane-4' }
  const rope = '<span class="rope" aria-hidden="true"></span>'
  const endOf = (time) => clock(Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) + MINUTES)
  const today = upcoming()
  const mine = (session) => Boolean(tickets[session.id])

  const lane = ({ session, first }) => {
    const time = clock(session.start)
    const out = session.left === 0
    const sub = first ? `${until(session.start)}, 레인 ${session.lanes}개` : `레인 ${session.lanes}개`
    const state = mine(session) ? `내 표 ${countOf(tickets[session.id])}장` : out ? '매진' : `${session.left}자리`
    // 맨 앞 레인은 가까워서 크다. 사진도 그 크기에 맞춘 것을 쓴다
    const photo = first ? 'lane-1' : PHOTO[session.id] === 'lane-1' ? 'lane-2' : PHOTO[session.id]
    const href = mine(session) ? link('detail.html', { ticket: session.id }) : link('detail.html', { time: session.id })
    const name = `<span class="kit-first-band-name" style="--kit-first-em: 2.600">${time}</span>`
    const open = out && !mine(session) ? name : `<a class="kit-first-open lane-open" href="${href}" aria-label="${time} ${mine(session) ? '내 표 보기' : `표 사기, ${session.left}자리 남음`}">${name}</a>`
    return `<li class="kit-first-band lane"${first ? ' data-first' : ''}${out && !mine(session) ? ' data-out' : ''}>
      <img class="lane-water" src="photos/${photo}.webp" width="${first ? 1010 : 1355}" height="${first ? 372 : 264}" alt="">${rope}
      ${open}<span class="kit-first-band-at">${sub}</span>
      <span class="lane-left">${state}${first && !mine(session) ? ' <small>남음</small>' : ''}</span>
      ${first ? `<span class="kit-button lane-buy" aria-hidden="true">${mine(session) ? '내 표 보기' : '표 사기'}</span>` : out && !mine(session) ? '' : CHEVRON}
    </li>`
  }

  const lanes = document.getElementById('lanes')
  if (today.length > 0) {
    lanes.innerHTML = today.map((session, index) => lane({ session, first: index === 0 })).join('')
  } else {
    // 오늘 물이 닫힌 뒤 — 같은 자리에서 내일 여는 때를 답한다
    const [next] = WEEK
    document.getElementById('title').textContent = '내일 자유수영'
    document.getElementById('day').textContent = `${TODAY.month}월 ${next.date}일 ${next.week}요일`
    lanes.innerHTML = next.times.map((time, index) => `<li class="kit-first-band lane"${index === 0 ? ' data-first data-rest' : ''}>
      <img class="lane-water" src="photos/${index === 0 ? 'lane-clear' : 'lane-0'}.webp" width="1010" height="372" alt="">${rope}
      <span class="kit-first-band-name" style="--kit-first-em: 2.600">${time}</span><span class="kit-first-band-at">${endOf(time)}까지</span></li>`).join('')
  }

  document.getElementById('week-rows').innerHTML = WEEK.map(({ date, week, times, off }) => `<li class="kit-next-row"${off ? ' data-off' : ''}>
    <span class="kit-next-lead">${date}일 ${week}</span><span class="week-times">${off ?? times.map((time) => `<time>${time}</time>`).join(' ')}</span></li>`).join('')

  const notice = document.getElementById('notice')
  const tab = document.getElementById('my-ticket')
  const [soon] = myTickets()
  if (soon) tab.href = link('detail.html', { ticket: soon.id })
  let timer
  tab.addEventListener('click', (event) => {
    if (soon) return
    event.preventDefault()
    notice.textContent = '아직 산 표가 없어요'
    notice.dataset.open = ''
    clearTimeout(timer)
    timer = setTimeout(() => delete notice.dataset.open, 2400)
  })

  // 표를 사고 뒤로 돌아온 화면은 산 표를 아직 모른다
  addEventListener('pageshow', (event) => {
    if (event.persisted) location.reload()
  })
}
