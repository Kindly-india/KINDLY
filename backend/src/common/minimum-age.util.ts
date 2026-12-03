/** Years since a date-of-birth. Null when the value is not a real date. */
export function ageInYears(value: unknown, now = new Date()): number | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  if (value === '') return null;
  const dob = new Date(String(value));
  if (Number.isNaN(dob.getTime())) return null;
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const month = now.getUTCMonth() - dob.getUTCMonth();
  if (month < 0 || (month === 0 && now.getUTCDate() < dob.getUTCDate())) {
    age -= 1;
  }
  if (!Number.isFinite(age) || age < 0 || age > 120) return null;
  return age;
}

/** A stored numeric age, or null when it is missing or nonsense. */
export function numericAge(value: unknown): number | null {
  if (value == null || value === '') return null;
  const age = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(age) || age < 0 || age > 120) return null;
  return Math.floor(age);
}

/**
 * True only when the event has a minimum age AND the volunteer's age is
 * known AND it is below that minimum. Unknown age does not block.
 */
export function registrationBlockedByMinimumAge(
  minimumAge: unknown,
  knownAge: number | null,
): boolean {
  const minimum =
    typeof minimumAge === 'number' ? minimumAge : Number(minimumAge);
  if (!Number.isFinite(minimum) || minimum <= 0) return false;
  if (knownAge == null) return false;
  return knownAge < minimum;
}

/**
 * Reads date_of_birth or age when that column exists. A missing column, a
 * failed read, or an empty value is "age unknown" and returns null so the
 * caller keeps today's registration behaviour.
 */
type AgeRow = { date_of_birth?: unknown; age?: unknown };
type AgeQuery = {
  from: (table: string) => {
    select: (column: string) => {
      eq: (
        column: string,
        value: string | undefined,
      ) => {
        maybeSingle: () => PromiseLike<{
          data: AgeRow | null;
          error: { message?: string } | null;
        }>;
      };
    };
  };
};

export async function lookupVolunteerAge(
  client: unknown,
  match: { userId?: string; profileId?: string },
): Promise<number | null> {
  const supabase = client as AgeQuery;
  for (const column of ['date_of_birth', 'age'] as const) {
    try {
      const query = supabase.from('volunteer_profiles').select(column);
      const filtered = match.userId
        ? query.eq('user_id', match.userId)
        : query.eq('id', match.profileId);
      const { data, error } = await filtered.maybeSingle();
      if (error || !data) continue;
      const raw = column === 'age' ? data.age : data.date_of_birth;
      const age = column === 'age' ? numericAge(raw) : ageInYears(raw);
      if (age != null) return age;
    } catch {
      continue;
    }
  }
  return null;
}
