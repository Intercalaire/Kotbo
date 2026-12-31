/** Ce que le serveur seul décide dans un pont de salons, le reste est un brouillon. */
type ServerSide = { members: unknown; stats: unknown; remoteGuildCount: number; enabled: boolean };

/**
 * Remet à jour la fenêtre d'un pont ouvert sans toucher au brouillon.
 *
 * Changer un salon s'enregistre aussitôt et recharge la liste : remplacer tout
 * le pont effaçait le nom et les cases que la personne n'avait pas enregistrés.
 */
export function withFreshMembers<T extends ServerSide>(draft: T, fresh: T): T {
  const { members, stats, remoteGuildCount, enabled } = fresh;
  return { ...draft, members, stats, remoteGuildCount, enabled };
}
