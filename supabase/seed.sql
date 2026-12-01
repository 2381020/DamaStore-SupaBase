-- =============================================================================
-- DamaStore / Smart Store - Seed data untuk Supabase
-- Jalankan SETELAH supabase/migrations/20261201000000_init_supabase.sql.
--
-- Akun demo (password: password):
--   owner  / owner@damastore.test
--   admin  / admin@damastore.test
--   kasir  / kasir@damastore.test
-- Login bisa memakai username atau email.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;
set search_path = public, extensions;

-- ---------------------------------------------------------------------------
-- Roles
-- ---------------------------------------------------------------------------
insert into public.roles (slug, name, description) values
    ('owner', 'Owner', 'Akses penuh terhadap seluruh sistem.'),
    ('admin', 'Admin', 'Mengelola produk, stok, pembelian, supplier, dan pelanggan.'),
    ('cashier', 'Kasir', 'Melakukan transaksi penjualan, pembayaran, dan retur.')
on conflict (slug) do update
    set name = excluded.name,
        description = excluded.description;

-- ---------------------------------------------------------------------------
-- User demo (Supabase Auth). Trigger handle_new_user membuat profil otomatis.
-- ---------------------------------------------------------------------------
insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
)
values
    (
        '00000000-0000-0000-0000-000000000000',
        '11111111-1111-1111-1111-111111111111',
        'authenticated', 'authenticated', 'owner@damastore.test',
        extensions.crypt('password', extensions.gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"name":"Owner DamaStore","role":"owner","username":"owner"}'::jsonb,
        now(), now(), '', '', '', ''
    ),
    (
        '00000000-0000-0000-0000-000000000000',
        '22222222-2222-2222-2222-222222222222',
        'authenticated', 'authenticated', 'admin@damastore.test',
        extensions.crypt('password', extensions.gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"name":"Admin DamaStore","role":"admin","username":"admin"}'::jsonb,
        now(), now(), '', '', '', ''
    ),
    (
        '00000000-0000-0000-0000-000000000000',
        '33333333-3333-3333-3333-333333333333',
        'authenticated', 'authenticated', 'kasir@damastore.test',
        extensions.crypt('password', extensions.gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"name":"Kasir DamaStore","role":"cashier","username":"kasir"}'::jsonb,
        now(), now(), '', '', '', ''
    )
on conflict do nothing;

insert into auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
values
    (
        gen_random_uuid(),
        '11111111-1111-1111-1111-111111111111',
        '11111111-1111-1111-1111-111111111111',
        '{"sub":"11111111-1111-1111-1111-111111111111","email":"owner@damastore.test","email_verified":true}'::jsonb,
        'email', now(), now(), now()
    ),
    (
        gen_random_uuid(),
        '22222222-2222-2222-2222-222222222222',
        '22222222-2222-2222-2222-222222222222',
        '{"sub":"22222222-2222-2222-2222-222222222222","email":"admin@damastore.test","email_verified":true}'::jsonb,
        'email', now(), now(), now()
    ),
    (
        gen_random_uuid(),
        '33333333-3333-3333-3333-333333333333',
        '33333333-3333-3333-3333-333333333333',
        '{"sub":"33333333-3333-3333-3333-333333333333","email":"kasir@damastore.test","email_verified":true}'::jsonb,
        'email', now(), now(), now()
    )
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Kategori
-- ---------------------------------------------------------------------------
insert into public.categories (name, slug, description, is_active) values
    ('Makanan', 'makanan', 'Produk makanan kemasan dan siap saji.', true),
    ('Minuman', 'minuman', 'Minuman kemasan dan sachet.', true),
    ('Sembako', 'sembako', 'Kebutuhan pokok sehari-hari.', true),
    ('Peralatan Rumah', 'peralatan-rumah', 'Peralatan dan kebutuhan rumah tangga.', true),
    ('Kebutuhan Bayi', 'kebutuhan-bayi', 'Produk untuk ibu dan bayi.', true)
on conflict (slug) do update
    set name = excluded.name,
        description = excluded.description,
        is_active = excluded.is_active;

-- ---------------------------------------------------------------------------
-- Supplier
-- ---------------------------------------------------------------------------
insert into public.suppliers (name, contact_person, phone, email, is_active) values
    ('PT Sumber Makmur', 'Budi Santoso', '021-5551001', 'sales@sumbermakmur.test', true),
    ('CV Aneka Jaya', 'Siti Aminah', '021-5551002', 'order@anekajaya.test', true),
    ('UD Berkah Abadi', 'Agus Wijaya', '021-5551003', 'info@berkahabadi.test', true)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Produk
-- ---------------------------------------------------------------------------
insert into public.products (
    category_id, sku, barcode, name, brand, purchase_price, selling_price,
    unit, stock_quantity, minimum_stock, is_active
)
select
    c.id, v.sku, v.barcode, v.name, v.brand, v.purchase_price, v.selling_price,
    v.unit, v.stock_quantity, v.minimum_stock, true
from (
    values
        ('makanan', 'MKN-0001', '8991001000011', 'Indomie Goreng', 'Indofood', 2500, 3500, 'pcs', 5, 10),
        ('makanan', 'MKN-0002', '8991001000028', 'Biskuit Roma Kelapa', 'Mayora', 8500, 11000, 'pack', 40, 15),
        ('minuman', 'MNM-0001', '8992002000012', 'Aqua 600ml', 'Danone', 3000, 4000, 'botol', 60, 24),
        ('minuman', 'MNM-0002', '8992002000029', 'Teh Pucuk 350ml', 'Ultrajaya', 3500, 5000, 'botol', 8, 12),
        ('sembako', 'SMK-0001', '8993003000013', 'Beras Premium 5kg', 'Pandan Wangi', 60000, 72000, 'karung', 20, 10),
        ('sembako', 'SMK-0002', '8993003000020', 'Minyak Goreng 2L', 'Bimoli', 32000, 38500, 'pouch', 3, 8),
        ('sembako', 'SMK-0003', '8993003000037', 'Gula Pasir 1kg', 'Gulaku', 14000, 17000, 'pack', 25, 10),
        ('peralatan-rumah', 'PRT-0001', '8994004000014', 'Sabun Cuci Piring 800ml', 'Sunlight', 14000, 18000, 'botol', 18, 6),
        ('peralatan-rumah', 'PRT-0002', '8994004000021', 'Deterjen Bubuk 1kg', 'Rinso', 22000, 27000, 'pack', 4, 6),
        ('kebutuhan-bayi', 'BYI-0001', '8995005000015', 'Pampers M40', 'Pampers', 78000, 92000, 'pack', 12, 5)
) as v(category_slug, sku, barcode, name, brand, purchase_price, selling_price, unit, stock_quantity, minimum_stock)
join public.categories c on c.slug = v.category_slug
on conflict (sku) do update
    set name = excluded.name,
        barcode = excluded.barcode,
        brand = excluded.brand,
        purchase_price = excluded.purchase_price,
        selling_price = excluded.selling_price,
        unit = excluded.unit,
        stock_quantity = excluded.stock_quantity,
        minimum_stock = excluded.minimum_stock,
        is_active = excluded.is_active;
