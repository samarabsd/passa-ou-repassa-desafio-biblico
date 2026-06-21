export function createModal() {
  const modal = document.createElement('dialog');
  modal.className = 'modal';
  return modal;
}

export function createFinishConfirmationModal(actions) {
  const overlay = document.createElement('section');
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'presentation');

  overlay.innerHTML = `
    <article class="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="finish-confirm-title" aria-describedby="finish-confirm-message">
      <span class="confirm-modal-kicker">Resultado final</span>
      <h2 id="finish-confirm-title">Encerrar revisão?</h2>
      <p id="finish-confirm-message">
        Tem certeza de que deseja encerrar a revisão agora? A pontuação atual será utilizada para gerar o resultado final.
      </p>
      <div class="confirm-modal-actions">
        <button class="secondary-action" type="button" data-action="cancel-finish">
          Continuar jogo
        </button>
        <button class="primary-action confirm-finish-action" type="button" data-action="confirm-finish">
          Encerrar revisão
        </button>
      </div>
    </article>
  `;

  overlay.querySelector('[data-action="cancel-finish"]').addEventListener('click', actions.cancelFinishGame);
  overlay.querySelector('[data-action="confirm-finish"]').addEventListener('click', actions.confirmFinishGame);

  return overlay;
}
