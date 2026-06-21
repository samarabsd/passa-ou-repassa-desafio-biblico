export function createTeamPanel(team, actions) {
  const panel = document.createElement('article');
  panel.className = 'team-panel';
  panel.style.setProperty('--team-color', team.color);
  panel.innerHTML = `
    <label class="team-name-field">
      <span>Nome do grupo</span>
      <input value="${escapeAttribute(team.name)}" aria-label="Nome do ${escapeAttribute(team.name)}" />
    </label>
    <div class="team-score-readout">
      <strong>${team.score}</strong>
      <span>pontos</span>
    </div>
    <div class="score-actions" aria-label="Alterar pontuação de ${escapeAttribute(team.name)}">
      <button type="button" data-score="5">+5</button>
      <button type="button" data-score="10">+10</button>
      <button type="button" data-score="20">+20</button>
      <button type="button" data-score="-5">-5</button>
    </div>
  `;

  panel.querySelector('input').addEventListener('change', (event) => {
    actions.updateTeamName(team.id, event.target.value.trim() || team.name);
  });

  panel.querySelectorAll('[data-score]').forEach((button) => {
    button.addEventListener('click', () => {
      actions.updateTeamScore(team.id, Number(button.dataset.score));
    });
  });

  return panel;
}

function escapeAttribute(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}
