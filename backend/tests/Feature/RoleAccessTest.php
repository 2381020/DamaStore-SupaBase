<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RoleAccessTest extends TestCase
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

    private function makeCategory(): Category
    {
        return Category::create([
            'name' => 'Makanan',
            'slug' => 'makanan',
            'is_active' => true,
        ]);
    }

    public function test_only_three_official_roles_exist(): void
    {
        $this->assertSame(3, Role::count());
        $this->assertEqualsCanonicalizing(
            ['owner', 'admin', 'cashier'],
            Role::pluck('slug')->all(),
        );
        $this->assertDatabaseMissing('roles', ['slug' => 'warehouse']);
    }

    public function test_cashier_can_view_products_and_categories(): void
    {
        $this->actingAsRole(Role::CASHIER);
        $category = $this->makeCategory();
        Product::create([
            'category_id' => $category->id,
            'sku' => 'POS-1',
            'name' => 'Produk POS',
            'purchase_price' => 1000,
            'selling_price' => 2000,
        ]);

        $this->getJson('/api/v1/products')->assertOk();
        $this->getJson('/api/v1/categories')->assertOk();
    }

    public function test_cashier_cannot_view_or_manage_suppliers(): void
    {
        $this->actingAsRole(Role::CASHIER);

        $this->getJson('/api/v1/suppliers')->assertForbidden();
        $this->postJson('/api/v1/suppliers', ['name' => 'Supplier'])->assertForbidden();
    }

    public function test_cashier_cannot_create_or_modify_products(): void
    {
        $this->actingAsRole(Role::CASHIER);
        $category = $this->makeCategory();

        $this->postJson('/api/v1/products', [
            'category_id' => $category->id,
            'name' => 'Tidak Boleh',
            'purchase_price' => 1000,
            'selling_price' => 2000,
        ])->assertForbidden();
    }

    public function test_admin_can_manage_products_and_suppliers(): void
    {
        $this->actingAsRole(Role::ADMIN);
        $category = $this->makeCategory();

        $this->postJson('/api/v1/products', [
            'category_id' => $category->id,
            'name' => 'Produk Admin',
            'purchase_price' => 1000,
            'selling_price' => 2000,
        ])->assertCreated();

        $this->postJson('/api/v1/suppliers', ['name' => 'Supplier Admin'])
            ->assertCreated();

        $this->getJson('/api/v1/suppliers')->assertOk();
    }

    public function test_owner_has_full_management_access(): void
    {
        $this->actingAsRole(Role::OWNER);

        $this->getJson('/api/v1/products')->assertOk();
        $this->getJson('/api/v1/categories')->assertOk();
        $this->getJson('/api/v1/suppliers')->assertOk();
    }

    public function test_cashier_dashboard_is_limited_to_operational_data(): void
    {
        $this->actingAsRole(Role::CASHIER);
        $category = $this->makeCategory();
        Product::create([
            'category_id' => $category->id,
            'sku' => 'CASH-1',
            'name' => 'Produk Kasir',
            'purchase_price' => 10000,
            'selling_price' => 15000,
            'stock_quantity' => 1,
            'minimum_stock' => 5,
        ]);

        $response = $this->getJson('/api/v1/dashboard')->assertOk();

        $response->assertJsonPath('role', Role::CASHIER)
            ->assertJsonPath('stats.total_products', 1)
            ->assertJsonMissingPath('stats.low_stock_products')
            ->assertJsonMissingPath('stats.out_of_stock_products')
            ->assertJsonMissingPath('stats.inventory_value')
            ->assertJsonMissingPath('stats.total_suppliers')
            ->assertJsonMissingPath('stats.total_categories')
            ->assertJsonMissingPath('low_stock_products');
    }
}
