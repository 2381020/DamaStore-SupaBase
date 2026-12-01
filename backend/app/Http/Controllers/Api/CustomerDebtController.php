<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCustomerDebtRequest;
use App\Http\Requests\UpdateCustomerDebtRequest;
use App\Http\Resources\CustomerDebtResource;
use App\Models\CustomerDebt;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Validation\ValidationException;

class CustomerDebtController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = CustomerDebt::query()
            ->when($request->filled('search'), function ($query) use ($request) {
                $term = $request->string('search')->toString();
                $query->where(function ($q) use ($term) {
                    $q->where('customer_name', 'like', "%{$term}%")
                        ->orWhere('phone', 'like', "%{$term}%");
                });
            })
            ->when($request->filled('type'), fn ($query) => $query->where('type', $request->string('type')->toString()))
            ->when($request->filled('status'), function ($query) use ($request) {
                match ($request->string('status')->toString()) {
                    'paid' => $query->whereColumn('paid_amount', '>=', 'amount'),
                    'partial' => $query->where('paid_amount', '>', 0)->whereColumn('paid_amount', '<', 'amount'),
                    'open' => $query->whereColumn('paid_amount', '<', 'amount'),
                    default => null,
                };
            })
            ->orderByDesc('created_at')
            ->paginate($this->perPage($request))
            ->withQueryString();

        return CustomerDebtResource::collection($query);
    }

    public function store(StoreCustomerDebtRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['paid_amount'] = $this->normalizePaidAmount($data);

        $debt = CustomerDebt::create($data + ['user_id' => $request->user()?->id]);

        return (new CustomerDebtResource($debt))->response()->setStatusCode(Response::HTTP_CREATED);
    }

    public function update(UpdateCustomerDebtRequest $request, CustomerDebt $debt): CustomerDebtResource
    {
        $data = $request->validated();

        if (array_key_exists('paid_amount', $data)) {
            $data['paid_amount'] = $this->normalizePaidAmount([
                'amount' => $data['amount'] ?? $debt->amount,
                'paid_amount' => $data['paid_amount'],
            ]);
        }

        $debt->update($data);

        return new CustomerDebtResource($debt->refresh());
    }

    public function destroy(CustomerDebt $debt): Response
    {
        $debt->delete();

        return response()->noContent();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function normalizePaidAmount(array $data): float
    {
        $amount = (float) ($data['amount'] ?? 0);
        $paid = (float) ($data['paid_amount'] ?? 0);

        if ($paid > $amount) {
            throw ValidationException::withMessages([
                'paid_amount' => 'Jumlah pembayaran tidak boleh melebihi total utang/piutang.',
            ]);
        }

        return round(max($paid, 0), 2);
    }

    private function perPage(Request $request): int
    {
        return min(max((int) $request->integer('per_page', 15), 1), 100);
    }
}
