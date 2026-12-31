/** Durée d'un décalage de campagne, sans arrondi : 36 h se lisait « 2 j ». */
export function offsetParts(minutes: number): { days: number; hours: number; minutes: number } {
  const total = Math.abs(minutes);
  return { days: Math.floor(total / 1440), hours: Math.floor((total % 1440) / 60), minutes: total % 60 };
}
