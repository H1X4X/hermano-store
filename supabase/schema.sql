-- ============================================================================
-- HERMANØ — Schéma Supabase pour les commandes
-- À exécuter dans Supabase → SQL Editor → New query → Run.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Liste blanche des administrateurs
-- ----------------------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;
-- Aucune policy : cette table n'est lisible que par la fonction is_admin()
-- (security definer) ou la clé service_role.

-- ----------------------------------------------------------------------------
-- Commandes
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no bigint generated always as identity,
  created_at timestamptz not null default now(),
  customer_name text not null,
  phone text not null,
  city text not null,
  address text not null,
  notes text,
  items jsonb not null default '[]'::jsonb,
  subtotal integer not null check (subtotal >= 0),
  status text not null default 'new'
    check (status in ('new', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  source text not null default 'site'
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);

alter table public.orders enable row level security;

-- ----------------------------------------------------------------------------
-- L'utilisateur connecté est-il administrateur ?
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ----------------------------------------------------------------------------
-- Policies
-- ----------------------------------------------------------------------------

-- La boutique (anon) peut créer une commande, rien de plus.
drop policy if exists "anon can insert orders" on public.orders;
create policy "anon can insert orders"
  on public.orders for insert
  to anon
  with check (status = 'new' and source = 'site');

-- Les admins peuvent lire / mettre à jour / supprimer.
drop policy if exists "admins can read orders" on public.orders;
create policy "admins can read orders"
  on public.orders for select
  to authenticated
  using (public.is_admin());

drop policy if exists "admins can update orders" on public.orders;
create policy "admins can update orders"
  on public.orders for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admins can delete orders" on public.orders;
create policy "admins can delete orders"
  on public.orders for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- Droits de base
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant insert on public.orders to anon;
grant select, update, delete on public.orders to authenticated;
grant usage on all sequences in schema public to anon, authenticated;
grant select on all sequences in schema public to authenticated;

-- ----------------------------------------------------------------------------
-- APRÈS avoir créé l'admin dans Authentication → Users, exécuter :
--
-- insert into public.admins (user_id, email)
-- select id, email from auth.users where email = 'TON_EMAIL'
-- on conflict (user_id) do nothing;
--
-- Puis désactiver les inscriptions publiques :
-- Authentication → Providers → Email → désactiver « Enable sign-ups ».
-- ----------------------------------------------------------------------------
