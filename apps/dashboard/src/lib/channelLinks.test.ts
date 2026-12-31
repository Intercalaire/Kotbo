import { describe, expect, test } from 'bun:test';
import { withFreshMembers } from './channelLinks';

const group = (over: object = {}) => ({
  id: 'g', name: 'Pont', enabled: true, relayText: true, members: ['a'], remoteGuildCount: 1, stats: null, ...over,
});

describe('fenêtre d\'un pont ouverte pendant un rechargement', () => {
  test('le nom et les cases non enregistrés restent', () => {
    const draft = group({ name: 'Nouveau nom', relayText: false });
    expect(withFreshMembers(draft, group({ members: ['a', 'b'] }))).toMatchObject({ name: 'Nouveau nom', relayText: false });
  });

  test('les salons, compteurs et l\'état viennent du serveur', () => {
    const fresh = group({ members: ['a', 'b'], remoteGuildCount: 2, enabled: false });
    expect(withFreshMembers(group(), fresh)).toMatchObject({ members: ['a', 'b'], remoteGuildCount: 2, enabled: false });
  });
});
