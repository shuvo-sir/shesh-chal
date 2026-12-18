alter table public.rooms
  add column if not exists is_public boolean not null default false;
alter table public.room_players
  add column if not exists last_seen_at timestamptz not null default now();
alter table public.games
  add column if not exists stats_finalized boolean not null default false;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  avatar text not null default '🃏',
  xp integer not null default 0 check (xp >= 0),
  online_xp integer not null default 0 check (online_xp >= 0),
  practice_xp integer not null default 0 check (practice_xp >= 0),
  matches_played integer not null default 0 check (matches_played >= 0),
  online_matches_played integer not null default 0 check (online_matches_played >= 0),
  wins integer not null default 0 check (wins >= 0),
  online_wins integer not null default 0 check (online_wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  practice_matches_today integer not null default 0 check (practice_matches_today >= 0),
  practice_day date not null default ((now() at time zone 'utc')::date),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_profiles_xp
  on public.profiles (xp desc, wins desc, id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, avatar)
  values (new.id, 'Player-' || substr(new.id::text, 1, 6), '🃏')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, username, avatar)
select u.id, 'Player-' || substr(u.id::text, 1, 6), '🃏'
from auth.users u
on conflict (id) do nothing;

create table if not exists public.match_history (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null unique,
  room_id uuid references public.rooms(id) on delete set null,
  mode text not null,
  winner_id uuid references auth.users(id) on delete set null,
  player_ids uuid[] not null default '{}',
  summary jsonb not null default '{}'::jsonb,
  verified boolean not null default false,
  played_at timestamptz not null default now()
);
create index if not exists idx_match_history_played_at
  on public.match_history (played_at desc);
create index if not exists idx_match_history_player_ids
  on public.match_history using gin (player_ids);

create table if not exists public.achievements (
  code text primary key,
  title_bn text not null,
  title_en text not null,
  desc_bn text not null,
  desc_en text not null,
  icon text not null default '🏅'
);

insert into public.achievements (code, title_bn, title_en, desc_bn, desc_en, icon)
values
  ('first_win', 'প্রথম জয়', 'First Win', 'প্রথম ম্যাচ জেতো', 'Win your first match', '🥇'),
  ('five_wins', '৫ জয়', 'Five Wins', 'মোট ৫টি ম্যাচ জেতো', 'Win 5 matches total', '🏆'),
  ('ten_wins', '১০ জয়', 'Ten Wins', 'মোট ১০টি ম্যাচ জেতো', 'Win 10 matches total', '👑'),
  ('online_winner', 'অনলাইন বিজয়ী', 'Online Winner', 'অনলাইনে ১টি ম্যাচ জেতো', 'Win an online match', '🌐'),
  ('quick_match_winner', 'কুইক চ্যাম্পিয়ন', 'Quick Match Champion', 'কুইক ম্যাচে জেতো', 'Win a Quick Match', '⚡'),
  ('win_streak_3', 'টানা ৩ জয়', 'Hat Trick', 'টানা ৩টি ম্যাচ জেতো', 'Win 3 matches in a row', '🔥'),
  ('daily_challenger', 'দৈনিক চ্যালেঞ্জার', 'Daily Challenger', 'একটি ডেইলি চ্যালেঞ্জ সম্পন্ন করো', 'Complete a daily challenge', '📅'),
  ('profile_customized', 'প্রোফাইল সাজানো', 'Customized', 'নাম বা অ্যাভাটার বদলাও', 'Change your name or avatar', '✨')
on conflict (code) do nothing;

create table if not exists public.player_achievements (
  player_id uuid not null references auth.users(id) on delete cascade,
  code text not null references public.achievements(code) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (player_id, code)
);

create table if not exists public.daily_challenge_catalog (
  code text primary key,
  target integer not null check (target > 0),
  reward_xp integer not null check (reward_xp >= 0),
  title_bn text not null,
  title_en text not null,
  desc_bn text not null,
  desc_en text not null
);

insert into public.daily_challenge_catalog
  (code, target, reward_xp, title_bn, title_en, desc_bn, desc_en)
