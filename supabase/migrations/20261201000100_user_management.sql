-- =============================================================================
-- DamaStore / Smart Store - Manajemen pengguna
-- Jalankan setelah 20261201000000_init_supabase.sql.
--
-- Aturan akses (ditegakkan di database):
--   Owner : membuat Admin/Kasir, mengubah role, mengaktifkan/menonaktifkan
--           Admin & Kasir. Tidak dapat membuat Owner atau mengubah akun Owner.
--   Admin : hanya membuat, mengedit, dan menonaktifkan akun Kasir.
--   Kasir : tidak memiliki akses manajemen pengguna.
-- =============================================================================

-- Semua perubahan profil hanya boleh lewat RPC di bawah. Cabut kebijakan update
-- langsung agar role tidak dapat dieskalasi lewat PostgREST.
drop policy if exists profiles_manage on public.profiles;

-- Pastikan signup publik tidak dapat memilih role dari metadata. Role hanya
-- dipercaya saat fungsi dijalankan langsung oleh postgres (seed / SQL Editor).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    v_role_slug text := 'cashier';
    v_role_id bigint;
begin
    if session_user in ('postgres', 'supabase_admin') then
        v_role_slug := coalesce(nullif(new.raw_user_meta_data->>'role', ''), 'cashier');
    end if;

    select id into v_role_id from public.roles where slug = v_role_slug;

    if v_role_id is null then
        select id into v_role_id from public.roles where slug = 'cashier';
    end if;

    insert into public.profiles (id, name, username, email, phone, role_id, is_active)
    values (
        new.id,
        coalesce(new.raw_user_meta_data->>'name', split_part(coalesce(new.email, 'user'), '@', 1)),
        nullif(new.raw_user_meta_data->>'username', ''),
        new.email,
        nullif(new.raw_user_meta_data->>'phone', ''),
        v_role_id,
        true
    )
    on conflict (id) do nothing;

    return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Daftar pengguna
