import { getQuestionById, getThemeAvailability } from '../../data/questionBank.js';

export function createQuestionScreen({ state, actions }) {
  const result = state.roulette.lastResult;
  const question = getQuestionById(state.game.currentQuestionId);
  const questionSizeClass = getQuestionSizeClass(question?.pergunta ?? '');
  const alternativesLayoutClass = getAlternativesLayoutClass(question?.alternativas);
  const screen = document.createElement('main');
  screen.className = 'screen question-screen';

  if (!question) {
    screen.append(createNoQuestionPanel({ result, state, actions }));
    return screen;
  }

  screen.innerHTML = `
    <section class="question-panel">
      <header class="question-header">
        <div>
          <p class="round-label">Tema atual</p>
          <h1>${escapeHtml(question.tema)}</h1>
        </div>
        <div class="question-meta" aria-label="Informações da pergunta">
          ${question.tipo ? `<span>${escapeHtml(question.tipo)}</span>` : ''}
          ${question.nivel ? `<span>${escapeHtml(question.nivel)}</span>` : ''}
          <span>${escapeHtml(question.id)}</span>
        </div>
        <div class="game-toolbar compact-toolbar" aria-label="Navegação do jogo">
          <button class="icon-action" type="button" data-action="go-home">Início</button>
          <button class="icon-action danger-action" type="button" data-action="finish-game">Encerrar</button>
        </div>
      </header>

      <section class="question-body ${questionSizeClass} ${alternativesLayoutClass}">
        <article class="question-card">
          <p>${escapeHtml(question.pergunta)}</p>
        </article>

        ${renderAlternatives(question.alternativas)}
      </section>

      <footer class="question-footer">
        <span>${escapeHtml(question.tema)}</span>
        <button class="primary-action question-action" type="button" data-action="show-answer">
          Mostrar resposta
        </button>
      </footer>
    </section>
  `;

  screen.querySelector('[data-action="show-answer"]').addEventListener('click', actions.showAnswer);
  screen.querySelector('[data-action="go-home"]').addEventListener('click', actions.goHome);
  screen.querySelector('[data-action="finish-game"]').addEventListener('click', actions.finishGameNow);

  return screen;
}

function createNoQuestionPanel({ result, state, actions }) {
  const panel = document.createElement('section');
  panel.className = 'question-panel no-question-panel';
  const isSpecial = result?.type === 'special';
  const isExtraQuestion = result?.label === 'Pergunta Extra';
  const availability = result?.type === 'topic'
    ? getThemeAvailability(result.label, state.game.usedQuestionIds)
    : null;

  panel.innerHTML = `
    <header class="question-header">
      <div>
        <p class="round-label">${isSpecial ? 'Casa especial' : 'Tema atual'}</p>
        <h1>${escapeHtml(result?.label ?? 'Sem tema')}</h1>
      </div>
      <div class="game-toolbar compact-toolbar" aria-label="Navegação do jogo">
        <button class="icon-action" type="button" data-action="go-home">Início</button>
        <button class="icon-action danger-action" type="button" data-action="finish-game">Encerrar</button>
      </div>
    </header>
    <article class="question-card no-question-card">
      <strong>${getNoQuestionTitle({ isSpecial, isExtraQuestion })}</strong>
      <p>
        ${getNoQuestionMessage({ isSpecial, isExtraQuestion, availability })}
      </p>
    </article>
    <button class="primary-action question-action" type="button" data-action="back-to-roulette">
      Sortear outro tema
    </button>
  `;

  panel.querySelector('[data-action="back-to-roulette"]').addEventListener('click', actions.backToRoulette);
  panel.querySelector('[data-action="go-home"]').addEventListener('click', actions.goHome);
  panel.querySelector('[data-action="finish-game"]').addEventListener('click', actions.finishGameNow);

  return panel;
}

function getNoQuestionTitle({ isSpecial, isExtraQuestion }) {
  if (isExtraQuestion) {
    return 'Todas as Perguntas Extras já foram utilizadas';
  }

  return isSpecial ? 'Casa especial sorteada' : 'Sem perguntas disponíveis';
}

function getNoQuestionMessage({ isSpecial, isExtraQuestion, availability }) {
  if (isExtraQuestion) {
    return 'Não há mais perguntas excedentes disponíveis para sortear uma Pergunta Extra nesta revisão.';
  }

  if (isSpecial) {
    return 'A tela completa das casas especiais entra em uma próxima etapa.';
  }

  return `Este tema tem ${availability?.total ?? 0} pergunta(s) cadastrada(s) e ${availability?.available ?? 0} disponível(is) nesta sessão.`;
}

function renderAlternatives(alternatives) {
  if (!alternatives) {
    return '';
  }

  if (alternatives.texto) {
    return `
      <section class="alternatives-grid single-alternative-text" aria-label="Alternativas">
        <article class="alternative-card">
          <span>Alternativas</span>
          <p>${escapeHtml(alternatives.texto)}</p>
        </article>
      </section>
    `;
  }

  const entries = Object.entries(alternatives);

  if (entries.length === 0) {
    return '';
  }

  return `
    <section class="alternatives-grid alternatives-count-${entries.length}" aria-label="Alternativas">
      ${entries.map(([letter, text]) => `
        <article class="alternative-card" data-letter="${escapeHtml(letter)}">
          <span>${escapeHtml(letter)}</span>
          <p>${escapeHtml(text)}</p>
        </article>
      `).join('')}
    </section>
  `;
}

function getQuestionSizeClass(text) {
  const length = String(text ?? '').length;

  if (length > 360) {
    return 'question-size-xl';
  }

  if (length > 220) {
    return 'question-size-lg';
  }

  if (length > 140) {
    return 'question-size-md';
  }

  return 'question-size-sm';
}

function getAlternativesLayoutClass(alternatives) {
  if (!alternatives || alternatives.texto) {
    return '';
  }

  const values = Object.values(alternatives);
  const hasLongAlternative = values.some((text) => String(text).length > 92);
  const totalLength = values.reduce((sum, text) => sum + String(text).length, 0);

  return hasLongAlternative || totalLength > 360 || values.length > 4
    ? 'alternatives-long'
    : 'alternatives-compact';
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
