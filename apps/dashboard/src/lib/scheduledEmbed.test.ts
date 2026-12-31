import { describe, expect, test } from 'bun:test';
import { scheduledEmbedProblem } from './scheduledEmbed';

describe('embed d\'un message programmé', () => {
  test('champs vides ou justes : rien à signaler', () => {
    expect(scheduledEmbedProblem({ color: '', imageUrl: '' })).toBeNull();
    expect(scheduledEmbedProblem({ color: '#5865F2', imageUrl: 'https://exemple.fr/a.png' })).toBeNull();
  });

  // Le serveur jette ces valeurs sans rien dire : l'image manquerait à l'heure dite.
  test('une image qui n\'est pas en HTTPS est refusée', () => {
    expect(scheduledEmbedProblem({ color: '', imageUrl: 'http://exemple.fr/a.png' })).toBe('image');
    expect(scheduledEmbedProblem({ color: '', imageUrl: 'exemple.fr/a.png' })).toBe('image');
  });

  test('une couleur mal écrite est refusée', () => {
    expect(scheduledEmbedProblem({ color: 'rouge', imageUrl: '' })).toBe('color');
    expect(scheduledEmbedProblem({ color: '#fff', imageUrl: '' })).toBe('color');
  });
});
