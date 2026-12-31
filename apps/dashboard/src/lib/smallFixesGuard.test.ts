import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Petites erreurs d'affichage relevées sur le dashboard, lues dans la source
 * (pas de harnais de rendu dans le dépôt).
 */
const read = (path: string) => readFileSync(join(import.meta.dir, '..', path), 'utf8');

describe('détails des pages', () => {
  test.each(['pages/AutoMod.svelte', 'pages/security/AntiRaid.svelte'])('%s : chaque interrupteur a un nom', (path) => {
    // Sans `ariaLabel`, un lecteur d'écran annonce dix-sept fois « Bouton de basculement ».
    const unnamed = [...read(path).matchAll(/<ToggleSwitch\b[\s\S]*?\/>/g)].map(([tag]) => tag).filter((tag) => !/ariaLabel/.test(tag));
    expect(unnamed).toEqual([]);
  });

  test('AntiRaid : la file d\'attente montre des pseudos, pas des identifiants', () => {
    const source = read('pages/security/AntiRaid.svelte');
    expect(source).toContain('<MemberName userId={report.reporterId}');
    expect(source).toContain('<MemberName userId={report.targetId}');
  });

  test('Évaluations : le staff est nommé, pas numéroté', () => {
    const source = read('pages/Evaluations.svelte');
    expect(source).not.toContain('>{ev.staffUserId}<');
    expect(source.match(/<MemberName userId=\{ev\.staffUserId\}/g)).toHaveLength(2);
  });

  test('Actualités : le filtre propose aussi les catégories tapées à la main', () => {
    expect(read('pages/News.svelte')).toMatch(/filterCategories = \$derived\(\[\.\.\.new Set\(\[\.\.\.categories, \.\.\.articles\./);
  });

  test('Pseudos : annuler une suppression rend le mot tel qu\'il était', () => {
    expect(read('pages/NicknameModeration.svelte')).toContain('toggleBannedWord(res.id, false)');
  });

  test('Campagnes : le retour en brouillon n\'est proposé que si rien n\'est parti', () => {
    expect(read('pages/Campaigns.svelte')).toMatch(/campaign\.status === 'CANCELLED' && stepsSent\(campaign\) === 0/);
  });

  test.each(['pages/Campaigns.svelte', 'pages/ServerFileFilters.svelte'])('%s ne se charge qu\'une fois', (path) => {
    expect(read(path)).not.toContain('onMount(load)');
  });

  test('Embeds : enregistrer un modèle de trop le dit, sans effacer le plus ancien', () => {
    expect(read('pages/EmbedBuilder.svelte')).not.toMatch(/\[entry, \.\.\.savedTemplates\]\.slice/);
  });

  test('Webhooks : seule la dernière demande écrit la liste des envois', () => {
    expect(read('pages/OutgoingWebhooks.svelte')).toContain('request !== deliveriesRequest');
  });

  test('App : changer de page quitte l\'écran d\'erreur', () => {
    const source = read('App.svelte');
    expect(source).toMatch(/<svelte:boundary\s+onerror=/);
    expect(source).toContain('resetCrashedPage?.()');
  });
});
