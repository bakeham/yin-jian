-- Optional anonymous community leaderboard for Yin Jian.
-- Run this file in the Supabase SQL editor as the project owner.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.community_calls (
  id bigint generated always as identity primary key,
  drink_id text not null,
  device_hash bytea not null,
  call_day date not null,
  created_at timestamptz not null default now(),
  constraint community_calls_drink_id_length
    check (char_length(drink_id) between 1 and 128),
  constraint community_calls_device_hash_length
    check (octet_length(device_hash) = 32),
  constraint community_calls_one_per_device_drink_day
    unique (device_hash, drink_id, call_day)
);

create index if not exists community_calls_rank_idx
  on public.community_calls (drink_id, call_day desc);

create index if not exists community_calls_recent_idx
  on public.community_calls (call_day desc);

alter table public.community_calls enable row level security;

-- There are intentionally no client-facing policies. All table access goes
-- through the two narrowly scoped SECURITY DEFINER functions below.
revoke all on table public.community_calls from public, anon, authenticated;
revoke all on sequence public.community_calls_id_seq from public, anon, authenticated;

create or replace function public.community_leaderboard(p_limit integer default 100)
returns table (
  drink_id text,
  call_count bigint,
  supporter_count bigint,
  trend bigint
)
language sql
stable
security definer
set search_path = pg_catalog, public
set statement_timeout = '3s'
as $function$
  with ranked as (
    select
      calls.drink_id,
      count(*)::bigint as call_count,
      count(distinct calls.device_hash)::bigint as supporter_count,
      (
        count(*) filter (
          where calls.call_day >= ((now() at time zone 'Asia/Shanghai')::date - 6)
        )
        - count(*) filter (
          where calls.call_day between
            ((now() at time zone 'Asia/Shanghai')::date - 13)
            and ((now() at time zone 'Asia/Shanghai')::date - 7)
        )
      )::bigint as trend
    from public.community_calls as calls
    group by calls.drink_id
  )
  select ranked.drink_id, ranked.call_count, ranked.supporter_count, ranked.trend
  from ranked
  order by ranked.call_count desc, ranked.supporter_count desc, ranked.drink_id asc
  limit least(greatest(coalesce(p_limit, 100), 1), 500);
$function$;

create or replace function public.cast_community_call(
  p_drink_id text,
  p_device_id text
)
returns table (
  accepted boolean,
  already_called_today boolean,
  drink_id text,
  call_count bigint,
  supporter_count bigint,
  trend bigint
)
language plpgsql
volatile
security definer
set search_path = pg_catalog, public, extensions
set statement_timeout = '3s'
as $function$
declare
  v_drink_id text := btrim(p_drink_id);
  v_device_id text := btrim(p_device_id);
  v_device_hash bytea;
  v_today date := (now() at time zone 'Asia/Shanghai')::date;
  v_inserted_rows integer;
  v_accepted boolean;
begin
  if v_drink_id is null
    or char_length(v_drink_id) not between 1 and 128
    or v_drink_id ~ '[[:cntrl:]]'
  then
    raise exception using errcode = '22023', message = 'invalid drink id';
  end if;

  if v_device_id is null
    or char_length(v_device_id) not between 8 and 256
    or v_device_id ~ '[[:cntrl:]]'
  then
    raise exception using errcode = '22023', message = 'invalid device id';
  end if;

  -- The raw browser identifier is never stored. The namespace prevents this
  -- digest from being reusable as a hash for another application.
  v_device_hash := extensions.digest('yin-jian-community-v1:' || v_device_id, 'sha256');

  insert into public.community_calls (drink_id, device_hash, call_day)
  values (v_drink_id, v_device_hash, v_today)
  on conflict on constraint community_calls_one_per_device_drink_day do nothing;

  get diagnostics v_inserted_rows = row_count;
  v_accepted := v_inserted_rows = 1;

  return query
  select
    v_accepted as accepted,
    not v_accepted as already_called_today,
    v_drink_id as drink_id,
    count(*)::bigint as call_count,
    count(distinct calls.device_hash)::bigint as supporter_count,
    (
      count(*) filter (where calls.call_day >= (v_today - 6))
      - count(*) filter (
        where calls.call_day between (v_today - 13) and (v_today - 7)
      )
    )::bigint as trend
  from public.community_calls as calls
  where calls.drink_id = v_drink_id;
end;
$function$;

revoke all on function public.community_leaderboard(integer) from public;
revoke all on function public.cast_community_call(text, text) from public;

grant execute on function public.community_leaderboard(integer) to anon, authenticated;
grant execute on function public.cast_community_call(text, text) to anon, authenticated;

comment on table public.community_calls is
  'Anonymous community calls only; no drinking history, ratings, or profile data.';
comment on column public.community_calls.device_hash is
  'SHA-256 digest of a random browser-local identifier; the raw identifier is not stored.';
