import { beforeAll, describe, expect, test } from 'bun:test';
import { JSDOM } from 'jsdom';
import { installDemoBackend } from '../backend';
import { MEMBERS, PEOPLE } from '../fixtures';
import { DEMO_GUILD_ID } from '../mode';
import { registerDemoRoutes } from './index';

/** Pages de la démo qui recevaient le repli vide, et plantaient ou affichaient n'importe quoi. */
const G = `https://kotbo.fr/api/dashboard/guilds/${DEMO_GUILD_ID}`;

async function get<T>(url: string): Promise<T> {
  const res = await window.fetch(url);
  expect(res.status).toBe(200);
  return res.json() as Promise<T>;
}

beforeAll(() => {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://kotbo.fr/demo/' });
  const g = globalThis as Record<string, unknown>;
  for (const key of ['window', 'document', 'localStorage']) g[key] ??= (dom.window as unknown as Record<string, unknown>)[key];
  (window as unknown as { fetch: typeof fetch }).fetch ??= globalThis.fetch;
  registerDemoRoutes();
  installDemoBackend();
});

describe('démo', () => {
  test('évaluations : une ligne par membre du staff, dans la forme du bot', async () => {
    type Row = { id: string; staffUserId: string; overallScore: number };
    const data = await get<{ averageScore: number; latestByStaff: Row[]; evaluations: Row[] }>(`${G}/evaluations`);
    expect(data.averageScore).toBeGreaterThan(0);
    expect(new Set(data.latestByStaff.map((e) => e.staffUserId)).size).toBe(data.latestByStaff.length);
    expect(data.evaluations.length).toBeGreaterThan(data.latestByStaff.length);
  });

  test('profil d\'un membre du staff : pas de restriction inventée', async () => {
    const data = await get<{ staffMember: { userId: string }; isBlacklisted: boolean; blacklistEndDate: string | null; stats: { totalMessages: number } }>(
      `https://kotbo.fr/api/dashboard/users/${PEOPLE[1].id}/profile?guildId=${DEMO_GUILD_ID}`,
    );
    expect(data.staffMember.userId).toBe(PEOPLE[1].id);
    expect(data.isBlacklisted).toBe(false);
    expect(data.blacklistEndDate).toBeNull();
    expect(typeof data.stats.totalMessages).toBe('number');
  });

  test('profil d\'un simple membre : 404, la page se rabat sur le profil public', async () => {
    const { staffMembers } = await import('./home');
    const staffIds = new Set(staffMembers().map((s) => s.userId));
    const member = MEMBERS.find((p) => !p.bot && !staffIds.has(p.id))!;
    expect((await window.fetch(`https://kotbo.fr/api/dashboard/users/${member.id}/profile?guildId=${DEMO_GUILD_ID}`)).status).toBe(404);
  });

  test('stickers : le nombre d\'emplacements est un nombre', async () => {
    expect(await get<object>(`${G}/stickers`)).toEqual({ used: expect.any(Number), total: expect.any(Number), canUpload: expect.any(Boolean) });
  });

  test('IA : chaque module a sa limite et son choix', async () => {
    const data = await get<{ kotboHourlyLimits: Record<string, number>; modules: Record<string, string> }>(`${G}/ai`);
    const modules = ['analytics', 'level_import', 'management', 'moderation', 'tickets', 'writing'];
    expect(Object.keys(data.kotboHourlyLimits).sort()).toEqual(modules);
    expect(Object.keys(data.modules).sort()).toEqual(modules);
  });

  test('les salons réglés dans les jeux et les confessions existent', async () => {
    const { textChannels } = await get<{ textChannels: Array<{ id: string }> }>(`${G}/channels`);
    const known = new Set(textChannels.map((c) => c.id));
    const { config } = await get<{ config: Record<string, unknown> }>(`${G}/fun`);
    const used = Object.entries(config).filter(([key]) => key.endsWith('ChannelId')).map(([, id]) => id as string);
    expect(used.length).toBeGreaterThan(5);
    expect(used.filter((id) => !known.has(id))).toEqual([]);
  });
});
