<?php

namespace App\Policies;

use App\Models\Product;
use App\Models\StockMovement;
use App\Models\Role;
use App\Models\User;

class StockPolicy
{
    public function viewAny(User $user): bool
    {
        return $this->canManage($user) || $this->canViewStock($user);
    }

    public function view(User $user, StockMovement $stockMovement): bool
    {
        return $this->canManage($user) || $this->canViewStock($user);
    }

    public function create(User $user): bool
    {
        return $this->canManage($user);
    }

    public function update(User $user, StockMovement $stockMovement): bool
    {
        return false; // Stock movements are not editable
    }

    public function delete(User $user, StockMovement $stockMovement): bool
    {
        return false; // Stock movements are not deletable
    }

    private function canManage(User $user): bool
    {
        return $user->hasAnyRole([Role::OWNER, Role::ADMIN]);
    }

    private function canViewStock(User $user): bool
    {
        // Cashier can view stock levels for POS purposes
        return $user->hasAnyRole([Role::CASHIER]);
    }
}