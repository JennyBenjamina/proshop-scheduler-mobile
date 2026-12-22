-- Pro Shop Scheduler (mobile): one database for many golf courses.
-- Every row belongs to a course. Row-level security makes sure people only ever see the courses they
-- belong to: managers can change everything in their course; staff see published months, their team
-- and their own requests. Run this once in a NEW Supabase project (SQL Editor -> New query -> Run).
-- Safe to re-run.

create extension if not exists pgcrypto;

-- Courses --------------------------------------------------------------------------------------------
create table if not exists public.courses (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  code        text not null unique,                 -- 6-letter code staff type in to join, e.g. 'QRY7KD'
  timezone    text not null default 'America/Los_Angeles',
  rules       jsonb not null default '{"max_days_week": 5}'::jsonb,
  created_by  uuid references auth.users on delete set null,
  created_at  timestamptz not null default now()
);

-- The shifts each course runs, set up during onboarding: name, time range, optional kind, how many
-- people each weekday needs (per_day[0] = Sunday ... per_day[6] = Saturday).
create table if not exists public.shifts (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid not null references public.courses on delete cascade,
  name        text not null check (char_length(name) between 1 and 40),
  code        text not null default '' check (char_length(code) <= 4),   -- short label on the grid, e.g. 'O'
  kind        text check (kind in ('open', 'mid', 'close')),             -- optional
  start_time  time not null,
  end_time    time not null,
  per_day     int[] not null default '{1,1,1,1,1,1,1}',
  sort        int not null default 0
);
create index if not exists shifts_course_idx on public.shifts (course_id, sort);

create table if not exists public.staff (
  id            uuid primary key default gen_random_uuid(),
  course_id     uuid not null references public.courses on delete cascade,
  name          text not null check (char_length(name) between 1 and 40),
  active        boolean not null default true,
  days_off      int[] not null default '{}',     -- weekdays off every week, 0 = Sunday
  shift_ids     uuid[] not null default '{}',    -- shifts they can work; empty = any
  equal_share   boolean not null default true,   -- false = scheduled by hand, Fill skips them
  sort          int not null default 0,
  user_id       uuid references auth.users on delete set null,   -- set when they join with the code
  unique (course_id, name)
);
create index if not exists staff_course_idx on public.staff (course_id, sort);

-- Who belongs to which course, and as what.
create table if not exists public.members (
  course_id   uuid not null references public.courses on delete cascade,
  user_id     uuid not null references auth.users on delete cascade,
  role        text not null check (role in ('manager', 'staff')),
  staff_id    uuid references public.staff on delete set null,
  created_at  timestamptz not null default now(),
  primary key (course_id, user_id)
);

-- The schedule: one row per course per date. assignments = { "<staff id>": "<shift id>" }.
create table if not exists public.days (
  course_id    uuid not null references public.courses on delete cascade,
  date         date not null,
  month        text not null,                 -- 'YYYY-MM'
  assignments  jsonb not null default '{}'::jsonb,
  events       text[] not null default '{}',
  closed       boolean not null default false,
  updated_at   timestamptz not null default now(),
  primary key (course_id, date)
);
create index if not exists days_month_idx on public.days (course_id, month);

create table if not exists public.months (
  course_id  uuid not null references public.courses on delete cascade,
  month      text not null,
  published  boolean not null default false,
  primary key (course_id, month)
);

-- Staff requests: a day off, or a swap with a teammate. Managers approve or deny.
create table if not exists public.requests (
  id           uuid primary key default gen_random_uuid(),
  course_id    uuid not null references public.courses on delete cascade,
  type         text not null check (type in ('timeoff', 'swap')),
  date         date not null,
  staff_id     uuid not null references public.staff on delete cascade,
  to_staff_id  uuid references public.staff on delete cascade,
  note         text not null default '' check (char_length(note) <= 200),
  status       text not null default 'pending' check (status in ('pending', 'approved', 'denied')),
  decided_by   uuid references auth.users on delete set null,
  created_at   timestamptz not null default now()
);
create index if not exists requests_course_idx on public.requests (course_id, created_at desc);

