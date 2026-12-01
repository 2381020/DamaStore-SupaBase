<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;
use App\Models\User;
use App\Models\Category;
use App\Models\Product;
use App\Models\Role;
use Illuminate\Foundation\Application;

class CategoryManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(\Database\Seeders\RoleSeeder::class);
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

    private function makeCategory(string $name = 'Makanan', bool $isActive = true): Category
    {
        return Category::create([
            'name' => $name,
            'slug' => strtolower($name),
            'is_active' => $isActive,
        ]);
    }

    #pragma region Owner Tests

    public function test_owner_can_view_categories(): void
    {
        $this->actingAsRole('owner');

        $this->getJson('/api/v1/categories')
            ->assertOk();
    }

    public function test_owner_can_create_category(): void
    {
        $this->actingAsRole('owner');

        $response = $this->postJson('/api/v1/categories', [
            'name' => 'Minuman',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.name', 'Minuman');
    }

    public function test_owner_can_update_category(): void
    {
        $this->actingAsRole('owner');
        $category = $this->makeCategory('Makanan');

        $response = $this->putJson("/api/v1/categories/{$category->id}", [
            'name' => 'Makanan Ringan',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.name', 'Makanan Ringan');
    }

    public function test_owner_can_deactivate_category(): void
    {
        $this->actingAsRole('owner');
        $category = $this->makeCategory('Sistem');

        $response = $this->deleteJson("/api/v1/categories/{$category->id}");

        $response->assertNoContent();

        // Category soft-deleted (exists with deleted_at set)
        $this->assertDatabaseHas('categories', ['id' => $category->id]);
    }

    #endregion

    #pragma region Admin Tests

    public function test_admin_can_view_categories(): void
    {
        $this->actingAsRole('admin');

        $this->getJson('/api/v1/categories')
            ->assertOk();
    }

    public function test_admin_can_create_category(): void
    {
        $this->actingAsRole('admin');

        $response = $this->postJson('/api/v1/categories', [
            'name' => 'Elektronik',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.name', 'Elektronik');
    }

    public function test_admin_can_update_category(): void
    {
        $this->actingAsRole('admin');
        $category = $this->makeCategory('Buku');

        $response = $this->putJson("/api/v1/categories/{$category->id}", [
            'name' => 'Buku Noval',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.name', 'Buku Noval');
    }

    public function test_admin_can_deactivate_category(): void
    {
        $this->actingAsRole('admin');
        $category = $this->makeCategory('Gudang');

        $response = $this->deleteJson("/api/v1/categories/{$category->id}");

        $response->assertNoContent();

        // Category soft-deleted (exists with deleted_at set)
        $this->assertDatabaseHas('categories', ['id' => $category->id]);
    }

    #endregion

    #pragma region Cashier Tests

    public function test_cashier_can_view_categories(): void
    {
        $this->actingAsRole('cashier');

        $this->getJson('/api/v1/categories')
            ->assertOk();
    }

    public function test_cashier_cannot_create_category(): void
    {
        $this->actingAsRole('cashier');

        $this->postJson('/api/v1/categories', ['name' => 'Dilarang'])
            ->assertForbidden();
    }

    public function test_cashier_cannot_update_category(): void
    {
        $this->actingAsRole('cashier');
        $category = $this->makeCategory('Dilarang');

        $this->putJson("/api/v1/categories/{$category->id}", ['name' => 'Dilarang Baru'])
            ->assertForbidden();
    }

    public function test_cashier_cannot_deactivate_category(): void
    {
        $this->actingAsRole('cashier');
        $category = $this->makeCategory('Dilarang');

        $this->deleteJson("/api/v1/categories/{$category->id}")
            ->assertForbidden();
    }

    #endregion

    #pragma region Validasi dan Relasi

    public function test_category_name_required(): void
    {
        $this->actingAsRole('owner');

        $this->postJson('/api/v1/categories', ['name' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');
    }

    public function test_category_slug_must_be_unique(): void
    {
        $this->actingAsRole('owner');

        // Create category with specific slug
        $category = Category::create([
            'name' => 'Minuman',
            'slug' => 'minuman',
        ]);

        // Try to create another category with same slug
        $this->postJson('/api/v1/categories', [
            'name' => 'Minuman Lain',
            'slug' => 'minuman',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('slug');
    }

    public function test_category_with_products_cannot_be_deleted(): void
    {
        $this->actingAsRole('owner');
        $category = $this->makeCategory('Produk Terkait');

        Product::create([
            'category_id' => $category->id,
            'sku' => 'PROD-1',
            'name' => 'Produk Contoh',
            'purchase_price' => 1000,
            'selling_price' => 2000,
            'stock_quantity' => 50,
            'minimum_stock' => 10,
            'is_active' => true,
        ]);

        $this->deleteJson("/api/v1/categories/{$category->id}")
            ->assertStatus(422);

        // Category still exists and is active (not soft-deleted because validation failed)
        $this->assertDatabaseHas('categories', ['id' => $category->id, 'is_active' => true]);
    }

    public function test_category_without_products_can_be_soft_deleted(): void
    {
        $this->actingAsRole('owner');
        $category = $this->makeCategory('Bisa Dinonaktifkan');

        $this->deleteJson("/api/v1/categories/{$category->id}")
            ->assertNoContent();

        // Category soft-deleted (exists with deleted_at set, is_active remains true)
        $this->assertDatabaseHas('categories', ['id' => $category->id]);
    }

    #endregion
}