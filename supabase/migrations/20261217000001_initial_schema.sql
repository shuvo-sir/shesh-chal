create extension if not exists "uuid-ossp";

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  host_id uuid not null references auth.users(id) on delete cascade,
  max_players int not null default 4 check (max_players between 2 and 6),
  status text not null default 'lobby'
    check (status in ('lobby', 'playing', 'ended')),
  settings jsonb not null default '{}'::jsonb,
  game_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists idx_rooms_code on public.rooms(code);
create index if not exists idx_rooms_status on public.rooms(status);

create table if not exists public.room_players (
  room_id uuid not null references public.rooms(id) on delete cascade,
  player_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  ready boolean not null default false,
  connected boolean not null default true,
  seat int not null default 0,
  joined_at timestamptz not null default now(),
  primary key (room_id, player_id),
  unique (room_id, seat)
);
create index if not exists idx_room_players_room
  on public.room_players(room_id);

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  state jsonb not null,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_games_room on public.games(room_id);
alter table public.rooms
  add constraint rooms_game_id_fkey
  foreign key (game_id) references public.games(id) on delete set null;

create table if not exists public.game_views (
  game_id uuid not null references public.games(id) on delete cascade,
  player_id uuid not null references auth.users(id) on delete cascade,
  view jsonb not null,
  version int not null default 1,
  updated_at timestamptz not null default now(),
  primary key (game_id, player_id)
);

alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.games enable row level security;
alter table public.game_views enable row level security;

create or replace function public.is_room_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.room_players rp
    where rp.room_id = p_room_id
      and rp.player_id = auth.uid()
  );
$$;
revoke all on function public.is_room_member(uuid) from public, anon;
grant execute on function public.is_room_member(uuid) to authenticated;

create policy "rooms_select_members"
  on public.rooms for select
  using (host_id = auth.uid() or public.is_room_member(id));

create policy "room_players_select_members"
  on public.room_players for select
  using (public.is_room_member(room_id));

create policy "room_players_update_ready_self"
  on public.room_players for update
  using (player_id = auth.uid())
  with check (player_id = auth.uid());

create policy "game_views_select_own"
  on public.game_views for select
  using (player_id = auth.uid());

revoke all on public.rooms from anon, authenticated;
revoke all on public.room_players from anon, authenticated;
revoke all on public.games from anon, authenticated;
revoke all on public.game_views from anon, authenticated;
grant select on public.rooms to authenticated;
grant select on public.room_players to authenticated;
grant update (ready) on public.room_players to authenticated;
grant select on public.game_views to authenticated;

create or replace function public.join_private_room(
  p_code text,
  p_player_id uuid,
  p_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  target_room public.rooms%rowtype;
  next_seat int;
begin
  select *
    into target_room
    from public.rooms
   where code = upper(trim(p_code))
   for update;

  if not found then
    raise exception 'room_not_found';
  end if;
  if target_room.status <> 'lobby' then
    raise exception 'room_not_joinable';
  end if;

  if exists (
    select 1 from public.room_players
     where room_id = target_room.id and player_id = p_player_id
  ) then
    update public.room_players
       set connected = true, name = left(trim(p_name), 30)
     where room_id = target_room.id and player_id = p_player_id;
  else
    if (
      select count(*) from public.room_players
       where room_id = target_room.id
    ) >= target_room.max_players then
      raise exception 'room_full';
    end if;

    select coalesce(max(seat), -1) + 1
      into next_seat
      from public.room_players
     where room_id = target_room.id;

    insert into public.room_players (
      room_id, player_id, name, ready, connected, seat
    ) values (
      target_room.id, p_player_id, left(trim(p_name), 30), false, true, next_seat
    );
  end if;

  return jsonb_build_object('room_id', target_room.id, 'code', target_room.code);
end;
$$;
revoke all on function public.join_private_room(text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.join_private_room(text, uuid, text)
  to service_role;

create or replace function public.start_private_game(
  p_room_id uuid,
  p_host_id uuid,
  p_game_id uuid,
  p_state jsonb,
  p_views jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_room public.rooms%rowtype;
begin
  select *
    into target_room
    from public.rooms
   where id = p_room_id
   for update;

  if not found then
    raise exception 'room_not_found';
  end if;
  if target_room.host_id <> p_host_id then
    raise exception 'not_host';
  end if;
  if target_room.status <> 'lobby' then
    raise exception 'already_started';
  end if;
  if (
    select count(*) from public.room_players where room_id = p_room_id
  ) < 2 then
    raise exception 'need_at_least_2_players';
  end if;
  if exists (
    select 1 from public.room_players
     where room_id = p_room_id and not ready
  ) then
    raise exception 'players_not_ready';
  end if;

  insert into public.games (id, room_id, state, version)
  values (p_game_id, p_room_id, p_state, 1);

  insert into public.game_views (game_id, player_id, view, version)
  select p_game_id, item.player_id, item.view, 1
    from jsonb_to_recordset(p_views) as item(player_id uuid, view jsonb);

  update public.rooms
     set status = 'playing', game_id = p_game_id
   where id = p_room_id;
end;
$$;
revoke all on function public.start_private_game(uuid, uuid, uuid, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.start_private_game(uuid, uuid, uuid, jsonb, jsonb)
  to service_role;

create or replace function public.commit_game_action(
  p_game_id uuid,
  p_expected_version int,
  p_state jsonb,
  p_version int,
  p_views jsonb
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  changed int;
begin
  update public.games
     set state = p_state,
         version = p_version,
         updated_at = now()
   where id = p_game_id
     and version = p_expected_version;
  get diagnostics changed = row_count;

  if changed = 0 then
    return false;
  end if;

  insert into public.game_views (game_id, player_id, view, version, updated_at)
  select p_game_id, item.player_id, item.view, p_version, now()
    from jsonb_to_recordset(p_views) as item(player_id uuid, view jsonb)
  on conflict (game_id, player_id)
  do update set
    view = excluded.view,
    version = excluded.version,
    updated_at = excluded.updated_at;

  if p_state ->> 'phase' = 'ended' then
    update public.rooms
       set status = 'ended'
     where id = (select room_id from public.games where id = p_game_id);
  end if;
  return true;
end;
$$;
revoke all on function public.commit_game_action(uuid, int, jsonb, int, jsonb)
  from public, anon, authenticated;
grant execute on function public.commit_game_action(uuid, int, jsonb, int, jsonb)
  to service_role;

alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.room_players;
alter publication supabase_realtime add table public.game_views;
