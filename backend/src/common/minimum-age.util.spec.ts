import { describe, expect, it } from '@jest/globals';
import {
  ageInYears,
  lookupVolunteerAge,
  numericAge,
  registrationBlockedByMinimumAge,
} from './minimum-age.util';

describe('minimum age', () => {
  const now = new Date('2026-06-15T00:00:00.000Z');

  it('computes age from a date of birth', () => {
    expect(ageInYears('2000-06-15', now)).toBe(26);
    expect(ageInYears('2000-06-16', now)).toBe(25);
    expect(ageInYears(null)).toBeNull();
    expect(ageInYears('not-a-date')).toBeNull();
  });

  it('reads a numeric age and ignores junk', () => {
    expect(numericAge(18)).toBe(18);
    expect(numericAge('17')).toBe(17);
    expect(numericAge('')).toBeNull();
    expect(numericAge(undefined)).toBeNull();
  });

  it('blocks only a known age under the minimum', () => {
    expect(registrationBlockedByMinimumAge(18, 17)).toBe(true);
    expect(registrationBlockedByMinimumAge(18, 18)).toBe(false);
    expect(registrationBlockedByMinimumAge(18, null)).toBe(false);
    expect(registrationBlockedByMinimumAge(null, 10)).toBe(false);
    expect(registrationBlockedByMinimumAge(0, 10)).toBe(false);
  });

  it('treats a missing age column as unknown', async () => {
    const client = {
      from: () => ({
        select: (column: string) => ({
          eq: () => ({
            maybeSingle: () =>
              Promise.resolve({
                data: null,
                error:
                  column === 'date_of_birth'
                    ? { message: 'column date_of_birth does not exist' }
                    : { message: 'column age does not exist' },
              }),
          }),
        }),
      }),
    };
    expect(await lookupVolunteerAge(client, { userId: 'u1' })).toBeNull();
  });

  it('uses a stored age when date of birth is absent', async () => {
    const client = {
      from: () => ({
        select: (column: string) => ({
          eq: () => ({
            maybeSingle: () =>
              Promise.resolve(
                column === 'age'
                  ? { data: { age: 16 }, error: null }
                  : { data: null, error: { message: 'missing' } },
              ),
          }),
        }),
      }),
    };
    expect(await lookupVolunteerAge(client, { userId: 'u1' })).toBe(16);
  });
});
