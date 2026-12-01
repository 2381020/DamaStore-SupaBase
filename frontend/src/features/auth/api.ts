import { mapUser } from '../../lib/db'
import { supabase } from '../../lib/supabase'
import type { AuthResponse, User } from '../../types'

async function fetchProfile(id: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*, role:roles(*)')
    .eq('id', id)
    .maybeSingle()

  if (error) {
    throw error
  }

  return data ? mapUser(data) : null
}

export async function loginRequest(
  identifier: string,
  password: string,
): Promise<AuthResponse> {
  const trimmed = identifier.trim()
  let email = trimmed

  if (!trimmed.includes('@')) {
    const { data, error } = await supabase.rpc('email_for_login', {
      p_login: trimmed,
    })

    if (error) {
      throw error
    }

    if (!data) {
      throw new Error('Email/username atau password salah.')
    }

    email = data as string
  }

  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (authError) {
    throw authError
  }

  if (!authData.session) {
    throw new Error('Gagal membuat sesi login.')
  }

  const profile = await fetchProfile(authData.session.user.id)

  if (!profile) {
    await supabase.auth.signOut()
    throw new Error('Profil pengguna tidak ditemukan. Hubungi pemilik toko.')
  }

  if (!profile.is_active) {
    await supabase.auth.signOut()
    throw new Error('Akun Anda nonaktif. Hubungi pemilik toko.')
  }

  await supabase.rpc('touch_last_login')

  return {
    token: authData.session.access_token,
    user: profile,
  }
}

export async function logoutRequest(): Promise<void> {
  await supabase.auth.signOut()
}

export async function meRequest(): Promise<User> {
  const { data: authData, error: authError } = await supabase.auth.getUser()

  if (authError) {
    throw authError
  }

  if (!authData.user) {
    throw new Error('Sesi login tidak ditemukan.')
  }

  const profile = await fetchProfile(authData.user.id)

  if (!profile) {
    await supabase.auth.signOut()
    throw new Error('Profil pengguna tidak ditemukan. Hubungi pemilik toko.')
  }

  if (!profile.is_active) {
    await supabase.auth.signOut()
    throw new Error('Akun Anda nonaktif. Hubungi pemilik toko.')
  }

  return profile
}
