-- 0007_stage2_schema_fixes.sql
-- Corrects Stage 2 schema drift against PROJECT_SPEC.md section 5 and
-- ARCHITECTURE.md sections 5.1 to 5.4. Migrations 0001 to 0006 are already
-- published, so every correction is added here instead of editing them.
--
-- What changes:
--   * profiles: citizenship is unconfirmed until the user saves it, GPA needs
--     both value and scale, date of birth cannot be in the future.
--   * opportunities: derived `uzbekistan_eligible` is dropped; missing
--     eligibility columns are added; nationality/deadline/duration checks are
--     completed; a published listing must have a translated title.
--   * notification_settings: carries enabled email categories.
--   * notification_queue: gets a recoverable lease and the documented states.
--   * reports/suggestions: status and reason values follow the reference schema.
--   * user_events: authenticated-only inserts with user_id = auth.uid().
--   * staff helper functions take no identity argument and are not callable by
--     guests; policies for guests no longer call them.


-- ---------------------------------------------------------------------------
-- Validation helpers for JSONB structures (ARCHITECTURE.md section 5.1:
-- "validate ... certificates and other JSONB structures with ... database
-- checks where practical"). All are IMMUTABLE so CHECK constraints can use them.
-- ---------------------------------------------------------------------------

-- CEFR levels are stored as numbers: A1 = 1 ... C2 = 6 (decisions log).
create or replace function public.is_language_requirement(p_value jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(p_value) <> 'object' then false
    when not (p_value ? 'test') then false
    when p_value ->> 'test' not in (
      'ielts', 'toefl_ibt', 'duolingo', 'cefr', 'testdaf', 'topik', 'jlpt', 'hsk', 'torfl', 'none'
    ) then false
    when p_value ->> 'test' = 'none' then (p_value -> 'min_score') is null
    when not (p_value ? 'min_score') then false
    when jsonb_typeof(p_value -> 'min_score') <> 'number' then false
    when (p_value ->> 'min_score')::numeric < 0 then false
    when p_value ->> 'test' = 'cefr' and (p_value ->> 'min_score')::numeric not between 1 and 6 then false
    else true
  end;
$$;

create or replace function public.is_language_requirements(p_value jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(p_value) <> 'array' then false
    when not (
      select coalesce(bool_and(public.is_language_requirement(item)), true)
      from jsonb_array_elements(p_value) as item
    ) then false
    when exists (
      select 1 from jsonb_array_elements(p_value) as item where item ->> 'test' = 'none'
    ) and jsonb_array_length(p_value) <> 1 then false
    else true
  end;
$$;

create or replace function public.is_language_certificates(p_value jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(p_value) <> 'array' then false
    else coalesce(
      (
        select bool_and(
          case
            when jsonb_typeof(item) <> 'object' then false
            when not (item ? 'test') then false
            when item ->> 'test' not in (
              'ielts', 'toefl_ibt', 'duolingo', 'cefr', 'testdaf', 'topik', 'jlpt', 'hsk', 'torfl', 'none'
            ) then false
            when item ->> 'test' = 'none' then (item -> 'score') is null
            when not (item ? 'score') then false
            when jsonb_typeof(item -> 'score') <> 'number' then false
            when (item ->> 'score')::numeric < 0 then false
            when item ->> 'test' = 'cefr' and (item ->> 'score')::numeric not between 1 and 6 then false
            when item ? 'expires_on'
              and jsonb_typeof(item -> 'expires_on') <> 'string' then false
            when item ? 'expires_on'
              and (item ->> 'expires_on') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then false
            else true
          end
        )
        from jsonb_array_elements(p_value) as item
      ),
      true
    )
  end;
$$;

-- `{ "education": "known", ... }`. Missing keys and `unknown` both mean the
-- requirement is unverified; only `known` may mean "no restriction".
create or replace function public.is_eligibility_knowledge(p_value jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(p_value) <> 'object' then false
    else coalesce(
      (
        select bool_and(
          entry.key in ('education', 'nationality', 'language', 'gpa', 'age', 'field_of_study')
          and entry.value in ('known', 'unknown')
        )
        from jsonb_each_text(p_value) as entry
      ),
      true
    )
  end;
$$;

comment on function public.is_language_requirement(jsonb) is
  'CHECK helper: one language requirement object with a valid test and score.';
comment on function public.is_language_requirements(jsonb) is
  'CHECK helper: listing language requirement array; `none` cannot be combined with scored tests.';
comment on function public.is_language_certificates(jsonb) is
  'CHECK helper: profile certificate array with test, score and optional ISO expiry date.';
comment on function public.is_eligibility_knowledge(jsonb) is
  'CHECK helper: per-criterion known/unknown map (PROJECT_SPEC.md section 5).';

-- ---------------------------------------------------------------------------
-- profiles (PROJECT_SPEC.md section 5; ARCHITECTURE.md section 5.1)
-- ---------------------------------------------------------------------------

-- Citizenship is suggested during onboarding but stored only after the user
-- confirms it (PROJECT_SPEC.md section 18).
alter table public.profiles alter column citizenship drop default;
alter table public.profiles alter column citizenship drop not null;

alter table public.profiles drop constraint if exists profiles_gpa_range;

alter table public.profiles
  add constraint profiles_gpa_pair check ((gpa is null) = (gpa_scale is null)),
  add constraint profiles_gpa_range check (
    gpa is null
    or (gpa_scale = 4 and gpa between 0 and 4)
    or (gpa_scale = 5 and gpa between 0 and 5)
    or (gpa_scale = 100 and gpa between 0 and 100)
  ),
  add constraint profiles_date_of_birth_past check (date_of_birth is null or date_of_birth <= current_date),
  add constraint profiles_any_field_alone check (
    not ('any_field' = any(fields_of_study)) or cardinality(fields_of_study) = 1
  ),
  add constraint profiles_certificates_shape check (public.is_language_certificates(language_certificates));

-- ---------------------------------------------------------------------------
-- notification_settings
-- ---------------------------------------------------------------------------

alter table public.notification_settings
  add column if not exists enabled_email_kinds text[] not null
    default '{deadline_reminder,saved_search_alert}'::text[];

alter table public.notification_settings
  add constraint notification_settings_enabled_kinds check (
    enabled_email_kinds <@ array['deadline_reminder', 'saved_search_alert', 'system']::text[]
  );

-- ---------------------------------------------------------------------------
-- opportunities: new columns required by PROJECT_SPEC.md section 5
-- ---------------------------------------------------------------------------

alter table public.opportunities
  add column if not exists deadline_month smallint,
  add column if not exists age_reference text not null default 'unknown',
  add column if not exists age_reference_date date,
  add column if not exists eligibility_knowledge jsonb not null default '{}'::jsonb,
  add column if not exists language_requirement_mode text not null default 'all';

-- Derived at query time from nationality_rule + nationality_countries
-- (PROJECT_SPEC.md section 5); a stored copy would be editable and drift.
alter table public.opportunities drop column if exists uzbekistan_eligible;

-- A listing always belongs to an organization (PROJECT_SPEC.md section 5).
-- `set null` is no longer an option once the column is required.
alter table public.opportunities drop constraint if exists opportunities_organization_id_fkey;
alter table public.opportunities
  add constraint opportunities_organization_id_fkey
  foreign key (organization_id) references public.organizations (id) on delete restrict;
alter table public.opportunities alter column organization_id set not null;

-- "unknown" must be representable on its own, never collapse into open_to_all.
alter table public.opportunities drop constraint if exists opportunities_nationality_rule_check;
alter table public.opportunities
  add constraint opportunities_nationality_rule_check check (
    nationality_rule in ('open_to_all', 'only_listed', 'excluded_listed', 'unknown')
  );
alter table public.opportunities alter column nationality_rule set default 'unknown';

alter table public.opportunities alter column deadline_type set default 'unknown';
alter table public.opportunities alter column deadline_month set default null;

-- Complete the cross-field consistency rules (ARCHITECTURE.md section 5.1).
alter table public.opportunities drop constraint if exists opportunities_deadline_before_start;
alter table public.opportunities drop constraint if exists opportunities_age_range;
alter table public.opportunities drop constraint if exists opportunities_gpa_range;
alter table public.opportunities drop constraint if exists opportunities_remote_modes;
alter table public.opportunities drop constraint if exists opportunities_duration_months_check;
alter table public.opportunities drop constraint if exists opportunities_deadline_month_check;

-- Idempotent re-adds: a partially applied migration must be safe to retry.
alter table public.opportunities drop constraint if exists opportunities_duration_positive;
alter table public.opportunities drop constraint if exists opportunities_deadline_type_fields;
alter table public.opportunities drop constraint if exists opportunities_country_required;
alter table public.opportunities drop constraint if exists opportunities_age_reference_check;
alter table public.opportunities drop constraint if exists opportunities_age_reference_date_check;
alter table public.opportunities drop constraint if exists opportunities_gpa_pair;
alter table public.opportunities drop constraint if exists opportunities_stipend_pair;
alter table public.opportunities drop constraint if exists opportunities_nationality_countries_check;
alter table public.opportunities drop constraint if exists opportunities_any_field_alone;
alter table public.opportunities drop constraint if exists opportunities_language_mode;
alter table public.opportunities drop constraint if exists opportunities_language_requirements_shape;
alter table public.opportunities drop constraint if exists opportunities_eligibility_knowledge_shape;
alter table public.opportunities drop constraint if exists opportunities_verified_has_date;

alter table public.profiles drop constraint if exists profiles_gpa_pair;
alter table public.profiles drop constraint if exists profiles_date_of_birth_past;
alter table public.profiles drop constraint if exists profiles_any_field_alone;
alter table public.profiles drop constraint if exists profiles_certificates_shape;

alter table public.notification_settings drop constraint if exists notification_settings_enabled_kinds;

alter table public.opportunities
  add constraint opportunities_duration_positive check (duration_months is null or duration_months > 0),
  add constraint opportunities_deadline_type_fields check (
    (deadline_type = 'fixed'
      and deadline_date is not null
      and deadline_month is null)
    or (deadline_type = 'rolling'
      and deadline_date is null
      and deadline_month is null)
    or (deadline_type = 'yearly_recurring'
      and deadline_date is null
      and (deadline_month is null or deadline_month between 1 and 12))
    or (deadline_type = 'unknown'
      and deadline_date is null
      and deadline_month is null)
  ),
  add constraint opportunities_deadline_before_start check (
    deadline_date is null or start_date is null or deadline_date <= start_date
  ),
  add constraint opportunities_remote_modes check (not (is_remote and is_hybrid)),
  add constraint opportunities_country_required check (is_remote or country is not null),
  add constraint opportunities_age_range check (
    (age_min is null or age_min >= 0)
    and (age_max is null or age_max >= 0)
    and (age_min is null or age_max is null or age_min <= age_max)
  ),
  add constraint opportunities_age_reference_check check (
    age_reference in ('application_deadline', 'program_start', 'specified_date', 'unknown')
  ),
  add constraint opportunities_age_reference_date_check check (
    (age_reference = 'specified_date' and age_reference_date is not null)
    or (age_reference <> 'specified_date' and age_reference_date is null)
  ),
  add constraint opportunities_gpa_pair check ((min_gpa is null) = (gpa_scale is null)),
  add constraint opportunities_gpa_range check (
    min_gpa is null
    or (gpa_scale = 4 and min_gpa between 0 and 4)
    or (gpa_scale = 5 and min_gpa between 0 and 5)
    or (gpa_scale = 100 and min_gpa between 0 and 100)
  ),
  add constraint opportunities_stipend_pair check ((stipend_amount is null) = (currency is null)),
  add constraint opportunities_nationality_countries_check check (
    (nationality_rule <> 'only_listed' or cardinality(nationality_countries) > 0)
    and (nationality_rule <> 'excluded_listed' or cardinality(nationality_countries) > 0)
  ),
  add constraint opportunities_any_field_alone check (
    not ('any_field' = any(fields_of_study)) or cardinality(fields_of_study) = 1
  ),
  add constraint opportunities_language_mode check (language_requirement_mode in ('all', 'any')),
  add constraint opportunities_language_requirements_shape check (
    public.is_language_requirements(language_requirements)
  ),
  add constraint opportunities_eligibility_knowledge_shape check (
    public.is_eligibility_knowledge(eligibility_knowledge)
  ),
  add constraint opportunities_verified_has_date check (
    not is_verified or last_verified_at is not null
  );

-- ---------------------------------------------------------------------------
-- Published listings must have at least one non-empty translated title
-- (ARCHITECTURE.md section 5.4). Create listings as drafts, add translations,
-- then publish.
-- ---------------------------------------------------------------------------

create or replace function public.opportunities_require_translation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'published' and not exists (
    select 1
    from public.opportunity_translations t
    where t.opportunity_id = new.id
      and length(trim(t.title)) > 0
  ) then
    raise exception 'Opportunity % cannot be published without a translated title', new.id
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists opportunities_require_translation on public.opportunities;
create trigger opportunities_require_translation
before insert or update of status on public.opportunities
for each row execute function public.opportunities_require_translation();

create or replace function public.translations_keep_published_title()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_opportunity_id uuid;
  v_status text;
begin
  v_opportunity_id := case when tg_op = 'DELETE' then old.opportunity_id else new.opportunity_id end;

  select status into v_status
  from public.opportunities
  where id = v_opportunity_id;

  if v_status = 'published' and not exists (
    select 1
    from public.opportunity_translations t
    where t.opportunity_id = v_opportunity_id
      and length(trim(t.title)) > 0
  ) then
    raise exception 'Published opportunity % must keep at least one translated title', v_opportunity_id
      using errcode = 'check_violation';
  end if;

  return null;
end;
$$;

drop trigger if exists opportunity_translations_keep_title on public.opportunity_translations;
create constraint trigger opportunity_translations_keep_title
after delete or update on public.opportunity_translations
deferrable initially deferred
for each row execute function public.translations_keep_published_title();

-- ---------------------------------------------------------------------------
-- Staff helpers: identity comes from the session only (ARCHITECTURE.md
-- section 5.3). No user id argument, no guest execution.
-- ---------------------------------------------------------------------------

drop policy if exists opportunities_staff_write on public.opportunities;
drop policy if exists opportunity_translations_public_read on public.opportunity_translations;
drop policy if exists opportunity_translations_staff_write on public.opportunity_translations;
drop policy if exists organizations_public_read on public.organizations;
drop policy if exists organizations_staff_write on public.organizations;
drop policy if exists reports_select_staff on public.reports;
drop policy if exists reports_update_staff on public.reports;
drop policy if exists suggestions_select_staff on public.suggestions;
drop policy if exists suggestions_update_staff on public.suggestions;

drop function if exists public.is_admin(uuid);
drop function if exists public.is_staff(uuid);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_roles r
    where r.user_id = (select auth.uid())
      and r.role = 'admin'
  );
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_roles r
    where r.user_id = (select auth.uid())
      and r.role in ('admin', 'editor')
  );
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_staff() from public;
-- Supabase grants new functions to anon/authenticated by default, so revoking
-- PUBLIC alone is not enough.
revoke all on function public.is_admin() from anon;
revoke all on function public.is_staff() from anon;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.is_staff() to authenticated, service_role;

-- Guests never evaluate the staff helpers: split read policies by role.
drop policy if exists opportunities_public_read on public.opportunities;

create policy opportunities_public_read on public.opportunities
  for select to anon
  using (status = 'published');

create policy opportunities_authenticated_read on public.opportunities
  for select to authenticated
  using (status = 'published' or public.is_staff());

create policy opportunities_staff_write on public.opportunities
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy opportunity_translations_public_read on public.opportunity_translations
  for select to anon
  using (
    exists (
      select 1
      from public.opportunities o
      where o.id = opportunity_translations.opportunity_id
        and o.status = 'published'
    )
  );

create policy opportunity_translations_authenticated_read on public.opportunity_translations
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1
      from public.opportunities o
      where o.id = opportunity_translations.opportunity_id
        and o.status = 'published'
    )
  );

create policy opportunity_translations_staff_write on public.opportunity_translations
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy organizations_public_read on public.organizations
  for select to anon
  using (
    exists (
      select 1
      from public.opportunities o
      where o.organization_id = organizations.id
        and o.status = 'published'
    )
  );

create policy organizations_authenticated_read on public.organizations
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1
      from public.opportunities o
      where o.organization_id = organizations.id
        and o.status = 'published'
    )
  );

