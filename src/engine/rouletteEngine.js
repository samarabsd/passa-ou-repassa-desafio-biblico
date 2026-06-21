export function createRouletteSegments(topics, specialHouses) {
  const topicSegments = topics.map((label, index) => ({
    id: `topic-${index + 1}`,
    type: 'topic',
    label
  }));

  if (specialHouses.length === 0) {
    return topicSegments;
  }

  const segments = [...topicSegments];
  const spacing = Math.floor(topicSegments.length / specialHouses.length);

  specialHouses.forEach((label, index) => {
    const insertAt = Math.min((index + 1) * spacing + index, segments.length);
    segments.splice(insertAt, 0, {
      id: `special-${index + 1}`,
      type: 'special',
      label
    });
  });

  return segments;
}

export function getAvailableRouletteSegments(segments, drawnTopics) {
  return segments.filter((segment) => {
    if (segment.type !== 'topic') {
      return true;
    }

    return !drawnTopics.includes(segment.label);
  });
}

export function chooseRouletteResult(segments, drawnTopics) {
  const availableSegments = getAvailableRouletteSegments(segments, drawnTopics);

  if (availableSegments.length === 0) {
    return null;
  }

  return availableSegments[Math.floor(Math.random() * availableSegments.length)];
}

export function getSegmentCenterAngle(index, totalSegments) {
  const segmentAngle = (Math.PI * 2) / totalSegments;
  return -Math.PI / 2 + index * segmentAngle + segmentAngle / 2;
}

export function getRotationForResult({ resultIndex, totalSegments, fullTurns = 6 }) {
  const centerAngle = getSegmentCenterAngle(resultIndex, totalSegments);
  return Math.PI * 2 * fullTurns - Math.PI / 2 - centerAngle;
}
