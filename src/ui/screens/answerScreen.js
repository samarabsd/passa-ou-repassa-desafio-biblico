import { getQuestionById } from '../../data/questionBank.js';

export function createAnswerScreen({ state, actions }) {
  const question = getQuestionById(state.game.currentQuestionId);
  const answerSizeClass = getAnswerSizeClass(getAnswerContentText(question));
  const screen = document.createElement('main');
  screen.className = 'screen answer-screen';

  screen.innerHTML = `
    <section class="question-panel answer-panel">
      <header class="question-header">
        <div>
          <p class="round-label">Resposta correta</p>
          <h1>${escapeHtml(question?.tema ?? state.roulette.lastResult?.label ?? 'Resposta')}</h1>
        </div>
        ${question ? `
          <div class="question-meta" aria-label="Informações da pergunta">
            ${question.tipo ? `<span>${escapeHtml(question.tipo)}</span>` : ''}
            ${question.nivel ? `<span>${escapeHtml(question.nivel)}</span>` : ''}
            <span>${escapeHtml(question.id)}</span>
          </div>
        ` : ''}
        <div class="game-toolbar compact-toolbar" aria-label="Navegação do jogo">
          <button class="icon-action" type="button" data-action="go-home">Início</button>
          <button class="icon-action danger-action" type="button" data-action="finish-game">Encerrar</button>
        </div>
      </header>

      <section class="answer-body ${answerSizeClass}">
        <article class="answer-card">
          <span>Resposta correta</span>
          <strong>${escapeHtml(question?.resposta || 'Resposta ainda não cadastrada na planilha.')}</strong>
        </article>

        ${renderAnswerDetails(question)}
      </section>

      <footer class="question-footer">
        <span>Próxima rodada</span>
        <button class="primary-action question-action" type="button" data-action="next-round">
          Próxima rodada
        </button>
      </footer>
    </section>
  `;

  screen.querySelector('[data-action="next-round"]').addEventListener('click', actions.goToNextRound);
  screen.querySelector('[data-action="go-home"]').addEventListener('click', actions.goHome);
  screen.querySelector('[data-action="finish-game"]').addEventListener('click', actions.finishGameNow);

  return screen;
}

function getAnswerSizeClass(text) {
  const length = String(text ?? '').length;

  if (length > 520) {
    return 'answer-size-xl';
  }

  if (length > 320) {
    return 'answer-size-lg';
  }

  if (length > 180) {
    return 'answer-size-md';
  }

  return 'answer-size-sm';
}

function getAnswerContentText(question) {
  if (!question) {
    return '';
  }

  return [
    question.resposta,
    question.referencia,
    question.professor,
    question.explicacao
  ].filter(Boolean).join(' ');
}

function renderAnswerDetails(question) {
  if (!question) {
    return '';
  }

  const details = [
    question.referencia ? ['Referência', question.referencia] : null,
    question.professor ? ['Professor', question.professor] : null,
    question.explicacao ? ['Explicação', question.explicacao] : null
  ].filter(Boolean);

  if (details.length === 0) {
    return '';
  }

  return `
    <section class="answer-details" aria-label="Detalhes da resposta">
      ${details.map(([label, value]) => `
        <article>
          <span>${escapeHtml(label)}</span>
          <p>${escapeHtml(value)}</p>
        </article>
      `).join('')}
    </section>
  `;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
