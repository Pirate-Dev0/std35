-- Espace client STD35 : commerce, suivi du site, contenu envoyé, demandes de modification, abonnement.
-- À exécuter une fois dans le SQL Editor du projet Supabase STD35 (ou `supabase db push`).
--
-- Qui écrit quoi :
--   • le client (rôle authenticated, RLS) : son commerce, son contenu, ses demandes ;
--   • Ethan (Table Editor / service role, RLS contournée) : statut du site, liens d'aperçu et de prod, abonnement ;
--   • les fonctions submit_site_content() et validate_site() : les seuls changements de statut faits par le client.

-- ── Types ─────────────────────────────────────────────────────────────────────
create type public.site_status as enum (
  'attente_contenu', -- compte créé, on attend le contenu du client
  'en_creation',     -- contenu reçu (ou retouches demandées) : Ethan travaille
  'apercu',          -- aperçu en ligne, à valider par le client
  'valide',          -- validé par le client : domaine + mise en ligne en cours
  'en_ligne',        -- site en production
  'suspendu'         -- impayé ou résiliation
);

create type public.request_kind as enum ('retouche', 'modification');
create type public.request_status as enum ('nouvelle', 'en_cours', 'faite');

-- ── Helpers ───────────────────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ── Commerce (1 par compte en v1) ─────────────────────────────────────────────
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  activity text not null default 'restaurant'
    check (activity in ('restaurant', 'cafe_bar', 'boulangerie', 'beaute', 'artisan', 'autre')),
  city text check (char_length(city) <= 120),
  address text check (char_length(address) <= 300),
  phone text check (char_length(phone) <= 40),
  current_website text check (char_length(current_website) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger businesses_updated_at before update on public.businesses
  for each row execute function public.set_updated_at();

alter table public.businesses enable row level security;

create policy "businesses: lecture par le propriétaire" on public.businesses
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "businesses: création par le propriétaire" on public.businesses
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "businesses: modification par le propriétaire" on public.businesses
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- ── Suivi du site (rempli par Ethan, lu par le client) ────────────────────────
create table public.sites (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  status public.site_status not null default 'attente_contenu',
  style text check (style in ('street', 'nuit', 'clair')),
  preview_url text,
  live_url text,
  domain text,
  founder boolean not null default false,  -- client fondateur : prix bloqué, paiement à la mise en ligne
  admin_note text,                         -- message affiché au client sur sa vue d'ensemble
  content_submitted_at timestamptz,
  validated_at timestamptz,
  launched_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger sites_updated_at before update on public.sites
  for each row execute function public.set_updated_at();

alter table public.sites enable row level security;

create policy "sites: lecture par le propriétaire" on public.sites
  for select to authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));

-- Chaque commerce a sa ligne de suivi dès sa création.
create or replace function public.create_site_for_business()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.sites (business_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
revoke execute on function public.create_site_for_business() from public, anon, authenticated;

create trigger businesses_create_site after insert on public.businesses
  for each row execute function public.create_site_for_business();

-- ── Contenu envoyé par le client ──────────────────────────────────────────────
create table public.site_content (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  description text check (char_length(description) <= 4000),
  hours jsonb not null default '{}'::jsonb,       -- { "lundi": "12h-14h30 / 19h-22h30", … }
  menu text check (char_length(menu) <= 20000),   -- menu / services / tarifs en texte libre
  links jsonb not null default '{}'::jsonb,       -- { "instagram": "…", "reservation": "…", … }
  style_wish text check (style_wish in ('street', 'nuit', 'clair', 'conseil')),
  colors text check (char_length(colors) <= 300),
  notes text check (char_length(notes) <= 4000),
  logo_path text,                                 -- chemins dans le bucket « contenu »
  photo_paths text[] not null default '{}',
  menu_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger site_content_updated_at before update on public.site_content
  for each row execute function public.set_updated_at();

alter table public.site_content enable row level security;

create policy "site_content: lecture par le propriétaire" on public.site_content
  for select to authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));
create policy "site_content: création par le propriétaire" on public.site_content
  for insert to authenticated
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));
create policy "site_content: modification par le propriétaire" on public.site_content
  for update to authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));

-- Le client confirme l'envoi de son contenu : le site passe en création.
create or replace function public.submit_site_content()
returns public.site_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business uuid;
  v_status public.site_status;
begin
  select id into v_business from public.businesses where owner_id = auth.uid();
  if v_business is null then
    raise exception 'Aucun commerce associé à ce compte.';
  end if;
  if not exists (select 1 from public.site_content where business_id = v_business) then
    raise exception 'Enregistrez d''abord votre contenu.';
  end if;

  update public.sites
     set content_submitted_at = now(),
         status = case when status = 'attente_contenu' then 'en_creation'::public.site_status else status end
   where business_id = v_business
  returning status into v_status;
  return v_status;
