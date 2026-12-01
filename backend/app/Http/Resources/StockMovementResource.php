<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StockMovementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'product_id' => $this->product_id,
            'product_name' => $this->product?->name ?? '-',
            'movement_type' => $this->movement_type,
            'movement_type_label' => match ($this->movement_type) {
                'masuk' => 'Stok Masuk',
                'keluar' => 'Stok Keluar',
                'penyesuaian' => 'Penyesuaian Stok',
            },
            'quantity' => $this->quantity,
            'stock_before' => $this->stock_before,
            'stock_after' => $this->stock_after,
            'reason' => $this->reason,
            'user_name' => $this->user?->name ?? '-',
            'created_at' => $this->created_at,
        ];
    }
}