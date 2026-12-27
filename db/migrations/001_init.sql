-- Le Dam'Oui — schéma initial
create extension if not exists btree_gist;

create table settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now());

create table staff (
  id bigint generated always as identity primary key,
  name text not null, email text not null unique, role text not null check (role in ('admin','manager','server','kitchen')),
  pass_hash text not null, active boolean not null default true, created_at timestamptz not null default now()
);
create table sessions (token_hash text primary key, staff_id bigint not null references staff on delete cascade, expires_at timestamptz not null, created_at timestamptz not null default now());
create index on sessions (staff_id);
create table audit_log (id bigint generated always as identity primary key, at timestamptz not null default now(), staff_id bigint, staff_name text, action text not null, detail jsonb);
create index on audit_log (at desc);
create table rate_limits (key text primary key, count int not null, resets_at timestamptz not null);

create table categories (id bigint generated always as identity primary key, name_fr text not null, name_en text not null default '', position int not null default 0, visible boolean not null default true);
create table products (
  id bigint generated always as identity primary key,
  category_id bigint not null references categories,
  name_fr text not null, name_en text not null default '', desc_fr text not null default '', desc_en text not null default '',
  price_cents int not null check (price_cents >= 0), image_url text, allergens text[] not null default '{}',
  vegetarian boolean not null default false, vegan boolean not null default false, gluten_free boolean not null default false,
  origin text not null default '', available boolean not null default true, takeaway boolean not null default true, dine_in boolean not null default true,
  suggestion boolean not null default false, signature boolean not null default false, daily boolean not null default false,
  heavy boolean not null default false, upsell boolean not null default false, is_menu boolean not null default false,
  position int not null default 0, archived boolean not null default false, demo boolean not null default false, updated_at timestamptz not null default now()
);
create index on products (category_id);
create table option_groups (id bigint generated always as identity primary key, product_id bigint not null references products on delete cascade, name_fr text not null, name_en text not null default '', min int not null default 0, max int not null default 1, position int not null default 0, check (min >= 0 and max >= 1 and max >= min));
create index on option_groups (product_id);
create table options (id bigint generated always as identity primary key, group_id bigint not null references option_groups on delete cascade, name_fr text not null, name_en text not null default '', price_cents int not null default 0 check (price_cents >= 0), available boolean not null default true, position int not null default 0);
create index on options (group_id);

create table areas (id bigint generated always as identity primary key, name text not null, kind text not null default 'indoor' check (kind in ('indoor','terrace')), open boolean not null default true, position int not null default 0);
create table dining_tables (
  id bigint generated always as identity primary key, area_id bigint not null references areas on delete cascade, number text not null, seats int not null check (seats between 1 and 30),
  x int not null default 40, y int not null default 40, w int not null default 80, h int not null default 80, shape text not null default 'square' check (shape in ('square','round')),
  state text not null default 'free' check (state in ('free','seated','occupied','dirty')), state_at timestamptz not null default now(),
  merge_id bigint, active boolean not null default true
);
create index on dining_tables (area_id);

create table customers (
  id bigint generated always as identity primary key, name text not null, phone text not null default '', email text unique, notes text not null default '',
  marketing_consent boolean not null default false, consent_at timestamptz, birthday date, points int not null default 0, created_at timestamptz not null default now()
);
create table reservations (
  id uuid primary key default gen_random_uuid(), ref text not null unique, token text not null unique,
  starts_at timestamptz not null, ends_at timestamptz not null, party int not null check (party between 1 and 200),
  name text not null, phone text not null default '', email text not null default '', notes text not null default '', allergies text not null default '',
  high_chairs int not null default 0, area_pref text check (area_pref in ('indoor','terrace')), occasion text not null default '',
  status text not null default 'confirmed' check (status in ('awaiting_deposit','confirmed','arrived','seated','done','cancelled','no_show')),
  source text not null default 'web' check (source in ('web','phone','walkin')), locale text not null default 'fr',
  customer_id bigint references customers on delete set null, deposit_cents int not null default 0, deposit_status text not null default 'none' check (deposit_status in ('none','pending','paid','refunded')),
  stripe_session_id text, stripe_payment_intent text, idempotency_key text unique,
  reminder_sent_at timestamptz, review_sent_at timestamptz, seated_at timestamptz, cancelled_at timestamptz, demo boolean not null default false,
  created_at timestamptz not null default now(), check (ends_at > starts_at)
);
create index on reservations (starts_at);
create index on reservations (customer_id);
-- La contrainte d'exclusion interdit, au niveau de la base, deux réservations actives sur la même table au même moment.
create table reservation_tables (
  reservation_id uuid not null references reservations on delete cascade, table_id bigint not null references dining_tables on delete cascade,
  period tstzrange not null, primary key (reservation_id, table_id),
  constraint no_double_booking exclude using gist (table_id with =, period with &&)
);
create table waitlist (id bigint generated always as identity primary key, wanted_date date not null, wanted_time text not null default '', party int not null, name text not null, phone text not null default '', email text not null default '', status text not null default 'waiting' check (status in ('waiting','contacted','booked','closed')), created_at timestamptz not null default now());
create table closures (id bigint generated always as identity primary key, date_from date not null, date_to date not null, time_from time, time_to time, scope text not null default 'all' check (scope in ('all','reservations','collect')), reason text not null default '', check (date_to >= date_from));

