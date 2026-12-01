import { api } from '../../lib/api'
import type { AuthResponse, ResourceResponse, User } from '../../types'

export async function loginRequest(
  identifier: string,
  password: string,
): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login', {
    login: identifier,
    password,
  })

  return data
}

export async function logoutRequest(): Promise<void> {
  await api.post('/auth/logout')
}

export async function meRequest(): Promise<User> {
  const { data } = await api.get<ResourceResponse<User>>('/auth/me')
  return data.data
}