values
  ('play_3_matches', 3, 50, '৩টি ম্যাচ খেলো', 'Play 3 matches', 'যেকোনো মোডে ৩টি ম্যাচ সম্পন্ন করো', 'Complete 3 matches in any mode'),
  ('win_2_matches', 2, 50, '২টি ম্যাচ জিতো', 'Win 2 matches', 'আজ ২টি ম্যাচ জিতো', 'Win 2 matches today'),
  ('win_1_online', 1, 60, '১টি অনলাইন ম্যাচ জিতো', 'Win 1 online match', 'প্রাইভেট বা কুইক ম্যাচে জিতো', 'Win an online private or quick match'),
  ('play_1_quick_match', 1, 60, 'কুইক ম্যাচ খেলো', 'Play a Quick Match', 'কুইক ম্যাচে ১টি গেম সম্পন্ন করো', 'Complete 1 Quick Match game'),
  ('win_1_practice', 1, 40, 'অনুশীলনে জিতো', 'Win in Practice', 'বটদের বিরুদ্ধে ১টি ম্যাচ জিতো', 'Beat the bots in Practice')
on conflict (code) do nothing;

create table if not exists public.daily_challenge_assignments (
  day date primary key,
  code text not null references public.daily_challenge_catalog(code),
  assigned_at timestamptz not null default now()
);

create table if not exists public.daily_challenge_progress (
  player_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  code text not null references public.daily_challenge_catalog(code),
  progress integer not null default 0 check (progress >= 0),
  target integer not null check (target > 0),
  claimed boolean not null default false,
  claimed_at timestamptz,
  primary key (player_id, day)
);

alter table public.profiles enable row level security;
alter table public.match_history enable row level security;
alter table public.achievements enable row level security;
alter table public.player_achievements enable row level security;
alter table public.daily_challenge_catalog enable row level security;
alter table public.daily_challenge_assignments enable row level security;
alter table public.daily_challenge_progress enable row level security;

create policy "profiles_select_all"
  on public.profiles for select using (true);
create policy "match_history_select_participant"
  on public.match_history for select
  using (auth.uid() = any(player_ids));
create policy "achievements_select_all"
  on public.achievements for select using (true);
create policy "player_achievements_select_own"
  on public.player_achievements for select
  using (player_id = auth.uid());
create policy "daily_catalog_select_all"
  on public.daily_challenge_catalog for select using (true);
create policy "daily_assignments_select_all"
  on public.daily_challenge_assignments for select using (true);
create policy "daily_progress_select_own"
  on public.daily_challenge_progress for select
  using (player_id = auth.uid());

revoke all on public.profiles, public.match_history, public.achievements,
  public.player_achievements, public.daily_challenge_catalog,
  public.daily_challenge_assignments, public.daily_challenge_progress
  from anon, authenticated;
grant select on public.profiles, public.match_history, public.achievements,
  public.player_achievements, public.daily_challenge_catalog,
  public.daily_challenge_assignments, public.daily_challenge_progress
  to authenticated;
grant select, insert, update, delete on public.profiles, public.match_history,
  public.achievements, public.player_achievements,
  public.daily_challenge_catalog, public.daily_challenge_assignments,
  public.daily_challenge_progress to service_role;

