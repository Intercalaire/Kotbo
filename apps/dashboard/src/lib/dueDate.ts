/**
 * Vrai une fois le jour de l'échéance terminé, heure locale.
 *
 * Une échéance n'a pas d'heure : elle est enregistrée à midi pour garder la même
 * date partout. Comparée telle quelle, la carte passait en retard le jour même.
 */
export function isPastDueDay(dueDate: string, now: Date = new Date()): boolean {
  return new Date(dueDate).setHours(23, 59, 59, 999) < now.getTime();
}
