/** Event datetimes are stored as a date plus a clock time in India, with no offset. */
const IST_OFFSET = '+05:30';

/**
 * Combine `event_date` (YYYY-MM-DD) and `start_time` (HH:MM[:SS]) as Asia/Kolkata.
 * Returns null when either piece is missing — guessing midnight would email the wrong day.
 */
export function eventStartInstant(
  eventDate: string | null | undefined,
  startTime: string | null | undefined,
): Date | null {
  if (!eventDate || !startTime) return null;
  const date = String(eventDate).slice(0, 10);
  const time = String(startTime).slice(0, 8);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^\d{2}:\d{2}(:\d{2})?$/.test(time)
  ) {
    return null;
  }
  const padded = time.length === 5 ? `${time}:00` : time;
  const instant = new Date(`${date}T${padded}${IST_OFFSET}`);
  return Number.isNaN(instant.getTime()) ? null : instant;
}

/**
 * Hourly job, so the window is wider than one hour: an event is "tomorrow"
 * when it starts 20–28 hours from now. Idempotency (reminder_sent_at) keeps
 * a registration inside that window from being emailed twice.
 */
export function isInReminderWindow(start: Date, now: Date): boolean {
  const hoursUntil = (start.getTime() - now.getTime()) / 3_600_000;
  return hoursUntil >= 20 && hoursUntil <= 28;
}

/** PostgREST / Postgres signals that reminder_sent_at has not been migrated yet. */
export function isMissingReminderColumn(
  error: { message?: string; code?: string } | null | undefined,
): boolean {
  if (!error) return false;
  const blob = `${error.code ?? ''} ${error.message ?? ''}`.toLowerCase();
  return (
    blob.includes('reminder_sent_at') ||
    blob.includes('42703') ||
    blob.includes('pgrst204')
  );
}
