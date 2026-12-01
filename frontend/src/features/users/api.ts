import type { DbRow } from '../../lib/db'
import { isRoleSlug } from '../../lib/permissions'
import { supabase } from '../../lib/supabase'
import type { ManagedRole, ManagedUser } from '../../types'

export interface UserInput {
  name: string
  username: string
  email: string
  phone: string
  password: string
  role_slug: ManagedRole
}

function mapManagedUser(row: DbRow): ManagedUser {
  const role = row.role_slug

  return {
    id: row.user_id,
    name: row.full_name ?? '',
    username: row.username ?? null,
    email: row.email ?? '',
    phone: row.phone ?? null,
    role_slug: isRoleSlug(role) ? role : 'cashier',
    is_active: Boolean(row.is_active),
    last_login_at: row.last_login_at ?? null,
    created_at: row.created_at,
  }
}

export async function listUsers(): Promise<ManagedUser[]> {
  const { data, error } = await supabase.rpc('admin_list_users')

  if (error) {
    throw error
  }

  return ((data ?? []) as DbRow[]).map((row) => mapManagedUser(row))
}

export async function createUser(input: UserInput): Promise<string> {
  const { data, error } = await supabase.rpc('admin_create_user', {
    p_name: input.name,
    p_username: input.username,
    p_email: input.email,
    p_password: input.password,
    p_phone: input.phone,
    p_role_slug: input.role_slug,
  })

  if (error) {
    throw error
  }

  return data as string
}

export async function updateUser(id: string, input: UserInput): Promise<string> {
  const { data, error } = await supabase.rpc('admin_update_user', {
    p_user_id: id,
    p_name: input.name,
    p_username: input.username,
    p_email: input.email,
    p_phone: input.phone,
    p_role_slug: input.role_slug,
  })

  if (error) {
    throw error
  }

  return data as string
}

export async function setUserActive(id: string, isActive: boolean): Promise<void> {
  const { error } = await supabase.rpc('admin_set_user_active', {
    p_user_id: id,
    p_is_active: isActive,
  })

  if (error) {
    throw error
  }
}
