<?php

namespace App\Services;

use App\Models\Product;
use App\Models\Purchase;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PurchaseService
{
    /**
     * Create a purchase, increase stock, and record the stock movement.
     *
     * @param  array{supplier_id?: int|null, notes?: string|null, purchased_at?: string|null, items: array<int, array{product_id: int, quantity: int, unit_cost?: float|int}>}  $data
     */
    public function create(array $data, User $user): Purchase
    {
        return DB::transaction(function () use ($data, $user) {
            $items = collect($data['items'] ?? []);

            if ($items->isEmpty()) {
                throw ValidationException::withMessages([
                    'items' => 'Minimal satu barang harus dibeli.',
                ]);
            }

            $products = Product::query()
                ->whereIn('id', $items->pluck('product_id')->all())
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $total = 0.0;
            $preparedItems = [];

            foreach ($items as $item) {
                $product = $products->get($item['product_id']);

                if (! $product) {
                    throw ValidationException::withMessages([
                        'items' => 'Produk yang dipilih tidak ditemukan.',
                    ]);
                }

                $quantity = (int) $item['quantity'];

                if ($quantity < 1) {
                    throw ValidationException::withMessages([
                        'items' => "Jumlah untuk {$product->name} tidak valid.",
                    ]);
                }

                $unitCost = (float) ($item['unit_cost'] ?? $product->purchase_price);
                $lineTotal = round($unitCost * $quantity, 2);
                $total += $lineTotal;

                $preparedItems[] = [
                    'product' => $product,
                    'quantity' => $quantity,
                    'unit_cost' => $unitCost,
                    'subtotal' => $lineTotal,
                ];
            }

            $purchase = Purchase::create([
                'invoice_number' => $this->generateInvoiceNumber(),
                'supplier_id' => $data['supplier_id'] ?? null,
                'user_id' => $user->id,
                'total' => round($total, 2),
                'notes' => $data['notes'] ?? null,
                'purchased_at' => $data['purchased_at'] ?? now()->toDateString(),
            ]);

            foreach ($preparedItems as $prepared) {
                /** @var Product $product */
                $product = $prepared['product'];
                $stockBefore = $product->stock_quantity;

                $purchase->items()->create([
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'unit' => $product->unit,
                    'unit_cost' => $prepared['unit_cost'],
                    'quantity' => $prepared['quantity'],
                    'subtotal' => $prepared['subtotal'],
                ]);

                $product->stock_quantity = $stockBefore + $prepared['quantity'];
                $product->purchase_price = $prepared['unit_cost'];
                $product->save();

                StockMovement::create([
                    'product_id' => $product->id,
                    'movement_type' => StockMovement::masuk(),
                    'quantity' => $prepared['quantity'],
                    'stock_before' => $stockBefore,
                    'stock_after' => $product->stock_quantity,
                    'reason' => "Pembelian {$purchase->invoice_number}",
                    'user_id' => $user->id,
                ]);
            }

            return $purchase->load(['items', 'supplier', 'user']);
        });
    }

    private function generateInvoiceNumber(): string
    {
        $prefix = 'PO-'.now()->format('Ymd');
        $count = Purchase::whereDate('created_at', now()->toDateString())->count() + 1;

        do {
            $invoice = $prefix.'-'.str_pad((string) $count, 4, '0', STR_PAD_LEFT);
            $count++;
        } while (Purchase::where('invoice_number', $invoice)->exists());

        return $invoice;
    }
}
