/**
 * Quantas mensagens chegaram depois da última vista.
 * Usa o id (crescente), e não o tamanho da lista: com o chat cheio (200 mensagens) o tamanho
 * não muda quando chega uma nova, e a tela deixava de rolar e de contar "novas".
 */
export function countNewSince(messages: { id: number }[], lastSeenId: number): number {
  let n = 0;
  for (const m of messages) if (m.id > lastSeenId) n++;
  return n;
}

export const lastIdOf = (messages: { id: number }[]): number => (messages.length ? messages[messages.length - 1].id : 0);
