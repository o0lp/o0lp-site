// The two round letters in the name watch the pointer.
const pupils = [...document.querySelectorAll('.pupil')];
const mark = document.querySelector('.mark');
if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
  addEventListener('pointermove', ({ clientX, clientY }) => {
    const box = mark.getBoundingClientRect();
    const scale = 1200 / box.width;
    for (const pupil of pupils) {
      const { x, y, reach } = pupil.dataset;
      const [dx, dy] = [(clientX - box.left) * scale - x, (clientY - box.top) * scale - y];
      const distance = Math.hypot(dx, dy) || 1;
      const move = Math.min(distance / 6, Number(reach));
      pupil.style.transform = `translate(${(dx / distance) * move}px, ${(dy / distance) * move}px)`;
    }
  }, { passive: true });
}
