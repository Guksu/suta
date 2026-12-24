/**
 * 조작 벤치마크 어댑터 — 모달 패턴을 고친 suta 0.36.0(main 2172580)으로 같은 요청을 다시 만든 화면.
 * 판정과 여는 길은 interaction-adapters.mjs·interact.mjs와 같고, 여기에는 이 화면의 선택자와 문구만 적는다.
 * 사용: node scripts/benchmark/interact.mjs --out <폴더> --adapters evals/benchmark/interaction-adapters-v0360-modal.mjs
 */
import { bookings, cart, team } from './interaction-adapters.mjs'

export const adapters = {
  'suta/cart-edit-1': cart({ sel: '#sheet', change: '.line-change', row: '#lines > li', name: '.line-name' }),
  'suta/team-members-1': team({ longName: '이수민', inviteOpen: '#invite-open', send: '#invite-submit', more: '#rows .more', remove: '#menu [data-remove]', confirm: '#confirm', confirmOk: '#confirm-ok' }),
  'suta/my-bookings-1': bookings({ longName: '살롱 여백 성수점', sheet: '#sheet', confirm: '#confirm', cancelOk: '#confirm-ok', changed: '변경했어요', change: 'reschedule', slot: '.slot:not(:disabled):not([aria-pressed="true"])' }),
}
