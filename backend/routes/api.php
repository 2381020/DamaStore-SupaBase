<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CustomerDebtController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\PurchaseController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SaleController;
use App\Http\Controllers\Api\StockController;
use App\Http\Controllers\Api\SupplierController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('auth/logout', [AuthController::class, 'logout']);
        Route::get('auth/me', [AuthController::class, 'me']);

        Route::get('dashboard', [DashboardController::class, 'index']);

        Route::apiResource('categories', CategoryController::class);
        Route::apiResource('suppliers', SupplierController::class);

        Route::get('products/low-stock', [ProductController::class, 'lowStock']);
        Route::apiResource('products', ProductController::class);

        // Stock Management routes
        Route::get('stock', [StockController::class, 'index']);
        Route::post('stock', [StockController::class, 'store']);
        Route::get('stock/{stockMovement}', [StockController::class, 'show']);
        Route::get('stock/product/{product}', [StockController::class, 'productStock']);
        Route::get('stock/history/{product}', [StockController::class, 'history']);

        // Owner: laporan + utang piutang pelanggan
        Route::middleware('role:owner')->group(function () {
            Route::get('reports', [ReportController::class, 'index']);
            Route::apiResource('debts', CustomerDebtController::class)->except(['show']);
        });

        // Admin: pembelian barang
        Route::middleware('role:admin')->group(function () {
            Route::get('purchases', [PurchaseController::class, 'index']);
            Route::post('purchases', [PurchaseController::class, 'store']);
            Route::get('purchases/{purchase}', [PurchaseController::class, 'show']);
        });

        // Kasir: transaksi penjualan + riwayat/struk
        Route::middleware('role:cashier')->group(function () {
            Route::get('sales', [SaleController::class, 'index']);
            Route::post('sales', [SaleController::class, 'store']);
            Route::get('sales/{sale}', [SaleController::class, 'show']);
        });
    });
});
