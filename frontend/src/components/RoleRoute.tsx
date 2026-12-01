import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { homePathForRole, isRoleSlug } from '../lib/permissions'
import type { RoleSlug } from '../types'

interface RoleRouteProps {
  roles: RoleSlug[]
}

export function RoleRoute({ roles }: RoleRouteProps) {
  const { user } = useAuth()
  const role = isRoleSlug(user?.role?.slug) ? user.role.slug : null

  if (!role) {
    return <Navigate to="/login" replace />
  }

  if (!roles.includes(role)) {
    return <Navigate to={homePathForRole(role)} replace />
  }

  return <Outlet />
}
