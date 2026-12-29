/** 옆으로 넘치는 줄에서 고른 것을 가운데로 데려온다. 넘치지 않으면 아무 일도 없다 */
export const bringToView = ({ row, item, calm }: { row: HTMLElement | null; item: HTMLElement; calm: boolean }) => {
  if (!row || row.scrollWidth <= row.clientWidth) return
  const from = row.getBoundingClientRect()
  const to = item.getBoundingClientRect()
  row.scrollTo({ left: row.scrollLeft + to.left - from.left - (from.width - to.width) / 2, behavior: calm ? 'instant' : 'smooth' })
}
