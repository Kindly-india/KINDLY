-- 24-hour volunteer reminder idempotency.
-- The Nest job in backend/src/reminders claims a registration by setting
-- reminder_sent_at before it sends. A second run (or a second instance)
-- sees the timestamp and skips that row.
--
-- Apply manually in the Supabase SQL editor for the target project.
-- Do not run this against production from a laptop or from CI.

alter table public.event_registrations
  add column if not exists reminder_sent_at timestamptz;

comment on column public.event_registrations.reminder_sent_at is
  'When the 24-hour reminder email was claimed for this registration. Null means not sent yet.';

create index if not exists event_registrations_reminder_due_idx
  on public.event_registrations (event_id)
  where reminder_sent_at is null and status = 'registered';
