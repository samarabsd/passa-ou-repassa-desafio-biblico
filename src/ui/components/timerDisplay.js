export function createTimerDisplay(value = '00') {
  const timer = document.createElement('div');
  timer.className = 'timer-display';
  timer.textContent = value;
  return timer;
}
