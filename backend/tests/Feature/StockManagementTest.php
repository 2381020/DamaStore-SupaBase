<?php

namespace Tests\Feature;

use App\Http\Controllers\Api\StockController;
use App\Http\Requests\StockMovementRequest;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\StockMovementService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\get;
use function Pest\Laravel\post;

class StockManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $ownerRole = \App\Models\Role::firstOrCreate(['slug' => 'owner', 'name' => 'Owner']);
        $adminRole = \App\Models\Role::firstOrCreate(['slug' => 'admin', 'name' => 'Admin']);
        $cashierRole = \App\Models\Role::firstOrCreate(['slug' => 'cashier', 'name' => 'Cashier']);

        $this->owner = User::factory()->create(['role_id' => $ownerRole->id]);
        $this->admin = User::factory()->create(['role_id' => $adminRole->id]);
        $this->cashier = User::factory()->create(['role_id' => $cashierRole->id]);

        $this->product = Product::factory()->create(['stock_quantity' => 100]);
    }

    /** @test */
    public function record_stock_change_masuk_increases_stock()
    {
        $service = new StockMovementService();
        $movement = $service->recordStockChange(
            ['product_id' => $this->product->id, 'movement_type' => 'masuk', 'quantity' => 20, 'reason' => 'Test'],
            $this->owner->id
        );
        $this->assertEquals(120, $this->product->refresh->stock_quantity);
        $this->assertEquals(100, $movement->stock_before);
        $this->assertEquals(120, $movement->stock_after);
    }

    /** @test */
    public function record_stock_change_keluar_decreases_stock_within_limit()
    {
        $service = new StockMovementService();
        $movement = $service->recordStockChange(
            ['product_id' => $this->product->id, 'movement_type' => 'keluar', 'quantity' => 30, 'reason' => 'Test'],
            $this->owner->id
        );
        $this->assertEquals(70, $this->product->refresh->stock_quantity);
        $this->assertEquals(100, $movement->stock_before);
        $this->assertEquals(70, $movement->stock_after);
    }

    /** @test */
    public function record_stock_change_keluar_throws_when_insufficient_stock()
    {
        $this->product->update(['stock_quantity' => 5]);

        $service = new StockMovementService();

        $this->expectException(\Exception::class);
        $this->expectExceptionMessage('Stok tidak cukup. Stok saat ini: 5, yang dikurangi: 10');

        $service->recordStockChange(
            ['product_id' => $this->product->id, 'movement_type' => 'keluar', 'quantity' => 10, 'reason' => 'Test'],
            $this->owner->id
        );
    }

    /** @test */
    public function record_stock_change_penyesuaian_adjusts_stock()
    {
        $service = new StockMovementService();
        $movement = $service->recordStockChange(
            ['product_id' => $this->product->id, 'movement_type' => 'penyesuaian', 'quantity' => -15, 'reason' => 'Adjust'],
            $this->owner->id
        );
        $this->assertEquals(85, $this->product->refresh->stock_quantity);
        $this->assertEquals(100, $movement->stock_before);
        $this->assertEquals(85, $movement->stock_after);
    }

    /** @test */
    public function stock_index_owner_admin_can_view()
    {
        $this->actingAs($this->owner);
        $response = $this->get('/api/stock');
        $response->assertStatus(200);
    }

    /** @test */
    public function stock_index_cashier_can_view()
    {
        $this->actingAs($this->cashier);
        $response = $this->get('/api/stock');
        $response->assertStatus(200);
    }

    /** @test */
    public function stock_store_owner_admin_can_create()
    {
        $this->actingAs($this->owner);
        $response = $this->post('/api/stock', [
            'product_id' => $this->product->id,
            'movement_type' => 'masuk',
            'quantity' => 25,
            'reason' => 'Restock',
        ]);
        $response->assertStatus(201);
        $this->assertTrue(StockMovement::where('product_id', $this->product->id)->exists());
    }

    /** @test */
    public function stock_store_cashier_is_forbidden()
    {
        $this->actingAs($this->cashier);
        $response = $this->post('/api/stock', [
            'product_id' => $this->product->id,
            'movement_type' => 'keluar',
            'quantity' => 10,
            'reason' => 'Sell',
        ]);
        $response->assertStatus(403);
    }

    /** @test */
    public function stock_movement_request_validates_successfully()
    {
        $request = new StockMovementRequest([
            'product_id' => $this->product->id,
            'movement_type' => 'masuk',
            'quantity' => 10,
            'reason' => 'Alasan valid',
        ]);
        $this->assertTrue($request->validated());
    }

    /** @test */
    public function stock_movement_request_fails_when_missing_fields()
    {
        $request = new StockMovementRequest([]);
        $this->assertFalse($request->passes());
    }

    /** @test */
    public function stock_movement_request_fails_when_invalid_movement_type()
    {
        $request = new StockMovementRequest([
            'product_id' => $this->product->id,
            'movement_type' => 'invalid',
            'quantity' => 10,
            'reason' => 'Alasan',
        ]);
        $this->assertFalse($request->passes());
    }

    /** @test */
    public function stock_movement_request_fails_when_quantity_below_minimum()
    {
        $request = new StockMovementRequest([
            'product_id' => $this->product->id,
            'movement_type' => 'masuk',
            'quantity' => 0,
            'reason' => 'Alasan',
        ]);
        $this->assertFalse($request->passes());
    }
}