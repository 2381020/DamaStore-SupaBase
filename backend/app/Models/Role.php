<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Role extends Model
{
    use HasFactory;

    public const OWNER = 'owner';
    public const ADMIN = 'admin';
    public const CASHIER = 'cashier';

    /**
     * @return array<int, string>
     */
    public static function officialSlugs(): array
    {
        return [self::OWNER, self::ADMIN, self::CASHIER];
    }

    protected $fillable = [
        'name',
        'slug',
        'description',
    ];

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }
}
