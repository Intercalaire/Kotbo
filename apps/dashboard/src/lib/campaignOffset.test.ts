import { describe, expect, test } from 'bun:test';
import { offsetParts } from './campaignOffset';

describe('décalage d\'une étape de campagne', () => {
  test('une durée ronde tient en une unité', () => {
    expect(offsetParts(2880)).toEqual({ days: 2, hours: 0, minutes: 0 });
    expect(offsetParts(60)).toEqual({ days: 0, hours: 1, minutes: 0 });
  });

  test('rien n\'est arrondi : 36 h ne se lit pas « 2 j »', () => {
    expect(offsetParts(36 * 60)).toEqual({ days: 1, hours: 12, minutes: 0 });
    expect(offsetParts(90)).toEqual({ days: 0, hours: 1, minutes: 30 });
  });

  test('le sens est porté ailleurs, la durée est la même avant et après', () => {
    expect(offsetParts(-90)).toEqual(offsetParts(90));
  });
});
