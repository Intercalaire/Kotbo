import { describe, expect, test } from 'bun:test';
import { forgiving } from './backend';

describe('forgiving', () => {
  test('une page qui lit plus loin que le repli obtient du vide, pas une erreur', () => {
    const res = forgiving({});
    expect(res.config.exemptRoleIds.length).toBe(0);
    expect(res.moderation.fleet.blocks > 0).toBe(false);
    expect([...res.pending]).toEqual([]);
    expect(res.webhooks.map((w: unknown) => w)).toEqual([]);
    expect(`${res.name}`).toBe('');
  });

  test('les valeurs réellement présentes passent telles quelles', () => {
    const res = forgiving({ items: [{ id: 'a' }], count: 3, label: 'x' });
    expect(res.items[0].id).toBe('a');
    expect(res.count).toBe(3);
    expect(res.label).toBe('x');
    expect(JSON.parse(JSON.stringify(res))).toEqual({ items: [{ id: 'a' }], count: 3, label: 'x' });
  });

  test('n’a pas l’air d’une promesse', async () => {
    expect(await Promise.resolve(forgiving({ ok: true }))).toMatchObject({ ok: true });
  });
});

describe('forgiving, vide traité comme une chaîne', () => {
  test('startsWith et trim sur une propriété absente ne plantent pas', () => {
    const res = forgiving({});
    expect(res.url.startsWith('http')).toBe(false);
    expect(res.name.trim()).toBe('');
  });
});

describe('forgiving, lu à travers un $state', () => {
  // Svelte demande `clé in valeur` avant de lire : sans réponse, la page recevait `undefined`.
  test('une propriété absente est annoncée comme présente et modifiable', () => {
    const res = forgiving({});
    expect('latestByStaff' in res).toBe(true);
    expect(Object.getOwnPropertyDescriptor(res, 'latestByStaff')).toMatchObject({ writable: true, configurable: true });
    expect('exemptRoleIds' in res.config).toBe(true);
  });

  test('ni promesse, ni erreur, ni élément de liste inventés', () => {
    const res = forgiving({});
    expect('then' in res).toBe(false);
    expect('error' in res).toBe(false);
    expect(res.error).toBeUndefined();
    expect('0' in res.items).toBe(false);
    expect(Object.keys(res)).toEqual([]);
  });
});
