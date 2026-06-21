import { SCREENS } from '../app/constants.js';
import { appConfig } from '../app/config.js';

export const initialState = {
  screen: SCREENS.HOME,
  soundEnabled: true,
  isFullscreen: false,
  currentRound: 1,
  ui: {
    finishConfirmationOpen: false
  },
  teams: [
    {
      id: 'grupo-1',
      name: 'Grupo 1',
      color: '#00D9FF',
      score: 0
    },
    {
      id: 'grupo-2',
      name: 'Grupo 2',
      color: '#FF2BD6',
      score: 0
    },
    {
      id: 'grupo-3',
      name: 'Grupo 3',
      color: '#FFE066',
      score: 0
    }
  ],
  roulette: {
    topics: appConfig.rouletteTopics,
    specialHouses: appConfig.specialHouses,
    remainingTopics: appConfig.rouletteTopics,
    drawnTopics: [],
    lastResult: null,
    rotation: 0,
    isSpinning: false
  },
  game: {
    status: 'idle',
    currentTopic: null,
    currentQuestionId: null,
    usedQuestionIds: [],
    usedExtraQuestionIds: [],
    questionOrderByTheme: {},
    extraQuestionOrder: [],
    currentChallengeId: null,
    usedChallengeIds: [],
    challengeOrder: []
  }
};
