import { appConfig } from './config.js';
import { SCREENS } from './constants.js';
import { initialState } from '../state/initialState.js';
import { createAudioEngine } from '../audio/audioEngine.js';
import {
  chooseUnusedQuestion,
  chooseUnusedExtraQuestion,
  createExtraQuestionOrder,
  createShuffledQuestionOrderByTheme,
  getAvailableQuestionsByTheme,
  listThemes,
  markQuestionAsUsed,
  resetUsedQuestions
} from '../data/questionBank.js';
import {
  chooseUnusedChallenge,
  createShuffledChallengeOrder
} from '../data/challengeBank.js';
import { getState, initializeStore, setState, subscribe } from '../state/store.js';
import { hydrateState, loadSavedState, saveState } from '../state/storage.js';
import { renderAppShell } from '../ui/render.js';

export function createApp(rootElement) {
  if (!rootElement) {
    throw new Error('Elemento principal da aplicação não encontrado.');
  }

  initializeStore(hydrateState(initialState, loadSavedState()));
  const audio = createAudioEngine();
  audio.setEnabled(getState().soundEnabled);

  const render = () => {
    renderAppShell(rootElement, {
      config: appConfig,
      state: getState(),
      actions: createActions(audio)
    });
  };

  subscribe((state) => {
    saveState(state);
    render();
  });

  document.addEventListener('fullscreenchange', () => {
    setState({ isFullscreen: Boolean(document.fullscreenElement) });
  });

  render();
}

