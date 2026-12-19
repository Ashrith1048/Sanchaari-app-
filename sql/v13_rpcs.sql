-- crowd on a trip: only numbers and the gender mix, never names (for people outside the group)
create or replace function public.sn_trip_crowd(p_trip uuid)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'going', count(*),
    'women', count(*) filter (where v.gender = 'woman'),
    'men', count(*) filter (where v.gender = 'man'),
    'other', count(*) filter (where coalesce(v.gender,'unsaid') not in ('woman','man')))
  from sn_bookings b left join sn_private v on v.id = b.user_id
  where b.trip_id = p_trip and (b.status = 'confirmed' or (b.status = 'approved' and b.pay_by > now()))
$$;
grant execute on function public.sn_trip_crowd(uuid) to anon, authenticated;

-- the member list is only for people in the group, the host and admins
create or replace function public.sn_trip_members(p_trip uuid)
returns table(id uuid, handle text, name text, avatar_url text, is_sample boolean, hidden boolean)
language sql stable security definer set search_path = public as $$
  select p.id,
    case when sn_can_see(p.id) then p.handle end,
    case when sn_can_see(p.id) then p.name else '' end,
    case when sn_can_see(p.id) then p.avatar_url end,
    p.is_sample, not sn_can_see(p.id)
  from sn_bookings b join sn_profiles p on p.id = b.user_id
  where b.trip_id = p_trip and b.status = 'confirmed' and auth.uid() is not null
    and (sn_is_trip_member(p_trip) or sn_is_trip_host(p_trip) or sn_is_admin())
  order by b.confirmed_at;
$$;

-- next trip drop: the soonest scheduled release of any trip, any day of the week
create or replace function public.sn_next_drop()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('drop_at', t.drop_at, 'trip_id', t.id, 'title', t.title, 'place', coalesce(p.name, t.start_city), 'place_slug', t.place_slug, 'followers_early', t.followers_early)
  from sn_trips t left join sn_places p on p.slug = t.place_slug
  where t.status = 'published' and t.drop_at > now() and not sn_is_blocked(t.host_id)
    and (t.is_sample = false or (select show_demo from sn_settings where id = 1))
  order by t.drop_at limit 1
$$;
grant execute on function public.sn_next_drop() to anon, authenticated;

-- reviewer level from contributions
create or replace function public.sn_reviewer_points(p_user uuid)
returns int language sql stable security definer set search_path = public as $$
  select (coalesce((select count(*) from sn_tips where user_id = p_user and status = 'approved'),0) * 2
        + coalesce((select sum(helpful) from sn_tips where user_id = p_user and status = 'approved'),0)
        + coalesce((select count(*) from sn_alerts where user_id = p_user and status = 'approved'),0) * 2
        + coalesce((select sum(confirms) from sn_alerts where user_id = p_user and status = 'approved'),0))::int
$$;
create or replace function public.sn_reviewer_level(p_user uuid)
returns json language sql stable security definer set search_path = public as $$
  with x as (select sn_reviewer_points(p_user) pts)
  select json_build_object('points', pts,
    'level', case when pts >= 60 then 4 when pts >= 25 then 3 when pts >= 10 then 2 when pts >= 2 then 1 else 0 end,
    'next', case when pts >= 60 then null when pts >= 25 then 60 when pts >= 10 then 25 when pts >= 2 then 10 else 2 end) from x
$$;
grant execute on function public.sn_reviewer_level(uuid) to anon, authenticated;

