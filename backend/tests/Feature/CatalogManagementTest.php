<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\Role;
use App\Models\Supplier;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CatalogManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
    }

    private function actingAsRole(string $role): User
    {
        $user = User::factory()->create([
            'role_id' => Role::where('slug', $role)->value('id'),
            'is_active' => true,
        ]);

        Sanctum::actingAs($user);

        return $user;
    }

    private function makeCategory(string $name = 'Makanan'): Category
    {
        return Category::create([
            'name' => $name,
            'slug' => strtolower($name),
            'is_active' => true,
        ]);
    }

    public function test_owner_can_create_category(): void
    {
        $this->actingAsRole(Role::OWNER);

        $this->postJson('/api/v1/categories', [
            'name' => 'Minuman Ringan',
            'description' => 'Aneka minuman.',
        ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Minuman Ringan')
            ->assertJsonPath('data.slug', 'minuman-ringan');

        $this->assertDatabaseHas('categories', ['slug' => 'minuman-ringan']);
    }

    public function test_cashier_cannot_create_category(): void
    {
        $this->actingAsRole(Role::CASHIER);

        $this->postJson('/api/v1/categories', ['name' => 'Dilarang'])
            ->assertForbidden();
    }

    public function test_admin_can_create_supplier(): void
    {
        $this->actingAsRole(Role::ADMIN);

        $this->postJson('/api/v1/suppliers', [
            'name' => 'PT Contoh Sejahtera',
            'contact_person' => 'Andi',
            'phone' => '021-123456',
        ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'PT Contoh Sejahtera');
    }

    public function test_cashier_cannot_access_suppliers(): void
    {
        $this->actingAsRole(Role::CASHIER);

        $this->getJson('/api/v1/suppliers')->assertForbidden();
        $this->postJson('/api/v1/suppliers', ['name' => 'Tidak Boleh'])->assertForbidden();
    }

    public function test_product_gets_generated_sku_when_blank(): void
    {
        $this->actingAsRole(Role::ADMIN);
        $category = $this->makeCategory();

        $response = $this->postJson('/api/v1/products', [
            'category_id' => $category->id,
            'name' => 'Kopi Sachet',
            'purchase_price' => 1500,
            'selling_price' => 2000,
        ])->assertCreated();

        $this->assertStringStartsWith('SKU-', $response->json('data.sku'));
    }

    public function test_duplicate_sku_is_rejected(): void
    {
        $this->actingAsRole(Role::ADMIN);
        $category = $this->makeCategory();

        Product::create([
            'category_id' => $category->id,
            'sku' => 'DUP-001',
            'name' => 'Produk Lama',
            'purchase_price' => 1000,
            'selling_price' => 2000,
        ]);

        $this->postJson('/api/v1/products', [
            'category_id' => $category->id,
            'sku' => 'DUP-001',
            'name' => 'Produk Baru',
            'purchase_price' => 1000,
            'selling_price' => 2000,
        ])->assertStatus(422)->assertJsonValidationErrors('sku');
    }

    public function test_categories_index_is_paginated(): void
    {
        $this->actingAsRole(Role::CASHIER);
        $this->makeCategory('Makanan');
        $this->makeCategory('Minuman');

        $this->getJson('/api/v1/categories?per_page=1')
            ->assertOk()
            ->assertJsonStructure(['data', 'links', 'meta' => ['current_page', 'per_page', 'total']])
            ->assertJsonPath('meta.per_page', 1);
    }

    public function test_low_stock_filter_returns_only_low_stock_products(): void
    {
        $this->actingAsRole(Role::CASHIER);
        $category = $this->makeCategory();

        Product::create([
            'category_id' => $category->id, 'sku' => 'LOW-1', 'name' => 'Stok Rendah',
            'purchase_price' => 1000, 'selling_price' => 2000,
            'stock_quantity' => 2, 'minimum_stock' => 10,
        ]);
        Product::create([
            'category_id' => $category->id, 'sku' => 'OK-1', 'name' => 'Stok Aman',
            'purchase_price' => 1000, 'selling_price' => 2000,
            'stock_quantity' => 50, 'minimum_stock' => 10,
        ]);

        $response = $this->getJson('/api/v1/products?low_stock=1')->assertOk();

        $this->assertCount(1, $response->json('data'));
        $this->assertSame('LOW-1', $response->json('data.0.sku'));
        $this->assertTrue($response->json('data.0.is_low_stock'));
    }

public function test_owner_can_access_low_stock_alert(): void
{
    $this->actingAsRole(Role::OWNER);

    $response = $this->getJson('/api/v1/products/low-stock');

    $response->assertOk();
}

    public function test_admin_can_access_low_stock_alert(): void
    {
        $this->actingAsRole(Role::ADMIN);

        $category = $this->makeCategory();
        Product::create([
            'category_id' => $category->id, 'sku' => 'LOW-1', 'name' => 'Stok Rendah',
            'purchase_price' => 1000, 'selling_price' => 2000,
            'stock_quantity' => 2, 'minimum_stock' => 10,
        ]);

        $response = $this->getJson('/api/v1/products/low-stock')->assertOk();

        $this->assertCount(1, $response->json('data'));
        $this->assertSame('LOW-1', $response->json('data.0.sku'));
    }

    public function test_cashier_cannot_access_low_stock_alert(): void
    {
        $this->actingAsRole(Role::CASHIER);

        $category = $this->makeCategory();
        Product::create([
            'category_id' => $category->id, 'sku' => 'LOW-1', 'name' => 'Stok Rendah',
            'purchase_price' => 1000, 'selling_price' => 2000,
            'stock_quantity' => 2, 'minimum_stock' => 10,
        ]);

        $response = $this->getJson('/api/v1/products/low-stock')->assertForbidden();
    }

    public function test_product_stock_zero_is_out_of_stock(): void
    {
        $this->actingAsRole(Role::OWNER);
        $category = $this->makeCategory();

        Product::create([
            'category_id' => $category->id, 'sku' => 'OUT-1', 'name' => 'Stok Habis',
            'purchase_price' => 1000, 'selling_price' => 2000,
            'stock_quantity' => 0, 'minimum_stock' => 5,
        ]);

        $response = $this->getJson('/api/v1/products/low-stock')->assertOk();

        $this->assertCount(1, $response->json('data'));
        $this->assertSame('OUT-1', $response->json('data.0.sku'));
        $this->assertTrue($response->json('data.0.is_low_stock'));
    }

    public function test_product_below_minimum_is_low_stock(): void
    {
        $this->actingAsRole(Role::OWNER);
        $category = $this->makeCategory();

        Product::create([
            'category_id' => $category->id, 'sku' => 'LOW-1', 'name' => 'Stok Menipis',
            'purchase_price' => 1000, 'selling_price' => 2000,
            'stock_quantity' => 3, 'minimum_stock' => 10,
        ]);

        $response = $this->getJson('/api/v1/products/low-stock')->assertOk();

        $this->assertCount(1, $response->json('data'));
        $this->assertSame('LOW-1', $response->json('data.0.sku'));
        $this->assertTrue($response->json('data.0.is_low_stock'));
    }

    public function test_product_above_minimum_not_in_low_stock(): void
    {
        $this->actingAsRole(Role::OWNER);
        $category = $this->makeCategory();

        Product::create([
            'category_id' => $category->id, 'sku' => 'OK-1', 'name' => 'Stok Aman',
            'purchase_price' => 1000, 'selling_price' => 2000,
            'stock_quantity' => 50, 'minimum_stock' => 10,
        ]);

        $response = $this->getJson('/api/v1/products/low-stock')->assertOk();

        $this->assertCount(0, $response->json('data'));
    }

    public function test_category_with_products_cannot_be_deleted(): void
    {
        $this->actingAsRole(Role::OWNER);
        $category = $this->makeCategory();

        Product::create([
            'category_id' => $category->id, 'sku' => 'CAT-1', 'name' => 'Produk',
            'purchase_price' => 1000, 'selling_price' => 2000,
        ]);

        $this->deleteJson("/api/v1/categories/{$category->id}")
            ->assertStatus(422);

        $this->assertDatabaseHas('categories', ['id' => $category->id, 'deleted_at' => null]);
    }

    public function test_admin_dashboard_returns_management_stats(): void
    {
        $this->actingAsRole(Role::ADMIN);
        $category = $this->makeCategory();
        Supplier::create(['name' => 'Supplier A']);
        Product::create([
            'category_id' => $category->id, 'sku' => 'DASH-1', 'name' => 'Produk Dashboard',
            'purchase_price' => 10000, 'selling_price' => 15000,
            'stock_quantity' => 1, 'minimum_stock' => 5,
        ]);

        $this->getJson('/api/v1/dashboard')
            ->assertOk()
            ->assertJsonPath('role', Role::ADMIN)
            ->assertJsonPath('stats.total_products', 1)
            ->assertJsonPath('stats.total_categories', 1)
            ->assertJsonPath('stats.total_suppliers', 1)
            ->assertJsonPath('stats.low_stock_products', 1)
            ->assertJsonPath('stats.inventory_value', 10000)
            ->assertJsonStructure(['stats' => ['inventory_value'], 'low_stock_products']);
    }
}
