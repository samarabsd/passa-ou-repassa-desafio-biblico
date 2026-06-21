const SEGMENT_COLORS = [
  '#00D9FF',
  '#FF2BD6',
  '#FFE066',
  '#38FF9C',
  '#8F5CFF',
  '#FF3864'
];

export function createRouletteCanvas({ segments, drawnTopics, rotation = 0, activeSegmentId = null }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'roulette-canvas';
  canvas.width = 1100;
  canvas.height = 1100;
  drawRoulette(canvas, {
    segments,
    drawnTopics,
    rotation,
    activeSegmentId
  });
  return canvas;
}

export function drawRoulette(canvas, { segments, drawnTopics, rotation = 0, activeSegmentId = null }) {
  const context = canvas.getContext('2d');
  const size = canvas.width;
  const center = size / 2;
  const radius = size * 0.44;
  const segmentAngle = (Math.PI * 2) / segments.length;

  context.clearRect(0, 0, size, size);
  drawOuterGlow(context, center, radius);

  segments.forEach((segment, index) => {
    const isDrawn = segment.type === 'topic' && drawnTopics.includes(segment.label);
    const isActive = activeSegmentId === segment.id;
    const startAngle = rotation - Math.PI / 2 + index * segmentAngle;
    const endAngle = startAngle + segmentAngle;
    const color = getSegmentColor(segment, index, isDrawn);

    context.beginPath();
    context.moveTo(center, center);
    context.arc(center, center, radius, startAngle, endAngle);
    context.closePath();
    context.fillStyle = color;
    context.fill();
    context.lineWidth = isActive ? 9 : 5;
    context.strokeStyle = isActive ? '#FFFFFF' : 'rgba(255,255,255,0.5)';
    context.stroke();

    drawSegmentLabel(context, {
      center,
      radius,
      angle: startAngle + segmentAngle / 2,
      label: segment.label,
      isDrawn,
      isSpecial: segment.type === 'special'
    });
  });

  drawCenter(context, center, radius);
}

function drawOuterGlow(context, center, radius) {
  const gradient = context.createRadialGradient(center, center, radius * 0.2, center, center, radius * 1.18);
  gradient.addColorStop(0, 'rgba(255,255,255,0.12)');
  gradient.addColorStop(0.72, 'rgba(0,217,255,0.2)');
  gradient.addColorStop(1, 'rgba(255,43,214,0.02)');

  context.beginPath();
  context.arc(center, center, radius * 1.12, 0, Math.PI * 2);
  context.fillStyle = gradient;
  context.fill();
}

function drawSegmentLabel(context, { center, radius, angle, label, isDrawn, isSpecial }) {
  context.save();
  context.translate(center, center);
  context.rotate(angle);
  context.textAlign = 'right';
  context.textBaseline = 'middle';
  context.fillStyle = isDrawn ? 'rgba(255,255,255,0.42)' : '#FFFFFF';
  context.font = `${isSpecial ? 800 : 750} ${isSpecial ? 28 : 24}px system-ui, sans-serif`;
  context.shadowColor = isDrawn ? 'transparent' : 'rgba(0,0,0,0.72)';
  context.shadowBlur = 8;

  wrapCanvasText(context, label.toUpperCase(), radius * 0.88, 0, radius * 0.34, isSpecial ? 31 : 28);
  context.restore();
}

function wrapCanvasText(context, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let currentLine = '';

  words.forEach((word) => {
    const testLine = currentLine ? `${currentLine} ${word}` : word;

    if (context.measureText(testLine).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
      return;
    }

    currentLine = testLine;
  });

  lines.push(currentLine);

  const firstLineY = y - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, index) => {
    context.fillText(line, x, firstLineY + index * lineHeight);
  });
}

function drawCenter(context, center, radius) {
  context.beginPath();
  context.arc(center, center, radius * 0.18, 0, Math.PI * 2);
  context.fillStyle = '#FFF8E8';
  context.shadowColor = 'rgba(255,224,102,0.7)';
  context.shadowBlur = 26;
  context.fill();
  context.lineWidth = 8;
  context.strokeStyle = '#FFE066';
  context.stroke();
  context.shadowBlur = 0;

  context.fillStyle = '#11183C';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '900 34px system-ui, sans-serif';
  context.fillText('EBD', center, center - 8);
  context.font = '800 18px system-ui, sans-serif';
  context.fillText('REVISÃO', center, center + 26);
}

function getSegmentColor(segment, index, isDrawn) {
  if (isDrawn) {
    return '#30364f';
  }

  if (segment.type === 'special') {
    return ['#F5A623', '#00A7FF', '#8F5CFF', '#26D07C', '#FF3864'][index % 5];
  }

  return SEGMENT_COLORS[index % SEGMENT_COLORS.length];
}
