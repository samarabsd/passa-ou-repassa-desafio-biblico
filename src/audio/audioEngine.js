export function createAudioEngine() {
  let context = null;
  let rouletteOscillator = null;
  let rouletteGain = null;
  let rouletteTickTimer = null;
  let enabled = true;

  return {
    setEnabled(value) {
      enabled = Boolean(value);

      if (!enabled) {
        this.stopRouletteSpin();
      }
    },

    unlock() {
      context = getAudioContext(context);

      if (context?.state === 'suspended') {
        context.resume();
      }
    },

    playClick() {
      if (!enabled) {
        return;
      }

      playTone({
        context,
        frequency: 560,
        duration: 0.045,
        gain: 0.035,
        type: 'triangle'
      });
    },

    playScore() {
      if (!enabled) {
        return;
      }

      playTone({
        context,
        frequency: 720,
        duration: 0.075,
        gain: 0.055,
        type: 'sine'
      });

      window.setTimeout(() => {
        if (!enabled) {
          return;
        }

        playTone({
          context,
          frequency: 960,
          duration: 0.09,
          gain: 0.045,
          type: 'sine'
        });
      }, 64);
    },

    playRouletteSpin() {
      if (!enabled || !context || rouletteOscillator) {
        return;
      }

      const now = context.currentTime;
      rouletteOscillator = context.createOscillator();
      rouletteGain = context.createGain();

      rouletteOscillator.type = 'sawtooth';
      rouletteOscillator.frequency.setValueAtTime(118, now);
      rouletteOscillator.frequency.linearRampToValueAtTime(156, now + 0.8);
      rouletteGain.gain.setValueAtTime(0.0001, now);
      rouletteGain.gain.exponentialRampToValueAtTime(0.012, now + 0.16);

      rouletteOscillator.connect(rouletteGain);
      rouletteGain.connect(context.destination);
      rouletteOscillator.start(now);

      rouletteTickTimer = window.setInterval(() => {
        if (!enabled) {
          return;
        }

        playTone({
          context,
          frequency: 860 + Math.random() * 140,
          duration: 0.025,
          gain: 0.018,
          type: 'square'
        });
      }, 118);
    },

    stopRouletteSpin() {
      if (rouletteTickTimer) {
        window.clearInterval(rouletteTickTimer);
        rouletteTickTimer = null;
      }

      if (!context || !rouletteOscillator || !rouletteGain) {
        return;
      }

      const now = context.currentTime;
      rouletteGain.gain.cancelScheduledValues(now);
      rouletteGain.gain.setValueAtTime(Math.max(rouletteGain.gain.value, 0.0001), now);
      rouletteGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      rouletteOscillator.stop(now + 0.2);
      rouletteOscillator = null;
      rouletteGain = null;
    },

    playRouletteStop() {
      if (!enabled) {
        return;
      }

      playTone({
        context,
        frequency: 360,
        duration: 0.11,
        gain: 0.06,
        type: 'square'
      });

      window.setTimeout(() => {
        if (!enabled) {
          return;
        }

        playTone({
          context,
          frequency: 720,
          duration: 0.18,
          gain: 0.055,
          type: 'triangle'
        });
      }, 90);
    },

    playReveal() {
      [420, 630, 920, 1240].forEach((frequency, index) => {
        window.setTimeout(() => {
          if (!enabled) {
            return;
          }

          playTone({
            context,
            frequency,
            duration: 0.13,
            gain: 0.048,
            type: 'triangle'
          });
        }, index * 95);
      });
    },

    playSpecial() {
      [620, 840, 1100].forEach((frequency, index) => {
        window.setTimeout(() => {
          if (!enabled) {
            return;
          }

          playTone({
            context,
            frequency,
            duration: 0.1,
            gain: 0.05,
            type: 'sine'
          });
        }, index * 78);
      });
    },

    playVictory() {
      [523, 659, 784, 1046].forEach((frequency, index) => {
        window.setTimeout(() => {
          if (!enabled) {
            return;
          }

          playTone({
            context,
            frequency,
            duration: 0.18,
            gain: 0.06,
            type: 'triangle'
          });
        }, index * 130);
      });
    }
  };
}

function getAudioContext(currentContext) {
  if (currentContext) {
    return currentContext;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  return AudioContextClass ? new AudioContextClass() : null;
}

function playTone({ context, frequency, duration, gain, type }) {
  if (!context) {
    return;
  }

  const oscillator = context.createOscillator();
  const gainNode = context.createGain();
  const now = context.currentTime;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  gainNode.gain.setValueAtTime(0, now);
  gainNode.gain.linearRampToValueAtTime(gain, now + 0.012);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  oscillator.connect(gainNode);
  gainNode.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.03);
}
