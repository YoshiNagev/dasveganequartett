begin;

-- Bestehende Lizenzen, Bestellungen und Moderationsdaten bleiben erhalten.
drop policy if exists "Buyers can read suggested arguments" on public.suggested_arguments;
drop policy if exists "Buyers can create suggested arguments" on public.suggested_arguments;
drop policy if exists "Buyers can update own suggested arguments" on public.suggested_arguments;
drop policy if exists "Public visible suggestions" on public.suggested_arguments;
drop policy if exists "Members create own suggestions" on public.suggested_arguments;
drop policy if exists "Members edit own suggestions" on public.suggested_arguments;

grant select on public.suggested_arguments to anon, authenticated;
create policy "Public visible suggestions" on public.suggested_arguments
  for select to anon, authenticated using (not is_hidden);
create policy "Members create own suggestions" on public.suggested_arguments
  for insert to authenticated with check (user_id = auth.uid());
create policy "Members edit own suggestions" on public.suggested_arguments
  for update to authenticated using (user_id = auth.uid() and not is_hidden)
  with check (user_id = auth.uid());

drop policy if exists "Accessible visible threads can be read" on public.threads;
drop policy if exists "Eligible users can create threads" on public.threads;
drop policy if exists "Eligible users can update own threads" on public.threads;
drop policy if exists "Public visible threads" on public.threads;
drop policy if exists "Members create own threads" on public.threads;
drop policy if exists "Members edit own threads" on public.threads;

-- Auch direkte Threadlinks berücksichtigen die Sichtbarkeit des Vorschlags.
-- Die Kommentarregeln aus Migration 011 prüfen bereits den zugehörigen Thread.
create policy "Public visible threads" on public.threads
  for select to anon, authenticated using (
    not is_hidden and (suggested_argument_id is null or exists (
      select 1 from public.suggested_arguments s
      where s.id = threads.suggested_argument_id and not s.is_hidden
    ))
  );
create policy "Members create own threads" on public.threads
  for insert to authenticated with check (
    user_id = auth.uid() and (suggested_argument_id is null or exists (
      select 1 from public.suggested_arguments s
      where s.id = threads.suggested_argument_id and not s.is_hidden
    ))
  );
create policy "Members edit own threads" on public.threads
  for update to authenticated using (user_id = auth.uid() and not is_hidden)
  with check (user_id = auth.uid());

commit;
