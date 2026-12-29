// 요약 줄을 누르면 그 장면으로 미끄러지고, 초점도 그 장면에 둔다
const glide = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
document.querySelectorAll('.sum-line').forEach((line) => {
  line.addEventListener('click', (event) => {
    event.preventDefault()
    const scene = document.querySelector(line.hash)
    history.replaceState(null, '', line.hash)
    scene.tabIndex = -1
    scene.focus({ preventScroll: true })
    scene.scrollIntoView({ behavior: glide })
  })
})

// 홈 막대 — 불 끈 낮잠방 위에서는 흰색
const homebar = document.querySelector('.homebar')
const room = document.querySelector('.scene-nap')
const tint = () => {
  const { top, bottom } = room.getBoundingClientRect()
  homebar.dataset.on = top < innerHeight - 10 && bottom > innerHeight - 10 ? 'photo' : 'page'
}
addEventListener('scroll', tint, { passive: true })
tint()
