<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StockMovementRequest;
use App\Http\Resources\StockMovementResource;
use App\Models\Product;
use App\Models\StockMovement;
use App\Services\StockMovementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Response;

class StockController extends Controller
{
    public function __construct(private readonly StockMovementService $service)
    {
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', StockMovement::class);

        $productId = $request->integer('product_id');

        $query = StockMovement::query();

        if ($productId) {
            $query->where('product_id', $productId);
        }

        $movementType = $request->string('movement_type');
        if ($movementType) {
            $query->where('movement_type', $movementType);
        }

        $query->with(['product', 'user'])
            ->orderBy('created_at', 'desc')
            ->paginate($this->perPage($request))
            ->withQueryString();

        return StockMovementResource::collection($query);
    }

    public function store(StockMovementRequest $request): JsonResponse
    {
        $this->authorize('create', StockMovement::class);

        $movement = $this->service->recordStockChange(
            $request->validated(),
            $request->user()?->id ?? 1
        );

        return (new StockMovementResource($movement))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(StockMovement $stockMovement): StockMovementResource
    {
        $this->authorize('view', $stockMovement);

        return new StockMovementResource($stockMovement);
    }

    public function productStock(Product $product): StockMovementResource
    {
        return new StockMovementResource([
            'product' => $product,
            'current_stock' => $product->stock_quantity,
        ]);
    }

    public function history(Product $product): AnonymousResourceCollection
    {
        $this->authorize('view', $product);

        $limit = $request->integer('limit', 20);

        $history = StockMovement::where('product_id', $product->id)
            ->with('user')
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();

        return StockMovementResource::collection($history);
    }

    private function perPage(Request $request): int
    {
        return min(max((int) $request->integer('per_page', 20), 1), 100);
    }
}