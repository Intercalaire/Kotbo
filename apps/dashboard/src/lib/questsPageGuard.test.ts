import { describe, test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Garde-fous de la page Quests.svelte, lus dans la source (pas de harnais de
 * rendu dans le depot, meme motif que `dropsPageGuard.test.ts`).
 *
 *  G1 - la galerie de modeles et le formulaire s'ouvrent en haut de la page,
 *       au-dessus des statistiques. Le bouton "Partir d'un modele" de l'etat
 *       vide est en bas : sans defilement, le clic semble ne rien faire.
 *       QUAND IL TOMBE : poser `use:revealOnMount` sur les deux panneaux.
 *
 *  G2 - l'etat vide reste affiche sous la galerie ouverte : un second clic sur
 *       son bouton ne change rien a l'ecran.
 *       QUAND IL TOMBE : masquer l'etat vide tant qu'un panneau est ouvert.
 *
 *  G3 - supprimer une quete efface la progression de tous les membres : un clic
 *       a cote suffisait.
 *       QUAND IL TOMBE : passer par `confirmDialog.danger` avant la suppression.
 *
 *  G4 - Tailwind ne voit que des noms de classes entiers : `text-{couleur}` ne
 *       genere rien et les modeles perdaient leur couleur.
 *       QUAND IL TOMBE : ecrire la classe en entier dans la table des couleurs.
 */
const source = readFileSync(join(import.meta.dir, '../pages/Quests.svelte'), 'utf8');

describe('page Quests', () => {
  test('G1 - la galerie et le formulaire sont ramenes dans la vue a l\'ouverture', () => {
    expect(source).toMatch(/\{#if showTemplates\}\s*<div use:revealOnMount/);
    expect(source).toMatch(/\{#if showForm\}\s*<div use:revealOnMount/);
  });

  test('G2 - l\'etat vide est masque tant qu\'un panneau est ouvert', () => {
    expect(source).toMatch(/\{#if !showTemplates && !showForm\}\s*<EmptyState icon="compass"/);
  });

  test('G3 - supprimer une quete demande confirmation', () => {
    const body = source.slice(source.indexOf('async function handleDelete('));
    expect(body.slice(0, body.indexOf('\n  }\n'))).toContain('confirmDialog.danger(');
  });

  test('G4 - aucune classe de couleur composee a la volee', () => {
    expect(source).not.toMatch(/(?:text|border|border-l|bg)-\{/);
  });

  test('G5 - une heure effacee n\'est pas minuit', () => {
    // Un champ numerique vide vaut null, pas une chaine vide.
    expect(source).not.toContain("form.hourFrom !== '' &&");
  });
});
