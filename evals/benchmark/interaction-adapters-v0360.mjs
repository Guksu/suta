/**
 * 조작 벤치마크 어댑터 — evals/benchmark/artifacts/real-app-v0360.json.gz의 화면 세 개(같은 요청을 suta 0.36.0으로 다시 만든 것).
 * 판정과 여는 길은 interaction-adapters.mjs·interact.mjs와 같고, 여기에는 이 화면의 선택자와 문구만 적는다.
 * 사용: node scripts/benchmark/interact.mjs --out <폴더> --adapters evals/benchmark/interaction-adapters-v0360.mjs
 */
import { bookings, cart, team } from './interaction-adapters.mjs'

export const adapters = {
  'suta/cart-edit-1': cart({ sel: '#sheet', change: '.line-change', row: '#lines > li', name: '.line-name' }),
  'suta/team-members-1': team({ longName: '이하은', inviteOpen: '#open-invite', send: '#invite-form .submit', more: '#rows .cell-menu button', remove: '#menu .menu-item.is-danger', confirm: '#confirm', confirmOk: '#confirm-remove' }),
  'suta/my-bookings-1': bookings({ longName: '모아헤어 연남점', sheet: '#sheet', confirm: '#confirm', cancelOk: '#confirm-cancel', changed: '예약을 바꿨어요', save: '#sheet-save', act: 'action' }),
}
