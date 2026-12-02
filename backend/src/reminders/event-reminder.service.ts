import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EmailService } from '../email/email.service';
import { SupabaseService } from '../supabase/supabase.service';
import {
  eventStartInstant,
  isInReminderWindow,
  isMissingReminderColumn,
} from './event-reminder.util';

type DueEvent = {
  id: string;
  title: string | null;
  event_date: string | null;
  start_time: string | null;
  location: string | null;
  status: string | null;
};

type DueRegistration = {
  id: string;
  event_id: string;
  volunteer_profiles: {
    user_id: string | null;
    full_name: string | null;
  } | null;
};

/**
 * Sends the already-written 24-hour reminder. Runs inside the Nest process
 * (Render), once an hour. Safe to run twice: a registration is claimed with
 * reminder_sent_at before the email goes out. If Resend isn't configured,
 * the job returns without claiming any rows, so a later deploy can still send.
 */
@Injectable()
export class EventReminderService {
  private readonly logger = new Logger(EventReminderService.name);
  private warnedResend = false;
  private warnedSchema = false;

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly emailService: EmailService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async handleCron(): Promise<void> {
    if (!this.shouldRun()) return;
    try {
      const sent = await this.sendDueReminders(new Date());
      if (sent > 0) this.logger.log(`Sent ${sent} event reminder(s)`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      const stack = err instanceof Error ? err.stack : undefined;
      this.logger.error(`Event reminder job failed: ${message}`, stack);
    }
  }

  /** Production runs it. Elsewhere it stays off unless explicitly enabled. */
  shouldRun(): boolean {
    if (process.env.EVENT_REMINDERS_DISABLED === 'true') return false;
    const enabled =
      process.env.NODE_ENV === 'production' ||
      process.env.EVENT_REMINDERS_ENABLED === 'true';
    if (!enabled) return false;
    if (!this.emailService.isConfigured()) {
      if (!this.warnedResend) {
        this.warnedResend = true;
        this.logger.warn(
          'Event reminders skipped — RESEND_API_KEY is not set, so nothing was marked sent',
        );
      }
      return false;
    }
    return true;
  }

  async sendDueReminders(now: Date): Promise<number> {
    const supabase = this.supabaseService.getClient();
    const from = new Date(now.getTime() - 24 * 3_600_000)
      .toISOString()
      .slice(0, 10);
    const to = new Date(now.getTime() + 3 * 24 * 3_600_000)
      .toISOString()
      .slice(0, 10);

    const { data: events, error: eventsError } = await supabase
      .from('events')
      .select('id, title, event_date, start_time, location, status')
      .eq('status', 'published')
      .gte('event_date', from)
      .lte('event_date', to);

    if (eventsError) throw eventsError;

    const due = ((events ?? []) as DueEvent[]).filter((event) => {
      const start = eventStartInstant(event.event_date, event.start_time);
      return start != null && isInReminderWindow(start, now);
    });
    if (due.length === 0) return 0;

    const byId = new Map(due.map((event) => [event.id, event]));
    const { data: regs, error: regsError } = await supabase
      .from('event_registrations')
      .select('id, event_id, volunteer_profiles(user_id, full_name)')
      .in('event_id', [...byId.keys()])
      .eq('status', 'registered')
      .is('reminder_sent_at', null);

    if (regsError) {
      // No migration yet: do nothing. Sending without the claim column could
      // email the same volunteer every hour.
      if (isMissingReminderColumn(regsError)) {
        if (!this.warnedSchema) {
          this.warnedSchema = true;
          this.logger.warn(
            'Event reminders skipped — apply backend/migrations/event_reminder_sent_at.sql before they can send',
          );
        }
        return 0;
      }
      throw regsError;
    }

    let sent = 0;
    for (const reg of (regs ?? []) as unknown as DueRegistration[]) {
      const event = byId.get(reg.event_id);
      if (!event) continue;
      const didSend = await this.sendOne(reg, event);
      if (didSend) sent += 1;
    }
    return sent;
  }

  private async sendOne(
    reg: DueRegistration,
    event: DueEvent,
  ): Promise<boolean> {
    const supabase = this.supabaseService.getClient();
    // Supabase returns an object for this many-to-one embed, and an array if
    // the relationship is inferred the other way. Accept either.
    const embedded = reg.volunteer_profiles as
      | DueRegistration['volunteer_profiles']
      | NonNullable<DueRegistration['volunteer_profiles']>[]
      | null;
    const profile = Array.isArray(embedded) ? embedded[0] : embedded;
    const userId = profile?.user_id;
    if (!userId) return false;

    const { data: userResult, error: userError } =
      await supabase.auth.admin.getUserById(userId);
    if (userError || !userResult?.user?.email) {
      this.logger.warn(
        `Skipping reminder for registration ${reg.id}: no email for user ${userId}`,
      );
      return false;
    }

    // Claim first so a second tick (or a second instance) can't double-send.
    const claimedAt = new Date().toISOString();
    const { data: claimed, error: claimError } = await supabase
      .from('event_registrations')
      .update({ reminder_sent_at: claimedAt })
      .eq('id', reg.id)
      .is('reminder_sent_at', null)
      .select('id');

    if (claimError) {
      if (isMissingReminderColumn(claimError)) return false;
      throw claimError;
    }
    if (!claimed?.length) return false;

    const eventDate = event.event_date
      ? new Date(event.event_date).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          timeZone: 'Asia/Kolkata',
        })
      : '';

    const ok = await this.emailService.sendEventReminder(
      userResult.user.email,
      profile?.full_name ?? 'Volunteer',
      event.title ?? 'your event',
      eventDate,
      event.location ?? '',
    );

    if (!ok) {
      await supabase
        .from('event_registrations')
        .update({ reminder_sent_at: null })
        .eq('id', reg.id)
        .eq('reminder_sent_at', claimedAt);
      this.logger.error(
        `Reminder email failed for registration ${reg.id}; cleared the claim so it can retry`,
      );
      return false;
    }

    return true;
  }
}
