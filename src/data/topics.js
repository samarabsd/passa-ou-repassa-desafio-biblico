import { appConfig } from '../app/config.js';

export const topics = appConfig.rouletteTopics.map((name, index) => ({
  id: `tema-${String(index + 1).padStart(2, '0')}`,
  name
}));

export function getTopicNames() {
  return topics.map((topic) => topic.name);
}

export function isKnownTopic(topicName) {
  return getTopicNames().includes(topicName);
}