-- ---------------------------------------------------------------------------
create or replace function public.admin_list_users()
returns table (
    user_id uuid,
    full_name text,
    username text,
    email text,
    phone text,
    role_slug text,
    is_active boolean,
    last_login_at timestamptz,
    created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
    v_actor_role text := case
        when session_user in ('postgres', 'supabase_admin') then 'owner'
        else public.current_role_slug()
    end;
begin
    if v_actor_role not in ('owner', 'admin') then
        raise exception 'Anda tidak memiliki akses untuk mengelola pengguna.';
    end if;

    return query
    select
        p.id,
        p.name,
        p.username,
        p.email,
        p.phone,
        r.slug,
        p.is_active,
        p.last_login_at,
        p.created_at
    from public.profiles p
    left join public.roles r on r.id = p.role_id
    where v_actor_role = 'owner'
       or (v_actor_role = 'admin' and r.slug = 'cashier')
    order by
        case r.slug when 'owner' then 1 when 'admin' then 2 else 3 end,
        p.name;
end;
$$;

-- ---------------------------------------------------------------------------
-- Buat pengguna baru (langsung dapat login)
-- ---------------------------------------------------------------------------
create or replace function public.admin_create_user(
    p_name text,
    p_username text,
    p_email text,
    p_password text,
    p_phone text,
    p_role_slug text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
    v_actor_role text := case
        when session_user in ('postgres', 'supabase_admin') then 'owner'
        else public.current_role_slug()
    end;
    v_user_id uuid := gen_random_uuid();
    v_role_id bigint;
    v_name text := btrim(coalesce(p_name, ''));
    v_username text := lower(btrim(coalesce(p_username, '')));
    v_email text := lower(btrim(coalesce(p_email, '')));
    v_phone text := nullif(btrim(coalesce(p_phone, '')), '');
    v_role text := lower(btrim(coalesce(p_role_slug, '')));
begin
    if v_actor_role not in ('owner', 'admin') then
        raise exception 'Anda tidak memiliki akses untuk mengelola pengguna.';
    end if;

    if v_role not in ('admin', 'cashier') then
        raise exception 'Role pengguna baru harus Admin atau Kasir.';
    end if;

    if v_actor_role = 'admin' and v_role <> 'cashier' then
        raise exception 'Admin hanya dapat membuat akun Kasir.';
    end if;

    if length(v_name) < 2 then
        raise exception 'Nama minimal 2 karakter.';
    end if;

    if v_username !~ '^[a-z0-9._-]{3,30}$' then
        raise exception 'Username 3-30 karakter dan hanya boleh berisi huruf kecil, angka, titik, garis bawah, atau strip.';
    end if;

    if v_email !~ '^[^@]+@[^@]+\.[^@]+$' or position(' ' in v_email) > 0 then
        raise exception 'Format email tidak valid.';
    end if;

    if length(coalesce(p_password, '')) < 6 then
        raise exception 'Password minimal 6 karakter.';
    end if;

    if v_phone is not null and length(v_phone) > 25 then
        raise exception 'Nomor telepon terlalu panjang.';
    end if;

    select id into v_role_id from public.roles where slug = v_role;

    if v_role_id is null then
        raise exception 'Role % tidak ditemukan.', v_role;
    end if;

    if exists (select 1 from public.profiles where lower(username) = v_username) then
        raise exception 'Username sudah dipakai.';
    end if;

    if exists (select 1 from auth.users where lower(email) = v_email) then
        raise exception 'Email sudah dipakai.';
    end if;

    insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change
    )
    values (
        '00000000-0000-0000-0000-000000000000',
        v_user_id,
        'authenticated',
        'authenticated',
        v_email,
        crypt(p_password, gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object('name', v_name, 'username', v_username, 'phone', v_phone, 'role', v_role),
        now(),
        now(),
        '',
        '',
        '',
        ''
    );

    insert into auth.identities (
        id, user_id, provider_id, identity_data, provider,
        last_sign_in_at, created_at, updated_at
    )
    values (
        gen_random_uuid(),
        v_user_id,
        v_user_id::text,
        jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true),
        'email',
        now(),
        now(),
        now()
    );

    insert into public.profiles (id, name, username, email, phone, role_id, is_active)
    values (v_user_id, v_name, v_username, v_email, v_phone, v_role_id, true)
    on conflict (id) do update
        set name = excluded.name,
            username = excluded.username,
            email = excluded.email,
            phone = excluded.phone,
            role_id = excluded.role_id,
            is_active = true,
            updated_at = now();

    return v_user_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Ubah data pengguna (termasuk role; hanya Owner yang boleh mengubah role)
-- ---------------------------------------------------------------------------
create or replace function public.admin_update_user(
    p_user_id uuid,
    p_name text,
    p_username text,
    p_email text,
    p_phone text,
    p_role_slug text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
    v_actor_role text := case
        when session_user in ('postgres', 'supabase_admin') then 'owner'
        else public.current_role_slug()
    end;
    v_target_role text;
    v_role_id bigint;
    v_name text := btrim(coalesce(p_name, ''));
    v_username text := lower(btrim(coalesce(p_username, '')));
    v_email text := lower(btrim(coalesce(p_email, '')));
    v_phone text := nullif(btrim(coalesce(p_phone, '')), '');
    v_role text;
begin
    if v_actor_role not in ('owner', 'admin') then
        raise exception 'Anda tidak memiliki akses untuk mengelola pengguna.';
    end if;

    if p_user_id is null then
        raise exception 'Pengguna tidak ditemukan.';
    end if;

    select r.slug into v_target_role
    from public.profiles p
    left join public.roles r on r.id = p.role_id
    where p.id = p_user_id;

    if not found then
        raise exception 'Pengguna tidak ditemukan.';
    end if;

    if v_target_role = 'owner' then
        raise exception 'Akun Owner tidak dapat diubah.';
    end if;

    if v_actor_role = 'admin' and v_target_role is distinct from 'cashier' then
        raise exception 'Admin hanya dapat mengelola akun Kasir.';
    end if;

    v_role := lower(btrim(coalesce(p_role_slug, v_target_role)));

    if v_role not in ('admin', 'cashier') then
        raise exception 'Role harus Admin atau Kasir.';
    end if;

    if v_actor_role = 'admin' and v_role <> 'cashier' then
        raise exception 'Admin tidak dapat mengubah role akun Kasir.';
    end if;

    if length(v_name) < 2 then
        raise exception 'Nama minimal 2 karakter.';
    end if;

    if v_username !~ '^[a-z0-9._-]{3,30}$' then
        raise exception 'Username 3-30 karakter dan hanya boleh berisi huruf kecil, angka, titik, garis bawah, atau strip.';
    end if;

    if v_email !~ '^[^@]+@[^@]+\.[^@]+$' or position(' ' in v_email) > 0 then
        raise exception 'Format email tidak valid.';
    end if;

    if v_phone is not null and length(v_phone) > 25 then
        raise exception 'Nomor telepon terlalu panjang.';
    end if;

    select id into v_role_id from public.roles where slug = v_role;

    if v_role_id is null then
        raise exception 'Role % tidak ditemukan.', v_role;
    end if;

    if exists (
        select 1 from public.profiles
        where lower(username) = v_username and id <> p_user_id
    ) then
        raise exception 'Username sudah dipakai.';
    end if;

    if exists (
        select 1 from auth.users
        where lower(email) = v_email and id <> p_user_id
    ) then
        raise exception 'Email sudah dipakai.';
    end if;

    update auth.users
    set email = v_email,
        email_confirmed_at = coalesce(email_confirmed_at, now()),
        raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
            || jsonb_build_object(
                'name', v_name,
                'username', v_username,
                'phone', v_phone,
                'role', v_role
            ),
        updated_at = now()
    where id = p_user_id;

    update auth.identities
    set identity_data = jsonb_set(
            coalesce(identity_data, '{}'::jsonb),
            '{email}',
            to_jsonb(v_email),
            true
        ),
        updated_at = now()
    where user_id = p_user_id and provider = 'email';

    update public.profiles
    set name = v_name,
        username = v_username,
        email = v_email,
        phone = v_phone,
        role_id = v_role_id,
        updated_at = now()
    where id = p_user_id;

    return p_user_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Aktifkan / nonaktifkan pengguna
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_user_active(
    p_user_id uuid,
    p_is_active boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
    v_actor_role text := case
        when session_user in ('postgres', 'supabase_admin') then 'owner'
        else public.current_role_slug()
    end;
    v_target_role text;
begin
    if v_actor_role not in ('owner', 'admin') then
        raise exception 'Anda tidak memiliki akses untuk mengelola pengguna.';
    end if;

    select r.slug into v_target_role
    from public.profiles p
    left join public.roles r on r.id = p.role_id
    where p.id = p_user_id;

    if not found then
        raise exception 'Pengguna tidak ditemukan.';
    end if;

    if v_target_role = 'owner' then
        raise exception 'Akun Owner tidak dapat diubah statusnya.';
    end if;

    if v_actor_role = 'admin' then
        if v_target_role is distinct from 'cashier' then
            raise exception 'Admin hanya dapat mengelola akun Kasir.';
        end if;

        if p_is_active then
            raise exception 'Admin hanya dapat menonaktifkan akun Kasir.';
        end if;
    end if;

    update public.profiles
    set is_active = p_is_active,
        updated_at = now()
    where id = p_user_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Hak eksekusi
-- ---------------------------------------------------------------------------
revoke all on function public.admin_list_users() from public;
grant execute on function public.admin_list_users() to authenticated;

revoke all on function public.admin_create_user(text, text, text, text, text, text) from public;
grant execute on function public.admin_create_user(text, text, text, text, text, text) to authenticated;

revoke all on function public.admin_update_user(uuid, text, text, text, text, text) from public;
grant execute on function public.admin_update_user(uuid, text, text, text, text, text) to authenticated;

revoke all on function public.admin_set_user_active(uuid, boolean) from public;
grant execute on function public.admin_set_user_active(uuid, boolean) to authenticated;

-- Contoh membuat akun dari SQL Editor (dijalankan sebagai postgres, langsung
-- dapat login dengan username/email + password):
--
-- select public.admin_create_user(
--     'Kasir Baru',
--     'kasir2',
--     'kasir2@damastore.test',
--     'password123',
--     '081234567890',
--     'cashier'
-- );
