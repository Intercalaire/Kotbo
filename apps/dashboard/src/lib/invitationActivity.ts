const DORMANT_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

/** Aucune arrivée depuis trente jours, comptés depuis sa création si elle n'a jamais servi. */
export function isDormantInvite(invite: { createdAt: string; lastJoinedAt: string | null }, now: Date = new Date()): boolean {
  return now.getTime() - new Date(invite.lastJoinedAt ?? invite.createdAt).getTime() > DORMANT_AFTER_MS;
}
