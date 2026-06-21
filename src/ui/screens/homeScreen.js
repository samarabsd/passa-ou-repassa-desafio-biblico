export function createHomeScreen({ config, state, actions }) {
  const screen = document.createElement('main');
  screen.className = 'screen home-screen';

  screen.innerHTML = `
    <section class="hero-panel" aria-labelledby="game-title">
      <header class="home-topbar">
        <div class="church-logo" aria-label="Logo OBPC Bela Vista">
          <strong>OBPC</strong>
          <span>Bela Vista</span>
        </div>
        <div class="home-toolbar" aria-label="Controles da tela inicial">
          <button class="icon-action" type="button" data-action="toggle-sound">
            ${state.soundEnabled ? 'Som ligado' : 'Som desligado'}
          </button>
          <button class="icon-action" type="button" data-action="toggle-fullscreen">
            ${state.isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          </button>
        </div>
      </header>
      <p class="brand-badge">${config.logoText}</p>
      <p class="kicker">Revisão da Escola Bíblica Dominical</p>
      <h1 id="game-title">${config.title}</h1>
      <p class="subtitle">${config.subtitle}</p>
      <p class="review-theme">${config.reviewTheme}</p>
      <button class="primary-action" type="button" data-action="start-game">Começar</button>
    </section>
  `;

  bindHomeControls(screen, actions);

  return screen;
}

function bindHomeControls(screen, actions) {
  screen.querySelector('[data-action="start-game"]').addEventListener('click', actions.startGame);
  screen.querySelector('[data-action="toggle-sound"]').addEventListener('click', actions.toggleSound);
  screen.querySelector('[data-action="toggle-fullscreen"]').addEventListener('click', actions.toggleFullscreen);
}
