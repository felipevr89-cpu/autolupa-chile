-- Prueba de interés "Destacar mi aviso" (puerta falsa honesta). Sin pagos ni datos personales.
-- NO aplicada a la base remota: pendiente de auditoría (gabumon) y aprobación.
create table if not exists public.feature_interest_events (
  id bigint generated always as identity primary key,
  listing_id uuid references public.used_listings(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  event text not null check (event in ('view', 'click', 'yes', 'no')),
  created_at timestamptz not null default now(),
  -- Dedupe en servidor: un evento de cada tipo por vendedor y aviso.
  unique (user_id, listing_id, event)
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

create or replace function public.register_feature_interest(p_event text, p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or p_listing_id is null or p_event is null or p_event not in ('view', 'click', 'yes', 'no') then
    raise exception 'invalid request';
  end if;
  -- Solo el dueño de un aviso activo; si no, se descarta en silencio.
  if not exists (
    select 1 from public.used_listings
    where id = p_listing_id and seller_id = auth.uid() and status = 'active'
  ) then
    return;
  end if;
  insert into public.feature_interest_events (listing_id, user_id, event)
  values (p_listing_id, auth.uid(), p_event)
  on conflict (user_id, listing_id, event) do nothing;
end;
$$;

revoke all on function public.register_feature_interest(text, uuid) from public, anon;
grant execute on function public.register_feature_interest(text, uuid) to authenticated;
