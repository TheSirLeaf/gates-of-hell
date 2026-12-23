import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { METALS, RARITIES, summarize, type ForgeConfig } from './logic';
import type { ForgeOutcome } from '../lib/types';

/**
 * As regras da forja existem em dois lugares: aqui (logic.ts) e no banco (005_security_integrity.sql).
 * Este teste falha se alguém mudar um lado e esquecer o outro.
 */
const sql = readFileSync(new URL('../../../supabase/migrations/005_security_integrity.sql', import.meta.url), 'utf-8');

describe('forja: logic.ts × SQL', () => {
  it('testes por raridade', () => {
    for (const r of RARITIES) expect(sql).toContain(`when '${r.name}' then ${r.tests}`);
  });

  it('dificuldade do metal', () => {
    for (const m of METALS) expect(sql).toMatch(new RegExp(`when '${m.name}' then ${m.difficulty}[ \\n]`));
  });

  it('durabilidade base do metal', () => {
    for (const m of METALS) expect(sql).toMatch(new RegExp(`when '${m.name}' then ${m.durability}[ \\n]`));
  });

  it('o resumo respeita as restrições do banco', () => {
    const cfg: ForgeConfig = { weapon: 'Espada', rarity: RARITIES[1], metal: METALS[2], components: 2, smithLevel: 3 };
    const n = RARITIES[1].tests + METALS[2].difficulty + 2;
    const timeline: ForgeOutcome[] = Array.from({ length: n }, (_, i) =>
      (['Perfeito', 'Melhor', 'Bom', 'Falha', 'Falha crítica'] as const)[i % 5],
    );
    const s = summarize(cfg, timeline);
    expect(s.tests).toBe(n);
    expect(s.perfects + s.betters + s.goods + s.misses + s.criticals).toBe(s.tests);
    expect(s.damageBonus).toBe(s.perfects);
    expect(s.durability).toBe(Math.max(0, METALS[2].durability + s.betters + s.perfects - s.criticals));
    expect(s.timeline).toHaveLength(s.tests);
    expect(s.divineOk).toBeNull();
  });
});
