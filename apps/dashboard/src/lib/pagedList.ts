/**
 * Ajoute une page à une liste déjà affichée, sans les lignes qu'elle contient.
 *
 * Avec une pagination par décalage, une ligne arrivée en tête entre deux pages
 * pousse la dernière ligne affichée dans la page suivante. Deux fois la même clé
 * dans un `{#each}` fait planter la page entière, en production aussi.
 */
export function appendPage<T extends { id: string }>(shown: T[], page: T[]): T[];
export function appendPage<T>(shown: T[], page: T[], keyOf: (entry: T) => string): T[];
export function appendPage<T>(
  shown: T[],
  page: T[],
  keyOf: (entry: T) => string = (entry) => (entry as { id: string }).id,
): T[] {
  const seen = new Set(shown.map(keyOf));
  const fresh = page.filter((entry) => {
    const key = keyOf(entry);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return [...shown, ...fresh];
}