create policy organizations_staff_write on public.organizations
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy reports_select_staff on public.reports
  for select to authenticated
  using (public.is_staff());

create policy reports_update_staff on public.reports
  for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy suggestions_select_staff on public.suggestions
  for select to authenticated
  using (public.is_staff());

create policy suggestions_update_staff on public.suggestions
  for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- admin_roles is service-role only; make that explicit.
revoke all on public.admin_roles from anon, authenticated;
grant all on public.admin_roles to service_role;

-- ---------------------------------------------------------------------------
-- reports and suggestions: align values with ARCHITECTURE.md section 5.1.
-- ---------------------------------------------------------------------------

update public.reports set reason = 'wrong_info' where reason = 'other';
update public.reports set status = 'dismissed' where status = 'resolved';

alter table public.reports drop constraint if exists reports_reason_check;
alter table public.reports drop constraint if exists reports_status_check;
alter table public.reports
  add constraint reports_reason_check check (reason in ('expired', 'wrong_info', 'scam')),
  add constraint reports_status_check check (
    status in ('open', 'reviewing', 'dismissed', 'hidden', 'archived')
  );

update public.suggestions set status = 'converted' where status = 'accepted';

alter table public.suggestions drop constraint if exists suggestions_status_check;
alter table public.suggestions
  add constraint suggestions_status_check check (
    status in ('new', 'reviewing', 'converted', 'rejected')
  );

