const IST_OFFSET = '+05:30';

/** Event start as Asia/Kolkata. Null when the date or start time is missing. */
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

/** Hourly job: an event is due when it starts 20–28 hours from now. */
export function isInReminderWindow(start: Date, now: Date): boolean {
  const hoursUntil = (start.getTime() - now.getTime()) / 3_600_000;
  return hoursUntil >= 20 && hoursUntil <= 28;
}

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
