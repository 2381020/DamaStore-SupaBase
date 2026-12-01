<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Purchase;
use App\Models\Sale;
use App\Models\SaleItem;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $period = $request->string('period', 'weekly')->toString() === 'monthly' ? 'monthly' : 'weekly';
        $baseDate = $request->filled('date') ? Carbon::parse($request->date('date')) : Carbon::now();

        if ($period === 'weekly') {
            $start = $baseDate->copy()->startOfWeek(Carbon::MONDAY)->startOfDay();
            $end = $start->copy()->endOfWeek(Carbon::SUNDAY)->endOfDay();
        } else {
            $start = $baseDate->copy()->startOfMonth()->startOfDay();
            $end = $baseDate->copy()->endOfMonth()->endOfDay();
        }

        $sales = Sale::query()
            ->whereBetween('created_at', [$start, $end])
            ->get();

        $totalRevenue = (float) $sales->sum('total');
        $transactions = $sales->count();
        $itemsSold = (int) $sales->sum(fn (Sale $sale) => $sale->items()->sum('quantity'));

        $purchases = Purchase::query()
            ->whereBetween('purchased_at', [$start->toDateString(), $end->toDateString()])
            ->get();

        $daily = [];
        $cursor = $start->copy()->startOfDay();

        while ($cursor->lessThanOrEqualTo($end)) {
            $daily[$cursor->toDateString()] = [
                'date' => $cursor->toDateString(),
                'label' => $cursor->translatedFormat('d M'),
                'revenue' => 0.0,
                'transactions' => 0,
            ];
            $cursor->addDay();
        }

        foreach ($sales as $sale) {
            $key = $sale->created_at->toDateString();

            if (! isset($daily[$key])) {
                continue;
            }

            $daily[$key]['revenue'] += (float) $sale->total;
            $daily[$key]['transactions'] += 1;
        }

        $topProducts = SaleItem::query()
            ->whereHas('sale', fn ($query) => $query->whereBetween('created_at', [$start, $end]))
            ->selectRaw('product_name, SUM(quantity) as quantity, SUM(subtotal) as revenue')
            ->groupBy('product_name')
            ->orderByDesc('quantity')
            ->limit(8)
            ->get()
            ->map(fn ($row) => [
                'product_name' => $row->product_name,
                'quantity' => (int) $row->quantity,
                'revenue' => (float) $row->revenue,
            ])
            ->all();

        return response()->json([
            'period' => $period,
            'range' => [
                'start' => $start->toDateString(),
                'end' => $end->toDateString(),
                'label' => $start->translatedFormat('d M Y').' – '.$end->translatedFormat('d M Y'),
            ],
            'sales' => [
                'total_revenue' => round($totalRevenue, 2),
                'transactions' => $transactions,
                'items_sold' => $itemsSold,
                'average_transaction' => $transactions > 0 ? round($totalRevenue / $transactions, 2) : 0.0,
            ],
            'purchases' => [
                'total_spent' => round((float) $purchases->sum('total'), 2),
                'purchases_count' => $purchases->count(),
            ],
            'daily' => array_values($daily),
            'top_products' => $topProducts,
        ]);
    }
}
