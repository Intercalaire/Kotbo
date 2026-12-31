import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Écritures dont personne ne lit la réponse.
 *
 * `dashboardMutation` ne lève jamais : un refus affiche son message et rend
 * `false`. Un simple `await deleteX(id)` continue donc comme si tout allait
 * bien : la ligne disparaît de l'écran et la page annonce « supprimé » à côté
 * du message d'erreur.
 *
 * QUAND IL TOMBE : lire le booléen (`if (!(await deleteX(id))) return;`). Le
 * message d'erreur est déjà affiché, il n'y en a pas d'autre à ajouter.
 */
const SRC = join(import.meta.dir, '..');
const SKIPPED = /^(paraglide|demo|generated)$/;

/** Appels où l'échec n'a pas de suite à l'écran, avec la raison. */
const ALLOWED = new Set([
  // Nettoyage : le lien est retiré du dossier, que le fichier ait pu être effacé ou non.
  'lib/components/sanctions/EvidenceInputList.svelte:deleteEvidenceFile',
  // Rien ne suit l'envoi : la fonction annonce elle-même la réussite et l'échec.
  'lib/components/transcripts/TranscriptShareDialog.svelte:postTranscriptToChannel',
]);

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return SKIPPED.test(entry.name) ? [] : sources(path);
    return /\.(ts|svelte)$/.test(entry.name) && !/\.test\./.test(entry.name) ? [path] : [];
  });
}

const files = sources(SRC).map((path) => ({ path: relative(SRC, path), source: readFileSync(path, 'utf8') }));

/** Fonctions de `lib/api` qui rendent telle quelle la réponse de `dashboardMutation`. */
export function booleanMutations(source: string): string[] {
  const declared = [...source.matchAll(/export (?:async )?function (\w+)[\s\S]*?\n\}/g)]
    .filter(([body]) => /return (?:await )?dashboardMutation\(/.test(body) && !body.includes('dashboardRequest'));
  const arrows = [...source.matchAll(/export const (\w+) = [^\n]*=>\s*dashboardMutation\(/g)];
  return [...declared, ...arrows].map(([, name]) => name!);
}

/** Appels posés en instruction : ni affectés, ni testés, ni rendus. */
export function ignoredCalls(source: string, names: Set<string>): string[] {
  const lines = source.split('\n');
  return lines.flatMap((line, index) => {
    const call = line.match(/(?:^\s*(?:else |try \{ ?)?|[;{)] ?)await (\w+)\(/);
    if (!call || !names.has(call[1]!)) return [];
    const before = lines.slice(0, index).findLast((entry) => entry.trim())?.trim() ?? '';
    const continues = /^\s*await/.test(line) && /(?:[(=?:&|!,]|return)$/.test(before);
    return continues ? [] : [call[1]!];
  });
}

const mutations = new Set(files.filter(({ path }) => path.startsWith('lib/api/')).flatMap(({ source }) => booleanMutations(source)));

describe('écritures sans lecture de la réponse', () => {
  test('la règle reconnaît un appel ignoré, pas un appel lu', () => {
    const names = new Set(['save']);
    expect(ignoredCalls('    await save(id);', names)).toEqual(['save']);
    expect(ignoredCalls('    try { await save(id); } catch {}', names)).toEqual(['save']);
    expect(ignoredCalls('    if (!(await save(id))) return;', names)).toEqual([]);
    expect(ignoredCalls('    const ok = await save(id);', names)).toEqual([]);
    expect(ignoredCalls('    if (\n      await save(id)\n    ) {', names)).toEqual([]);
  });

  test('les fonctions d\'écriture sont bien repérées', () => {
    expect(mutations.size).toBeGreaterThan(100);
    expect(mutations.has('deleteSchedule')).toBe(true);
  });

  test('aucune page ne continue comme si l\'écriture avait abouti', () => {
    const ignored = files
      .filter(({ path }) => !path.startsWith('lib/api/'))
      .flatMap(({ path, source }) => ignoredCalls(source, mutations).map((name) => `${path}:${name}`))
      .filter((entry) => !ALLOWED.has(entry));
    expect(ignored).toEqual([]);
  });
});
