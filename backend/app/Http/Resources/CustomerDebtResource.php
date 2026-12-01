<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerDebtResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'customer_name' => $this->customer_name,
            'phone' => $this->phone,
            'type' => $this->type,
            'amount' => $this->amount,
            'paid_amount' => $this->paid_amount,
            'outstanding' => $this->outstanding(),
            'status' => $this->paymentStatus(),
            'due_date' => $this->due_date?->toDateString(),
            'notes' => $this->notes,
            'created_at' => $this->created_at,
        ];
    }
}
