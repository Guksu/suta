/**
 * 조작 벤치마크 어댑터 — 화면마다 다른 DOM에서 "무엇을 눌러 여는가"만 적는다. 판정은 모두 scripts/benchmark/interact.mjs에 있다.
 * 대상 화면은 evals/benchmark/artifacts/interaction-v0350.json.gz의 첫 실행이다. 다른 실행에는 맞지 않는다 — 같은 요청의 새 실행은
 * 아래 cart·team·bookings를 가져다 새 파일로 적고 interact.mjs에 --adapters로 준다(예: interaction-adapters-v0360.mjs, interaction-adapters-v0360-modal.mjs).
 *
 * overlays  창. sel 창 본체, opener 여는 버튼, sheet 끌어내려 닫는 시트인가, prepare 여는 버튼까지 가는 길,
 *           returnTo 메뉴에서 연 창이 돌아갈 더보기 버튼, nameless 팀원 이름이 나오지 않는 창(긴 이름 점검에 해당 없음), reopen 닫은 뒤 다시 열 때 차례로 누를 것(없으면 opener 하나)
 * submits   느린 응답. prepare 처리 버튼까지 가는 길, button 처리 버튼, done 끝났을 때 보이는 문구
 * swipe     밀어서 삭제하는 목록의 행·이름 선택자
 * toasts    알림. text 알림 문구, trigger 띄우는 길(bySwipe면 행을 밀어서)
 * menu      더보기 메뉴. sel 메뉴 본체, opener 활동 중인 행(active)·마지막 행(last)의 여는 버튼
 * primary   하단에 고정된 주 버튼, longName 60자로 바꿀 이름
 */
const press = async (locator) => locator.evaluate((el) => el.click())

export const cart = ({ sel, change, row, name = '.name' }) => ({
  mobile: true,
  longName: '배추겉절이',
  primary: (page) => page.locator('#order'),
  overlays: [{ name: '옵션 시트', sel, sheet: true, opener: (page) => page.locator(change).first() }],
  submits: [{ name: '주문하기', prepare: async () => {}, button: (page) => page.locator('#order'), done: '주문이 완료됐어요' }],
  swipe: { row, name },
  toasts: [{ name: '삭제 알림', bySwipe: true, text: '삭제했어요' }],
})

/** 내보낼 행 — 두 화면 모두 이름이 있는 활동 중인 팀원이고 나 자신이 아니다(이름 없는 초대 행은 문구가 다르다) */
const ROW = 2

export const team = ({ longName, inviteOpen, send, more, remove, confirm, confirmOk }) => {
  const rowMore = (page, index) => page.locator(more).nth(index)
  const openMenu = async (page) => press(rowMore(page, ROW))
  return {
    mobile: false,
    longName,
    overlays: [
      { name: '초대 창', sel: '#invite', nameless: true, opener: (page) => page.locator(inviteOpen) },
      {
        name: '내보내기 확인 창',
        sel: confirm,
        prepare: openMenu,
        opener: (page) => page.locator(remove),
        returnTo: (page) => rowMore(page, ROW),
        reopen: [(page) => rowMore(page, ROW), (page) => page.locator(remove)],
      },
    ],
    submits: [
      {
        name: '초대 보내기',
        prepare: async (page) => {
          await page.locator(inviteOpen).click()
          await page.locator('#email').fill('probe@example.com')
        },
        button: (page) => page.locator(send),
        done: '초대를 보냈어요',
      },
    ],
    toasts: [
      {
        name: '초대 알림',
        text: '초대를 보냈어요',
        trigger: async (page) => {
          await page.locator(inviteOpen).click()
          await page.locator('#email').fill('probe@example.com')
          await page.locator(send).click()
        },
      },
      {
        name: '내보내기 알림',
        text: '내보냈어요',
        trigger: async (page) => {
          await rowMore(page, ROW).click()
          await page.locator(remove).click()
          await page.locator(confirmOk).click()
        },
      },
    ],
    menu: { sel: '#menu', opener: (page, which) => (which === 'active' ? rowMore(page, ROW) : page.locator(more).last()) },
  }
}

/** change는 시간 변경 버튼의 data 값, slot은 고를 수 있는 다른 시간 — 시간 칸이 라디오인 화면도 버튼인 화면도 있다 */
export const bookings = ({ longName, sheet, confirm, cancelOk, changed, save = '#save', act = 'act', change = 'change', slot = 'input[name="time"]:not(:disabled):not(:checked)' }) => {
  const pickTime = async (page) => {
    await page.locator(`[data-${act}="${change}"]`).first().click()
    await page.waitForTimeout(600)
    await press(page.locator(slot).first())
  }
  const askCancel = async (page) => {
    await page.locator(`[data-${act}="cancel"]`).first().click()
    await page.waitForTimeout(500)
  }
  return {
    mobile: true,
    longName,
    overlays: [
      { name: '시간 변경 시트', sel: sheet, sheet: true, opener: (page) => page.locator(`[data-${act}="${change}"]`).first() },
      { name: '예약 취소 확인 창', sel: confirm, opener: (page) => page.locator(`[data-${act}="cancel"]`).first() },
    ],
    submits: [
      { name: '시간 변경 저장', prepare: pickTime, button: (page) => page.locator(save), done: changed },
      { name: '예약 취소', prepare: askCancel, button: (page) => page.locator(cancelOk), done: '예약을 취소했어요' },
    ],
    toasts: [
      {
        name: '변경 알림',
        text: changed,
        trigger: async (page) => {
          await pickTime(page)
          await page.locator(save).click()
        },
      },
      {
        name: '취소 알림',
        text: '예약을 취소했어요',
        trigger: async (page) => {
          await askCancel(page)
          await page.locator(cancelOk).click()
        },
      },
    ],
  }
}

export const adapters = {
  'baseline/cart-edit-1': cart({ sel: '#panel', change: '.edit', row: '#list > li:not([hidden]):not([inert])' }),
  'suta/cart-edit-1': cart({ sel: '#sheet', change: '.change', row: '#list > li:not([inert])' }),
  'baseline/team-members-1': team({ longName: '강민재', inviteOpen: '#open-invite', send: '#send', more: '[data-more]', remove: '[data-remove]', confirm: '#confirm', confirmOk: '#confirm-ok' }),
  'suta/team-members-1': team({ longName: '김나래', inviteOpen: '#invite-open', send: '#invite-submit', more: '.more', remove: '[data-action="remove"]', confirm: '#remove', confirmOk: '#remove-confirm' }),
  'baseline/my-bookings-1': bookings({ longName: '살롱 드 메이 연남점', sheet: '#sheet .sheet', confirm: '#confirm .confirm', cancelOk: '#doCancel', changed: '예약 시간을 바꿨어요' }),
  'suta/my-bookings-1': bookings({ longName: '살롱 온유 연남점', sheet: '#sheet', confirm: '#modal .modal-box', cancelOk: '#modal-ok', changed: '예약 시간을 변경했어요' }),
}
