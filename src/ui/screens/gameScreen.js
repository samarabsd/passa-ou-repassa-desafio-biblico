import { createRouletteSegments, chooseRouletteResult, getRotationForResult } from '../../engine/rouletteEngine.js';
import { createRouletteCanvas, drawRoulette } from '../components/rouletteCanvas.js';

export function createGameScreen({ config, state, actions }) {
  const screen = document.createElement('main');
  screen.className = 'screen game-screen';
  const segments = createRouletteSegments(state.roulette.topics, state.roulette.specialHouses);
  const lastResult = state.roulette.lastResult;

  screen.innerHTML = `
    <section class="game-panel" aria-labelledby="roulette-title">
      <header class="game-header">
        <div>
          <p class="round-label">Rodada atual</p>
          <h1 id="roulette-title">Rodada ${state.currentRound}</h1>
        </div>
        <div class="game-toolbar" aria-label="Controles do jogo">
          <button class="icon-action" type="button" data-action="go-home">
            Início
          </button>
          <button class="icon-action" type="button" data-action="manual-challenge">
            Desafio
          </button>
          <button class="icon-action danger-action" type="button" data-action="finish-game">
            Encerrar jogo
          </button>
          <button class="icon-action" type="button" data-action="toggle-sound">
            ${state.soundEnabled ? 'Som ligado' : 'Som desligado'}
          </button>
          <button class="icon-action" type="button" data-action="toggle-fullscreen">
            ${state.isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          </button>
        </div>
      </header>

      <section class="roulette-stage" aria-label="Roleta de temas">
        <div class="roulette-pointer" aria-hidden="true"></div>
        <div class="roulette-frame"></div>
        <button class="roulette-spin-button" type="button" data-action="spin-roulette">
          Próxima rodada
        </button>
      </section>

      <footer class="roulette-footer">
        <article class="roulette-status">
          <span>Resultado</span>
          <strong>${lastResult ? lastResult.label : 'Aguardando sorteio'}</strong>
        </article>
        <article class="roulette-status">
          <span>Temas restantes</span>
          <strong>${state.roulette.remainingTopics.length} de ${state.roulette.topics.length}</strong>
        </article>
      </footer>

      ${state.game.status === 'readyToFinish' ? `
        <p class="finish-ready-note">
          Revisão concluída. A próxima etapa poderá abrir a tela final.
        </p>
      ` : ''}
    </section>
  `;

  const frame = screen.querySelector('.roulette-frame');
  const canvas = createRouletteCanvas({
    segments,
    drawnTopics: state.roulette.drawnTopics,
    rotation: state.roulette.rotation,
    activeSegmentId: state.roulette.lastResult?.id
  });

  frame.append(canvas);
  bindRouletteControls(screen, canvas, {
    segments,
    drawnTopics: state.roulette.drawnTopics,
    actions
  });

  return screen;
}

function bindRouletteControls(screen, canvas, { segments, drawnTopics, actions }) {
  screen.querySelector('[data-action="go-home"]').addEventListener('click', actions.goHome);
  screen.querySelector('[data-action="manual-challenge"]').addEventListener('click', actions.openManualChallenge);
  screen.querySelector('[data-action="finish-game"]').addEventListener('click', actions.finishGameNow);
  screen.querySelector('[data-action="toggle-sound"]').addEventListener('click', actions.toggleSound);
  screen.querySelector('[data-action="toggle-fullscreen"]').addEventListener('click', actions.toggleFullscreen);
  screen.querySelector('[data-action="spin-roulette"]').addEventListener('click', () => {
    spinRoulette({ screen, canvas, segments, drawnTopics, actions });
  });
}

function spinRoulette({ screen, canvas, segments, drawnTopics, actions }) {
  const button = screen.querySelector('[data-action="spin-roulette"]');
  const result = chooseRouletteResult(segments, drawnTopics);

  if (!result || button.disabled) {
    return;
  }

  const resultIndex = segments.findIndex((segment) => segment.id === result.id);
  const finalRotation = getRotationForResult({
    resultIndex,
    totalSegments: segments.length,
    fullTurns: 7
  });
  const duration = 4200;
  const startedAt = performance.now();

  button.disabled = true;
  button.textContent = 'Girando...';
  actions.beginRouletteSpin();

  function animate(now) {
    const progress = Math.min((now - startedAt) / duration, 1);
    const easedProgress = easeOutCubic(progress);
    const rotation = finalRotation * easedProgress;

    drawRoulette(canvas, {
      segments,
      drawnTopics,
      rotation,
      activeSegmentId: progress === 1 ? result.id : null
    });

    if (progress < 1) {
      requestAnimationFrame(animate);
      return;
    }

    button.textContent = 'Próxima rodada';
    button.disabled = false;
    actions.finishRouletteSpin(result, finalRotation);
  }

  requestAnimationFrame(animate);
}

function easeOutCubic(value) {
  return 1 - Math.pow(1 - value, 3);
}