-- map: places with activity, travel flows, active alerts
create or replace function public.sn_map_data()
returns json language sql stable security definer set search_path = public as $$
  with demo as (select show_demo from sn_settings where id = 1),
  pl as (
    select p.slug, p.name, p.name_hi, p.state, p.lat, p.lng, p.photo_url,
      (select count(*) from sn_posts x where x.place_slug = p.slug and x.removed_at is null and (not x.is_sample or (select show_demo from demo))) posts,
      (select count(*) from sn_trips t where t.place_slug = p.slug and t.status = 'published' and t.start_date >= current_date and (not t.is_sample or (select show_demo from demo))) trips,
      (select count(*) from sn_bookings b join sn_trips t on t.id = b.trip_id where t.place_slug = p.slug and b.status = 'confirmed' and t.end_date >= current_date - 30) travellers,
      (select count(*) from sn_tips k where k.place_slug = p.slug and k.status = 'approved') tips
    from sn_places p where p.lat is not null),
  fl as (
    select t.start_city as from_city, p.slug as to_slug, p.name as to_name, count(b.*)::int + 1 as n
    from sn_trips t join sn_places p on p.slug = t.place_slug left join sn_bookings b on b.trip_id = t.id and b.status in ('confirmed','approved')
    where t.status = 'published' and t.start_date >= current_date - 30 and t.start_city <> '' and (not t.is_sample or (select show_demo from demo))
    group by t.start_city, p.slug, p.name
    union all
    select j.from_city, null, j.to_city, count(*)::int from sn_journeys j where j.travel_date >= current_date - 30 and (not j.is_sample or (select show_demo from demo))
    group by j.from_city, j.to_city)
  select json_build_object(
    'places', (select coalesce(json_agg(pl), '[]') from pl),
    'flows', (select coalesce(json_agg(fl), '[]') from fl),
    'alerts', (select coalesce(json_agg(json_build_object('id', a.id, 'kind', a.kind, 'title', a.title, 'body', a.body, 'lat', a.lat, 'lng', a.lng, 'place_slug', a.place_slug,
        'source', a.source, 'source_name', a.source_name, 'confirms', a.confirms, 'denies', a.denies, 'created_at', a.created_at, 'expires_at', a.expires_at) order by a.created_at desc), '[]')
      from sn_alerts a where a.status = 'approved' and (a.expires_at is null or a.expires_at > now()) and (not a.is_sample or (select show_demo from demo))))
$$;
grant execute on function public.sn_map_data() to anon, authenticated;

-- a place page: photos from posts, tips with reviewer levels, alerts
create or replace function public.sn_place_page(p_slug text)
returns json language sql stable security definer set search_path = public as $$
  with demo as (select show_demo from sn_settings where id = 1)
  select json_build_object(
    'photos', (select coalesce(json_agg(json_build_object('post_id', q.id, 'url', q.url, 'type', q.type)), '[]') from (
        select x.id, m->>'url' url, coalesce(m->>'type','image') type from sn_posts x, jsonb_array_elements(x.media) m
        where x.place_slug = p_slug and x.removed_at is null and sn_post_visible(x.id) and (not x.is_sample or (select show_demo from demo))
        order by x.created_at desc limit 40) q),
    'tips', (select coalesce(json_agg(json_build_object('id', k.id, 'kind', k.kind, 'title', k.title, 'body', k.body, 'contact_name', k.contact_name,
        'has_contact', k.contact_phone is not null, 'helpful', k.helpful, 'created_at', k.created_at,
        'voted', exists (select 1 from sn_tip_votes v where v.tip_id = k.id and v.user_id = auth.uid()),
        'author', json_build_object('id', p.id, 'handle', p.handle, 'name', p.name, 'avatar_url', p.avatar_url), 'level', sn_reviewer_level(p.id)) order by k.helpful desc, k.created_at desc), '[]')
      from sn_tips k join sn_profiles p on p.id = k.user_id where k.place_slug = p_slug and k.status = 'approved' and (not k.is_sample or (select show_demo from demo))),
    'alerts', (select coalesce(json_agg(json_build_object('id', a.id, 'kind', a.kind, 'title', a.title, 'body', a.body, 'source', a.source, 'source_name', a.source_name,
        'confirms', a.confirms, 'denies', a.denies, 'created_at', a.created_at, 'expires_at', a.expires_at,
        'my_vote', (select still_true from sn_alert_votes v where v.alert_id = a.id and v.user_id = auth.uid()))), '[]')
      from sn_alerts a where a.place_slug = p_slug and a.status = 'approved' and (a.expires_at is null or a.expires_at > now()) and (not a.is_sample or (select show_demo from demo))),
    'travellers', (select count(*) from sn_bookings b join sn_trips t on t.id = b.trip_id where t.place_slug = p_slug and b.status = 'confirmed'))
$$;
grant execute on function public.sn_place_page(text) to anon, authenticated;

-- phone number of a local contact: only for signed-in members, only approved and consented
create or replace function public.sn_tip_contact(p_tip uuid)
returns text language sql stable security definer set search_path = public as $$
  select contact_phone from sn_tips where id = p_tip and status = 'approved' and contact_consent and auth.uid() is not null
$$;
revoke execute on function public.sn_tip_contact(uuid) from public, anon;
grant execute on function public.sn_tip_contact(uuid) to authenticated;

