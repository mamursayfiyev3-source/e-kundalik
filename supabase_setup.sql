-- Bu buyruqni Supabase loyihangizdagi "SQL Editor" bo'limiga
-- nusxalab, "Run" tugmasini bosing. Bir marta bajarish yetarli.

create table if not exists kv_store (
  key text primary key,
  value text not null,
  updated_at timestamp with time zone default now()
);

alter table kv_store enable row level security;

-- Bu loyiha kichik guruh uchun ekanligi sababli, oddiylik uchun
-- hammaga o'qish/yozish ruxsati beriladi (anon key orqali).
-- Agar kelajakda xavfsizlikni kuchaytirmoqchi bo'lsangiz, bu qoidani
-- keyinroq torroq qilib o'zgartirish mumkin.
create policy "Public read" on kv_store for select using (true);
create policy "Public write" on kv_store for insert with check (true);
create policy "Public update" on kv_store for update using (true);
