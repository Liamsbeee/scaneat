alter table public.push_subscriptions
  add column if not exists role text not null default 'kitchen';
