<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StockMovementRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'movement_type' => ['required', 'string', 'in:masuk,keluar,penyesuaian'],
            'quantity' => [
                'required',
                'integer',
                function (string $attribute, mixed $value, \Closure $fail) {
                    $quantity = (int) $value;

                    if ($this->input('movement_type') === 'penyesuaian') {
                        if ($quantity === 0) {
                            $fail('Jumlah penyesuaian tidak boleh 0.');
                        }

                        return;
                    }

                    if ($quantity < 1) {
                        $fail('Jumlah minimal 1.');
                    }
                },
            ],
            'reason' => ['required', 'string', 'min:3'],
        ];
    }