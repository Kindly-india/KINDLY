import { describe, expect, it } from '@jest/globals';
import {
  eventStartInstant,
  isInReminderWindow,
  isMissingReminderColumn,
} from './event-reminder.util';

describe('event reminder window', () => {
  const now = new Date('2026-06-15T04:00:00.000Z');

  it('reads the event start as India time', () => {
    const start = eventStartInstant('2026-06-16', '09:30:00');
    expect(start?.toISOString()).toBe('2026-06-16T04:00:00.000Z');
  });

  it('ignores a missing start time', () => {
    expect(eventStartInstant('2026-06-16', null)).toBeNull();
  });

  it('matches about 24 hours and rejects the edges', () => {
    const start = eventStartInstant('2026-06-16', '09:30')!;
    expect(isInReminderWindow(start, now)).toBe(true);
    expect(
      isInReminderWindow(start, new Date(start.getTime() - 19 * 3_600_000)),
    ).toBe(false);
    expect(
      isInReminderWindow(start, new Date(start.getTime() - 29 * 3_600_000)),
    ).toBe(false);
  });

  it('recognises a missing reminder column', () => {
    expect(
      isMissingReminderColumn({
        code: '42703',
        message: 'column reminder_sent_at does not exist',
      }),
    ).toBe(true);
    expect(isMissingReminderColumn({ message: 'connection refused' })).toBe(
      false,
    );
  });
});
