import { APP_STORAGE_KEY } from '../app/constants.js';

export function loadSavedState() {
  try {
    const rawState = localStorage.getItem(APP_STORAGE_KEY);
    return rawState ? JSON.parse(rawState) : null;
  } catch {
    return null;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(createPersistedState(state)));
  } catch {
    // A aplicação continua funcionando mesmo quando o navegador bloqueia a gravação local.
  }
}

export function clearSavedState() {
  localStorage.removeItem(APP_STORAGE_KEY);
}

export function hydrateState(initialState, savedState) {
  if (!savedState) {
    return initialState;
  }

  return {
    ...initialState,
    soundEnabled: savedState.soundEnabled ?? initialState.soundEnabled,
    currentRound: savedState.currentRound ?? initialState.currentRound,
    screen: savedState.screen ?? initialState.screen,
    teams: hydrateTeams(initialState.teams, savedState.teams),
    roulette: {
      ...initialState.roulette,
      drawnTopics: savedState.drawnTopics ?? initialState.roulette.drawnTopics,
      remainingTopics: savedState.remainingTopics ?? initialState.roulette.remainingTopics,
      lastResult: savedState.lastResult ?? initialState.roulette.lastResult,
      rotation: savedState.rouletteRotation ?? initialState.roulette.rotation
    },
    game: {
      ...initialState.game,
      status: savedState.gameStatus ?? initialState.game.status,
      currentTopic: savedState.currentTopic ?? initialState.game.currentTopic,
      currentQuestionId: savedState.currentQuestionId ?? initialState.game.currentQuestionId,
      usedQuestionIds: savedState.usedQuestionIds ?? initialState.game.usedQuestionIds,
      usedExtraQuestionIds: savedState.usedExtraQuestionIds ?? initialState.game.usedExtraQuestionIds,
      questionOrderByTheme: savedState.questionOrderByTheme ?? initialState.game.questionOrderByTheme,
      extraQuestionOrder: savedState.extraQuestionOrder ?? initialState.game.extraQuestionOrder,
      currentChallengeId: savedState.currentChallengeId ?? initialState.game.currentChallengeId,
      usedChallengeIds: savedState.usedChallengeIds ?? initialState.game.usedChallengeIds,
      challengeOrder: savedState.challengeOrder ?? initialState.game.challengeOrder
    }
  };
}

function createPersistedState(state) {
  return {
    version: 1,
    screen: state.screen,
    soundEnabled: state.soundEnabled,
    currentRound: state.currentRound,
    teams: state.teams.map((team) => ({
      id: team.id,
      name: team.name,
      score: team.score
    })),
    drawnTopics: state.roulette.drawnTopics,
    remainingTopics: state.roulette.remainingTopics,
    lastResult: state.roulette.lastResult,
    rouletteRotation: state.roulette.rotation,
    gameStatus: state.game.status,
    currentTopic: state.game.currentTopic,
    currentQuestionId: state.game.currentQuestionId,
    usedQuestionIds: state.game.usedQuestionIds,
    usedExtraQuestionIds: state.game.usedExtraQuestionIds,
    questionOrderByTheme: state.game.questionOrderByTheme,
    extraQuestionOrder: state.game.extraQuestionOrder,
    currentChallengeId: state.game.currentChallengeId,
    usedChallengeIds: state.game.usedChallengeIds,
    challengeOrder: state.game.challengeOrder
  };
}

function hydrateTeams(initialTeams, savedTeams = []) {
  return initialTeams.map((team) => {
    const savedTeam = savedTeams.find((item) => item.id === team.id);

    return {
      ...team,
      name: savedTeam?.name ?? team.name,
      score: savedTeam?.score ?? team.score
    };
  });
}
