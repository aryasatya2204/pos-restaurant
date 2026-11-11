<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Services\ProductService;
use Illuminate\Http\JsonResponse;

class ProductController extends Controller
{
    public function __construct(
        protected ProductService $productService
    ) {}

    /**
     * API Publik untuk Kasir dan Admin melihat menu aktif.
     */
    public function index(): JsonResponse
    {
        $products = $this->productService->getActiveProductsForCashier();
        return response()->json([
            'data' => ProductResource::collection($products)
        ], 200);
    }
}