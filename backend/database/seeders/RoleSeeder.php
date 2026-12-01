<?php

namespace Database\Seeders;

use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            [Role::OWNER, 'Owner', 'Akses penuh terhadap seluruh sistem.'],
            [Role::ADMIN, 'Admin', 'Mengelola produk, stok, pembelian, supplier, dan pelanggan.'],
            [Role::CASHIER, 'Kasir', 'Melakukan transaksi penjualan, pembayaran, dan retur.'],
        ];

        foreach ($roles as [$slug, $name, $description]) {
            Role::updateOrCreate(
                ['slug' => $slug],
                ['name' => $name, 'description' => $description],
            );
        }
    }
}
