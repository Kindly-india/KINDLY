import { describe, expect, it, jest } from '@jest/globals';
import { EventReminderService } from './event-reminder.service';

function query(result: unknown) {
  const terminal = () => Promise.resolve(result);
  const api: Record<string, () => unknown> = {};
  const next = () => api;
  api.select = next;
  api.eq = next;
  api.gte = next;
  api.lte = terminal;
  api.in = next;
  api.is = terminal;
  api.update = next;
  return api;
}

describe('EventReminderService', () => {
  it('is off unless EVENT_REMINDERS_ENABLED is exactly true', () => {
    const previous = process.env.EVENT_REMINDERS_ENABLED;
    delete process.env.EVENT_REMINDERS_ENABLED;
    const service = new EventReminderService(
      {} as never,
      {
        isConfigured: () => false,
      } as never,
    );
    expect(service.isEnabled()).toBe(false);
    process.env.EVENT_REMINDERS_ENABLED = 'false';
    expect(service.isEnabled()).toBe(false);
    process.env.EVENT_REMINDERS_ENABLED = 'true';
    expect(service.isEnabled()).toBe(true);
    if (previous === undefined) delete process.env.EVENT_REMINDERS_ENABLED;
    else process.env.EVENT_REMINDERS_ENABLED = previous;
  });

  it('does not send when reminder_sent_at is missing', async () => {
    const sendEventReminder = jest.fn(() => Promise.resolve(true));
    const supabase = {
      getClient: () => ({
        from: (table: string) =>
          table === 'events'
            ? query({
                data: [
                  {
                    id: 'e1',
                    title: 'Beach cleanup',
                    event_date: '2026-06-16',
                    start_time: '09:30:00',
                    location: 'Nashik',
                  },
                ],
                error: null,
              })
            : query({
                data: null,
                error: {
                  code: '42703',
                  message: 'column reminder_sent_at does not exist',
                },
              }),
      }),
    };
    const service = new EventReminderService(
      supabase as never,
      {
        isConfigured: () => true,
        sendEventReminder,
      } as never,
    );
    const sent = await service.sendDueReminders(
      new Date('2026-06-15T04:00:00.000Z'),
    );
    expect(sent).toBe(0);
    expect(sendEventReminder).not.toHaveBeenCalled();
  });

  it('does not send when the flag is off', async () => {
    delete process.env.EVENT_REMINDERS_ENABLED;
    const sendEventReminder = jest.fn(() => Promise.resolve(true));
    const service = new EventReminderService(
      {} as never,
      {
        isConfigured: () => true,
        sendEventReminder,
      } as never,
    );
    await service.handleTick();
    expect(sendEventReminder).not.toHaveBeenCalled();
  });
});
