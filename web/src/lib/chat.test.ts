import { describe, expect, it } from 'vitest';
import { countNewSince, lastIdOf } from './chat';

const msgs = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => ({ id: from + i }));

describe('chat: mensagens novas', () => {
  it('conta as mensagens depois da última vista', () => {
    expect(countNewSince(msgs(1, 10), 7)).toBe(3);
    expect(countNewSince(msgs(1, 10), 10)).toBe(0);
    expect(countNewSince([], 0)).toBe(0);
  });

  it('continua detectando novas com o chat cheio (200 → janela deslizante)', () => {
    const full = msgs(1, 200);
    const afterOne = [...full, { id: 201 }].slice(-200); // mesmo tamanho (200), ids 2..201
    expect(afterOne).toHaveLength(full.length);
    expect(lastIdOf(afterOne)).not.toBe(lastIdOf(full));
    expect(countNewSince(afterOne, lastIdOf(full))).toBe(1);
  });

  it('apagar o histórico não conta como novas', () => {
    expect(countNewSince([], 200)).toBe(0);
  });
});
