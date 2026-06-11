alter table habits add column if not exists completed_dates text[] not null default array[]::text[];
