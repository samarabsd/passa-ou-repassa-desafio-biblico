export const specialHouseDetails = {
  'Desafio Bíblico': {
    id: 'bible-challenge',
    tone: 'challenge',
    title: 'Desafio Bíblico',
    shortLabel: 'Desafio rápido',
    description: 'A equipe cumpre um desafio bíblico rápido para continuar pontuando.',
    instruction: 'Pode ser uma encenação curta, associação de personagens, ordem de livros ou explicação relâmpago.',
    isFestive: true
  },
  'Pergunta Extra': {
    id: 'extra-question',
    tone: 'extra-question',
    title: 'Pergunta Extra',
    shortLabel: 'Vale 20 pontos',
    description: 'Esta pergunta vale 20 pontos!',
    instruction: 'Uma pergunta de qualquer tema será sorteada automaticamente.',
    isFestive: true
  }
};

export function getSpecialHouseDetail(label) {
  return specialHouseDetails[label] ?? {
    id: 'special',
    tone: 'default',
    title: label,
    shortLabel: 'Casa especial',
    description: 'Siga a orientação do apresentador para esta rodada especial.',
    instruction: 'Depois de concluir, continue para a próxima rodada.',
    isFestive: false
  };
}
