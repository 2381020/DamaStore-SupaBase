<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\CustomerDebt;
use App\Models\Product;
use App\Models\Role;
use App\Models\Sale;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RoleMenuAccessTest extends TestCase
{
    use RefreshDatabase;

    private Category $category;

    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);

        $this->category = Category::create([
            'name' => 'Makanan',
            'slug' => 'makanan',
            'is_active' => true,
        ]);

        $this->product = Product::create([
            'category_id' => $this->category->id,
            'sku' => 'TEST-1',
            'name' => 'Produk Uji',
            'purchase_price' => 2000,
            'selling_price' => 3000,
            'unit' => 'pcs',
            'stock_quantity' => 20,
            'minimum_stock' => 5,
            'is_active' => true,
        ]);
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

    public function test_owner_can_access_reports_and_debts_only(): void
    {
        $this->actingAsRole(Role::OWNER);

        $this->getJson('/api/v1/reports')->assertOk();
        $this->getJson('/api/v1/debts')->assertOk();

        $this->getJson('/api/v1/purchases')->assertForbidden();
        $this->getJson('/api/v1/sales')->assertForbidden();
    }

    public function test_admin_can_access_purchases_only(): void
    {
        $this->actingAsRole(Role::ADMIN);

        $this->getJson('/api/v1/purchases')->assertOk();

        $this->getJson('/api/v1/reports')->assertForbidden();
        $this->getJson('/api/v1/debts')->assertForbidden();
        $this->getJson('/api/v1/sales')->assertForbidden();
    }

    public function test_cashier_can_access_sales_only(): void
    {
        $this->actingAsRole(Role::CASHIER);

        $this->getJson('/api/v1/sales')->assertOk();

        $this->getJson('/api/v1/reports')->assertForbidden();
        $this->getJson('/api/v1/purchases')->assertForbidden();
        $this->getJson('/api/v1/debts')->assertForbidden();
    }

    public function test_cashier_can_create_sale_and_stock_is_reduced(): void
    {
        $this->actingAsRole(Role::CASHIER);

        $response = $this->postJson('/api/v1/sales', [
            'paid_amount' => 10000,
            'payment_method' => 'cash',
            'items' => [
                ['product_id' => $this->product->id, 'quantity' => 3],
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.total', '9000.00');

        $this->assertSame(17, $this->product->refresh()->stock_quantity);
        $this->assertSame(1, Sale::count());
    }

    public function test_admin_can_create_purchase_and_stock_is_increased(): void
    {
        $this->actingAsRole(Role::ADMIN);

        $response = $this->postJson('/api/v1/purchases', [
            'purchased_at' => now()->toDateString(),
            'items' => [
                ['product_id' => $this->product->id, 'quantity' => 5, 'unit_cost' => 2000],
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.total', '10000.00');

        $this->assertSame(25, $this->product->refresh()->stock_quantity);
    }

    public function test_owner_can_create_customer_debt(): void
    {
        $this->actingAsRole(Role::OWNER);

        $this->postJson('/api/v1/debts', [
            'customer_name' => 'Budi',
            'type' => 'piutang',
            'amount' => 50000,
            'paid_amount' => 10000,
        ])->assertCreated()
            ->assertJsonPath('data.status', 'partial');

        $this->assertSame(1, CustomerDebt::count());
    }
}
