create table public.push_subscriptions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete cascade not null,
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  endpoint      text unique not null,
  p256dh        text not null,
  auth_key      text not null,
  created_at    timestamptz default now() not null
);

alter table public.push_subscriptions enable row level security;

create policy "Users manage own push subscriptions"
  on public.push_subscriptions
  for all
  to authenticated
  using  (user_id = auth.uid())
  with check (user_id = auth.uid());

comment on table public.push_subscriptions is
  'Web Push subscriptions for staff kitchen alerts.';
