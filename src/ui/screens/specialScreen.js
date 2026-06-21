import { getChallengeById, getChallengeStats } from '../../data/challengeBank.js';
import { getSpecialHouseDetail } from '../../data/specialHouses.js';
import { createConfettiBurst } from '../components/confetti.js';

export function createSpecialScreen({ state, actions }) {
  const result = state.roulette.lastResult;
  const detail = getSpecialHouseDetail(result?.label ?? 'Casa especial');
  const screen = document.createElement('main');
  screen.className = `screen special-screen special-${detail.tone}`;

  if (detail.id === 'bible-challenge') {
    screen.append(createChallengePanel({ state, actions }));
    return screen;
  }

  if (detail.id === 'extra-question') {
    screen.append(createExtraQuestionPanel({ actions }));
    return screen;
  }

  screen.innerHTML = `
    <section class="special-panel">
      <div class="special-glow" aria-hidden="true"></div>
      <header class="special-header">
        <div class="game-toolbar compact-toolbar special-toolbar" aria-label="Navegação do jogo">
          <button class="icon-action" type="button" data-action="go-home">Início</button>
          <button class="icon-action danger-action" type="button" data-action="finish-game">Encerrar</button>
        </div>
        <p class="round-label">Casa especial</p>
        <h1>${escapeHtml(detail.title)}</h1>
        <span>${escapeHtml(detail.shortLabel)}</span>
      </header>

      <article class="special-card">
        <strong>${escapeHtml(detail.description)}</strong>
        <p>${escapeHtml(detail.instruction)}</p>
      </article>

      <footer class="special-footer">
        <span>Conclua a ação com a equipe e continue.</span>
        <button class="primary-action question-action" type="button" data-action="continue-special">
          Continuar
        </button>
      </footer>
    </section>
  `;

  if (detail.isFestive) {
    screen.querySelector('.special-panel').append(createConfettiBurst());
  }

  screen.querySelector('[data-action="continue-special"]').addEventListener('click', actions.completeSpecialHouse);
  screen.querySelector('[data-action="go-home"]').addEventListener('click', actions.goHome);
  screen.querySelector('[data-action="finish-game"]').addEventListener('click', actions.finishGameNow);

  return screen;
}

function createExtraQuestionPanel({ actions }) {
  const panel = document.createElement('section');
  panel.className = 'special-panel extra-question-panel';

  panel.innerHTML = `
    <div class="special-glow" aria-hidden="true"></div>
    <div class="game-toolbar compact-toolbar special-toolbar" aria-label="Navegação do jogo">
      <button class="icon-action" type="button" data-action="go-home">Início</button>
      <button class="icon-action danger-action" type="button" data-action="finish-game">Encerrar</button>
    </div>
    <header class="special-header extra-question-header">
      <p class="round-label">Casa especial</p>
      <h1>⭐ PERGUNTA EXTRA ⭐</h1>
      <span>Esta pergunta vale 20 pontos!</span>
    </header>
    <article class="special-card extra-question-card">
      <strong>Esta pergunta vale 20 pontos!</strong>
      <p>Aguarde. Uma pergunta de qualquer tema será sorteada automaticamente.</p>
    </article>
  `;

  panel.append(createConfettiBurst());
  panel.querySelector('[data-action="go-home"]').addEventListener('click', actions.goHome);
  panel.querySelector('[data-action="finish-game"]').addEventListener('click', actions.finishGameNow);

  return panel;
}

function createChallengePanel({ state, actions }) {
  const panel = document.createElement('section');
  panel.className = 'special-panel challenge-panel';
  const challenge = getChallengeById(state.game.currentChallengeId);
  const stats = getChallengeStats(state.game.usedChallengeIds);

  panel.innerHTML = `
    <div class="special-glow" aria-hidden="true"></div>
    <div class="game-toolbar compact-toolbar special-toolbar" aria-label="Navegação do jogo">
      <button class="icon-action" type="button" data-action="go-home">Início</button>
      <button class="icon-action danger-action" type="button" data-action="finish-game">Encerrar</button>
    </div>

    ${challenge ? `
      <article class="special-card challenge-card">
        <strong>${escapeHtml(challenge.titulo)}</strong>
        <p>${escapeHtml(challenge.explicacao)}</p>
      </article>
      <footer class="special-footer challenge-actions">
        <button class="secondary-action" type="button" data-action="draw-challenge">
          Sortear outro desafio
        </button>
        <button class="primary-action question-action" type="button" data-action="continue-special">
          Concluir desafio
        </button>
      </footer>
    ` : `
      <article class="special-card challenge-card">
        <strong>${stats.available === 0 ? 'Todos os desafios já foram sorteados' : 'Desafio Bíblico'}</strong>
        <p>
          ${stats.available === 0
            ? 'Reinicie apenas os desafios para liberar uma nova rodada de sorteios.'
            : 'Clique em Sortear desafio para escolher uma ação de 30 segundos.'}
        </p>
      </article>
      <footer class="special-footer challenge-actions">
        ${stats.available === 0 ? `
          <button class="secondary-action" type="button" data-action="reset-challenges">
            Reiniciar desafios
          </button>
        ` : `
          <button class="secondary-action" type="button" data-action="draw-challenge">
            Sortear desafio
          </button>
        `}
        <button class="primary-action question-action" type="button" data-action="continue-special">
          Concluir desafio
        </button>
      </footer>
    `}
  `;

  panel.append(createConfettiBurst());

  panel.querySelector('[data-action="continue-special"]').addEventListener('click', actions.completeSpecialHouse);
  panel.querySelector('[data-action="go-home"]').addEventListener('click', actions.goHome);
  panel.querySelector('[data-action="finish-game"]').addEventListener('click', actions.finishGameNow);
  panel.querySelector('[data-action="draw-challenge"]')?.addEventListener('click', actions.drawChallenge);
  panel.querySelector('[data-action="reset-challenges"]')?.addEventListener('click', actions.resetChallenges);

  return panel;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
