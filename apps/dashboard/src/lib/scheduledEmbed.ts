/**
 * Champ de l'embed que l'API jetterait sans rien dire (`sanitizeScheduledEmbed`).
 *
 * Mieux vaut le refuser à la saisie : le message partait sinon sans son image ou
 * sa couleur, des jours après l'enregistrement.
 */
export function scheduledEmbedProblem({ color, imageUrl }: { color: string; imageUrl: string }): 'image' | 'color' | null {
  if (imageUrl.trim() && !/^https:\/\//.test(imageUrl.trim())) return 'image';
  if (color.trim() && !/^#[0-9a-f]{6}$/i.test(color.trim())) return 'color';
  return null;
}
