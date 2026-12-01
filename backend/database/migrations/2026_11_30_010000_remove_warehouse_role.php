<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Remove the legacy "warehouse" role. DamaStore only has three
     * official roles: owner, admin, cashier.
     */
    public function up(): void
    {
        $warehouse = DB::table('roles')->where('slug', 'warehouse')->first();

        if (! $warehouse) {
            return;
        }

        DB::table('users')
            ->where('role_id', $warehouse->id)
            ->update(['is_active' => false, 'role_id' => null]);

        DB::table('roles')->where('id', $warehouse->id)->delete();
    }

    public function down(): void
    {
        // The warehouse role is intentionally not recreated.
    }
};
