export function createConfettiBurst({ pieces = 38, durationMs = 3600 } = {}) {
  const confetti = document.createElement('div');
  confetti.className = 'confetti-burst';
  confetti.setAttribute('aria-hidden', 'true');

  for (let index = 0; index < pieces; index += 1) {
    const piece = document.createElement('span');
    piece.style.setProperty('--x', `${Math.random() * 100}%`);
    piece.style.setProperty('--delay', `${Math.random() * 0.55}s`);
    piece.style.setProperty('--duration', `${1.7 + Math.random() * 1.1}s`);
    piece.style.setProperty('--drift', `${Math.random() * 180 - 90}px`);
    piece.style.setProperty('--hue', `${Math.floor(Math.random() * 360)}deg`);
    confetti.append(piece);
  }

  window.setTimeout(() => {
    confetti.remove();
  }, durationMs);

  return confetti;
}
