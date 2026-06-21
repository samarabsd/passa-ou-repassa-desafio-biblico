import { createConfettiBurst } from '../components/confetti.js';

export function createResultScreen({ state, actions }) {
  const screen = document.createElement('main');
  screen.className = 'screen result-screen';
  const ranking = getRanking(state.teams);
  const winners = getWinners(ranking);
  const winnerNames = winners.map((team) => team.name).join(' & ');
  const winnerScore = winners[0]?.score ?? 0;

  screen.innerHTML = `
    <section class="result-panel">
      <div class="result-glow" aria-hidden="true"></div>
      <header class="result-header">
        <p class="round-label">Revisão concluída</p>
        <h1>Vencedor</h1>
        <strong>${escapeHtml(winnerNames || 'Sem vencedor')}</strong>
        <span>${winnerScore} pontos</span>
      </header>

      <section class="ranking-list" aria-label="Ranking final dos grupos">
        ${ranking.map((team, index) => `
          <article class="ranking-item" style="--team-color: ${team.color}">
            <span class="ranking-position">${index + 1}</span>
            <div>
              <strong>${escapeHtml(team.name)}</strong>
              <span>${team.score} pontos</span>
            </div>
          </article>
        `).join('')}
      </section>

      <footer class="result-actions">
        <button class="primary-action question-action" type="button" data-action="restart-review">
          Reiniciar revisão
        </button>
        <button class="secondary-action" type="button" data-action="go-home">
          Voltar para tela inicial
        </button>
      </footer>
    </section>
  `;

  screen.querySelector('.result-panel').append(createConfettiBurst({ pieces: 64, durationMs: 4600 }));
  screen.querySelector('[data-action="restart-review"]').addEventListener('click', actions.restartReview);
  screen.querySelector('[data-action="go-home"]').addEventListener('click', actions.goHome);

  return screen;
}

function getRanking(teams) {
  return [...teams].sort((a, b) => b.score - a.score);
}

function getWinners(ranking) {
  const topScore = ranking[0]?.score ?? 0;
  return ranking.filter((team) => team.score === topScore);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
