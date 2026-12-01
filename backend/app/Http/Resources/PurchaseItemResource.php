<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PurchaseItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'product_id' => $this->product_id,
            'product_name' => $this->product_name,
            'unit' => $this->unit,
            'unit_cost' => $this->unit_cost,
            'quantity' => $this->quantity,
            'subtotal' => $this->subtotal,
        ];
    }
}
