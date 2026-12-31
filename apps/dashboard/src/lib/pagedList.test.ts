import { describe, expect, test } from 'bun:test';
import { appendPage } from './pagedList';

const ids = (list: Array<{ id: string }>) => list.map((entry) => entry.id);
const entries = (...names: string[]) => names.map((id) => ({ id }));

describe('appendPage', () => {
  test('ajoute la page suivante à la suite', () => {
    expect(ids(appendPage(entries('a', 'b'), entries('c', 'd')))).toEqual(['a', 'b', 'c', 'd']);
  });

  test('écarte une ligne déjà affichée : une clé en double fait planter la page', () => {
    expect(ids(appendPage(entries('a', 'b'), entries('b', 'c')))).toEqual(['a', 'b', 'c']);
  });

  test('écarte aussi un doublon à l\'intérieur de la page reçue', () => {
    expect(ids(appendPage([], entries('a', 'a', 'b')))).toEqual(['a', 'b']);
  });

  test('accepte une autre clé que l\'identifiant', () => {
    const key = (entry: { ticket: string; user: string }) => entry.ticket + entry.user;
    const shown = [{ ticket: '1', user: 'x' }];
    expect(appendPage(shown, [{ ticket: '1', user: 'x' }, { ticket: '1', user: 'y' }], key)).toHaveLength(2);
  });

  test('ne modifie pas la liste reçue', () => {
    const shown = entries('a');
    appendPage(shown, entries('b'));
    expect(ids(shown)).toEqual(['a']);
  });
});
