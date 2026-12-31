import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Listes paginées par décalage (`offset`).
 *
 * Une ligne arrivée en tête entre deux pages décale tout d'un cran : la page
 * suivante rend alors une ligne déjà affichée, et une clé en double dans un
 * `{#each}` fait planter toute la page, en production aussi.
 * QUAND IL TOMBE : ajouter la page avec `appendPage`.
 */
const OFFSET_LISTS = [
  'pages/MessageSearch.svelte',
  'pages/Tickets.svelte',
  'lib/components/tickets/TicketTranscripts.svelte',
  'lib/components/tickets/TicketSatisfactionTab.svelte',
];
const read = (path: string) => readFileSync(join(import.meta.dir, '..', path), 'utf8');

describe('listes paginées par décalage', () => {
  test.each(OFFSET_LISTS)('%s écarte les lignes déjà affichées', (path) => {
    expect(read(path)).toContain('appendPage(');
  });

  test('la recherche de messages fige sa borne haute et dit quand elle échoue', () => {
    const source = read('pages/MessageSearch.svelte');
    expect(source).toContain('to: anchor');
    expect(source).toContain('<LoadError');
    // Avancé avant la réponse, le décalage sautait une page à chaque échec.
    expect(source).not.toContain('offset += PAGE_SIZE');
  });
});