-- ---------------------------------------------------------------------------
-- user_events: authenticated inserts only, tied to the session user.
-- ---------------------------------------------------------------------------

delete from public.user_events where user_id is null or opportunity_id is null;

alter table public.user_events alter column user_id set not null;
alter table public.user_events alter column opportunity_id set not null;

drop policy if exists user_events_insert_self_or_guest on public.user_events;

create policy user_events_insert_own on public.user_events
  for insert to authenticated
  with check (user_id = (select auth.uid()));

revoke insert on public.user_events from anon;
grant insert on public.user_events to authenticated;

-- ---------------------------------------------------------------------------
-- notification_queue: recoverable lease and documented states
-- (ARCHITECTURE.md sections 9 and 10).
-- ---------------------------------------------------------------------------

alter table public.notification_queue add column if not exists locked_at timestamptz;

alter table public.notification_queue drop constraint if exists notification_queue_status_check;
alter table public.notification_queue drop constraint if exists notification_queue_channel_check;
alter table public.notification_queue drop constraint if exists notification_queue_kind_check;

update public.notification_queue set status = 'processing' where status = 'sending';
update public.notification_queue set status = 'cancelled' where status = 'skipped';
update public.notification_queue set kind = 'saved_search_alert' where kind = 'saved_search';

alter table public.notification_queue
  add constraint notification_queue_status_check check (
    status in ('pending', 'processing', 'sent', 'failed', 'cancelled')
  ),
  add constraint notification_queue_channel_check check (channel in ('email', 'telegram')),
  add constraint notification_queue_kind_check check (
    kind in ('deadline_reminder', 'tracker_reminder', 'saved_search_alert', 'welcome', 'system')
  );

create index if not exists notification_queue_pending_idx
  on public.notification_queue (status, scheduled_for)
  where status in ('pending', 'processing');

