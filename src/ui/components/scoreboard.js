import { createTeamPanel } from './teamPanel.js';

export function createScoreboard(teams, actions) {
  const scoreboard = document.createElement('aside');
  scoreboard.className = 'scoreboard';
  scoreboard.setAttribute('aria-label', 'Placar dos grupos');

  const title = document.createElement('h2');
  title.textContent = 'Placar';
  scoreboard.append(title);

  const hint = document.createElement('p');
  hint.className = 'scoreboard-hint';
  hint.textContent = 'Edite os nomes dos grupos antes de começar.';
  scoreboard.append(hint);

  teams.forEach((team) => {
    scoreboard.append(createTeamPanel(team, actions));
  });

  return scoreboard;
}
