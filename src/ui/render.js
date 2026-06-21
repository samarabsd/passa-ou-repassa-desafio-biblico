import { SCREENS } from '../app/constants.js';
import { createHomeScreen } from './screens/homeScreen.js';
import { createGameScreen } from './screens/gameScreen.js';
import { createAnswerScreen } from './screens/answerScreen.js';
import { createQuestionScreen } from './screens/questionScreen.js';
import { createResultScreen } from './screens/resultScreen.js';
import { createSpecialScreen } from './screens/specialScreen.js';
import { createTopicRevealScreen } from './screens/topicRevealScreen.js';
import { createScoreboard } from './components/scoreboard.js';
import { createFinishConfirmationModal } from './components/modal.js';

export function renderAppShell(rootElement, context) {
  rootElement.innerHTML = '';

  const shell = document.createElement('div');
  shell.className = 'app-shell';
  shell.append(createMainScreen(context));
  shell.append(createScoreboard(context.state.teams, context.actions));

  rootElement.append(shell);

  if (context.state.ui?.finishConfirmationOpen) {
    rootElement.append(createFinishConfirmationModal(context.actions));
  }
}

function createMainScreen(context) {
  if (context.state.screen === SCREENS.ROULETTE) {
    return createGameScreen(context);
  }

  if (context.state.screen === SCREENS.TOPIC_REVEAL) {
    return createTopicRevealScreen(context);
  }

  if (context.state.screen === SCREENS.QUESTION) {
    return createQuestionScreen(context);
  }

  if (context.state.screen === SCREENS.SPECIAL) {
    return createSpecialScreen(context);
  }

  if (context.state.screen === SCREENS.ANSWER) {
    return createAnswerScreen(context);
  }

  if (context.state.screen === SCREENS.RESULT) {
    return createResultScreen(context);
  }

  return createHomeScreen(context);
}