-- Helpers used by the security rules ------------------------------------------------------------------
create or replace function public.is_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where course_id = c and user_id = auth.uid())
$$;
create or replace function public.is_manager(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where course_id = c and user_id = auth.uid() and role = 'manager')
$$;
create or replace function public.my_staff_id(c uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select staff_id from members where course_id = c and user_id = auth.uid()
$$;

alter table public.courses  enable row level security;
alter table public.shifts   enable row level security;
alter table public.staff    enable row level security;
alter table public.members  enable row level security;
alter table public.days     enable row level security;
alter table public.months   enable row level security;
alter table public.requests enable row level security;

-- Nobody signed out can read anything. Signed-in people get table access, and the row-level security
-- rules below decide which rows (so this works whether or not "Grant API access to new tables
-- automatically" was ticked when the project was created).
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.courses, public.shifts, public.staff, public.members,
  public.days, public.months, public.requests to authenticated;

drop policy if exists courses_read on public.courses;
create policy courses_read on public.courses for select to authenticated using (public.is_member(id));
drop policy if exists courses_update on public.courses;
create policy courses_update on public.courses for update to authenticated using (public.is_manager(id)) with check (public.is_manager(id));

drop policy if exists shifts_read on public.shifts;
create policy shifts_read on public.shifts for select to authenticated using (public.is_member(course_id));
drop policy if exists shifts_write on public.shifts;
create policy shifts_write on public.shifts for all to authenticated using (public.is_manager(course_id)) with check (public.is_manager(course_id));

drop policy if exists staff_read on public.staff;
create policy staff_read on public.staff for select to authenticated using (public.is_member(course_id));
drop policy if exists staff_write on public.staff;
create policy staff_write on public.staff for all to authenticated using (public.is_manager(course_id)) with check (public.is_manager(course_id));

drop policy if exists members_read on public.members;
create policy members_read on public.members for select to authenticated using (public.is_member(course_id));
drop policy if exists members_manage on public.members;
create policy members_manage on public.members for update to authenticated using (public.is_manager(course_id)) with check (public.is_manager(course_id));
drop policy if exists members_remove on public.members;
create policy members_remove on public.members for delete to authenticated using (public.is_manager(course_id) or user_id = auth.uid());

-- Staff only see months a manager has published.
drop policy if exists months_read on public.months;
create policy months_read on public.months for select to authenticated using (public.is_manager(course_id) or (public.is_member(course_id) and published));
drop policy if exists months_write on public.months;
create policy months_write on public.months for all to authenticated using (public.is_manager(course_id)) with check (public.is_manager(course_id));

drop policy if exists days_read on public.days;
create policy days_read on public.days for select to authenticated using (
  public.is_manager(course_id) or (public.is_member(course_id) and exists (
    select 1 from public.months m where m.course_id = days.course_id and m.month = days.month and m.published)));
drop policy if exists days_write on public.days;
create policy days_write on public.days for all to authenticated using (public.is_manager(course_id)) with check (public.is_manager(course_id));

-- Managers see every request in their course; staff see their own and swaps that name them.
drop policy if exists requests_read on public.requests;
create policy requests_read on public.requests for select to authenticated using (
  public.is_manager(course_id) or staff_id = public.my_staff_id(course_id) or to_staff_id = public.my_staff_id(course_id));
drop policy if exists requests_insert on public.requests;
create policy requests_insert on public.requests for insert to authenticated with check (
  status = 'pending' and decided_by is null and staff_id = public.my_staff_id(course_id));
drop policy if exists requests_delete on public.requests;
create policy requests_delete on public.requests for delete to authenticated using (public.is_manager(course_id));

-- Actions -------------------------------------------------------------------------------------------

-- A manager creates a course: they become its first manager, and it gets a join code.
create or replace function public.create_course(p_name text, p_timezone text default 'America/Los_Angeles')
returns public.courses language plpgsql security definer set search_path = public as $$
declare c courses; v_code text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  loop
    -- No 0/O or 1/I so the code is easy to read out loud.
    v_code := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 6));
    exit when not exists (select 1 from courses where code = v_code);
  end loop;
  insert into courses (name, code, timezone, created_by) values (trim(p_name), v_code, coalesce(p_timezone, 'America/Los_Angeles'), auth.uid()) returning * into c;
  insert into members (course_id, user_id, role) values (c.id, auth.uid(), 'manager');
  return c;
end $$;

-- Before joining: what course a code belongs to, and the names not yet taken (to pick yourself).
create or replace function public.lookup_course(p_code text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c courses;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into c from courses where code = upper(trim(p_code));
  if not found then return null; end if;
  return jsonb_build_object('id', c.id, 'name', c.name,
    'staff', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name) order by s.sort, s.name)
      from staff s where s.course_id = c.id and s.active and s.user_id is null), '[]'::jsonb));
end $$;

-- Staff join with the code and pick their name. That name becomes theirs.
create or replace function public.join_course(p_code text, p_staff_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare c courses; s staff;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into c from courses where code = upper(trim(p_code));
  if not found then raise exception 'No course with that code'; end if;
  select * into s from staff where id = p_staff_id and course_id = c.id and active for update;
  if not found then raise exception 'That name is not on this course'; end if;
  if s.user_id is not null and s.user_id <> auth.uid() then raise exception 'Someone already joined as %', s.name; end if;
  update staff set user_id = auth.uid() where id = s.id;
  insert into members (course_id, user_id, role, staff_id) values (c.id, auth.uid(), 'staff', s.id)
    on conflict (course_id, user_id) do update set staff_id = excluded.staff_id;
  return c.id;
end $$;

-- A manager approves or denies a request; approving changes the schedule.
create or replace function public.decide_request(p_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare r requests; d days; a text; b text;
begin
  select * into r from requests where id = p_id for update;
  if not found or not public.is_manager(r.course_id) then raise exception 'Only managers can decide requests'; end if;
  if r.status <> 'pending' then raise exception 'That request is no longer waiting'; end if;
  if p_approve then
    select * into d from days where course_id = r.course_id and date = r.date for update;
    if found then
      a := d.assignments ->> r.staff_id::text;
      if r.type = 'timeoff' then
        update days set assignments = assignments - r.staff_id::text, updated_at = now() where course_id = r.course_id and date = r.date;
      else
        b := d.assignments ->> r.to_staff_id::text;
        update days set assignments = (assignments - r.staff_id::text - r.to_staff_id::text)
            || case when b is null then '{}'::jsonb else jsonb_build_object(r.staff_id::text, b) end
            || case when a is null then '{}'::jsonb else jsonb_build_object(r.to_staff_id::text, a) end,
          updated_at = now()
        where course_id = r.course_id and date = r.date;
      end if;
    end if;
  end if;
  update requests set status = case when p_approve then 'approved' else 'denied' end, decided_by = auth.uid() where id = p_id;
end $$;

grant execute on function public.create_course(text, text), public.lookup_course(text), public.join_course(text, uuid),
  public.decide_request(uuid, boolean) to authenticated;
