-- Idempotency marker for the opt-in 24-hour volunteer reminder.
-- The Nest job claims a row by setting reminder_sent_at before it sends.
-- Apply on a staging project first. Do not run this from CI or from a laptop
-- pointed at production.

alter table public.event_registrations
  add column if not exists reminder_sent_at timestamptz;

comment on column public.event_registrations.reminder_sent_at is
  'When the 24-hour reminder was claimed. Null means not sent.';

create index if not exists event_registrations_reminder_due_idx
  on public.event_registrations (event_id)
  where reminder_sent_at is null and status = 'registered';

-- Rollback:
-- drop index if exists public.event_registrations_reminder_due_idx;
-- alter table public.event_registrations drop column if exists reminder_sent_at;
