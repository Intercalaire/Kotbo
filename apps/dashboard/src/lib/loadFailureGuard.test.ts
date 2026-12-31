import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Chargement raté : la page le dit, au lieu de montrer un état d'usine.
 *
 *  G1 - une page de réglages qui garde son formulaire par défaut quand la
 *       lecture échoue renvoie ces valeurs au premier enregistrement : tout ce
 *       que le serveur avait réglé est effacé sans un mot.
 *  G2 - une liste laissée vide affirme qu'il n'y a rien à traiter.
 *       QUAND ILS TOMBENT : remplacer le contenu par `<LoadError onRetry={...}>`
 *       tant que la donnée n'a pas été lue une première fois.
 */
const read = (path: string) => readFileSync(join(import.meta.dir, '..', path), 'utf8');

/** Page, puis la condition qui tient le formulaire à l'écart. */
const SETTINGS: Array<[string, string]> = [
  ['pages/AutoMod.svelte', '{:else if !configLoaded}'],
  ['pages/FunSettings.svelte', '{:else if !configLoaded}'],
  ['pages/Announcement.svelte', '{:else if !configLoaded}'],
  ['pages/Announcement.svelte', '{:else if !threadLoaded}'],
  ['pages/Leveling.svelte', '{:else if !levelingLoaded}'],
  ['pages/Drops.svelte', '{:else if !dropsLoaded}'],
];

const LISTS = [
  'pages/BanAppeals.svelte',
  'pages/SocialNetworks.svelte',
  'pages/Backups.svelte',
  'pages/Schedules.svelte',
  'pages/DailyQuestions.svelte',
  'pages/MessageSearch.svelte',
];

describe('chargement raté', () => {
  test.each(SETTINGS)('G1 - %s ne montre pas son formulaire (%s)', (path, condition) => {
    const source = read(path);
    const at = source.indexOf(condition);
    expect(at).toBeGreaterThan(-1);
    expect(source.slice(at, at + 160)).toContain('<LoadError');
    // Affiché avant même la première lecture, l'écran d'erreur clignoterait.
    expect(source).toMatch(/let (loading|threadLoading) = \$state\(true\)/);
  });

  test.each(LISTS)('G2 - %s ne se dit pas vide', (path) => {
    expect(read(path)).toContain('<LoadError');
  });
});
