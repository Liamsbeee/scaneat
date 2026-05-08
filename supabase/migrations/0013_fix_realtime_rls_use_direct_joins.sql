-- Replace get_my_restaurant_ids() calls in Realtime-watched tables with direct EXISTS joins.
-- WALRUS evaluates these SELECT policies to decide who receives Realtime events; the
-- SETOF-returning helper can silently fail if Supabase Realtime restarts before its EXECUTE
-- grant is visible. A plain JOIN to restaurant_members has no external dependency.

-- orders
drop policy if exists "members_read_orders" on public.orders;
create policy "members_read_orders"
  on public.orders for select to public
  using (
    exists (
      select 1 from public.restaurant_members rm
      where rm.restaurant_id = orders.restaurant_id
        and rm.user_id = auth.uid()
    )
  );

drop policy if exists "members_update_orders" on public.orders;
create policy "members_update_orders"
  on public.orders for update to public
  using (
    exists (
      select 1 from public.restaurant_members rm
      where rm.restaurant_id = orders.restaurant_id
        and rm.user_id = auth.uid()
    )
  );

-- order_items (no update policy needed — items are immutable after insert)
drop policy if exists "members_read_order_items" on public.order_items;
create policy "members_read_order_items"
  on public.order_items for select to public
  using (
    exists (
      select 1 from public.orders o
      join public.restaurant_members rm on rm.restaurant_id = o.restaurant_id
      where o.id = order_items.order_id
        and rm.user_id = auth.uid()
    )
  );

-- service_requests
drop policy if exists "members_read_service_requests" on public.service_requests;
create policy "members_read_service_requests"
  on public.service_requests for select to public
  using (
    exists (
      select 1 from public.restaurant_members rm
      where rm.restaurant_id = service_requests.restaurant_id
        and rm.user_id = auth.uid()
    )
  );

drop policy if exists "members_update_service_requests" on public.service_requests;
create policy "members_update_service_requests"
  on public.service_requests for update to public
  using (
    exists (
      select 1 from public.restaurant_members rm
      where rm.restaurant_id = service_requests.restaurant_id
        and rm.user_id = auth.uid()
    )
  );