function createActions(audio) {
  let revealTimeoutId = null;
  let revealTimeoutStartedAt = 0;
  let revealTimeoutDelay = 0;
  let revealTimeoutCallback = null;
  let pausedRevealRemaining = null;

  const clearRevealTimer = () => {
    if (revealTimeoutId) {
      window.clearTimeout(revealTimeoutId);
      revealTimeoutId = null;
    }

    revealTimeoutCallback = null;
    revealTimeoutDelay = 0;
    revealTimeoutStartedAt = 0;
    pausedRevealRemaining = null;
  };

  const scheduleRevealTimer = (callback, delay) => {
    clearRevealTimer();
    revealTimeoutCallback = callback;
    revealTimeoutDelay = delay;
    revealTimeoutStartedAt = performance.now();
    revealTimeoutId = window.setTimeout(() => {
      revealTimeoutId = null;
      revealTimeoutCallback = null;
      revealTimeoutDelay = 0;
      revealTimeoutStartedAt = 0;
      callback();
    }, delay);
  };

  const pauseRevealTimer = () => {
    if (!revealTimeoutId || !revealTimeoutCallback) {
      return;
    }

    const elapsed = performance.now() - revealTimeoutStartedAt;
    pausedRevealRemaining = Math.max(200, revealTimeoutDelay - elapsed);
    window.clearTimeout(revealTimeoutId);
    revealTimeoutId = null;
  };

  const resumeRevealTimer = () => {
    if (!pausedRevealRemaining || !revealTimeoutCallback) {
      return;
    }

    const callback = revealTimeoutCallback;
    const delay = pausedRevealRemaining;
    pausedRevealRemaining = null;
    scheduleRevealTimer(callback, delay);
  };

  return {
    startGame() {
      clearRevealTimer();
      audio.unlock();
      maybePlayClick(audio);
      setState((state) => {
        const questionOrderByTheme = hasQuestionOrder(state.game.questionOrderByTheme)
          ? state.game.questionOrderByTheme
          : createShuffledQuestionOrderByTheme();

        return {
          game: {
            ...state.game,
            status: 'ready',
            questionOrderByTheme,
            extraQuestionOrder: hasExtraQuestionOrder(state.game.extraQuestionOrder)
              ? state.game.extraQuestionOrder
              : createExtraQuestionOrder(questionOrderByTheme),
            challengeOrder: hasChallengeOrder(state.game.challengeOrder)
              ? state.game.challengeOrder
              : createShuffledChallengeOrder()
          },
          screen: SCREENS.ROULETTE
        };
      });
    },

    updateTeamName(teamId, name) {
      setState((state) => ({
        teams: state.teams.map((team) => (team.id === teamId ? { ...team, name } : team))
      }));
    },

    updateTeamScore(teamId, amount) {
      audio.unlock();
      maybePlayScore(audio);

      setState((state) => ({
        teams: state.teams.map((team) => {
          if (team.id !== teamId) {
            return team;
          }

          return {
            ...team,
            score: Math.max(0, team.score + amount)
          };
        })
      }));
    },

    beginRouletteSpin() {
      audio.unlock();

      if (getState().soundEnabled) {
        audio.playRouletteSpin();
      }
    },

    finishRouletteSpin(result, finalRotation) {
      clearRevealTimer();

      if (getState().screen !== SCREENS.ROULETTE) {
        audio.stopRouletteSpin();
        return;
      }

      if (getState().soundEnabled) {
        audio.stopRouletteSpin();
        audio.playRouletteStop();
        audio.playReveal();

        if (result.type === 'special') {
          audio.playSpecial();
        }
      }

      setState((state) => {
        const drawnTopics = result.type === 'topic' && !state.roulette.drawnTopics.includes(result.label)
          ? [...state.roulette.drawnTopics, result.label]
          : state.roulette.drawnTopics;

        return {
          currentRound: state.currentRound + 1,
          roulette: {
            ...state.roulette,
            drawnTopics,
            remainingTopics: state.roulette.topics.filter((topic) => !drawnTopics.includes(topic)),
            lastResult: result,
            rotation: finalRotation,
            isSpinning: false
          },
          screen: SCREENS.TOPIC_REVEAL,
          game: {
            ...state.game,
            currentTopic: result.type === 'topic' ? result.label : state.game.currentTopic
          }
        };
      });

      scheduleRevealTimer(() => {
        this.advanceFromReveal();
      }, 2600);
    },

    advanceFromReveal() {
      clearRevealTimer();
      const result = getState().roulette.lastResult;

      if (result?.type === 'special') {
        setState((state) => {
          if (result.label === 'Pergunta Extra') {
            return {
              screen: SCREENS.SPECIAL,
              game: {
                ...state.game,
                currentQuestionId: null,
                currentChallengeId: null
              }
            };
          }

          if (result.label !== 'Desafio Bíblico') {
            return {
              screen: SCREENS.SPECIAL,
              game: {
                ...state.game,
                currentQuestionId: null,
                currentChallengeId: null
              }
            };
          }

          const challengeOrder = hasChallengeOrder(state.game.challengeOrder)
            ? state.game.challengeOrder
            : createShuffledChallengeOrder();
          const challenge = chooseUnusedChallenge(state.game.usedChallengeIds, challengeOrder);

          return {
            screen: SCREENS.SPECIAL,
            game: {
              ...state.game,
              currentQuestionId: null,
              currentChallengeId: challenge?.id ?? null,
              usedChallengeIds: challenge
                ? [...state.game.usedChallengeIds, challenge.id]
                : state.game.usedChallengeIds,
              challengeOrder
            }
          };
        });

        if (result.label === 'Pergunta Extra') {
          scheduleRevealTimer(() => {
            this.prepareExtraQuestion();
          }, 2400);
        }

        return;
      }

      this.prepareQuestionFromLastResult();
    },

    prepareExtraQuestion() {
      clearRevealTimer();

      setState((state) => {
        const questionOrderByTheme = hasQuestionOrder(state.game.questionOrderByTheme)
          ? state.game.questionOrderByTheme
          : createShuffledQuestionOrderByTheme();
        const extraQuestionOrder = hasExtraQuestionOrder(state.game.extraQuestionOrder)
          ? state.game.extraQuestionOrder
          : createExtraQuestionOrder(questionOrderByTheme);
        const question = chooseUnusedExtraQuestion(extraQuestionOrder, state.game.usedQuestionIds);

        if (!question) {
          return {
            screen: SCREENS.QUESTION,
            game: {
              ...state.game,
              currentTopic: null,
              currentQuestionId: null,
              questionOrderByTheme,
              extraQuestionOrder
            }
          };
        }

        markQuestionAsUsed(question.id);

        return {
          screen: SCREENS.QUESTION,
          game: {
            ...state.game,
            currentTopic: question.tema,
            currentQuestionId: question.id,
            usedQuestionIds: [...state.game.usedQuestionIds, question.id],
            usedExtraQuestionIds: [...state.game.usedExtraQuestionIds, question.id],
            questionOrderByTheme,
            extraQuestionOrder
          }
        };
      });
    },

    prepareQuestionFromLastResult() {
      setState((state) => {
        const result = state.roulette.lastResult;

        if (!result || result.type !== 'topic') {
          return {
            screen: SCREENS.QUESTION,
            game: {
              ...state.game,
              currentQuestionId: null
            }
          };
        }

        const question = chooseUnusedQuestion(
          result.label,
          state.game.usedQuestionIds,
          state.game.questionOrderByTheme
        );

        if (!question) {
          return {
            screen: SCREENS.QUESTION,
            game: {
              ...state.game,
              currentTopic: result.label,
              currentQuestionId: null
            }
          };
        }

        markQuestionAsUsed(question.id);

        return {
          screen: SCREENS.QUESTION,
          game: {
            ...state.game,
            currentTopic: result.label,
            currentQuestionId: question.id,
            usedQuestionIds: [...state.game.usedQuestionIds, question.id]
          }
        };
      });
    },

    showAnswer() {
      clearRevealTimer();
      maybePlayClick(audio);
      setState({ screen: SCREENS.ANSWER });
    },

    goToNextRound() {
      clearRevealTimer();
      maybePlayClick(audio);

      setState((state) => ({
        screen: isReviewReadyToFinish(state) ? SCREENS.RESULT : SCREENS.ROULETTE,
        game: {
          ...state.game,
          status: isReviewReadyToFinish(state) ? 'finished' : 'ready'
        }
      }));

      if (getState().screen === SCREENS.RESULT && getState().soundEnabled) {
        audio.playVictory();
      }
    },

    completeSpecialHouse() {
      clearRevealTimer();
      maybePlayClick(audio);

      setState((state) => ({
        screen: isReviewReadyToFinish(state) ? SCREENS.RESULT : SCREENS.ROULETTE,
        game: {
          ...state.game,
          currentQuestionId: null,
          currentChallengeId: null,
          status: isReviewReadyToFinish(state) ? 'finished' : 'ready'
        }
      }));

      if (getState().screen === SCREENS.RESULT && getState().soundEnabled) {
        audio.playVictory();
      }
    },

    backToRoulette() {
      clearRevealTimer();
      maybePlayClick(audio);

      setState((state) => ({
        screen: SCREENS.ROULETTE,
        game: {
          ...state.game,
          status: isReviewReadyToFinish(state) ? 'readyToFinish' : state.game.status
        }
      }));
    },

    restartReview() {
      clearRevealTimer();
      audio.unlock();
      maybePlayClick(audio);
      resetUsedQuestions();

      setState((state) => {
        const questionOrderByTheme = createShuffledQuestionOrderByTheme();

        return {
          screen: SCREENS.ROULETTE,
          currentRound: 1,
          teams: state.teams.map((team) => ({
            ...team,
            score: 0
          })),
          roulette: {
            ...state.roulette,
            remainingTopics: [...state.roulette.topics],
            drawnTopics: [],
            lastResult: null,
            rotation: 0,
            isSpinning: false
          },
          game: {
            ...state.game,
            status: 'ready',
            currentTopic: null,
            currentQuestionId: null,
            usedQuestionIds: [],
            usedExtraQuestionIds: [],
            questionOrderByTheme,
            extraQuestionOrder: createExtraQuestionOrder(questionOrderByTheme),
            currentChallengeId: null,
            usedChallengeIds: [],
            challengeOrder: createShuffledChallengeOrder()
          }
        };
      });
    },

    goHome() {
      clearRevealTimer();
      audio.unlock();
      maybePlayClick(audio);

      setState((state) => ({
        ...state,
        screen: SCREENS.HOME
      }));
    },

    finishGameNow() {
      audio.unlock();
      maybePlayClick(audio);
      pauseRevealTimer();

      setState((state) => ({
        ui: {
          ...state.ui,
          finishConfirmationOpen: true
        }
      }));
    },

    cancelFinishGame() {
      maybePlayClick(audio);

      setState((state) => ({
        ui: {
          ...state.ui,
          finishConfirmationOpen: false
        }
      }));

      resumeRevealTimer();
    },

    confirmFinishGame() {
      clearRevealTimer();
      audio.unlock();
      maybePlayClick(audio);

      setState((state) => ({
        screen: SCREENS.RESULT,
        ui: {
          ...state.ui,
          finishConfirmationOpen: false
        },
        game: {
          ...state.game,
          status: 'finished'
        },
        roulette: {
          ...state.roulette,
          isSpinning: false
        }
      }));

      if (getState().soundEnabled) {
        audio.stopRouletteSpin();
        audio.playVictory();
      }
    },

    openManualChallenge() {
      clearRevealTimer();
      audio.unlock();
      maybePlayClick(audio);

      if (getState().soundEnabled) {
        audio.playSpecial();
      }

      setState((state) => {
        const challengeOrder = hasChallengeOrder(state.game.challengeOrder)
          ? state.game.challengeOrder
          : createShuffledChallengeOrder();
        const challenge = chooseUnusedChallenge(state.game.usedChallengeIds, challengeOrder);

        return {
          screen: SCREENS.SPECIAL,
          roulette: {
            ...state.roulette,
            isSpinning: false,
            lastResult: {
              id: 'manual-challenge',
              type: 'special',
              label: 'Desafio Bíblico'
            }
          },
          game: {
            ...state.game,
            currentQuestionId: null,
            currentChallengeId: challenge?.id ?? null,
            usedChallengeIds: challenge
              ? [...state.game.usedChallengeIds, challenge.id]
              : state.game.usedChallengeIds,
            challengeOrder
          }
        };
      });
    },

    drawChallenge() {
      audio.unlock();
      maybePlayClick(audio);

      setState((state) => {
        const challengeOrder = hasChallengeOrder(state.game.challengeOrder)
          ? state.game.challengeOrder
          : createShuffledChallengeOrder();
        const challenge = chooseUnusedChallenge(state.game.usedChallengeIds, challengeOrder);

        return {
          game: {
            ...state.game,
            currentChallengeId: challenge?.id ?? null,
            usedChallengeIds: challenge
              ? [...state.game.usedChallengeIds, challenge.id]
              : state.game.usedChallengeIds,
            challengeOrder
          }
        };
      });
    },

    resetChallenges() {
      audio.unlock();
      maybePlayClick(audio);

      setState((state) => ({
        game: {
          ...state.game,
          currentChallengeId: null,
          usedChallengeIds: [],
          challengeOrder: createShuffledChallengeOrder()
        }
      }));
    },

    toggleSound() {
      audio.unlock();

      const nextSoundEnabled = !getState().soundEnabled;
      audio.setEnabled(nextSoundEnabled);

      if (nextSoundEnabled) {
        audio.playClick();
      }

      setState({
        soundEnabled: nextSoundEnabled
      });
    },

    async toggleFullscreen() {
      audio.unlock();
      maybePlayClick(audio);

      if (!document.fullscreenEnabled) {
        return;
      }

      if (!document.fullscreenElement) {
        try {
          await document.documentElement.requestFullscreen();
          setState({ isFullscreen: true });
        } catch {
          setState({ isFullscreen: false });
        }
        return;
      }

      try {
        await document.exitFullscreen();
        setState({ isFullscreen: false });
      } catch {
        setState({ isFullscreen: Boolean(document.fullscreenElement) });
      }
    }
  };
}

function maybePlayClick(audio) {
  if (getState().soundEnabled) {
    audio.playClick();
  }
}

function maybePlayScore(audio) {
  if (getState().soundEnabled) {
    audio.playScore();
  }
}

function isReviewReadyToFinish(state) {
  if (state.roulette.remainingTopics.length === 0) {
    return true;
  }

  return listThemes().every((theme) => (
    getAvailableQuestionsByTheme(theme, state.game.usedQuestionIds).length === 0
  ));
}

function hasQuestionOrder(questionOrderByTheme) {
  return Boolean(
    questionOrderByTheme
    && Object.values(questionOrderByTheme).some((questionIds) => questionIds.length > 0)
  );
}

function hasExtraQuestionOrder(extraQuestionOrder) {
  return Boolean(extraQuestionOrder?.length);
}

function hasChallengeOrder(challengeOrder) {
  return Boolean(challengeOrder?.length);
}
