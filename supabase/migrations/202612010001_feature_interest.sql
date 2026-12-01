-- Prueba de interés "Destacar mi aviso" (puerta falsa honesta). Sin pagos ni datos personales.
-- NO aplicada a la base remota: pendiente de auditoría (gabumon) y aprobación.
create table if not exists public.feature_interest_events (
  id bigint generated always as identity primary key,
  listing_id uuid references public.used_listings(id) on delete set null,
  event text not null check (event in ('view', 'click', 'yes', 'no')),
  created_at timestamptz not null default now()
);

create index if not exists feature_interest_events_event_idx on public.feature_interest_events (event, created_at);

alter table public.feature_interest_events enable row level security;

revoke all on public.feature_interest_events from anon, authenticated;
grant select on public.feature_interest_events to authenticated;

-- Lectura solo para moderadores/admin (is_moderator ya existe). Sin políticas de insert/update/delete:
-- el único camino de escritura es la función de abajo.
drop policy if exists "feature_interest_read_staff" on public.feature_interest_events;
create policy "feature_interest_read_staff" on public.feature_interest_events
  for select to authenticated
  using (public.is_moderator());

create or replace function public.register_feature_interest(p_event text, p_listing_id uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_event is null or p_event not in ('view', 'click', 'yes', 'no') then
    raise exception 'invalid event';
  end if;
  -- El aviso debe existir y estar activo; si no, se descarta en silencio.
  if p_listing_id is not null and not exists (
    select 1 from public.used_listings where id = p_listing_id and status = 'active'
  ) then
    return;
  end if;
  insert into public.feature_interest_events (listing_id, event) values (p_listing_id, p_event);
end;
$$;

revoke all on function public.register_feature_interest(text, uuid) from public;
grant execute on function public.register_feature_interest(text, uuid) to anon, authenticated;
