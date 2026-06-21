import { questions } from './questions.js';
import { getTopicNames, isKnownTopic } from './topics.js';
import { shuffle } from '../utils/shuffle.js';

const usedQuestionIds = new Set();

export function listThemes() {
  return getTopicNames();
}

export function listQuestions() {
  return [...questions];
}

export function getQuestionById(questionId) {
  return questions.find((question) => question.id === questionId) ?? null;
}

export function getQuestionsByTheme(theme) {
  return questions.filter((question) => question.tema === theme);
}

export function getAvailableQuestionsByTheme(theme, externalUsedQuestionIds = null) {
  const usedIds = externalUsedQuestionIds ? new Set(externalUsedQuestionIds) : usedQuestionIds;
  return getQuestionsByTheme(theme).filter((question) => !usedIds.has(question.id));
}

export function chooseUnusedQuestion(theme, externalUsedQuestionIds = null, questionOrderByTheme = null) {
  const availableQuestions = getAvailableQuestionsByTheme(theme, externalUsedQuestionIds);

  if (availableQuestions.length === 0) {
    return null;
  }

  const orderedQuestionIds = questionOrderByTheme?.[theme];

  if (orderedQuestionIds?.length) {
    const usedIds = externalUsedQuestionIds ? new Set(externalUsedQuestionIds) : usedQuestionIds;
    const nextQuestionId = orderedQuestionIds.find((questionId) => !usedIds.has(questionId));

    if (nextQuestionId) {
      return getQuestionById(nextQuestionId);
    }
  }

  const randomIndex = Math.floor(Math.random() * availableQuestions.length);
  return availableQuestions[randomIndex];
}

export function chooseUnusedExtraQuestion(extraQuestionOrder = [], externalUsedQuestionIds = null) {
  const usedIds = externalUsedQuestionIds ? new Set(externalUsedQuestionIds) : usedQuestionIds;
  const nextQuestionId = extraQuestionOrder.find((questionId) => !usedIds.has(questionId));

  if (!nextQuestionId) {
    return null;
  }

  return getQuestionById(nextQuestionId);
}

export function createShuffledQuestionOrderByTheme() {
  return getTopicNames().reduce((orderByTheme, theme) => ({
    ...orderByTheme,
    [theme]: shuffle(getQuestionsByTheme(theme).map((question) => question.id))
  }), {});
}

export function createExtraQuestionOrder(questionOrderByTheme = createShuffledQuestionOrderByTheme()) {
  const extraQuestionIds = getTopicNames().flatMap((theme) => {
    const orderedQuestionIds = questionOrderByTheme[theme] ?? [];
    return orderedQuestionIds.slice(1);
  });

  return shuffle(extraQuestionIds);
}

export function markQuestionAsUsed(questionId) {
  if (!questionId) {
    return;
  }

  usedQuestionIds.add(questionId);
}

export function resetUsedQuestions() {
  usedQuestionIds.clear();
}

export function themeHasAvailableQuestions(theme, externalUsedQuestionIds = null) {
  return getAvailableQuestionsByTheme(theme, externalUsedQuestionIds).length > 0;
}

export function getThemeAvailability(theme, externalUsedQuestionIds = null) {
  const total = getQuestionsByTheme(theme).length;
  const available = getAvailableQuestionsByTheme(theme, externalUsedQuestionIds).length;

  return {
    theme,
    total,
    used: total - available,
    available,
    hasAvailableQuestions: available > 0
  };
}

export function getQuestionStats() {
  const themes = listThemes();
  const byTheme = themes.map((theme) => getThemeAvailability(theme));
  const unknownThemeQuestions = questions.filter((question) => !isKnownTopic(question.tema));

  return {
    totalQuestions: questions.length,
    byTheme,
    emptyThemes: byTheme.filter((item) => item.total === 0),
    lowQuestionThemes: byTheme.filter((item) => item.total > 0 && item.total < 3),
    unknownThemeQuestions
  };
}