create sequence order_number_seq start 101;
create table orders (
  id uuid primary key default gen_random_uuid(), number int not null default nextval('order_number_seq'), token text not null unique,
  status text not null default 'new' check (status in ('pending_payment','new','accepted','preparing','ready','collected','cancelled')),
  name text not null, phone text not null default '', email text not null default '', notes text not null default '', allergies text not null default '',
  slot_at timestamptz not null, asap boolean not null default false, subtotal_cents int not null, discount_cents int not null default 0, total_cents int not null check (total_cents >= 0),
  promo_code text, payment_method text not null check (payment_method in ('online','onsite')), payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid','refunded','partially_refunded')),
  stripe_session_id text, stripe_payment_intent text, refunded_cents int not null default 0, idempotency_key text not null unique, locale text not null default 'fr',
  customer_id bigint references customers on delete set null, cancel_reason text, demo boolean not null default false,
  created_at timestamptz not null default now(), received_at timestamptz, accepted_at timestamptz, preparing_at timestamptz, ready_at timestamptz, collected_at timestamptz, cancelled_at timestamptz
);
create index on orders (slot_at);
create index on orders (status);
create index on orders (customer_id);
create table order_items (id bigint generated always as identity primary key, order_id uuid not null references orders on delete cascade, product_id bigint references products on delete set null, name text not null, qty int not null check (qty between 1 and 50), unit_cents int not null, options jsonb not null default '[]', note text not null default '');
create index on order_items (order_id);
create index on order_items (product_id);
create table stripe_events (id text primary key, type text not null, at timestamptz not null default now());

create table promos (id bigint generated always as identity primary key, code text not null unique, label text not null default '', kind text not null check (kind in ('percent','amount')), value int not null check (value > 0), min_cents int not null default 0, starts_on date, ends_on date, max_uses int, uses int not null default 0, active boolean not null default true);
create table offers (id bigint generated always as identity primary key, title_fr text not null, title_en text not null default '', body_fr text not null default '', body_en text not null default '', starts_on date, ends_on date, active boolean not null default true, position int not null default 0);
create table gift_cards (id bigint generated always as identity primary key, code text not null unique, initial_cents int not null check (initial_cents > 0), balance_cents int not null check (balance_cents >= 0), recipient text not null default '', buyer text not null default '', expires_on date, created_at timestamptz not null default now());
create table requests (id bigint generated always as identity primary key, kind text not null check (kind in ('group','private','gift','contact')), name text not null, email text not null default '', phone text not null default '', wanted_date date, party int, message text not null default '', status text not null default 'new' check (status in ('new','handled')), created_at timestamptz not null default now());
create table newsletter (email text primary key, consent_at timestamptz not null default now(), token text not null unique);
create table reviews (id bigint generated always as identity primary key, author text not null, quote text not null, source text not null, url text not null default '', reviewed_on date, visible boolean not null default true, position int not null default 0);
create table media (id uuid primary key default gen_random_uuid(), name text not null, alt text not null default '', mime text not null, bytes bytea not null, rights text not null default '', created_at timestamptz not null default now());
create table outbox (id bigint generated always as identity primary key, channel text not null check (channel in ('email','sms')), recipient text not null, subject text not null default '', body text not null, kind text not null, status text not null check (status in ('sent','simulated','failed')), error text, created_at timestamptz not null default now());
create index on outbox (created_at desc);
create table floor_messages (id bigint generated always as identity primary key, from_role text not null check (from_role in ('salle','cuisine')), text text not null, staff_name text not null default '', created_at timestamptz not null default now(), ack_at timestamptz);
create table external_sales (day date primary key, source text not null default 'caisse', total_cents int not null, covers int, imported_at timestamptz not null default now());

-- Temps réel : un simple signal « quelque chose a changé », sans donnée personnelle.
create table revision (id int primary key default 1 check (id = 1), n bigint not null default 0);
insert into revision default values;
create function bump_revision() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.revision set n = n + 1 where id = 1;
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    begin
      execute 'select realtime.send($1,$2,$3,$4)' using '{}'::jsonb, 'change', 'damoui', false;
    exception when others then null; -- la diffusion ne doit jamais bloquer une vente
    end;
  end if;
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['orders','reservations','reservation_tables','dining_tables','areas','products','settings','closures','waitlist','floor_messages'] loop
    execute format('create trigger bump after insert or update or delete on %I for each statement execute function bump_revision()', t);
  end loop;
end $$;

-- Row Level Security : tout est fermé. Seul le serveur applicatif (propriétaire) lit et écrit.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on all tables in schema public from anon, authenticated';
    execute 'revoke all on all sequences in schema public from anon, authenticated';
    execute 'revoke execute on all functions in schema public from public, anon, authenticated';
    execute 'alter default privileges in schema public revoke all on tables from anon, authenticated';
  end if;
end $$;