create or replace function public.sn_vote_tip(p_tip uuid)
returns int language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); n int; author uuid; voted boolean;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select user_id into author from sn_tips where id = p_tip and status = 'approved';
  if author is null then raise exception 'not_found'; end if;
  if author = me then raise exception 'own_tip'; end if;
  voted := exists (select 1 from sn_tip_votes where tip_id = p_tip and user_id = me);
  if voted then delete from sn_tip_votes where tip_id = p_tip and user_id = me;
  else insert into sn_tip_votes (tip_id, user_id) values (p_tip, me); perform sn_notify(author, me, 'tip_helpful', p_tip::text, '{}'); end if;
  update sn_tips set helpful = (select count(*) from sn_tip_votes where tip_id = p_tip) where id = p_tip returning helpful into n;
  perform sn_award_badges(author);
  return n;
end $$;

create or replace function public.sn_vote_alert(p_alert uuid, p_still_true boolean)
returns json language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); a record;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  insert into sn_alert_votes (alert_id, user_id, still_true) values (p_alert, me, p_still_true)
  on conflict (alert_id, user_id) do update set still_true = excluded.still_true, created_at = now();
  update sn_alerts set confirms = (select count(*) from sn_alert_votes where alert_id = p_alert and still_true),
                       denies = (select count(*) from sn_alert_votes where alert_id = p_alert and not still_true)
  where id = p_alert returning * into a;
  -- three or more people saying it is over, and more no than yes: the alert ends now
  if a.denies >= 3 and a.denies > a.confirms then update sn_alerts set expires_at = now() where id = p_alert; end if;
  if p_still_true and a.user_id is not null then perform sn_notify(a.user_id, me, 'alert_confirmed', p_alert::text, json_build_object('title', a.title)::jsonb); end if;
  return json_build_object('confirms', a.confirms, 'denies', a.denies);
end $$;

-- alerts expire on their own: road and weather after 2 days, scams after 6 months
create or replace function public.sn_tg_alert_defaults() returns trigger language plpgsql as $$
begin
  if new.expires_at is null then new.expires_at := now() + case new.kind when 'scam' then interval '180 days' else interval '48 hours' end; end if;
  if not public.sn_is_admin() then new.status := 'pending'; new.source := 'traveller'; new.confirms := 0; new.denies := 0; end if;
  return new;
end $$;
drop trigger if exists sn_alert_defaults on public.sn_alerts;
create trigger sn_alert_defaults before insert on public.sn_alerts for each row execute function public.sn_tg_alert_defaults();
create or replace function public.sn_tg_tip_defaults() returns trigger language plpgsql as $$
begin
  if not public.sn_is_admin() then new.status := 'pending'; new.helpful := 0; end if;
  if new.kind <> 'contact' then new.contact_phone := null; new.contact_consent := false; end if;
  return new;
end $$;
drop trigger if exists sn_tip_defaults on public.sn_tips;
create trigger sn_tip_defaults before insert on public.sn_tips for each row execute function public.sn_tg_tip_defaults();

-- admin moderation of tips and alerts
create or replace function public.sn_admin_moderation()
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not sn_is_admin() then raise exception 'not_admin'; end if;
  return json_build_object(
    'tips', (select coalesce(json_agg(json_build_object('id', k.id, 'kind', k.kind, 'title', k.title, 'body', k.body, 'contact_name', k.contact_name, 'contact_phone', k.contact_phone,
        'place', k.place_slug, 'author', p.name, 'handle', p.handle, 'created_at', k.created_at) order by k.created_at), '[]')
      from sn_tips k join sn_profiles p on p.id = k.user_id where k.status = 'pending'),
    'alerts', (select coalesce(json_agg(json_build_object('id', a.id, 'kind', a.kind, 'title', a.title, 'body', a.body, 'place', a.place_slug,
        'author', p.name, 'handle', p.handle, 'created_at', a.created_at) order by a.created_at), '[]')
      from sn_alerts a left join sn_profiles p on p.id = a.user_id where a.status = 'pending'));
