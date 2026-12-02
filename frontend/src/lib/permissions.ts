import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  Boxes,
  HandCoins,
  History,
  LayoutDashboard,
  Package,
  Printer,
  ScanLine,
  ShoppingBasket,
  Users,
} from 'lucide-react'
import type { RoleSlug } from '../types'

export interface NavItem {
  label: string
  icon: LucideIcon
  to: string
}

export interface NavSection {
  title: string
  items: NavItem[]
}

const ownerItems: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Manajemen Pengguna', icon: Users, to: '/users' },
  { label: 'Laporan Mingguan dan Bulanan', icon: BarChart3, to: '/reports' },
  { label: 'Manajemen Utang Piutang Pelanggan', icon: HandCoins, to: '/debts' },
]

const adminItems: NavItem[] = [
  { label: 'Manajemen Data Stok Barang', icon: Package, to: '/products' },
  { label: 'Mengelola Ketersediaan Stok', icon: Boxes, to: '/stock' },
  { label: 'Mengelola Pembelian Barang', icon: ShoppingBasket, to: '/purchases' },
  { label: 'Manajemen Pengguna', icon: Users, to: '/users' },
]

const cashierItems: NavItem[] = [
  { label: 'Melakukan Transaksi Penjualan', icon: ScanLine, to: '/sales' },
  { label: 'Mencetak Struk Pembayaran', icon: Printer, to: '/receipts' },
  { label: 'Melihat Riwayat Transaksi', icon: History, to: '/sales-history' },
]

export function navForRole(role: RoleSlug | null): NavSection[] {
  switch (role) {
    case 'owner':
      return [{ title: 'Menu Owner', items: ownerItems }]
    case 'admin':
      return [{ title: 'Menu Admin', items: adminItems }]
    case 'cashier':
      return [{ title: 'Menu Kasir', items: cashierItems }]
    default:
      return []
  }
}

export const ROUTE_ROLES: Record<string, RoleSlug[]> = {
  '/dashboard': ['owner'],
  '/reports': ['owner'],
  '/debts': ['owner'],
  '/users': ['owner', 'admin'],
  '/products': ['owner', 'admin'],
  '/stock': ['owner', 'admin'],
  '/purchases': ['owner', 'admin'],
  '/categories': ['owner', 'admin'],
  '/suppliers': ['owner', 'admin'],
  '/sales': ['cashier'],
  '/receipts': ['cashier'],
  '/sales-history': ['cashier'],
}

export const HOME_PATH: Record<RoleSlug, string> = {
  owner: '/dashboard',
  admin: '/products',
  cashier: '/sales',
}

export function isRoleSlug(value: string | null | undefined): value is RoleSlug {
  return value === 'owner' || value === 'admin' || value === 'cashier'
}

export function homePathForRole(role: RoleSlug | null): string {
  return role ? HOME_PATH[role] : '/login'
}

export function canAccessPath(role: RoleSlug | null, path: string): boolean {
  const allowed = ROUTE_ROLES[path]

  if (!allowed) {
    return false
  }

  return role !== null && allowed.includes(role)
}
