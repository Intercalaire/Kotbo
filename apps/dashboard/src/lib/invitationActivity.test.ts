import { describe, expect, test } from 'bun:test';
import { isDormantInvite } from './invitationActivity';

const now = new Date('2026-12-31T12:00:00Z');
const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

describe('invitation endormie', () => {
  test('une invitation neuve ne l\'est pas, même sans arrivée', () => {
    expect(isDormantInvite({ createdAt: daysAgo(2), lastJoinedAt: null }, now)).toBe(false);
  });

  test('sans arrivée depuis plus de trente jours, elle l\'est', () => {
    expect(isDormantInvite({ createdAt: daysAgo(40), lastJoinedAt: null }, now)).toBe(true);
    expect(isDormantInvite({ createdAt: daysAgo(90), lastJoinedAt: daysAgo(31) }, now)).toBe(true);
  });

  test('une arrivée récente la réveille', () => {
    expect(isDormantInvite({ createdAt: daysAgo(90), lastJoinedAt: daysAgo(3) }, now)).toBe(false);
  });
});
