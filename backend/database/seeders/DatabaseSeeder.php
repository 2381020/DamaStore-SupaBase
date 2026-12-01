<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\Role;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $this->call(RoleSeeder::class);

        $roles = Role::pluck('id', 'slug');

        $users = [
            ['name' => 'Owner DamaStore', 'username' => 'owner', 'email' => 'owner@damastore.test', 'role' => Role::OWNER],
            ['name' => 'Admin DamaStore', 'username' => 'admin', 'email' => 'admin@damastore.test', 'role' => Role::ADMIN],
            ['name' => 'Kasir DamaStore', 'username' => 'kasir', 'email' => 'kasir@damastore.test', 'role' => Role::CASHIER],
        ];

        foreach ($users as $user) {
            User::updateOrCreate(
                ['email' => $user['email']],
                [
                    'name' => $user['name'],
                    'username' => $user['username'],
                    'password' => 'password',
                    'role_id' => $roles[$user['role']],
                    'is_active' => true,
                ],
            );
        }

        $categories = collect([
            'Makanan' => 'Produk makanan kemasan dan siap saji.',
            'Minuman' => 'Minuman kemasan dan sachet.',
            'Sembako' => 'Kebutuhan pokok sehari-hari.',
            'Peralatan Rumah' => 'Peralatan dan kebutuhan rumah tangga.',
            'Kebutuhan Bayi' => 'Produk untuk ibu dan bayi.',
        ])->map(fn (string $description, string $name) => Category::updateOrCreate(
            ['slug' => Str::slug($name)],
            ['name' => $name, 'description' => $description, 'is_active' => true],
        ));

        $suppliers = collect([
            ['name' => 'PT Sumber Makmur', 'contact_person' => 'Budi Santoso', 'phone' => '021-5551001', 'email' => 'sales@sumbermakmur.test'],
            ['name' => 'CV Aneka Jaya', 'contact_person' => 'Siti Aminah', 'phone' => '021-5551002', 'email' => 'order@anekajaya.test'],
            ['name' => 'UD Berkah Abadi', 'contact_person' => 'Agus Wijaya', 'phone' => '021-5551003', 'email' => 'info@berkahabadi.test'],
        ])->map(fn (array $data) => Supplier::updateOrCreate(['name' => $data['name']], $data + ['is_active' => true]));

        $products = [
            ['category' => 'Makanan', 'sku' => 'MKN-0001', 'barcode' => '8991001000011', 'name' => 'Indomie Goreng', 'brand' => 'Indofood', 'purchase_price' => 2500, 'selling_price' => 3500, 'unit' => 'pcs', 'stock_quantity' => 5, 'minimum_stock' => 10],
            ['category' => 'Makanan', 'sku' => 'MKN-0002', 'barcode' => '8991001000028', 'name' => 'Biskuit Roma Kelapa', 'brand' => 'Mayora', 'purchase_price' => 8500, 'selling_price' => 11000, 'unit' => 'pack', 'stock_quantity' => 40, 'minimum_stock' => 15],
            ['category' => 'Minuman', 'sku' => 'MNM-0001', 'barcode' => '8992002000012', 'name' => 'Aqua 600ml', 'brand' => 'Danone', 'purchase_price' => 3000, 'selling_price' => 4000, 'unit' => 'botol', 'stock_quantity' => 60, 'minimum_stock' => 24],
            ['category' => 'Minuman', 'sku' => 'MNM-0002', 'barcode' => '8992002000029', 'name' => 'Teh Pucuk 350ml', 'brand' => 'Ultrajaya', 'purchase_price' => 3500, 'selling_price' => 5000, 'unit' => 'botol', 'stock_quantity' => 8, 'minimum_stock' => 12],
            ['category' => 'Sembako', 'sku' => 'SMK-0001', 'barcode' => '8993003000013', 'name' => 'Beras Premium 5kg', 'brand' => 'Pandan Wangi', 'purchase_price' => 60000, 'selling_price' => 72000, 'unit' => 'karung', 'stock_quantity' => 20, 'minimum_stock' => 10],
            ['category' => 'Sembako', 'sku' => 'SMK-0002', 'barcode' => '8993003000020', 'name' => 'Minyak Goreng 2L', 'brand' => 'Bimoli', 'purchase_price' => 32000, 'selling_price' => 38500, 'unit' => 'pouch', 'stock_quantity' => 3, 'minimum_stock' => 8],
            ['category' => 'Sembako', 'sku' => 'SMK-0003', 'barcode' => '8993003000037', 'name' => 'Gula Pasir 1kg', 'brand' => 'Gulaku', 'purchase_price' => 14000, 'selling_price' => 17000, 'unit' => 'pack', 'stock_quantity' => 25, 'minimum_stock' => 10],
            ['category' => 'Peralatan Rumah', 'sku' => 'PRT-0001', 'barcode' => '8994004000014', 'name' => 'Sabun Cuci Piring 800ml', 'brand' => 'Sunlight', 'purchase_price' => 14000, 'selling_price' => 18000, 'unit' => 'botol', 'stock_quantity' => 18, 'minimum_stock' => 6],
            ['category' => 'Peralatan Rumah', 'sku' => 'PRT-0002', 'barcode' => '8994004000021', 'name' => 'Deterjen Bubuk 1kg', 'brand' => 'Rinso', 'purchase_price' => 22000, 'selling_price' => 27000, 'unit' => 'pack', 'stock_quantity' => 4, 'minimum_stock' => 6],
            ['category' => 'Kebutuhan Bayi', 'sku' => 'BYI-0001', 'barcode' => '8995005000015', 'name' => 'Pampers M40', 'brand' => 'Pampers', 'purchase_price' => 78000, 'selling_price' => 92000, 'unit' => 'pack', 'stock_quantity' => 12, 'minimum_stock' => 5],
        ];

        foreach ($products as $row) {
            Product::updateOrCreate(
                ['sku' => $row['sku']],
                [
                    'category_id' => $categories[$row['category']]->id,
                    'barcode' => $row['barcode'],
                    'name' => $row['name'],
                    'brand' => $row['brand'],
                    'purchase_price' => $row['purchase_price'],
                    'selling_price' => $row['selling_price'],
                    'unit' => $row['unit'],
                    'stock_quantity' => $row['stock_quantity'],
                    'minimum_stock' => $row['minimum_stock'],
                    'is_active' => true,
                ],
            );
        }
    }
}
