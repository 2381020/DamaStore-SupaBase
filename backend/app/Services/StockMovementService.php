<?php

namespace App\Services;

use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class StockMovementService
{
    /**
     * Record stock movement (masuk, keluar, penyesuaian).
     * Performs stock change and movement recording in a single transaction.
     *
     * @param  array{product_id: int, movement_type: string, quantity: int, reason: string}  $data
     * @param  int  $userId
     * @return StockMovement
     * @throws \Exception jika stok tidak cukup untuk pengurangan
     */
    public function recordStockChange(array $data, int $userId): StockMovement
    {
        return DB::transaction(function () use ($data, $userId) {
            $productId = $data['product_id'];
            $movementType = $data['movement_type'];
            $quantity = (int) $data['quantity'];
            $reason = $data['reason'] ?? '';

            // Validate movement type
            $validTypes = ['masuk', 'keluar', 'penyesuaian'];
            if (!in_array($movementType, $validTypes)) {
                throw new \Exception('Jenis pergerakan stok tidak valid.');
            }

            $product = Product::lockForUpdate()->findOrFail($productId);

            // Calculate stock changes based on movement type
            $stockBefore = $product->stock_quantity;
            $stockAfter = match ($movementType) {
                'masuk' => $stockBefore + $quantity,
                'keluar' => max(0, $stockBefore - $quantity), // Will throw if < 0
                'penyesuaian' => $stockBefore + $quantity,
            };

            // For keluar, validate stock is sufficient
            if ($movementType === 'keluar' && $stockBefore < $quantity) {
                throw new \Exception("Stok tidak cukup. Stok saat ini: {$stockBefore}, yang dikurangi: {$quantity}");
            }

            // Update product stock
            $product->stock_quantity = $stockAfter;
            $product->save();

            // Record stock movement
            $movement = StockMovement::create([
                'product_id' => $productId,
                'movement_type' => $movementType,
                'quantity' => $quantity,
                'stock_before' => $stockBefore,
                'stock_after' => $stockAfter,
                'reason' => $reason,
                'user_id' => $userId,
            ]);

            return $movement;
        });
    }

    /**
     * Get stock movement history for a product.
     */
    public function getHistory(int $productId, int $limit = 50): Builder
    {
        return StockMovement::where('product_id', $productId)
            ->orderBy('created_at', 'desc')
            ->limit($limit);
    }

    /**
     * Get current stock for a product.
     */
    public function getCurrentStock(int $productId): int
    {
        return Product::where('is_active', true)->findOrFail($productId)->stock_quantity;
    }
}