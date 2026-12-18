-- Temporary public photo shares for QR download (user opt-in, TTL ~5 minutes)
create table if not exists public.photo_shares (
  id text primary key,
  storage_key text not null,
  content_type text not null default 'image/png',
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_photo_shares_expires_at on public.photo_shares (expires_at);

alter table public.photo_shares enable row level security;
revoke all on public.photo_shares from anon, authenticated;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('qr-private','qr-private',false,12582912,array['image/png','image/jpeg'])
on conflict (id) do update set public=false;
