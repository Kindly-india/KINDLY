import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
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
};

type DueRegistration = {
  id: string;
  event_id: string;
  volunteer_profiles: {
    user_id: string | null;
    full_name: string | null;
  } | null;
};

const HOUR_MS = 60 * 60 * 1000;

/**
 * Opt-in 24-hour reminder. The timer is not started unless
 * EVENT_REMINDERS_ENABLED=true, so a deploy does not send mail.
 * Nothing else calls sendEventReminder. This does not touch pg_cron.
 */
@Injectable()
export class EventReminderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventReminderService.name);
  private timer: ReturnType<typeof setInterval> | null = null;
  private warnedSchema = false;

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly emailService: EmailService,
  ) {}

  onModuleInit(): void {
    if (!this.isEnabled()) return;
    this.timer = setInterval(() => {
      void this.handleTick();
    }, HOUR_MS);
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  /** Default off. Only the exact string "true" enables the timer. */
  isEnabled(): boolean {
    return process.env.EVENT_REMINDERS_ENABLED === 'true';
  }

  async handleTick(): Promise<void> {
    if (!this.isEnabled()) return;
    if (!this.emailService.isConfigured()) {
      this.logger.warn('Event reminders skipped — RESEND_API_KEY is not set');
      return;
    }
    try {
      const sent = await this.sendDueReminders(new Date());
      if (sent > 0) this.logger.log(`Sent ${sent} event reminder(s)`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`Event reminder job failed: ${message}`);
    }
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
      if (isMissingReminderColumn(regsError)) {
        if (!this.warnedSchema) {
          this.warnedSchema = true;
          this.logger.warn(
            'Event reminders skipped — apply event_reminder_sent_at.sql first',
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
      if (await this.sendOne(reg, event)) sent += 1;
    }
    return sent;
  }

  private async sendOne(
    reg: DueRegistration,
    event: DueEvent,
  ): Promise<boolean> {
    const supabase = this.supabaseService.getClient();
    const embedded = reg.volunteer_profiles as
      | DueRegistration['volunteer_profiles']
      | NonNullable<DueRegistration['volunteer_profiles']>[]
      | null;
    const profile = Array.isArray(embedded) ? embedded[0] : embedded;
    const userId = profile?.user_id;
    if (!userId) return false;

    const { data: userResult, error: userError } =
      await supabase.auth.admin.getUserById(userId);
    if (userError || !userResult?.user?.email) return false;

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
      return false;
    }
    return true;
  }
}
