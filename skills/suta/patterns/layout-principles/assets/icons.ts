/* layout-principles — 앱 화면에 자주 쓰는 선 아이콘 한 벌(24×24, 선 굵기 1.75). 프레임워크 무관 데이터 + SVG 문자열 함수.
 *
 * 왜 한 벌인가: 아이콘을 그때그때 손으로 그리면 크기·선 굵기·모서리가 화면마다 달라지고, 모양이 틀리기도 한다
 * (설정 톱니가 해처럼 보인다). 이모지는 기기마다 그림이 달라 AI가 만든 화면의 표시가 된다. 같은 격자에서 그린 한 벌만 쓴다.
 * 이 목록에 없는 아이콘이 필요하면 같은 출처(Lucide)에서 같은 형식으로 더한다 — 다른 아이콘 세트와 섞지 않는다.
 *
 * 경로 출처: Lucide v0.469.0 (https://lucide.dev)
 * ISC License
 *
 * Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.
 *
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 */

export type IconTag = 'path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon' | 'ellipse'
export type IconNode = Array<[IconTag, Record<string, string>]>

export const ICONS = {
  /** 홈 */
  'home': [['path', { d: 'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8' }], ['path', { d: 'M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' }]],
  /** 카테고리 */
  'category': [['rect', { width: '7', height: '7', x: '3', y: '3', rx: '1' }], ['rect', { width: '7', height: '7', x: '14', y: '3', rx: '1' }], ['rect', { width: '7', height: '7', x: '14', y: '14', rx: '1' }], ['rect', { width: '7', height: '7', x: '3', y: '14', rx: '1' }]],
  /** 검색 */
  'search': [['circle', { cx: '11', cy: '11', r: '8' }], ['path', { d: 'm21 21-4.3-4.3' }]],
  /** 찜 */
  'heart': [['path', { d: 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z' }]],
  /** 마이 */
  'user': [['path', { d: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2' }], ['circle', { cx: '12', cy: '7', r: '4' }]],
  /** 장바구니 */
  'cart': [['circle', { cx: '8', cy: '21', r: '1' }], ['circle', { cx: '19', cy: '21', r: '1' }], ['path', { d: 'M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12' }]],
  /** 쇼핑백·주문 */
  'bag': [['path', { d: 'M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z' }], ['path', { d: 'M3 6h18' }], ['path', { d: 'M16 10a4 4 0 0 1-8 0' }]],
  /** 알림 */
  'bell': [['path', { d: 'M10.268 21a2 2 0 0 0 3.464 0' }], ['path', { d: 'M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326' }]],
  /** 설정 */
  'settings': [['path', { d: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z' }], ['circle', { cx: '12', cy: '12', r: '3' }]],
  /** 메뉴 */
  'menu': [['line', { x1: '4', x2: '20', y1: '12', y2: '12' }], ['line', { x1: '4', x2: '20', y1: '6', y2: '6' }], ['line', { x1: '4', x2: '20', y1: '18', y2: '18' }]],
  /** 뒤로 */
  'chevron-left': [['path', { d: 'm15 18-6-6 6-6' }]],
  /** 이동(행 끝 꺾쇠) */
  'chevron-right': [['path', { d: 'm9 18 6-6-6-6' }]],
  /** 펼침·정렬 */
  'chevron-down': [['path', { d: 'm6 9 6 6 6-6' }]],
  /** 맨 위로 */
  'arrow-up': [['path', { d: 'm5 12 7-7 7 7' }], ['path', { d: 'M12 19V5' }]],
  /** 닫기·삭제 */
  'close': [['path', { d: 'M18 6 6 18' }], ['path', { d: 'm6 6 12 12' }]],
  /** 더하기 */
  'plus': [['path', { d: 'M5 12h14' }], ['path', { d: 'M12 5v14' }]],
  /** 빼기 */
  'minus': [['path', { d: 'M5 12h14' }]],
  /** 확인·선택 */
  'check': [['path', { d: 'M20 6 9 17l-5-5' }]],
  /** 별점 */
  'star': [['path', { d: 'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z' }]],
  /** 공유 */
  'share': [['path', { d: 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8' }], ['polyline', { points: '16 6 12 2 8 6' }], ['line', { x1: '12', x2: '12', y1: '2', y2: '15' }]],
  /** 삭제 */
  'trash': [['path', { d: 'M3 6h18' }], ['path', { d: 'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6' }], ['path', { d: 'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2' }], ['line', { x1: '10', x2: '10', y1: '11', y2: '17' }], ['line', { x1: '14', x2: '14', y1: '11', y2: '17' }]],
  /** 필터 */
  'filter': [['line', { x1: '21', x2: '14', y1: '4', y2: '4' }], ['line', { x1: '10', x2: '3', y1: '4', y2: '4' }], ['line', { x1: '21', x2: '12', y1: '12', y2: '12' }], ['line', { x1: '8', x2: '3', y1: '12', y2: '12' }], ['line', { x1: '21', x2: '16', y1: '20', y2: '20' }], ['line', { x1: '12', x2: '3', y1: '20', y2: '20' }], ['line', { x1: '14', x2: '14', y1: '2', y2: '6' }], ['line', { x1: '8', x2: '8', y1: '10', y2: '14' }], ['line', { x1: '16', x2: '16', y1: '18', y2: '22' }]],
  /** 더보기 */
  'more': [['circle', { cx: '12', cy: '12', r: '1' }], ['circle', { cx: '19', cy: '12', r: '1' }], ['circle', { cx: '5', cy: '12', r: '1' }]],
  /** 복사 */
  'copy': [['rect', { width: '14', height: '14', x: '8', y: '8', rx: '2', ry: '2' }], ['path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' }]],
  /** 다시 시도 */
  'refresh': [['path', { d: 'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8' }], ['path', { d: 'M21 3v5h-5' }], ['path', { d: 'M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16' }], ['path', { d: 'M8 16H3v5' }]],
  /** 배송 상품 */
  'package': [['path', { d: 'M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z' }], ['path', { d: 'M12 22V12' }], ['path', { d: 'm3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7' }], ['path', { d: 'm7.5 4.27 9 5.15' }]],
  /** 배송 */
  'truck': [['path', { d: 'M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2' }], ['path', { d: 'M15 18H9' }], ['path', { d: 'M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14' }], ['circle', { cx: '17', cy: '18', r: '2' }], ['circle', { cx: '7', cy: '18', r: '2' }]],
  /** 쿠폰 */
  'coupon': [['path', { d: 'M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z' }], ['path', { d: 'M13 5v2' }], ['path', { d: 'M13 17v2' }], ['path', { d: 'M13 11v2' }]],
  /** 포인트 */
  'point': [['circle', { cx: '8', cy: '8', r: '6' }], ['path', { d: 'M18.09 10.37A6 6 0 1 1 10.34 18' }], ['path', { d: 'M7 6h1v4' }], ['path', { d: 'm16.71 13.88.7.71-2.82 2.82' }]],
  /** 선물 */
  'gift': [['rect', { x: '3', y: '8', width: '18', height: '4', rx: '1' }], ['path', { d: 'M12 8v13' }], ['path', { d: 'M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7' }], ['path', { d: 'M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5' }]],
  /** 주문 내역 */
  'receipt': [['path', { d: 'M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z' }], ['path', { d: 'M14 8H8' }], ['path', { d: 'M16 12H8' }], ['path', { d: 'M13 16H8' }]],
  /** 문의·후기 */
  'message': [['path', { d: 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z' }]],
  /** 시간·최근 본 */
  'clock': [['circle', { cx: '12', cy: '12', r: '10' }], ['polyline', { points: '12 6 12 12 16 14' }]],
  /** 주소·매장 */
  'map-pin': [['path', { d: 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0' }], ['circle', { cx: '12', cy: '10', r: '3' }]],
  /** 사진 찍기 */
  'camera': [['path', { d: 'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z' }], ['circle', { cx: '12', cy: '13', r: '3' }]],
  /** 사진 */
  'image': [['rect', { width: '18', height: '18', x: '3', y: '3', rx: '2', ry: '2' }], ['circle', { cx: '9', cy: '9', r: '2' }], ['path', { d: 'm21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21' }]],
  /** 파일 */
  'file': [['path', { d: 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z' }], ['path', { d: 'M14 2v4a2 2 0 0 0 2 2h4' }]],
  /** 안내 */
  'info': [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'M12 16v-4' }], ['path', { d: 'M12 8h.01' }]],
  /** 오류 */
  'alert': [['circle', { cx: '12', cy: '12', r: '10' }], ['line', { x1: '12', x2: '12', y1: '8', y2: '12' }], ['line', { x1: '12', x2: '12.01', y1: '16', y2: '16' }]],
  /** 로그아웃 */
  'logout': [['path', { d: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4' }], ['polyline', { points: '16 17 21 12 16 7' }], ['line', { x1: '21', x2: '9', y1: '12', y2: '12' }]],
  /** 전화 걸기 */
  'phone': [['path', { d: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z' }]],
  /** 보기 — 비밀번호 보기 (Lucide eye) */
  'eye': [['path', { d: 'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0' }], ['circle', { cx: '12', cy: '12', r: '3' }]],
  /** 숨기기 (Lucide eye-off) */
  'eye-off': [['path', { d: 'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49' }], ['path', { d: 'M14.084 14.158a3 3 0 0 1-4.242-4.242' }], ['path', { d: 'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143' }], ['path', { d: 'm2 2 20 20' }]],
  /** 재생 — 자동 넘김·영상 */
  'play': [['polygon', { points: '6 3 20 12 6 21 6 3' }]],
  /** 일시정지 */
  'pause': [['rect', { x: '14', y: '4', width: '4', height: '16', rx: '1' }], ['rect', { x: '6', y: '4', width: '4', height: '16', rx: '1' }]],
  /** 트로피 — 순위·업적 */
  'trophy': [['path', { d: 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6' }], ['path', { d: 'M18 9h1.5a2.5 2.5 0 0 0 0-5H18' }], ['path', { d: 'M4 22h16' }], ['path', { d: 'M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22' }], ['path', { d: 'M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22' }], ['path', { d: 'M18 2H6v7a6 6 0 0 0 12 0V2Z' }]],
  /** 메달 — 배지·1~3위 */
  'medal': [['path', { d: 'M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15' }], ['path', { d: 'M11 12 5.12 2.2' }], ['path', { d: 'm13 12 5.88-9.8' }], ['path', { d: 'M8 7h8' }], ['circle', { cx: '12', cy: '17', r: '5' }], ['path', { d: 'M12 18v-2h-.5' }]],
  /** 자물쇠 — 못 얻은 배지·잠긴 보상 */
  'lock': [['rect', { width: '18', height: '11', x: '3', y: '11', rx: '2', ry: '2' }], ['path', { d: 'M7 11V7a5 5 0 0 1 10 0v4' }]],
  /** 불꽃 — 연속 기록 */
  'flame': [['path', { d: 'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z' }]],
  /** 출석 */
  'calendar-check': [['path', { d: 'M8 2v4' }], ['path', { d: 'M16 2v4' }], ['rect', { width: '18', height: '18', x: '3', y: '4', rx: '2' }], ['path', { d: 'M3 10h18' }], ['path', { d: 'm9 16 2 2 4-4' }]],
  /** 걸음 */
  'footprints': [['path', { d: 'M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z' }], ['path', { d: 'M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z' }], ['path', { d: 'M16 17h4' }], ['path', { d: 'M4 13h4' }]],
  /** 기록·통계 (Lucide chart-no-axes-column) */
  'chart': [['line', { x1: '18', x2: '18', y1: '20', y2: '10' }], ['line', { x1: '12', x2: '12', y1: '20', y2: '4' }], ['line', { x1: '6', x2: '6', y1: '20', y2: '14' }]],
  /** 그릇·음식점 (Lucide soup) */
  'bowl': [['path', { d: 'M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9Z' }], ['path', { d: 'M7 21h10' }], ['path', { d: 'M19.5 12 22 6' }], ['path', { d: 'M16.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.73 1.62' }], ['path', { d: 'M11.25 3c.27.1.8.53.74 1.36-.05.83-.93 1.2-.98 2.02-.06.78.33 1.24.72 1.62' }], ['path', { d: 'M6.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.74 1.62' }]],
  /** 카페·음료 (Lucide coffee) */
  'coffee': [['path', { d: 'M10 2v2' }], ['path', { d: 'M14 2v2' }], ['path', { d: 'M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1' }], ['path', { d: 'M6 2v2' }]],
  /** 피자·양식 (Lucide pizza) */
  'pizza': [['path', { d: 'm12 14-1 1' }], ['path', { d: 'm13.75 18.25-1.25 1.42' }], ['path', { d: 'M17.775 5.654a15.68 15.68 0 0 0-12.121 12.12' }], ['path', { d: 'M18.8 9.3a1 1 0 0 0 2.1 7.7' }], ['path', { d: 'M21.964 20.732a1 1 0 0 1-1.232 1.232l-18-5a1 1 0 0 1-.695-1.232A19.68 19.68 0 0 1 15.732 2.037a1 1 0 0 1 1.232.695z' }]],
  /** 샐러드 (Lucide salad) */
  'salad': [['path', { d: 'M7 21h10' }], ['path', { d: 'M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9Z' }], ['path', { d: 'M11.38 12a2.4 2.4 0 0 1-.4-4.77 2.4 2.4 0 0 1 3.2-2.77 2.4 2.4 0 0 1 3.47-.63 2.4 2.4 0 0 1 3.37 3.37 2.4 2.4 0 0 1-1.1 3.7 2.51 2.51 0 0 1 .03 1.1' }], ['path', { d: 'm13 12 4-4' }], ['path', { d: 'M10.9 7.25A3.99 3.99 0 0 0 4 10c0 .73.2 1.41.54 2' }]],
  /** 치킨 (Lucide drumstick) */
  'drumstick': [['path', { d: 'M15.4 15.63a7.875 6 135 1 1 6.23-6.23 4.5 3.43 135 0 0-6.23 6.23' }], ['path', { d: 'm8.29 12.71-2.6 2.6a2.5 2.5 0 1 0-1.65 4.65A2.5 2.5 0 1 0 8.7 18.3l2.59-2.59' }]],
  /** 회·해산물 (Lucide fish) */
  'fish': [['path', { d: 'M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z' }], ['path', { d: 'M18 12v.5' }], ['path', { d: 'M16 17.93a9.77 9.77 0 0 1 0-11.86' }], ['path', { d: 'M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33' }], ['path', { d: 'M10.46 7.26C10.2 5.88 9.17 4.24 8 3h5.8a2 2 0 0 1 1.98 1.67l.23 1.4' }], ['path', { d: 'm16.01 17.93-.23 1.4A2 2 0 0 1 13.8 21H9.5a5.96 5.96 0 0 0 1.49-3.98' }]],
  /** 케이크·디저트 (Lucide cake-slice) */
  'cake-slice': [['circle', { cx: '9', cy: '7', r: '2' }], ['path', { d: 'M7.2 7.9 3 11v9c0 .6.4 1 1 1h16c.6 0 1-.4 1-1v-9c0-2-3-6-7-8l-3.6 2.6' }], ['path', { d: 'M16 13H3' }], ['path', { d: 'M16 17H3' }]],
  /** 샌드위치·분식 (Lucide sandwich) */
  'sandwich': [['path', { d: 'm2.37 11.223 8.372-6.777a2 2 0 0 1 2.516 0l8.371 6.777' }], ['path', { d: 'M21 15a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-5.25' }], ['path', { d: 'M3 15a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h9' }], ['path', { d: 'm6.67 15 6.13 4.6a2 2 0 0 0 2.8-.4l3.15-4.2' }], ['rect', { width: '20', height: '4', x: '2', y: '11', rx: '1' }]],
  /** 빵·베이커리 (Lucide croissant) */
  'croissant': [['path', { d: 'm4.6 13.11 5.79-3.21c1.89-1.05 4.79 1.78 3.71 3.71l-3.22 5.81C8.8 23.16.79 15.23 4.6 13.11Z' }], ['path', { d: 'm10.5 9.5-1-2.29C9.2 6.48 8.8 6 8 6H4.5C2.79 6 2 6.5 2 8.5a7.71 7.71 0 0 0 2 4.83' }], ['path', { d: 'M8 6c0-1.55.24-4-2-4-2 0-2.5 2.17-2.5 4' }], ['path', { d: 'm14.5 13.5 2.29 1c.73.3 1.21.7 1.21 1.5v3.5c0 1.71-.5 2.5-2.5 2.5a7.71 7.71 0 0 1-4.83-2' }], ['path', { d: 'M18 16c1.55 0 4-.24 4 2 0 2-2.17 2.5-4 2.5' }]],
  /** 아이스크림 (Lucide ice-cream-cone) */
  'ice-cream-cone': [['path', { d: 'm7 11 4.08 10.35a1 1 0 0 0 1.84 0L17 11' }], ['path', { d: 'M17 7A5 5 0 0 0 7 7' }], ['path', { d: 'M17 7a2 2 0 0 1 0 4H7a2 2 0 0 1 0-4' }]],
  /** 고기·구이 (Lucide beef) */
  'beef': [['circle', { cx: '12.5', cy: '8.5', r: '2.5' }], ['path', { d: 'M12.5 2a6.5 6.5 0 0 0-6.22 4.6c-1.1 3.13-.78 3.9-3.18 6.08A3 3 0 0 0 5 18c4 0 8.4-1.8 11.4-4.3A6.5 6.5 0 0 0 12.5 2Z' }], ['path', { d: 'm18.5 6 2.19 4.5a6.48 6.48 0 0 1 .31 2 6.49 6.49 0 0 1-2.6 5.2C15.4 20.2 11 22 7 22a3 3 0 0 1-2.68-1.66L2.4 16.5' }]],
  /** 음식점·전체 (Lucide utensils) */
  'utensils': [['path', { d: 'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2' }], ['path', { d: 'M7 2v20' }], ['path', { d: 'M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7' }]],
  /** 옷·패션 (Lucide shirt) */
  'shirt': [['path', { d: 'M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z' }]],
  /** 교통 (Lucide bus) */
  'bus': [['path', { d: 'M8 6v6' }], ['path', { d: 'M15 6v6' }], ['path', { d: 'M2 12h19.6' }], ['path', { d: 'M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3' }], ['circle', { cx: '7', cy: '18', r: '2' }], ['path', { d: 'M9 18h5' }], ['circle', { cx: '16', cy: '18', r: '2' }]],
  /** 카드 결제·카드 (Lucide credit-card) */
  'credit-card': [['rect', { width: '20', height: '14', x: '2', y: '5', rx: '2' }], ['line', { x1: '2', x2: '22', y1: '10', y2: '10' }]],
  /** 이체·송금 (Lucide arrow-left-right) */
  'arrow-left-right': [['path', { d: 'M8 3 4 7l4 4' }], ['path', { d: 'M4 7h16' }], ['path', { d: 'm16 21 4-4-4-4' }], ['path', { d: 'M20 17H4' }]],
  /** 장보기·마트 (Lucide shopping-basket) */
  'shopping-basket': [['path', { d: 'm15 11-1 9' }], ['path', { d: 'm19 11-4-7' }], ['path', { d: 'M2 11h20' }], ['path', { d: 'm3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4' }], ['path', { d: 'M4.5 15.5h15' }], ['path', { d: 'm5 11 4-7' }], ['path', { d: 'm9 11 1 9' }]],
  /** 통신비·휴대폰 (Lucide smartphone) */
  'smartphone': [['rect', { width: '14', height: '20', x: '5', y: '2', rx: '2', ry: '2' }], ['path', { d: 'M12 18h.01' }]],
  /** 저축·적금 (Lucide piggy-bank) */
  'piggy-bank': [['path', { d: 'M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z' }], ['path', { d: 'M2 9v1c0 1.1.9 2 2 2h1' }], ['path', { d: 'M16 11h.01' }]],
  /** 입금·지갑 (Lucide wallet) */
  'wallet': [['path', { d: 'M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1' }], ['path', { d: 'M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4' }]],
  /** 은행·공공 (Lucide landmark) */
  'landmark': [['line', { x1: '3', x2: '21', y1: '22', y2: '22' }], ['line', { x1: '6', x2: '6', y1: '18', y2: '11' }], ['line', { x1: '10', x2: '10', y1: '18', y2: '11' }], ['line', { x1: '14', x2: '14', y1: '18', y2: '11' }], ['line', { x1: '18', x2: '18', y1: '18', y2: '11' }], ['polygon', { points: '12 2 20 7 4 7' }]],

  // 업무 도구(관리 표·작업 목록·공고 목록) — 사람 묶음·내보내기·스크랩·프로젝트·받은 알림·정렬
  'users': [['path', { d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' }], ['circle', { cx: '9', cy: '7', r: '4' }], ['path', { d: 'M22 21v-2a4 4 0 0 0-3-3.87' }], ['path', { d: 'M16 3.13a4 4 0 0 1 0 7.75' }]],

  'download': [['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }], ['polyline', { points: '7 10 12 15 17 10' }], ['line', { x1: '12', x2: '12', y1: '15', y2: '3' }]],

  'bookmark': [['path', { d: 'm19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z' }]],

  'hash': [['line', { x1: '4', x2: '20', y1: '9', y2: '9' }], ['line', { x1: '4', x2: '20', y1: '15', y2: '15' }], ['line', { x1: '10', x2: '8', y1: '3', y2: '21' }], ['line', { x1: '16', x2: '14', y1: '3', y2: '21' }]],

  'inbox': [['polyline', { points: '22 12 16 12 14 15 10 15 8 12 2 12' }], ['path', { d: 'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z' }]],

  'arrow-up-down': [['path', { d: 'm21 16-4 4-4-4' }], ['path', { d: 'M17 20V4' }], ['path', { d: 'm3 8 4-4 4 4' }], ['path', { d: 'M7 4v16' }]],

  // 커뮤니티 — 글쓰기(떠 있는 알약 버튼)
  /** 글쓰기·고치기 */
  'pencil': [['path', { d: 'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z' }], ['path', { d: 'm15 5 4 4' }]],

  // 도서관·읽을거리 앱의 탭 — 빌린 책·서재
  /** 책 (Lucide book) */
  'book': [['path', { d: 'M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20' }]],
} satisfies Record<string, IconNode>

export type IconName = keyof typeof ICONS

/** 채운 꼴의 도형을 그리는 법 — fill: 면과 외곽선 / line: 선만 / bold: 굵은 선(채우면 뜻이 사라지는 검색·메뉴) /
 * cut: 바탕색 선(안쪽 선) / hole: 바탕색 면(문·구멍) */
export type SolidDraw = 'fill' | 'line' | 'bold' | 'cut' | 'hole'
export type SolidPart = [tag: IconTag, attrs: Record<string, string>, draw?: SolidDraw]

const draw = (kind: SolidDraw, nodes: IconNode): SolidPart[] => nodes.map(([tag, attrs]) => [tag, attrs, kind])
const path = (d: string, kind: SolidDraw = 'fill'): SolidPart => ['path', { d }, kind]
const circle = ({ cx, cy, r, kind = 'fill' }: { cx: string; cy: string; r: string; kind?: SolidDraw }): SolidPart => ['circle', { cx, cy, r }, kind]

/** 채운 아이콘 — 눌린 찜, 하단 탭 바의 고른 칸과 늘 채운 탭 바. 위 선 아이콘의 외곽을 그대로 따라 직접 그렸다(다른 아이콘 세트에서 가져오지 않았다).
 *
 * 왜 따로 그리나: 선 아이콘에 fill만 켜면 열린 선이 멋대로 닫혀 덩어리가 된다(사람의 어깨 밑변, 장바구니 손잡이, 막대그래프).
 * 외곽과 크기가 선 아이콘과 같아 탭을 옮길 때 그림이 튀지 않는다. 안쪽 선과 구멍은 투명하게 뚫지 않고 바탕색으로 칠한다 —
 * 바탕이 흰 면이 아니면 아이콘을 감싼 요소에 `--icon-cutout`을 그 바탕색으로 둔다. 여기 없는 이름은 채우라고 해도 선 그대로 그린다. */
export const SOLID_ICONS: Partial<Record<IconName, SolidPart[]>> = {
  'home': [...draw('fill', [ICONS.home[1]]), path('M9.75 22v-6.75a1 1 0 0 1 1-1h2.5a1 1 0 0 1 1 1V22z', 'hole')],
  'category': ICONS.category,
  'search': [circle({ cx: '11', cy: '11', r: '7.6', kind: 'bold' }), path('m20.6 20.6-4-4', 'bold')],
  'heart': ICONS.heart,
  'user': [path('M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2z'), ICONS.user[1]],
  'users': [path('M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2z'), ICONS.users[1], path('M22 21v-2a4 4 0 0 0-3-3.87V21z'), path('M16 3.13a4 4 0 0 1 0 7.75z')],
  'cart': [path('M2.05 2.05h2l1.07 5', 'line'), path('M5.12 7.05h16.97l-1.65 7.43a2 2 0 0 1-1.95 1.57H8.71a2 2 0 0 1-2-1.58z'), ICONS.cart[0], ICONS.cart[1]],
  'bag': [ICONS.bag[0], ...draw('cut', [ICONS.bag[1], ICONS.bag[2]])],
  'bell': ICONS.bell,
  'settings': [ICONS.settings[0], circle({ cx: '12', cy: '12', r: '3', kind: 'hole' })],
  'menu': draw('bold', ICONS.menu),
  'plus': draw('bold', ICONS.plus),
  'refresh': draw('bold', ICONS.refresh),
  'arrow-left-right': draw('bold', ICONS['arrow-left-right']),
  'star': ICONS.star,
  'bookmark': ICONS.bookmark,
  'flame': ICONS.flame,
  'play': ICONS.play,
  'shirt': ICONS.shirt,
  'message': ICONS.message,
  'receipt': [ICONS.receipt[0], ...draw('cut', ICONS.receipt.slice(1))],
  'clock': [ICONS.clock[0], ...draw('cut', [ICONS.clock[1]])],
  'map-pin': [ICONS['map-pin'][0], circle({ cx: '12', cy: '10', r: '3', kind: 'hole' })],
  'camera': [ICONS.camera[0], circle({ cx: '12', cy: '13', r: '3.4', kind: 'hole' })],
  'calendar-check': [...draw('line', [ICONS['calendar-check'][0], ICONS['calendar-check'][1]]), ICONS['calendar-check'][2], ...draw('cut', [ICONS['calendar-check'][3], ICONS['calendar-check'][4]])],
  // 막대는 굵은 선 대신 폭이 두 배인 면 — 둥근 끝이 커지면 막대가 알약으로 보인다
  'chart': [['rect', { x: '17.1', y: '10', width: '1.8', height: '10' }], ['rect', { x: '11.1', y: '4', width: '1.8', height: '16' }], ['rect', { x: '5.1', y: '14', width: '1.8', height: '6' }]],
  'bowl': [ICONS.bowl[0], ...draw('line', ICONS.bowl.slice(1))],
  'coffee': [path('M4 8h12a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z'), path('M17 8h1a4 4 0 1 1 0 8h-1', 'line'), ...draw('line', [ICONS.coffee[0], ICONS.coffee[1], ICONS.coffee[3]])],
  'book': [path('M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5A2.5 2.5 0 0 1 4 19.5z'), path('M6.75 18.25H20.5', 'cut')],
  'pencil': [ICONS.pencil[0], path('m14.2 5.8 4 4', 'cut')],
  'coupon': [ICONS.coupon[0], ...draw('cut', ICONS.coupon.slice(1))],
  'wallet': [path('M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z'), path('M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4z'), path('M5.5 7H18', 'cut'), path('M23 10.9h-5a3.1 3.1 0 0 0 0 6.2h5z', 'hole'), path('M22 12.9h-4a1.1 1.1 0 0 0 0 2.2h4z')],
  'credit-card': [ICONS['credit-card'][0], ...draw('cut', [ICONS['credit-card'][1]])],
  // 짐칸과 운전석은 붙은 두 면이라 사이를 띄워 그린다. 바퀴는 둘레를 먼저 뚫고 그 안에 다시 그린다
  'truck': [
    path('M13 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1z'),
    path('M16.1 8h1.42a1 1 0 0 1 .78.376l3.48 4.35a1 1 0 0 1 .22.624V17a1 1 0 0 1-1 1h-4.9z'),
    circle({ cx: '17', cy: '18', r: '4', kind: 'hole' }),
    circle({ cx: '7', cy: '18', r: '4', kind: 'hole' }),
    ICONS.truck[3],
    ICONS.truck[4],
  ],
  'package': [ICONS.package[0], ...draw('cut', ICONS.package.slice(1))],
  'gift': [...draw('line', [ICONS.gift[3]]), ['rect', { x: '3', y: '8', width: '18', height: '3.4', rx: '1' }], path('M19 14.2V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-4.8z'), path('M12 8v13.9', 'cut')],
  'inbox': [ICONS.inbox[1], ...draw('cut', [ICONS.inbox[0]])],
  'file': [ICONS.file[0], ...draw('cut', [ICONS.file[1]])],
  'shopping-basket': [path('M3.5 11 5.1 18.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6L20.6 11z'), ...draw('line', [ICONS['shopping-basket'][2], ICONS['shopping-basket'][5], ICONS['shopping-basket'][1]]), path('m9.3 14 .4 3', 'cut'), path('m14.7 14-.4 3', 'cut')],
}

/** 채운 꼴이 있는 이름인가 — 하단 탭 바는 모든 칸에 있을 때만 채운다 */
export const hasSolid = (name: IconName) => SOLID_ICONS[name] != null

export const CUTOUT_STYLE = 'var(--icon-cutout, #fff)'
/** 굵은 선은 기본 선의 1.5배 — 채운 이웃과 나란히 놓았을 때 무게가 비슷하다 */
const BOLD = 1.5

/** 채운 꼴의 한 도형에 붙일 표시 속성 — 문자열 함수와 React 래퍼가 같은 값을 쓴다 */
export const solidAttrs = ({ kind = 'fill', strokeWidth }: { kind?: SolidDraw; strokeWidth: number }): { fill?: string; strokeWidth?: number; style?: { fill: string; stroke: string } } => {
  if (kind === 'line') return { fill: 'none' }
  if (kind === 'bold') return { fill: 'none', strokeWidth: strokeWidth * BOLD }
  // var()는 표시 속성에서 읽히지 않는다 — 바탕색은 style로 넣는다
  if (kind === 'cut') return { style: { fill: 'none', stroke: CUTOUT_STYLE } }
  if (kind === 'hole') return { style: { fill: CUTOUT_STYLE, stroke: 'none' } }
  return {}
}

const attrText = (attrs: Record<string, string>) => Object.entries(attrs).map(([key, value]) => ` ${key}="${value}"`).join('')
const lineBody = (name: IconName) => ICONS[name].map(([tag, attrs]) => `<${tag}${attrText(attrs)}/>`).join('')
const solidBody = ({ name, strokeWidth }: { name: IconName; strokeWidth: number }) =>
  (SOLID_ICONS[name] ?? [])
    .map(([tag, attrs, kind]) => {
      const extra = solidAttrs({ kind, strokeWidth })
      return `<${tag}${attrText(attrs)}${extra.fill ? ` fill="${extra.fill}"` : ''}${extra.strokeWidth ? ` stroke-width="${extra.strokeWidth}"` : ''}${extra.style ? ` style="fill:${extra.style.fill};stroke:${extra.style.stroke}"` : ''}/>`
    })
    .join('')

/** SVG 문자열 — 순수 JS·서버 렌더용. 뜻이 있는 아이콘(글자 없이 혼자 쓰는 버튼)은 label을 주고, 옆에 글자가 있으면 비워 숨긴다.
 * filled는 상태를 채움으로 보일 때(선택된 탭·눌린 찜) — 채운 꼴이 없는 이름은 선 그대로다.
 * withSolid는 선과 채움을 한 SVG에 함께 담는다(앞 <g>가 선, 뒤 <g>가 채움, 처음에는 선만 보인다). 어느 쪽을 보일지 CSS가 정하는 자리 —
 * 하단 탭 바(bottom-nav)가 data-suta-nav 속성 하나로 꼴을 바꾸는 데 쓴다 */
export const iconSvg = ({ name, size = 24, strokeWidth = 1.75, label, filled = false, withSolid = false }: { name: IconName; size?: number; strokeWidth?: number; label?: string; filled?: boolean; withSolid?: boolean }) => {
  const solid = hasSolid(name)
  const both = withSolid && solid
  const body = both
    ? `<g>${lineBody(name)}</g><g fill="currentColor" display="none">${solidBody({ name, strokeWidth })}</g>`
    : filled && solid
      ? solidBody({ name, strokeWidth })
      : lineBody(name)
  const a11y = label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled && solid && !both ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" focusable="false"${both ? ' data-solid=""' : ''} ${a11y}>${body}</svg>`
}
