import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Formulaires qui renvoyaient ce que la personne n'avait pas demandé, lus dans
 * la source (pas de harnais de rendu dans le dépôt).
 */
const read = (path: string) => readFileSync(join(import.meta.dir, '..', path), 'utf8');
/** Corps d'une fonction de premier niveau du composant. */
const body = (source: string, name: string) => {
  const from = source.slice(source.indexOf(`function ${name}(`));
  return from.slice(0, from.indexOf('\n  }\n'));
};

describe('envois de formulaires', () => {
  test('Actualités : vider le résumé ou l\'image les efface vraiment', () => {
    // `undefined` disparaît du JSON : l'API garde alors l'ancienne valeur.
    expect(body(read('pages/News.svelte'), 'handleSave')).not.toMatch(/(?:summary|imageUrl): \w+ \|\| undefined/);
  });

  test('Actualités et Planifications : un second clic ne crée pas de doublon', () => {
    expect(read('pages/News.svelte')).toMatch(/onclick=\{handleSave\}\s*disabled=\{actionState\.state\.loading\}/);
    expect(read('pages/Schedules.svelte')).toMatch(/onClick=\{handleSaveSchedule\}[^\n]*disabled=\{createAction\.state\.loading\}/);
  });

  test('Question du jour : la date n\'est renvoyée que si elle a été changée', () => {
    // Une page ouverte depuis hier renverrait une date passée : question republiée sur-le-champ.
    expect(body(read('pages/DailyQuestions.svelte'), 'submitSeries')).toContain('openedNextRunAt');
  });

  test('Planifications : chaque fenêtre s\'ouvre sans le message de la précédente', () => {
    const source = read('pages/Schedules.svelte');
    for (const name of ['openCreateModal', 'openEditModal']) expect(body(source, name)).toContain('createAction.clearFeedback()');
    expect(body(source, 'openDeleteModal')).toContain('deleteAction.clearFeedback()');
  });

  test('Saisons : un rafraîchissement raté garde l\'affichage', () => {
    expect(body(read('pages/Seasons.svelte'), 'load')).toContain('if (!quiet) data = null;');
  });

  test('Listes : après un échec, la même modification peut repartir', () => {
    // Vidé dans le `catch`, `lastSent` ferait repartir en boucle un texte refusé.
    const source = read('pages/DoingLists.svelte');
    expect(source).toMatch(/if \(payload === lastSent\) return;(?:\s*\/\/[^\n]*)*\s*lastSent = '';\s*if \(payload === '\{\}'\) return;/);
    const save = body(source, 'saveChanges');
    expect(save.slice(save.indexOf('catch'))).not.toContain("lastSent = ''");
  });
});
