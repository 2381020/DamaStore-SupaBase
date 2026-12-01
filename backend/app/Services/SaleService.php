<?php

namespace App\Services;

use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SaleService
{
    /**
     * Create a sale, deduct stock, and record the stock movement.
     *
     * @param  array{customer_name?: string|null, discount?: float|int, paid_amount: float|int, payment_method?: string, items: array<int, array{product_id: int, quantity: int}>}  $data
     */
    public function create(array $data, User $user): Sale
    {
        return DB::transaction(function () use ($data, $user) {
            $items = collect($data['items'] ?? []);

            if ($items->isEmpty()) {
                throw ValidationException::withMessages([
                    'items' => 'Minimal satu barang harus dipilih.',
                ]);
            }

            $products = Product::query()
                ->whereIn('id', $items->pluck('product_id')->all())
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $subtotal = 0.0;
            $preparedItems = [];

            foreach ($items as $item) {
                $product = $products->get($item['product_id']);

                if (! $product || ! $product->is_active) {
                    throw ValidationException::withMessages([
                        'items' => 'Produk yang dipilih tidak tersedia.',
                    ]);
                }

                $quantity = (int) $item['quantity'];

                if ($quantity < 1) {
                    throw ValidationException::withMessages([
                        'items' => "Jumlah untuk {$product->name} tidak valid.",
                    ]);
                }

                if ($product->stock_quantity < $quantity) {
                    throw ValidationException::withMessages([
                        'items' => "Stok {$product->name} tidak cukup. Tersisa {$product->stock_quantity}.",
                    ]);
                }

                $lineTotal = (float) $product->selling_price * $quantity;
                $subtotal += $lineTotal;

                $preparedItems[] = [
                    'product' => $product,
                    'quantity' => $quantity,
                    'unit_price' => (float) $product->selling_price,
                    'subtotal' => $lineTotal,
                ];
            }

            $discount = (float) ($data['discount'] ?? 0);
            $subtotal = round($subtotal, 2);
            $discount = min(max($discount, 0), $subtotal);
            $total = round($subtotal - $discount, 2);
            $paidAmount = round((float) ($data['paid_amount'] ?? $total), 2);

            if ($paidAmount < $total) {
                throw ValidationException::withMessages([
                    'paid_amount' => 'Jumlah pembayaran kurang dari total belanja.',
                ]);
            }

            $sale = Sale::create([
                'invoice_number' => $this->generateInvoiceNumber(),
                'user_id' => $user->id,
                'customer_name' => $data['customer_name'] ?? null,
                'subtotal' => $subtotal,
                'discount' => $discount,
                'total' => $total,
                'paid_amount' => $paidAmount,
                'change_amount' => round($paidAmount - $total, 2),
                'payment_method' => $data['payment_method'] ?? Sale::PAYMENT_CASH,
            ]);

            foreach ($preparedItems as $prepared) {
                /** @var Product $product */
                $product = $prepared['product'];
                $stockBefore = $product->stock_quantity;

                $sale->items()->create([
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'unit' => $product->unit,
                    'unit_price' => $prepared['unit_price'],
                    'quantity' => $prepared['quantity'],
                    'subtotal' => $prepared['subtotal'],
                ]);

                $product->stock_quantity = $stockBefore - $prepared['quantity'];
                $product->save();

                StockMovement::create([
                    'product_id' => $product->id,
                    'movement_type' => StockMovement::keluar(),
                    'quantity' => $prepared['quantity'],
                    'stock_before' => $stockBefore,
                    'stock_after' => $product->stock_quantity,
                    'reason' => "Penjualan {$sale->invoice_number}",
                    'user_id' => $user->id,
                ]);
            }

            return $sale->load(['items', 'user']);
        });
    }

    private function generateInvoiceNumber(): string
    {
        $prefix = 'INV-'.now()->format('Ymd');
        $count = Sale::whereDate('created_at', now()->toDateString())->count() + 1;

        do {
            $invoice = $prefix.'-'.str_pad((string) $count, 4, '0', STR_PAD_LEFT);
            $count++;
        } while (Sale::where('invoice_number', $invoice)->exists());

        return $invoice;
    }
}