end $$;
create or replace function public.sn_admin_moderate(p_kind text, p_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare author uuid; ttl text;
begin
  if not sn_is_admin() then raise exception 'not_admin'; end if;
  if p_kind = 'tip' then
    update sn_tips set status = case when p_approve then 'approved' else 'rejected' end where id = p_id returning user_id, title into author, ttl;
  else
    update sn_alerts set status = case when p_approve then 'approved' else 'rejected' end where id = p_id returning user_id, title into author, ttl;
  end if;
  if author is not null then
    perform sn_notify(author, auth.uid(), case when p_approve then p_kind || '_approved' else p_kind || '_rejected' end, p_id::text, json_build_object('title', ttl)::jsonb);
    if p_approve then perform sn_award_badges(author); end if;
  end if;
end $$;

-- badges: earned from travel and from helping others on the map
create or replace function public.sn_award_badges(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare trips int; states int; tips int; helpful int; scams int; roads int; b text; got text[] := '{}';
begin
  if p_user is null then return; end if;
  select count(*), count(distinct pl.state) into trips, states from sn_bookings bk join sn_trips t on t.id = bk.trip_id left join sn_places pl on pl.slug = t.place_slug
    where bk.user_id = p_user and bk.status = 'confirmed' and t.end_date < current_date;
  select count(*), coalesce(sum(helpful),0) into tips, helpful from sn_tips where user_id = p_user and status = 'approved';
  select count(*) filter (where kind = 'scam'), count(*) filter (where kind in ('road','weather')) into scams, roads from sn_alerts where user_id = p_user and status = 'approved';
  if exists (select 1 from sn_profiles where id = p_user and onboarded_at is not null) then got := got || 'passport'; end if;
  if trips >= 1 then got := got || 'first_trip'; end if;
  if trips >= 3 then got := got || 'trips_3'; end if;
  if trips >= 10 then got := got || 'trips_10'; end if;
  if states >= 3 then got := got || 'states_3'; end if;
  if tips >= 1 then got := got || 'first_tip'; end if;
  if helpful >= 10 then got := got || 'helpful_10'; end if;
  if scams >= 1 then got := got || 'scam_spotter'; end if;
  if roads >= 1 then got := got || 'road_reporter'; end if;
  foreach b in array got loop
    insert into sn_user_badges (user_id, badge) values (p_user, b) on conflict do nothing;
    if found then perform sn_notify(p_user, null, 'badge', b, '{}'); end if;
  end loop;
end $$;

-- the Sanchaari Passport: a record built from what actually happened, not editable by the user
create or replace function public.sn_passport(p_user uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare r json;
begin
  if not sn_can_see(p_user) then return null; end if;
  select json_build_object(
    'member_no', sn_member_number(p_user),
    'issued_at', (select onboarded_at from sn_profiles where id = p_user),
    'home_city', (select home_city from sn_profiles where id = p_user),
    'trips', (select coalesce(json_agg(json_build_object('trip_id', t.id, 'title', t.title, 'start_city', t.start_city, 'start_date', t.start_date, 'end_date', t.end_date,
        'place_slug', pl.slug, 'place', pl.name, 'place_hi', pl.name_hi, 'state', pl.state, 'lat', pl.lat, 'lng', pl.lng, 'vibes', t.vibes,
        'photos', (select coalesce(json_agg(a.url order by a.created_at), '[]') from sn_album a where a.trip_id = t.id and a.user_id = p_user)) order by t.start_date), '[]')
      from sn_bookings bk join sn_trips t on t.id = bk.trip_id left join sn_places pl on pl.slug = t.place_slug
      where bk.user_id = p_user and bk.status = 'confirmed' and t.end_date < current_date),
    'journeys', (select coalesce(json_agg(json_build_object('mode', j.mode, 'from_city', j.from_city, 'to_city', j.to_city, 'travel_date', j.travel_date, 'train_no', j.train_no) order by j.travel_date), '[]')
      from sn_journeys j where j.user_id = p_user and j.travel_date < current_date),
    'places', (select coalesce(json_agg(json_build_object('slug', pl.slug, 'name', pl.name, 'name_hi', pl.name_hi, 'state', pl.state, 'lat', pl.lat, 'lng', pl.lng,
        'first', q.first, 'photos', q.photos)), '[]')
      from (select x.place_slug, min(x.created_at) first, (array_agg(x.media->0->>'url' order by x.created_at desc))[1:6] photos
            from sn_posts x where x.user_id = p_user and x.removed_at is null and x.place_slug is not null group by x.place_slug) q join sn_places pl on pl.slug = q.place_slug),
    'badges', (select coalesce(json_agg(json_build_object('badge', badge, 'earned_at', earned_at) order by earned_at), '[]') from sn_user_badges where user_id = p_user),
    'reviewer', sn_reviewer_level(p_user),
    'tips', (select count(*) from sn_tips where user_id = p_user and status = 'approved'),
    'alerts', (select count(*) from sn_alerts where user_id = p_user and status = 'approved'),
    'co_travellers', (select count(distinct b2.user_id) from sn_bookings b1 join sn_bookings b2 on b2.trip_id = b1.trip_id and b2.user_id <> b1.user_id and b2.status = 'confirmed'
       join sn_trips t on t.id = b1.trip_id where b1.user_id = p_user and b1.status = 'confirmed' and t.end_date < current_date),
    'posts', (select count(*) from sn_posts where user_id = p_user and removed_at is null)
  ) into r;
  return r;
end $$;
grant execute on function public.sn_passport(uuid) to anon, authenticated;

-- train and bus connect
create or replace function public.sn_connect(p_journey uuid)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); j record;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select * into j from sn_journeys where id = p_journey;
  if j is null or j.travel_date < current_date - 1 then raise exception 'not_found'; end if;
  if j.user_id = me then raise exception 'own_journey'; end if;
  if sn_is_blocked(j.user_id) then raise exception 'blocked'; end if;
  if (select count(*) from sn_connects where from_user = me and created_at > now() - interval '24 hours') >= 20 then raise exception 'request_limit'; end if;
  insert into sn_connects (journey_id, from_user, to_user) values (p_journey, me, j.user_id) on conflict do nothing;
  if found then perform sn_notify(j.user_id, me, 'connect', p_journey::text, json_build_object('mode', j.mode, 'train_no', j.train_no, 'train_name', j.train_name, 'to_city', j.to_city, 'date', j.travel_date)::jsonb); end if;
  return 'requested';
end $$;
create or replace function public.sn_answer_connect(p_connect uuid, p_accept boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); c record; x uuid; y uuid; tid uuid; j record;
begin
  select * into c from sn_connects where id = p_connect and to_user = me and status = 'requested';
  if c is null then raise exception 'not_found'; end if;
  update sn_connects set status = case when p_accept then 'accepted' else 'declined' end where id = p_connect;
  if not p_accept then return null; end if;
  select * into j from sn_journeys where id = c.journey_id;
  x := least(me, c.from_user); y := greatest(me, c.from_user);
  insert into sn_threads (a, b, started_by, accepted) values (x, y, c.from_user, true)
  on conflict (a, b) do update set accepted = true returning id into tid;
  perform sn_notify(c.from_user, me, 'connect_accepted', tid::text, json_build_object('mode', j.mode, 'train_no', j.train_no, 'to_city', j.to_city)::jsonb);
  return tid;
end $$;
create or replace function public.sn_my_connects()
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', c.id, 'status', c.status, 'created_at', c.created_at, 'incoming', c.to_user = auth.uid(),
    'journey', json_build_object('id', j.id, 'mode', j.mode, 'train_no', j.train_no, 'train_name', j.train_name, 'from_city', j.from_city, 'to_city', j.to_city, 'travel_date', j.travel_date),
    'person', (select json_build_object('id', p.id, 'handle', p.handle, 'name', p.name, 'avatar_url', p.avatar_url) from sn_profiles p where p.id = case when c.to_user = auth.uid() then c.from_user else c.to_user end))
    order by c.created_at desc), '[]')
  from sn_connects c join sn_journeys j on j.id = c.journey_id where c.from_user = auth.uid() or c.to_user = auth.uid()
