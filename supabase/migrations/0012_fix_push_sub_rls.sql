-- Tighten push_subscriptions RLS: require restaurant membership on write.
-- get_my_restaurant_ids() is SETOF and cannot be used directly in a policy
-- expression; use an EXISTS subquery against restaurant_members instead.
drop policy if exists "Users manage own push subscriptions" on public.push_subscriptions;

create policy "Users manage own push subscriptions"
  on public.push_subscriptions
  for all
  to authenticated
  using  (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.restaurant_members rm
      where rm.restaurant_id = push_subscriptions.restaurant_id
        and rm.user_id = auth.uid()
    )
  );