end;
$$;
revoke execute on function public.submit_site_content() from public, anon;
grant execute on function public.submit_site_content() to authenticated;

-- Le client valide l'aperçu de son site.
create or replace function public.validate_site()
returns public.site_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business uuid;
  v_status public.site_status;
begin
  select id into v_business from public.businesses where owner_id = auth.uid();
  update public.sites
     set status = 'valide', validated_at = now()
   where business_id = v_business and status = 'apercu'
  returning status into v_status;
  if v_status is null then
    raise exception 'Il n''y a pas d''aperçu à valider pour le moment.';
  end if;
  return v_status;
end;
$$;
revoke execute on function public.validate_site() from public, anon;
grant execute on function public.validate_site() to authenticated;

-- ── Demandes de retouche / modification ───────────────────────────────────────
-- Retouche : pendant l'aperçu, 2 séries comprises. Modification : site en ligne, 1 par mois.
create table public.change_requests (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  kind public.request_kind not null,
  message text not null check (char_length(message) between 3 and 4000),
  status public.request_status not null default 'nouvelle',
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  done_at timestamptz
);

create index change_requests_business_idx on public.change_requests (business_id, created_at desc);

alter table public.change_requests enable row level security;

create policy "change_requests: lecture par le propriétaire" on public.change_requests
  for select to authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));
create policy "change_requests: création par le propriétaire" on public.change_requests
  for insert to authenticated
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));

create or replace function public.check_change_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.site_status;
  v_count int;
begin
  -- Les rôles serveur (Table Editor, service role) ne sont pas limités.
  if auth.role() is distinct from 'authenticated' then
    return new;
  end if;

  new.status := 'nouvelle';
  new.done_at := null;
  new.created_by := auth.uid();

  select status into v_status from public.sites where business_id = new.business_id;

  if new.kind = 'retouche' then
    if v_status is distinct from 'apercu' then
      raise exception 'Les retouches se demandent pendant l''aperçu de votre site.';
    end if;
    select count(*) into v_count from public.change_requests
     where business_id = new.business_id and kind = 'retouche';
    if v_count >= 2 then
      raise exception 'Les 2 séries de retouches comprises ont été utilisées.';
    end if;
  else
    if v_status is distinct from 'en_ligne' then
      raise exception 'Les modifications mensuelles commencent une fois votre site en ligne.';
    end if;
    select count(*) into v_count from public.change_requests
     where business_id = new.business_id and kind = 'modification'
       and date_trunc('month', created_at at time zone 'Europe/Paris') = date_trunc('month', now() at time zone 'Europe/Paris');
    if v_count >= 1 then
      raise exception 'Vous avez déjà utilisé votre modification de ce mois-ci.';
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.check_change_request() from public, anon, authenticated;

create trigger change_requests_check before insert on public.change_requests
  for each row execute function public.check_change_request();

-- Une demande de retouche renvoie le site en création.
create or replace function public.after_change_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind = 'retouche' then
    update public.sites set status = 'en_creation'
     where business_id = new.business_id and status = 'apercu';
  end if;
  return new;
end;
$$;
revoke execute on function public.after_change_request() from public, anon, authenticated;

create trigger change_requests_after after insert on public.change_requests
  for each row execute function public.after_change_request();

-- ── Abonnement (rempli par le webhook Stripe, plus tard) ──────────────────────
create table public.subscriptions (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status text,                     -- statut Stripe : active, past_due, canceled…
  current_period_end timestamptz,
  commitment_end timestamptz,      -- fin des 12 mois d'engagement
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

alter table public.subscriptions enable row level security;

create policy "subscriptions: lecture par le propriétaire" on public.subscriptions
  for select to authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));

-- ── Le rôle anon n'a rien à faire sur ces tables ──────────────────────────────
revoke all on public.businesses, public.sites, public.site_content, public.change_requests, public.subscriptions from anon;

-- ── Stockage des fichiers envoyés (logo, photos, menu) ────────────────────────
-- Bucket privé ; chaque client range ses fichiers dans un dossier à son id : {user_id}/…
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('contenu', 'contenu', false, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'])
on conflict (id) do nothing;

create policy "contenu: lecture de ses fichiers" on storage.objects
  for select to authenticated
  using (bucket_id = 'contenu' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "contenu: envoi dans son dossier" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'contenu' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "contenu: suppression de ses fichiers" on storage.objects
  for delete to authenticated
  using (bucket_id = 'contenu' and (storage.foldername(name))[1] = (select auth.uid())::text);