$$;

-- notifications for messages and trip rooms
create or replace function public.sn_tg_dm_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare t record; other uuid;
begin
  select * into t from sn_threads where id = new.thread_id;
  other := case when t.a = new.sender then t.b else t.a end;
  perform sn_notify(other, new.sender, case when t.accepted then 'dm' else 'dm_request' end, new.thread_id::text, json_build_object('preview', left(coalesce(new.body,''), 80), 'ref_type', new.ref_type)::jsonb);
  return new;
end $$;
drop trigger if exists sn_dm_notify on public.sn_dms;
create trigger sn_dm_notify after insert on public.sn_dms for each row execute function public.sn_tg_dm_notify();
create or replace function public.sn_tg_room_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  if new.kind not in ('text') then return new; end if;
  for u in select b.user_id from sn_bookings b where b.trip_id = new.trip_id and b.status = 'confirmed' and b.user_id <> new.user_id
           union select host_id from sn_trips where id = new.trip_id and host_id <> new.user_id loop
    -- one unread room alert per person per trip is enough
    if not exists (select 1 from sn_notifications n where n.user_id = u and n.kind = 'room' and n.entity_id = new.trip_id::text and n.read_at is null) then
      perform sn_notify(u, new.user_id, 'room', new.trip_id::text, json_build_object('preview', left(coalesce(new.body,''), 80))::jsonb);
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists sn_room_notify on public.sn_trip_messages;
create trigger sn_room_notify after insert on public.sn_trip_messages for each row execute function public.sn_tg_room_notify();

