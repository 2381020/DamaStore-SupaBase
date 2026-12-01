<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomerDebt extends Model
{
    use HasFactory;

    public const TYPE_RECEIVABLE = 'piutang';
    public const TYPE_PAYABLE = 'utang';

    public const STATUS_PAID = 'paid';
    public const STATUS_PARTIAL = 'partial';
    public const STATUS_OPEN = 'open';

    protected $fillable = [
        'customer_name',
        'phone',
        'type',
        'amount',
        'paid_amount',
        'due_date',
        'notes',
        'user_id',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'paid_amount' => 'decimal:2',
            'due_date' => 'date',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function outstanding(): float
    {
        return max(0, (float) $this->amount - (float) $this->paid_amount);
    }

    public function paymentStatus(): string
    {
        if ($this->outstanding() <= 0) {
            return self::STATUS_PAID;
        }

        if ((float) $this->paid_amount > 0) {
            return self::STATUS_PARTIAL;
        }

        return self::STATUS_OPEN;
    }
}
