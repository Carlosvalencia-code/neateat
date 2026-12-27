-- NeatEat Perú MVP - Supabase PostgreSQL Schema
-- Ejecutar en Supabase SQL Editor o vía migración MCP

create table if not exists public.households (
  household_code text primary key,
  config_json jsonb not null,
  plan_json jsonb not null,
  pantry_json jsonb not null default '[]'::jsonb,
  checked_grocery_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.custom_recipes (
  id text primary key,
  household_code text not null references public.households(household_code) on delete cascade,
  recipe_json jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_custom_recipes_household_created
  on public.custom_recipes (household_code, created_at desc);

create table if not exists public.daily_food_logs (
  id text primary key,
  household_code text not null references public.households(household_code) on delete cascade,
  date_iso text not null,
  slot_type text not null,
  food_name text not null,
  grams double precision not null,
  kcal double precision not null,
  protein_g double precision not null,
  carbs_g double precision not null,
  fat_g double precision not null,
  source text not null
);

create index if not exists idx_daily_food_logs_household_date
  on public.daily_food_logs (household_code, date_iso);

-- Seguridad: habilitar RLS en todas las tablas.
-- El backend de Vercel usa SUPABASE_SERVICE_ROLE_KEY (que omite RLS de forma segura en servidor),
-- bloqueando acceso directo no autorizado desde el cliente con anon key.
alter table public.households enable row level security;
alter table public.custom_recipes enable row level security;
alter table public.daily_food_logs enable row level security;

-- TASK-005: Tablas aditivas y reversibles para ownership e invitaciones por hogar.
-- No aplicar automáticamente en Supabase remoto sin revisión explícita.
-- Rollback seguro: drop table if exists public.household_invites; drop table if exists public.household_members;
create table if not exists public.household_members (
  household_code text not null references public.households(household_code) on delete cascade,
  actor_id text not null,
  role text not null check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  primary key (household_code, actor_id)
);

create index if not exists idx_household_members_actor
  on public.household_members (actor_id);

create table if not exists public.household_invites (
  token_hash text primary key,
  household_code text not null references public.households(household_code) on delete cascade,
  created_by_actor_id text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_household_invites_household
  on public.household_invites (household_code, expires_at);

alter table public.household_members enable row level security;
alter table public.household_invites enable row level security;

-- TASK-006: Tabla aditiva y reversible para analítica mínima seudónima (sin PII ni datos clínicos).
-- No aplicar automáticamente en Supabase remoto sin revisión explícita.
-- Rollback seguro: drop table if exists public.analytics_events;
create table if not exists public.analytics_events (
  id text primary key,
  pseudonymous_id text not null,
  event_name text not null,
  local_date_iso text not null,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_events_pseudo_date
  on public.analytics_events (pseudonymous_id, local_date_iso);

alter table public.analytics_events enable row level security;

-- V3: Tablas aditivas y reversibles para consentimiento separado (Ley N° 29733) y suscripción manual Yape/Plin.
-- No aplicar automáticamente en Supabase remoto sin confirmación explícita.
-- Rollback seguro: drop table if exists public.household_subscriptions; drop table if exists public.household_consents;
create table if not exists public.household_consents (
  household_code text not null references public.households(household_code) on delete cascade,
  actor_id text not null,
  email text,
  terms_privacy_accepted boolean not null check (terms_privacy_accepted = true),
  terms_privacy_version text not null,
  terms_privacy_accepted_at timestamptz not null,
  marketing_opt_in boolean not null default false,
  marketing_opt_in_at timestamptz,
  marketing_opt_in_source text,
  primary key (household_code, actor_id)
);

alter table public.household_consents enable row level security;

create table if not exists public.household_subscriptions (
  household_code text primary key references public.households(household_code) on delete cascade,
  plan_tier text not null default 'free' check (plan_tier in ('free', 'plus_hogar', 'coaches_v1')),
  billing_mode text not null default 'manual_yape_plin' check (billing_mode = 'manual_yape_plin'),
  status text not null default 'active' check (status in ('active', 'grace', 'past_due', 'canceled')),
  period_end timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.household_subscriptions enable row level security;

-- V3: Tabla aditiva y reversible para cuentas rápidas (email + hash scrypt) cuando aún no se usa Supabase Auth.
-- En producción con Supabase configurado se recomienda migrar el login a auth.users (confirmación y recuperación de clave por SMTP/Resend).
-- No aplicar automáticamente en Supabase remoto sin confirmación explícita.
-- Rollback seguro: drop table if exists public.user_accounts;
create table if not exists public.user_accounts (
  email text primary key,
  actor_id text not null unique,
  password_hash text not null,
  household_code text not null references public.households(household_code) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_accounts enable row level security;
