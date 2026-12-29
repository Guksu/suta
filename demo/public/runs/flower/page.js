/* 아침꽃 — 여는 때를 오늘 날짜로 말하고, 픽업 주문을 받는다(견본이라 어디로도 보내지 않는다).
 * 확인용 주소: ?now=2027-01-04T09:00 (부산 시각) · ?state=soldout (오늘 다 팔림) · ?state=fail (주문이 안 될 때) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const query = new URLSearchParams(location.search);
  const state = query.get('state');
  const SIZES = { s: ['신문지 반 장', '25,000원'], m: ['신문지 한 장', '38,000원'], l: ['신문지 두 장', '55,000원'] };
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  const OPEN_DAYS = [3, 4, 5, 6, 0];
  const OPEN = 10, LAST = 17; // 온라인으로 받는 마지막 시각. 가게는 다 팔리면 닫는다

  /* 부산 시각 — 보는 사람의 시간대와 상관없이 */
  const busan = () => {
    const given = query.get('now');
    if (given && !Number.isNaN(Date.parse(given + 'Z'))) return new Date(given + 'Z');
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    return new Date(Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute));
  };
  const now = busan();
  const hour = now.getUTCHours() + now.getUTCMinutes() / 60;
  const addDays = (d, n) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n));
  const today = addDays(now, 0);
  const isOpenDay = (d) => OPEN_DAYS.includes(d.getUTCDay());
  const gone = state === 'soldout';
  const nextOpen = (from) => { let d = from; while (!isOpenDay(d)) d = addDays(d, 1); return d; };
  const relative = (d) => { const n = Math.round((d - today) / 864e5); return n === 0 ? '오늘' : n === 1 ? '내일' : `${WEEK[d.getUTCDay()]}요일`; };

  /* ---- 지금 여는지 ---- */
  const openToday = isOpenDay(today);
  const status = openToday && hour < OPEN ? 'before' : openToday && !gone && hour < 21 ? 'open' : 'closed';
  const next = status === 'before' ? today : nextOpen(addDays(today, 1));
  $$('[data-now]').forEach((el) => { el.textContent = status === 'open' ? '지금 열려 있어요' : gone && openToday ? '오늘은 다 팔렸어요' : `${relative(next)} 10시에 열어요`; });
  $$('[data-close]').forEach((el) => { el.innerHTML = status === 'open' ? '다 팔릴<br>때까지<br>열어요' : `${relative(next)}<br>아침 10시에<br>문 열어요`; });

  /* ---- 찾는 날과 시간 ---- */
  const days = [];
  for (let d = today; days.length < 5; d = addDays(d, 1)) if (isOpenDay(d) && !(+d === +today && !gone && hour >= LAST)) days.push(d);
  const iso = (d) => d.toISOString().slice(0, 10);
  $('#days').innerHTML = days.map((d) => {
    const out = gone && +d === +today;
    return `<label class="pick"><input type="radio" name="day" value="${iso(d)}"${out ? ' disabled' : ''}><span class="cell"><small>${relative(d).replace('요일', '')}<span class="sr">${relative(d).endsWith('요일') ? '요일' : ''} ${d.getUTCMonth() + 1}월</span></small> <b>${d.getUTCDate()}</b><span class="sr">일</span>${out ? '<small>다 팔림</small>' : ''}</span></label>`;
  }).join('');
  const form = $('#form');
  const pickedDay = () => days.find((d) => iso(d) === form.elements.day.value);
  const drawTimes = () => {
    const day = pickedDay(); const kept = form.elements.time?.value;
    $('#times').innerHTML = Array.from({ length: LAST - OPEN + 1 }, (_, i) => OPEN + i).map((h) => {
      const past = +day === +today && h < hour + 0.5; // 묶는 데 30분
      return `<label class="pick"><input type="radio" name="time" value="${h}"${past ? ' disabled' : ''}><span class="cell">${h}시${past ? '<span class="sr"> 지난 시각</span>' : ''}</span></label>`;
    }).join('');
    const free = $$('#times input:not(:disabled)');
    (free.find((i) => i.value === kept) ?? free[0]).checked = true;
    const day2 = relative(day);
    $('#hint').textContent = `${day2} 새벽 3시에 사 온 꽃으로 묶어 둘게요.`;
  };
  $('#days input:not(:disabled)').checked = true;
  drawTimes();

  /* ---- 크기 ---- */
  const drawSize = () => {
    const s = form.elements.size.value;
    $('#send-price').textContent = SIZES[s][1];
    $$('.order-photo img').forEach((i) => i.toggleAttribute('data-on', i.dataset.size === s));
  };
  $$('[data-pick]').forEach((a) => a.addEventListener('click', () => { form.elements.size.value = a.dataset.pick; drawSize(); }));
  form.addEventListener('change', (e) => { if (e.target.name === 'day') drawTimes(); if (e.target.name === 'size') drawSize(); });
  drawSize();

  /* ---- 보내기 ---- */
  const digits = (v) => v.replace(/\D/g, '');
  const checks = { who: (v) => (v.trim() ? '' : '이름을 적어 주세요'), tel: (v) => (/^0\d{8,10}$/.test(digits(v)) ? '' : v.trim() ? '전화번호를 끝까지 적어 주세요' : '전화번호를 적어 주세요') };
  const showError = (id, message) => {
    const input = $('#' + id), field = input.closest('.field'); let p = $('.field-error', field);
    field.toggleAttribute('data-invalid', !!message);
    if (!message) { p?.remove(); input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); return; }
    if (!p) { p = document.createElement('p'); p.className = 'field-error'; p.id = id + '-error'; field.append(p); }
    p.textContent = message; input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', p.id);
  };
  $('#tel').addEventListener('blur', (e) => { const d = digits(e.target.value); if (/^01\d{8,9}$/.test(d)) e.target.value = d.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3'); });
  ['who', 'tel'].forEach((id) => $('#' + id).addEventListener('input', (e) => { if (e.target.hasAttribute('aria-invalid')) showError(id, checks[id](e.target.value)); }));

  let sending = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    const bad = ['who', 'tel'].filter((id) => { const m = checks[id]($('#' + id).value); showError(id, m); return m; });
    if (bad.length) { $('#' + bad[0]).focus(); return; }
    sending = true; $('#fail').hidden = true;
    $('#send').setAttribute('aria-disabled', 'true'); $('#send').setAttribute('aria-busy', 'true'); $('#send-label').textContent = '주문을 넣고 있어요'; $('#send-price').hidden = true;
    await new Promise((r) => setTimeout(r, 700));
    sending = false; $('#send').removeAttribute('aria-disabled'); $('#send').removeAttribute('aria-busy'); $('#send-label').textContent = '픽업 주문하기'; $('#send-price').hidden = false;
    if (state === 'fail') { $('#fail').textContent = '주문을 넣지 못했어요. 다시 눌러 주시거나 051-000-0310으로 전화해 주세요.'; $('#fail').hidden = false; return; }
    finish();
  });
  const finish = () => {
    const f = form.elements, d = pickedDay(), s = SIZES[f.size.value];
    const box = $('#done');
    box.innerHTML = `<h3 class="done-title" tabindex="-1">주문을 받았어요</h3><p class="done-say">${relative(d)} 새벽 3시에 사 온 꽃으로 묶어 둘게요.</p>
      <dl class="done-list"><div><dt>찾는 날</dt><dd>${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${WEEK[d.getUTCDay()]}요일 ${f.time.value}시</dd></div><div><dt>꽃다발</dt><dd>${s[0]}, ${s[1]}</dd></div><div><dt>이름</dt><dd data-who></dd></div><div><dt>전화번호</dt><dd data-tel></dd></div></dl>
      <div class="done-acts"><button type="button" class="link" data-edit>주문 고치기</button></div>`;
    $('[data-who]', box).textContent = f.who.value.trim(); $('[data-tel]', box).textContent = f.tel.value.trim();
    form.hidden = true; box.hidden = false;
    $('#order-title').innerHTML = `${relative(d)} ${f.time.value}시에<br>찾으러 오세요`; $('#call-say').textContent = '바꿀 일이 생기면 전화 주세요.';
    const h = $('h3', box); h.focus({ preventScroll: true }); $('#order').scrollIntoView({ block: 'start' });
    $('[data-edit]', box).addEventListener('click', () => { box.hidden = true; form.hidden = false; $('#order-title').innerHTML = '언제 찾으러<br>오세요?'; $('#call-say').textContent = '전화로 주문하셔도 돼요.'; $('#send').focus({ preventScroll: true }); });
  };

  /* ---- 지나가면 붙는 바 ---- */
  const seen = { act: true, order: false };
  const bars = () => {
    const top = $('#pass'), on = !seen.act;
    if (on) { top.setAttribute('data-on', ''); top.removeAttribute('data-off'); } else if (top.hasAttribute('data-on')) { top.removeAttribute('data-on'); top.setAttribute('data-off', ''); }
    $('#bar').toggleAttribute('data-on', on && !seen.order);
  };
  new IntersectionObserver(([e]) => { seen.act = e.isIntersecting || e.boundingClientRect.top > 0; bars(); }).observe($('#hero-act'));
  new IntersectionObserver(([e]) => { seen.order = e.isIntersecting || e.boundingClientRect.top < 0; bars(); }, { rootMargin: '0px 0px -25% 0px' }).observe($('#order'));

  /* ---- 사진 출처 ---- */
  const CREDITS = [
    ['첫 화면과 두 장 꽃다발', 'Close up Flower Bouquet, Solo Shutter', 'https://negativespace.co/close-up-flower-bouquet/'],
    ['반 장 꽃다발', 'tulips on a vase, Peter Heeling', 'https://skitterphoto.com/photos/5474/tulips-on-a-vase'],
    ['한 장 꽃다발', 'PxHere 31512', 'https://pxhere.com/en/photo/31512'],
    ['꽃시장', 'PxHere 1409760', 'https://pxhere.com/en/photo/1409760'],
    ['신문 속 라넌큘러스', 'Floral Painting Background, Floral Portrait Backgrounds', 'https://negativespace.co/floral-painting-background/'],
    ['신문 속 꽃집', 'PxHere 1408599', 'https://pxhere.com/en/photo/1408599'],
    ['신문 속 붓꽃', 'Flower Blossom Iris, Tim Sullivan', 'https://isorepublic.com/photo/flower-blossom-iris/'],
  ];
  $('#credits').innerHTML = CREDITS.map(([a, b, u]) => `<li>${a}: <a href="${u}" rel="noopener">${b}</a> (CC0)</li>`).join('') + '<li>신문지와 끈, 줄기는 직접 그렸어요. 꽃은 위 사진에서 배경을 덜어 냈어요.</li>';
})();
