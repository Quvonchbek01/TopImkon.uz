-- 0009_view_counter.sql
-- One-shot view counter for the detail page (Stage 7). The client calls the
-- RPC at most once per session per listing; the function runs atomically so a
-- race never loses an increment, and only published rows count.

create or replace function public.record_opportunity_view(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.opportunities
  set views_count = views_count + 1
  where id = p_id
    and status = 'published';
$$;

comment on function public.record_opportunity_view(uuid) is
  'Adds one view to a published listing (approximate, once per session per client).';

-- Only the owner (postgres) may change the definition; execute is for readers.
revoke all on function public.record_opportunity_view(uuid) from public;
grant execute on function public.record_opportunity_view(uuid) to anon, authenticated;
