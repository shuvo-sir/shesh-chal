create or replace function public.leave_private_room(
  p_room_id uuid,
  p_player_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_room public.rooms%rowtype;
  next_host uuid;
begin
  select *
    into target_room
    from public.rooms
   where id = p_room_id
   for update;

  if not found then
    return;
  end if;
  if target_room.status = 'playing' then
    raise exception 'game_in_progress';
  end if;

  delete from public.room_players
   where room_id = p_room_id and player_id = p_player_id;

  if target_room.host_id = p_player_id then
    select player_id
      into next_host
      from public.room_players
     where room_id = p_room_id
     order by seat
     limit 1;

    if next_host is null then
      delete from public.rooms where id = p_room_id;
    else
      update public.rooms set host_id = next_host where id = p_room_id;
    end if;
  end if;
end;
$$;
revoke all on function public.leave_private_room(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.leave_private_room(uuid, uuid)
  to service_role;
