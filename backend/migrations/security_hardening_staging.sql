-- STAGING FIRST. Do not run this against production from a laptop or from CI.
-- This file is not executed by the app or by GitHub Actions.
--
-- Source: read-only audit of production (Dec 2026). RLS is already enabled on
-- all 22 public tables. This does NOT enable RLS anywhere.
--
-- Tables that already have RLS and NO policies (service role only; leave them):
--   admin_users, audit_log, certificates, event_bills, event_payments,
--   notifications, organization_reviews, payment_webhook_events,
--   post_comments, post_likes, posts, volunteer_endorsements.

-- =============================================================================
-- 1. EXECUTE grants on SECURITY DEFINER functions
-- =============================================================================
-- Frontend .rpc() calls (grep of frontend/):
--   get_impact_stats  — components/impact-section.tsx (anon key, public counters)
-- Nothing else. confirm_paid_registration, register_for_event, and
-- get_platform_stats are called only by the Nest service-role client.
-- Triggers do not need EXECUTE for anon/authenticated.
--
-- get_impact_stats is NOT revoked. It must keep returning only aggregates
-- (volunteers, orgs, hours, cities). Verification is at the bottom.
-- If a future edit of that function selects rows of PII, stop and fix it
-- before applying.

do $$
declare
  fn record;
  fn_name text;
begin
  foreach fn_name in array array[
    'confirm_paid_registration',
    'auto_complete_events',
    'rls_auto_enable',
    'set_volunteer_email',
    'update_volunteer_hours_on_checkin'
  ]
  loop
    for fn in
      select p.oid::regprocedure as sig
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname = fn_name
    loop
      execute format('revoke all on function %s from public', fn.sig);
      execute format('revoke all on function %s from anon', fn.sig);
      execute format('revoke all on function %s from authenticated', fn.sig);
      -- Nest uses the service role. Keep that path working.
      execute format('grant execute on function %s to service_role', fn.sig);
    end loop;
  end loop;
end $$;

-- =============================================================================
-- 2. search_path on functions that were flagged
-- =============================================================================
do $$
declare
  fn record;
  fn_name text;
begin
  foreach fn_name in array array[
    'prevent_orgs_from_following',
    'get_platform_stats',
    'register_for_event',
    'set_volunteer_email',
    'update_event_registered_count',
    'update_volunteer_hours_on_checkin'
  ]
  loop
    for fn in
      select p.oid::regprocedure as sig
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname = fn_name
    loop
      execute format(
        'alter function %s set search_path = public, pg_temp',
        fn.sig
      );
    end loop;
  end loop;
end $$;

-- =============================================================================
-- 3. platform_feedback SELECT
-- =============================================================================
-- NOT removed. frontend/app/resources/blog/page.tsx (the feedback board)
-- selects id, name, type, message, created_at and inserts name, type, message
-- with the anon key. Removing public SELECT would blank that board.
-- The select list has no email, phone, or address. Leave the existing
-- anon+authenticated SELECT and INSERT policies as they are.

-- =============================================================================
-- 4. org_gallery insert: the uploader must own that organisation
-- =============================================================================
-- Replaces the policy from add_org_gallery.sql lines 22-24, which allowed any
-- signed-in user to insert a row for any org_id as long as user_id was themselves.
-- The Nest upload uses the service role, which bypasses RLS, so the app path
-- is unchanged. A direct anon/authenticated insert into someone else's org is not.

drop policy if exists "org_gallery_owner_insert" on public.org_gallery;
create policy "org_gallery_owner_insert"
  on public.org_gallery
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (
      exists (
        select 1
        from public.organization_profiles op
        where op.id = org_id
          and op.user_id = (select auth.uid())
      )
      or exists (
        select 1
        from public.admin_users a
        where a.user_id = (select auth.uid())
          and a.revoked_at is null
      )
    )
  );

-- Storage: only that org (or an admin) may upload under gallery_images/org/<org id>/...
-- Service role bypasses this. The app uploads through Nest.
drop policy if exists "org_gallery_storage_insert" on storage.objects;
create policy "org_gallery_storage_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'gallery_images'
    and (storage.foldername(name))[1] = 'org'
    and (
      (storage.foldername(name))[2]::uuid in (
        select op.id
        from public.organization_profiles op
        where op.user_id = (select auth.uid())
      )
      or exists (
        select 1
        from public.admin_users a
        where a.user_id = (select auth.uid())
          and a.revoked_at is null
      )
    )
  );

-- =============================================================================
-- 5. org-signatures bucket: private
-- =============================================================================
-- Certificate PDFs do not download this file. issueCertificates only checks
-- that signature_url is non-null. Making the bucket private does not stop
-- PDF generation.
-- What does break is opening the old public URL in a browser. The matching
-- code change stores the object path and returns a signed URL from the
-- service role (uploadOrgSignature, owner profile, admin org detail).
-- Apply the SQL and the code together on staging.

update storage.buckets
  set public = false
  where id = 'org-signatures';

