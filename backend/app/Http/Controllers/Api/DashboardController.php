<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Category;
use App\Models\CustomerDebt;
use App\Models\Product;
use App\Models\Role;
use App\Models\Sale;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $isManagement = $user->hasAnyRole([Role::OWNER, Role::ADMIN]);

        $stats = [
            'total_products' => Product::where('is_active', true)->count(),
        ];

        if ($isManagement) {
            $stats['low_stock_products'] = Product::where('is_active', true)->lowStock()->count();
            $stats['out_of_stock_products'] = Product::where('is_active', true)
                ->where('stock_quantity', '<=', 0)
                ->count();
        }

        $payload = [
            'role' => $user->role?->slug,
            'stats' => $stats,
        ];

        if ($isManagement) {
            $inventoryValue = Product::query()
                ->where('is_active', true)
                ->selectRaw('COALESCE(SUM(stock_quantity * purchase_price), 0) as value')
                ->value('value');

            $payload['stats']['total_categories'] = Category::where('is_active', true)->count();
            $payload['stats']['total_suppliers'] = Supplier::where('is_active', true)->count();
            $payload['stats']['inventory_value'] = (float) $inventoryValue;

            $payload['low_stock_products'] = ProductResource::collection(
                Product::with('category')
                    ->where('is_active', true)
                    ->lowStock()
                    ->orderBy('stock_quantity')
                    ->limit(5)
                    ->get(),
            );
        }

        if ($user->isOwner()) {
            $todaySales = Sale::whereDate('created_at', now()->toDateString());
            $monthSales = Sale::whereYear('created_at', now()->year)
                ->whereMonth('created_at', now()->month);

            $payload['stats']['today_sales'] = (float) (clone $todaySales)->sum('total');
            $payload['stats']['today_transactions'] = (clone $todaySales)->count();
            $payload['stats']['month_sales'] = (float) $monthSales->sum('total');
            $payload['stats']['outstanding_debts'] = (float) CustomerDebt::query()
                ->selectRaw('COALESCE(SUM(amount - paid_amount), 0) as value')
                ->whereColumn('paid_amount', '<', 'amount')
                ->value('value');
        }

        return response()->json($payload);
    }
}