create or replace function public.get_or_create_daily_challenge(p_player_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_code text;
  v_count integer;
  v_offset integer;
  v_result jsonb;
begin
  if auth.uid() is not null and auth.uid() <> p_player_id then
    raise exception 'not_your_profile';
  end if;

  select count(*) into v_count from public.daily_challenge_catalog;
  if v_count < 1 then
    raise exception 'daily_challenge_catalog_empty';
  end if;
  v_offset := (v_day - date '1970-01-01') % v_count;
  select code into v_code
  from public.daily_challenge_catalog
  order by code collate "C"
  offset v_offset
  limit 1;

  insert into public.daily_challenge_assignments (day, code)
  values (v_day, v_code)
  on conflict (day) do nothing;

  select code into v_code
  from public.daily_challenge_assignments
  where day = v_day;

  insert into public.daily_challenge_progress (player_id, day, code, target)
  select p_player_id, v_day, c.code, c.target
  from public.daily_challenge_catalog c
  where c.code = v_code
  on conflict (player_id, day) do nothing;

  select jsonb_build_object(
    'day', p.day,
    'code', p.code,
    'progress', p.progress,
    'target', p.target,
    'claimed', p.claimed,
    'claimed_at', p.claimed_at,
    'reward_xp', c.reward_xp,
    'title_bn', c.title_bn,
    'title_en', c.title_en,
    'desc_bn', c.desc_bn,
    'desc_en', c.desc_en
  )
  into v_result
  from public.daily_challenge_progress p
  join public.daily_challenge_catalog c on c.code = p.code
  where p.player_id = p_player_id and p.day = v_day;

  return v_result;
end;
$$;

create or replace function public.update_my_profile(
  p_username text,
  p_avatar text
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_player_id uuid := auth.uid();
  v_username text := trim(coalesce(p_username, ''));
  v_profile public.profiles%rowtype;
  v_changed boolean;
begin
  if v_player_id is null then
    raise exception 'not_authenticated';
  end if;
  if length(v_username) < 2 or length(v_username) > 24 then
    raise exception 'invalid_username';
  end if;
  if p_avatar is null or p_avatar not in ('🃏', '😀', '😎', '🤩', '🐯', '🐼', '🦊', '🐸', '🐉', '⚡', '🌟', '🎯') then
    raise exception 'invalid_avatar';
  end if;

  select username is distinct from v_username or avatar is distinct from p_avatar
  into v_changed
  from public.profiles
  where id = v_player_id;

  update public.profiles
  set username = v_username, avatar = p_avatar, updated_at = now()
  where id = v_player_id
  returning * into v_profile;
  if not found then
    raise exception 'profile_not_found';
  end if;

  if v_changed then
    insert into public.player_achievements (player_id, code)
    values (v_player_id, 'profile_customized')
    on conflict do nothing;
  end if;
  return v_profile;
end;
$$;

create or replace function public.claim_daily_challenge(p_player_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_challenge jsonb;
  v_day date := (now() at time zone 'utc')::date;
  v_progress public.daily_challenge_progress%rowtype;
  v_reward integer;
  v_updated boolean := false;
begin
  if auth.uid() is not null and auth.uid() <> p_player_id then
    raise exception 'not_your_profile';
  end if;

  v_challenge := public.get_or_create_daily_challenge(p_player_id);
  select * into v_progress
  from public.daily_challenge_progress
  where player_id = p_player_id and day = v_day
  for update;

  select reward_xp into v_reward
  from public.daily_challenge_catalog
  where code = v_progress.code;

  update public.daily_challenge_progress
  set claimed = true, claimed_at = now()
  where player_id = p_player_id
    and day = v_day
    and claimed = false
    and progress >= target;
  v_updated := found;

  if v_updated then
    update public.profiles
    set xp = xp + v_reward, updated_at = now()
    where id = p_player_id;
    insert into public.player_achievements (player_id, code)
    values (p_player_id, 'daily_challenger')
    on conflict do nothing;
  end if;

  return jsonb_build_object(
    'claimed', v_updated,
    'progress', v_progress.progress,
    'target', v_progress.target,
    'code', v_progress.code,
    'reward_xp', v_reward
  );
end;
$$;

create or replace function public.set_room_presence(p_room_id uuid, p_connected boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_player_id uuid := auth.uid();
begin
  if v_player_id is null then
    raise exception 'not_authenticated';
  end if;
  update public.room_players
  set connected = p_connected, last_seen_at = now()
  where room_id = p_room_id and player_id = v_player_id;
  return found;
end;
$$;

create or replace function public.quick_match_join(p_player_id uuid, p_name text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms%rowtype;
  v_player_count integer;
  v_code text;
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  v_index integer;
  v_existing boolean := false;
begin
  if p_name is null or length(trim(p_name)) < 1 or length(trim(p_name)) > 30 then
    raise exception 'invalid_name';
  end if;

  perform pg_advisory_xact_lock(48560123);

  select r.* into v_room
  from public.rooms r
  join public.room_players rp on rp.room_id = r.id
  where rp.player_id = p_player_id
    and r.status in ('lobby', 'playing')
  order by rp.joined_at desc
  limit 1
  for update of r;

  if found then
    if not v_room.is_public then
      raise exception 'already_in_private_room';
    end if;
    v_existing := true;
    update public.room_players
    set connected = true, ready = true, last_seen_at = now()
    where room_id = v_room.id and player_id = p_player_id;
  else
    select r.* into v_room
    from public.rooms r
    where r.is_public = true
      and r.status = 'lobby'
      and (select count(*) from public.room_players rp where rp.room_id = r.id) < r.max_players
    order by r.created_at
    limit 1
    for update;

    if found then
      select count(*) into v_player_count
      from public.room_players where room_id = v_room.id;
      insert into public.room_players
        (room_id, player_id, name, ready, connected, seat, last_seen_at)
      values
        (v_room.id, p_player_id, trim(p_name), true, true, v_player_count, now());
    else
      loop
        v_code := '';
        for v_index in 1..6 loop
          v_code := v_code || substr(
            v_alphabet,
            floor(random() * length(v_alphabet))::integer + 1,
            1
          );
        end loop;
        exit when not exists (select 1 from public.rooms where code = v_code);
      end loop;

      insert into public.rooms (code, host_id, max_players, is_public)
      values (v_code, p_player_id, 2, true)
      returning * into v_room;
      insert into public.room_players
        (room_id, player_id, name, ready, connected, seat, last_seen_at)
      values
        (v_room.id, p_player_id, trim(p_name), true, true, 0, now());
    end if;
  end if;

  select count(*) into v_player_count
  from public.room_players where room_id = v_room.id;

  return jsonb_build_object(
    'room_id', v_room.id,
    'code', v_room.code,
    'status', v_room.status,
    'game_id', v_room.game_id,
    'player_count', v_player_count,
    'existing', v_existing
  );
end;
$$;

create or replace function public.try_unlock_achievements(
  p_player_id uuid,
  p_online boolean,
  p_quick boolean,
  p_win boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
begin
  select * into v_profile from public.profiles where id = p_player_id;
  if not found then return; end if;

  if v_profile.wins >= 1 then
    insert into public.player_achievements (player_id, code) values (p_player_id, 'first_win') on conflict do nothing;
  end if;
  if v_profile.wins >= 5 then
    insert into public.player_achievements (player_id, code) values (p_player_id, 'five_wins') on conflict do nothing;
  end if;
  if v_profile.wins >= 10 then
    insert into public.player_achievements (player_id, code) values (p_player_id, 'ten_wins') on conflict do nothing;
  end if;
  if p_online and v_profile.online_wins >= 1 then
    insert into public.player_achievements (player_id, code) values (p_player_id, 'online_winner') on conflict do nothing;
  end if;
  if p_online and p_quick and p_win then
    insert into public.player_achievements (player_id, code) values (p_player_id, 'quick_match_winner') on conflict do nothing;
  end if;
  if v_profile.best_streak >= 3 then
    insert into public.player_achievements (player_id, code) values (p_player_id, 'win_streak_3') on conflict do nothing;
  end if;
end;
$$;

create or replace function public.bump_daily_progress(
  p_player_id uuid,
  p_day date,
  p_online boolean,
  p_quick boolean,
  p_win boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_challenge jsonb;
  v_code text;
begin
  v_challenge := public.get_or_create_daily_challenge(p_player_id);
  v_code := v_challenge->>'code';

  if v_code = 'play_3_matches'
    or (v_code = 'win_2_matches' and p_win)
    or (v_code = 'win_1_online' and p_online and p_win)
    or (v_code = 'play_1_quick_match' and p_quick)
    or (v_code = 'win_1_practice' and not p_online and p_win)
  then
    update public.daily_challenge_progress
    set progress = least(target, progress + 1)
    where player_id = p_player_id and day = p_day and code = v_code;
  end if;
end;
$$;

create or replace function public.finalize_game_stats(
  p_game_id uuid,
  p_room_id uuid,
  p_winner_id uuid,
  p_mode text,
  p_turn_count integer,
  p_players jsonb,
  p_verified boolean default true,
  p_is_quick_match boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_player jsonb;
  v_player_id uuid;
  v_cards_left integer;
  v_is_winner boolean;
  v_xp_gain integer;
  v_practice_count integer;
  v_practice_day date;
  v_old_xp integer;
  v_previous_achievements text[];
  v_history_id uuid;
  v_results jsonb := '[]'::jsonb;
  v_unlocked jsonb;
  v_day date := (now() at time zone 'utc')::date;
begin
  if p_game_id is null or jsonb_typeof(p_players) <> 'array'
    or jsonb_array_length(p_players) < 1 or jsonb_array_length(p_players) > 6
  then
    raise exception 'invalid_match';
  end if;

  if p_verified then
    perform 1 from public.games where id = p_game_id for update;
    if not found then raise exception 'game_not_found'; end if;
    if exists (select 1 from public.games where id = p_game_id and stats_finalized) then
      return jsonb_build_object('already_finalized', true, 'players', '[]'::jsonb);
    end if;
  end if;

  insert into public.match_history
    (game_id, room_id, mode, winner_id, player_ids, summary, verified)
  values (
    p_game_id,
    p_room_id,
    p_mode,
    p_winner_id,
    coalesce(
      (select array_agg((item->>'id')::uuid) from jsonb_array_elements(p_players) item),
      '{}'::uuid[]
    ),
    jsonb_build_object('turn_count', p_turn_count, 'players', p_players, 'quick_match', p_is_quick_match),
    p_verified
  )
  on conflict (game_id) do nothing
  returning id into v_history_id;

  if v_history_id is null then
    if p_verified then
      update public.games set stats_finalized = true where id = p_game_id;
    end if;
    return jsonb_build_object('already_finalized', true, 'players', '[]'::jsonb);
  end if;

  for v_player in select value from jsonb_array_elements(p_players)
  loop
    v_player_id := (v_player->>'id')::uuid;
    v_cards_left := greatest(0, coalesce((v_player->>'cards_left')::integer, 0));
    v_is_winner := v_player_id = p_winner_id;

    insert into public.profiles (id, username, avatar)
    values (v_player_id, coalesce(nullif(v_player->>'name', ''), 'Player'), '🃏')
    on conflict (id) do nothing;

    select xp, practice_matches_today, practice_day
    into v_old_xp, v_practice_count, v_practice_day
    from public.profiles where id = v_player_id for update;
    select coalesce(array_agg(code), '{}'::text[])
    into v_previous_achievements
    from public.player_achievements
    where player_id = v_player_id;

    if p_verified then
      v_xp_gain := case when v_is_winner then 100 else 30 end;
    else
      if v_practice_day <> v_day then v_practice_count := 0; end if;
      v_xp_gain := case when v_practice_count < 5
        then case when v_is_winner then 15 else 5 end
        else 0
      end;
    end if;

    update public.profiles
    set xp = xp + v_xp_gain,
        online_xp = online_xp + case when p_verified then v_xp_gain else 0 end,
        practice_xp = practice_xp + case when not p_verified then v_xp_gain else 0 end,
        matches_played = matches_played + 1,
        online_matches_played = online_matches_played + case when p_verified then 1 else 0 end,
        wins = wins + case when v_is_winner then 1 else 0 end,
        online_wins = online_wins + case when p_verified and v_is_winner then 1 else 0 end,
        losses = losses + case when v_is_winner then 0 else 1 end,
        current_streak = case when v_is_winner then current_streak + 1 else 0 end,
        best_streak = greatest(best_streak, case when v_is_winner then current_streak + 1 else 0 end),
        practice_matches_today = case
          when not p_verified and v_practice_day = v_day then v_practice_count + 1
          when not p_verified then 1
          else practice_matches_today
        end,
        practice_day = case when not p_verified then v_day else practice_day end,
        updated_at = now()
    where id = v_player_id;

    perform public.try_unlock_achievements(v_player_id, p_verified, p_is_quick_match, v_is_winner);
    perform public.bump_daily_progress(v_player_id, v_day, p_verified, p_is_quick_match, v_is_winner);

    select coalesce(jsonb_agg(code order by code), '[]'::jsonb)
    into v_unlocked
    from public.player_achievements
    where player_id = v_player_id
      and not (code = any(v_previous_achievements));
    v_results := v_results || jsonb_build_array(jsonb_build_object(
      'player_id', v_player_id,
      'xp_gained', v_xp_gain,
      'unlocked_achievements', v_unlocked
    ));
  end loop;

  if p_verified then
    update public.games set stats_finalized = true where id = p_game_id;
  end if;

  return jsonb_build_object('already_finalized', false, 'players', v_results);
end;
$$;

alter publication supabase_realtime add table public.profiles;

revoke all on function public.get_or_create_daily_challenge(uuid)
  from public, anon;
revoke all on function public.update_my_profile(text, text)
  from public, anon;
revoke all on function public.claim_daily_challenge(uuid)
  from public, anon;
revoke all on function public.set_room_presence(uuid, boolean)
  from public, anon;
revoke all on function public.quick_match_join(uuid, text)
  from public, anon, authenticated;
revoke all on function public.try_unlock_achievements(uuid, boolean, boolean, boolean)
  from public, anon, authenticated;
revoke all on function public.bump_daily_progress(uuid, date, boolean, boolean, boolean)
  from public, anon, authenticated;
revoke all on function public.finalize_game_stats(uuid, uuid, uuid, text, integer, jsonb, boolean, boolean)
  from public, anon, authenticated;

grant execute on function public.get_or_create_daily_challenge(uuid)
  to authenticated, service_role;
grant execute on function public.update_my_profile(text, text)
  to authenticated;
grant execute on function public.claim_daily_challenge(uuid)
  to authenticated, service_role;
grant execute on function public.set_room_presence(uuid, boolean)
  to authenticated;
grant execute on function public.quick_match_join(uuid, text)
  to service_role;
grant execute on function public.try_unlock_achievements(uuid, boolean, boolean, boolean)
  to service_role;
grant execute on function public.bump_daily_progress(uuid, date, boolean, boolean, boolean)
  to service_role;
grant execute on function public.finalize_game_stats(uuid, uuid, uuid, text, integer, jsonb, boolean, boolean)
  to service_role;