-- =============================================================================
-- 6. Wrap auth.uid() as (select auth.uid())  — same predicate, initplan
-- =============================================================================
-- Tables named by the Auth RLS init-plan warnings. Policies that already
-- contain "(select auth.uid())" are skipped, so this is safe to re-run
-- after section 4.

do $$
declare
  pol record;
  new_qual text;
  new_check text;
  role_list text;
  using_sql text;
  check_sql text;
begin
  for pol in
    select *
    from pg_policies
    where schemaname = 'public'
      and tablename = any (array[
        'events',
        'event_broadcasts',
        'volunteer_gallery',
        'follows',
        'organization_profiles',
        'volunteer_profiles',
        'search_history',
        'event_registrations',
        'org_gallery'
      ])
  loop
    new_qual := pol.qual;
    new_check := pol.with_check;

    if new_qual is not null
       and position('(select auth.uid())' in new_qual) = 0
       and position('auth.uid()' in new_qual) > 0 then
      new_qual := replace(new_qual, 'auth.uid()', '(select auth.uid())');
    end if;

    if new_check is not null
       and position('(select auth.uid())' in new_check) = 0
       and position('auth.uid()' in new_check) > 0 then
      new_check := replace(new_check, 'auth.uid()', '(select auth.uid())');
    end if;

    if new_qual is not distinct from pol.qual
       and new_check is not distinct from pol.with_check then
      continue;
    end if;

    execute format('drop policy %I on public.%I', pol.policyname, pol.tablename);

    select string_agg(quote_ident(r), ', ')
      into role_list
      from unnest(pol.roles) as r;

    using_sql := case
      when new_qual is not null then format('using (%s)', new_qual)
      else ''
    end;
    check_sql := case
      when new_check is not null then format('with check (%s)', new_check)
      else ''
    end;

    execute format(
      'create policy %I on public.%I as %s for %s to %s %s %s',
      pol.policyname,
      pol.tablename,
      pol.permissive,
      pol.cmd,
      coalesce(role_list, 'public'),
      using_sql,
      check_sql
    );
  end loop;
end $$;

-- =============================================================================
-- Verification (staging)
-- =============================================================================
-- select proname, prosecdef
--   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
--  where n.nspname = 'public'
--    and proname in (
--      'confirm_paid_registration','auto_complete_events','get_impact_stats',
--      'rls_auto_enable','set_volunteer_email','update_volunteer_hours_on_checkin'
--    );
--
-- select routine_name, grantee, privilege_type
--   from information_schema.routine_privileges
--  where routine_schema = 'public'
--    and routine_name in (
--      'confirm_paid_registration','auto_complete_events','get_impact_stats',
--      'rls_auto_enable','set_volunteer_email','update_volunteer_hours_on_checkin'
--    )
--  order by routine_name, grantee;
-- Expect get_impact_stats still granted to anon (and authenticated).
-- Expect the others not granted to anon or authenticated.
--
-- select public.get_impact_stats();
-- The payload must be counts only. No emails, phones, names, or ids.
--
-- select id, public from storage.buckets where id = 'org-signatures';
-- Expect public = false.
--
-- App checks on staging, with the code from this PR deployed:
--   homepage counters still load (get_impact_stats)
--   feedback board still lists and accepts a post (platform_feedback)
--   volunteer can open their own profile (volunteer_profiles own select)
--   org can upload a gallery photo through the app (service role)
--   org can upload a signature and the settings screen still shows it
--   issuing a certificate still succeeds when signature_url is set

-- =============================================================================
-- Rollback
-- =============================================================================
-- Re-grant the functions (signatures resolved the same way as above):
--
-- do $$
-- declare fn record; fn_name text;
-- begin
--   foreach fn_name in array array[
--     'confirm_paid_registration','auto_complete_events','rls_auto_enable',
--     'set_volunteer_email','update_volunteer_hours_on_checkin'
--   ]
--   loop
--     for fn in
--       select p.oid::regprocedure as sig
--       from pg_proc p join pg_namespace n on n.oid = p.pronamespace
--       where n.nspname = 'public' and p.proname = fn_name
--     loop
--       execute format('grant execute on function %s to anon, authenticated, service_role', fn.sig);
--     end loop;
--   end loop;
-- end $$;
--
-- update storage.buckets set public = true where id = 'org-signatures';
--
-- drop policy if exists "org_gallery_storage_insert" on storage.objects;
-- drop policy if exists "org_gallery_owner_insert" on public.org_gallery;
-- create policy "org_gallery_owner_insert"
--   on public.org_gallery for insert
--   with check (auth.uid() = user_id);
--
-- The (select auth.uid()) wrap is behaviour-preserving. To undo it, restore
-- a snapshot of pg_policies taken before this file ran, or replace
-- '(select auth.uid())' back to 'auth.uid()' with the same DO block inverted.
-- Take that snapshot on staging before applying:
--   select * from pg_policies
--    where schemaname = 'public'
--      and tablename in (
--        'events','event_broadcasts','volunteer_gallery','follows',
--        'organization_profiles','volunteer_profiles','search_history',
--        'event_registrations','org_gallery'
--      );