-- passport issue also awards the passport badge
create or replace function public.sn_tg_profile_badge() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.onboarded_at is not null and old.onboarded_at is null and not new.is_sample then perform sn_award_badges(new.id); end if;
  return new;
end $$;
drop trigger if exists sn_profile_badge on public.sn_profiles;
create trigger sn_profile_badge after update of onboarded_at on public.sn_profiles for each row execute function public.sn_tg_profile_badge();

-- passport issue now stores likes, dislikes and the vibe check
create or replace function public.sn_issue_passport_v13(
  p_name text, p_handle text, p_city text, p_styles text[], p_free date[],
  p_visibility text default 'everyone', p_em_name text default null, p_em_phone text default null,
  p_likes text[] default '{}', p_dislikes text[] default '{}', p_vibe jsonb default '{}')
returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); n int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if p_handle !~ '^[a-z0-9_.]{3,24}$' then raise exception 'handle_bad'; end if;
  if exists (select 1 from sn_profiles where handle = p_handle and id <> uid) then raise exception 'handle_taken'; end if;
  if p_visibility not in ('everyone','women_followers') then p_visibility := 'everyone'; end if;
  update sn_profiles set
    name = left(trim(p_name), 60), handle = p_handle, home_city = left(trim(coalesce(p_city,'')), 60),
    travel_styles = coalesce(p_styles[1:6], '{}'), free_weekends = coalesce(p_free[1:12], '{}'),
    likes = coalesce(p_likes[1:12], '{}'), dislikes = coalesce(p_dislikes[1:12], '{}'), vibe = coalesce(p_vibe, '{}'),
    visibility = p_visibility, onboarded_at = coalesce(onboarded_at, now())
  where id = uid;
  if p_em_name is not null or p_em_phone is not null then
    update sn_private set emergency_name = nullif(left(trim(p_em_name),60),''), emergency_phone = nullif(left(trim(p_em_phone),20),'') where id = uid;
  end if;
  n := sn_member_number(uid);
  return json_build_object('member_no', n, 'issued_at', now());
end $$;
revoke execute on function public.sn_issue_passport_v13(text,text,text,text[],date[],text,text,text,text[],text[],jsonb) from public, anon;
grant execute on function public.sn_issue_passport_v13(text,text,text,text[],date[],text,text,text,text[],text[],jsonb) to authenticated;

-- admin settings now include showing or hiding demo content
create or replace function public.sn_admin_show_demo(p_show boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not sn_is_admin() then raise exception 'not_admin'; end if;
  update sn_settings set show_demo = p_show, updated_at = now() where id = 1;
end $$;

revoke execute on function public.sn_vote_tip(uuid) from public, anon;
revoke execute on function public.sn_vote_alert(uuid, boolean) from public, anon;
revoke execute on function public.sn_admin_moderation() from public, anon;
revoke execute on function public.sn_admin_moderate(text, uuid, boolean) from public, anon;
revoke execute on function public.sn_award_badges(uuid) from public, anon, authenticated;
revoke execute on function public.sn_connect(uuid) from public, anon;
revoke execute on function public.sn_answer_connect(uuid, boolean) from public, anon;
revoke execute on function public.sn_my_connects() from public, anon;
revoke execute on function public.sn_admin_show_demo(boolean) from public, anon;
revoke execute on function public.sn_reviewer_points(uuid) from public, anon, authenticated;
grant execute on function public.sn_vote_tip(uuid), public.sn_vote_alert(uuid, boolean), public.sn_admin_moderation(), public.sn_admin_moderate(text, uuid, boolean),
  public.sn_connect(uuid), public.sn_answer_connect(uuid, boolean), public.sn_my_connects(), public.sn_admin_show_demo(boolean) to authenticated;
