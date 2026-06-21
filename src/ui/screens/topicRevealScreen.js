import { createConfettiBurst } from '../components/confetti.js';

export function createTopicRevealScreen({ state, actions }) {
  const result = state.roulette.lastResult;
  const isSpecial = result?.type === 'special';
  const screen = document.createElement('main');
  screen.className = `screen reveal-screen ${isSpecial ? 'is-special' : 'is-topic'}`;

  screen.innerHTML = `
    <section class="reveal-panel" aria-live="polite">
      <div class="game-toolbar compact-toolbar reveal-toolbar" aria-label="Navegação do jogo">
        <button class="icon-action" type="button" data-action="go-home">Início</button>
        <button class="icon-action danger-action" type="button" data-action="finish-game">Encerrar</button>
      </div>
      <p class="reveal-kicker">${isSpecial ? 'Casa especial' : 'Tema sorteado'}</p>
      <h1>${escapeHtml(result?.label ?? 'Aguardando sorteio')}</h1>
      <p class="reveal-subtitle">
        ${isSpecial ? 'Prepare a rodada especial!' : 'Preparem-se para a pergunta!'}
      </p>
      <div class="reveal-loader" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
    </section>
  `;

  screen.querySelector('.reveal-panel').append(createConfettiBurst({ pieces: isSpecial ? 70 : 48, durationMs: 2800 }));
  screen.querySelector('[data-action="go-home"]').addEventListener('click', actions.goHome);
  screen.querySelector('[data-action="finish-game"]').addEventListener('click', actions.finishGameNow);

  return screen;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
