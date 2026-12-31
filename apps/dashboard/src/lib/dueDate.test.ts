import { describe, expect, test } from 'bun:test';
import { isPastDueDay } from './dueDate';

/** L'échéance est enregistrée à midi, heure locale. */
const due = new Date(2026, 11, 31, 12).toISOString();

describe('carte en retard', () => {
  test('le jour même, elle n\'est pas en retard, même le soir', () => {
    expect(isPastDueDay(due, new Date(2026, 11, 31, 9))).toBe(false);
    expect(isPastDueDay(due, new Date(2026, 11, 31, 18))).toBe(false);
  });

  test('elle l\'est dès le lendemain', () => {
    expect(isPastDueDay(due, new Date(2027, 0, 1, 0, 1))).toBe(true);
  });
});
