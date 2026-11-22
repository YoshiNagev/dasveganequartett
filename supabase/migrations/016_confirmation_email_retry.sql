begin;

-- Ein erneutes Checkout-Ereignis aktualisiert orders.updated_at.
-- Die Reservierungsfrist für den Mailversand läuft davon unabhängig.
alter table public.orders
  add column if not exists confirmation_email_claimed_at timestamptz;

update public.orders
set confirmation_email_claimed_at = updated_at
where confirmation_email_status = 'sending'
  and confirmation_email_claimed_at is null;

create or replace function public.claim_order_confirmation_email(target_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.orders
  set confirmation_email_status = 'sending',
      confirmation_email_error = null,
      confirmation_email_claimed_at = now()
  where id = target_order_id
    and status in ('paid', 'shipped')
    and confirmation_email_sent_at is null
    and (
      confirmation_email_status in ('pending', 'failed')
      or (confirmation_email_status = 'sending'
          and confirmation_email_claimed_at < now() - interval '10 minutes')
    );
  return found;
end;
$$;

commit;
