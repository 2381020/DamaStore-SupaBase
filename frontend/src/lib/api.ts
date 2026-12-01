interface SupabaseErrorLike {
  message?: string
  error_description?: string
  details?: string
  hint?: string
  code?: string
}

function friendlyMessage(message: string): string {
  const lower = message.toLowerCase()

  if (message === 'Invalid login credentials') {
    return 'Email/username atau password salah.'
  }

  if (lower.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Hubungi pemilik toko.'
  }

  if (lower.includes('failed to fetch') || lower.includes('fetch failed') || lower.includes('networkerror')) {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.'
  }

  if (message.includes('duplicate key value violates unique constraint')) {
    if (message.includes('products_sku_key')) {
      return 'SKU sudah dipakai produk lain.'
    }
    if (message.includes('products_barcode_key')) {
      return 'Barcode sudah dipakai produk lain.'
    }
    if (message.includes('categories_slug_key')) {
      return 'Nama kategori sudah dipakai. Gunakan nama lain.'
    }
    if (message.includes('profiles_username_lower_key')) {
      return 'Username sudah dipakai.'
    }
    if (message.includes('users_email') || message.includes('identities_email')) {
      return 'Email sudah dipakai.'
    }
    return 'Data sudah ada. Gunakan nilai yang berbeda.'
  }

  if (lower.includes('violates foreign key constraint')) {
    if (message.includes('products_category_id_fkey')) {
      return 'Kategori masih memiliki produk dan tidak dapat dihapus. Nonaktifkan kategori ini sebagai gantinya.'
    }
    return 'Data masih terhubung dengan data lain sehingga tidak dapat dihapus.'
  }

  if (lower.includes('permission denied') || lower.includes('row-level security')) {
    return 'Anda tidak memiliki akses untuk melakukan aksi ini.'
  }

  if (lower.includes('row level security')) {
    return 'Anda tidak memiliki akses untuk melakukan aksi ini.'
  }

  return message
}

export function apiErrorMessage(error: unknown): string {
  if (!error) {
    return 'Terjadi kesalahan. Silakan coba lagi.'
  }

  if (typeof error === 'string') {
    return friendlyMessage(error)
  }

  if (error instanceof Error) {
    return friendlyMessage(error.message)
  }

  const candidate = error as SupabaseErrorLike
  const message = candidate.message ?? candidate.error_description ?? candidate.details

  if (message) {
    return friendlyMessage(message)
  }

  return 'Terjadi kesalahan. Silakan coba lagi.'
}
