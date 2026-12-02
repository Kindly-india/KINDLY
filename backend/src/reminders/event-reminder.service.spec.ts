import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';

jest.mock('@nestjs/schedule', () => ({
  Cron: () => () => undefined,
  CronExpression: { EVERY_HOUR: '0 * * * *' },
}));

import { EventReminderService } from './event-reminder.service';

function query(result: unknown) {
  const terminal = () => Promise.resolve(result);
  const api: Record<string, unknown> = {};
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

describe('EventReminderService without the migration', () => {
  const originalEnv = process.env.NODE_ENV;

  beforeEach(() => {
    process.env.NODE_ENV = 'production';
    delete process.env.EVENT_REMINDERS_DISABLED;
    delete process.env.EVENT_REMINDERS_ENABLED;
  });

  afterAll(() => {
    process.env.NODE_ENV = originalEnv;
  });

  it('does not send and does not throw when reminder_sent_at is missing', async () => {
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
                    status: 'published',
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

  it('stays off when Resend is not configured', () => {
    const service = new EventReminderService(
      {} as never,
      {
        isConfigured: () => false,
      } as never,
    );
    expect(service.shouldRun()).toBe(false);
    expect(service.shouldRun()).toBe(false);
  });
});
