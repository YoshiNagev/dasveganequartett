begin;

-- Migration 008 erlaubte nur den Vorverkaufspreis. Der Webhook prüft
-- den für die Checkout-Session gültigen Preis zusätzlich anhand des Preiszeitpunkts.
alter table public.orders
  drop constraint if exists orders_unit_price_cents_check,
  add constraint orders_unit_price_cents_check
    check (unit_price_cents in (1200, 1400));

commit;
