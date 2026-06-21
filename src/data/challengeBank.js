import { challenges } from './challenges.js';
import { shuffle } from '../utils/shuffle.js';

export function listChallenges() {
  return [...challenges];
}

export function getChallengeById(challengeId) {
  return challenges.find((challenge) => challenge.id === challengeId) ?? null;
}

export function getAvailableChallenges(externalUsedChallengeIds = []) {
  const usedIds = new Set(externalUsedChallengeIds);
  return challenges.filter((challenge) => !usedIds.has(challenge.id));
}

export function chooseUnusedChallenge(externalUsedChallengeIds = [], challengeOrder = []) {
  const usedIds = new Set(externalUsedChallengeIds);
  const availableChallenges = getAvailableChallenges(externalUsedChallengeIds);

  if (availableChallenges.length === 0) {
    return null;
  }

  if (challengeOrder.length) {
    const nextChallengeId = challengeOrder.find((challengeId) => !usedIds.has(challengeId));

    if (nextChallengeId) {
      return getChallengeById(nextChallengeId);
    }
  }

  return availableChallenges[Math.floor(Math.random() * availableChallenges.length)];
}

export function createShuffledChallengeOrder() {
  return shuffle(challenges.map((challenge) => challenge.id));
}

export function getChallengeStats(externalUsedChallengeIds = []) {
  const available = getAvailableChallenges(externalUsedChallengeIds).length;

  return {
    total: challenges.length,
    used: challenges.length - available,
    available,
    hasAvailableChallenges: available > 0
  };
}
