create table if not exists character_stats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  hp integer not null default 100,
  mp integer not null default 100,
  xp integer not null default 0,
  level integer not null default 1,
  last_sleep_hours numeric not null default 0,
  last_exercise_minutes numeric not null default 0,
  last_screen_time_hours numeric not null default 0
);
create table if not exists skills (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  xp integer not null default 0,
  max_xp integer not null default 1000,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
create table if not exists missions (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  threat_level text not null,
  status text not null,
  deadline text not null,
  goal_id text,
  created_at text not null,
  primary key (user_id, id)
);
create table if not exists logs (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  timestamp text not null,
  tag text not null,
  message text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
create table if not exists goals (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  deadline text not null,
  sub_mission_ids text[] not null,
  primary key (user_id, id)
);
create table if not exists habits (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text not null,
  xp_reward integer not null default 20,
  streak integer not null default 0,
  longest_streak integer not null default 0,
  last_completed_date text,
  primary key (user_id, id)
);
create table if not exists achievements (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null,
  icon text not null,
  category text not null,
  xp_reward integer not null default 0,
  unlocked_at text,
  primary key (user_id, id)
);
create table if not exists app_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  sleep_hours numeric not null default 8,
  exercise_minutes numeric not null default 30,
  exercise_hp_bonus numeric not null default 10,
  screen_time_hours numeric not null default 4,
  mp_penalty numeric not null default 20,
  habit_bonus_date text
);

alter table character_stats enable row level security;
alter table skills enable row level security;
alter table missions enable row level security;
alter table logs enable row level security;
alter table goals enable row level security;
alter table habits enable row level security;
alter table achievements enable row level security;
alter table app_settings enable row level security;

drop policy if exists own on character_stats;
drop policy if exists own on skills;
drop policy if exists own on missions;
drop policy if exists own on logs;
drop policy if exists own on goals;
drop policy if exists own on habits;
drop policy if exists own on achievements;
drop policy if exists own on app_settings;

create policy own on character_stats for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own on skills for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own on missions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own on logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own on goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own on habits for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own on achievements for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own on app_settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
