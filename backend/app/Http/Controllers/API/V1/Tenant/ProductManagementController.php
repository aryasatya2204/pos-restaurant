<?php

namespace App\Http\Controllers\Api\V1\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreProductRequest;
use App\Http\Requests\Tenant\UpdateProductRequest;
use App\Http\Resources\ProductResource;
use App\Services\ProductService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductManagementController extends Controller
{
    public function __construct(
        protected ProductService $productService
    ) {}

    public function index(Request $request): JsonResponse
    {
        // tenant_id dijamin oleh Middleware EnsureTenantScope
        $tenantId = (int) $request->input('tenant_id');
        $products = $this->productService->getTenantProducts($tenantId);

        return response()->json([
            'data' => ProductResource::collection($products)
        ], 200);
    }

    public function store(StoreProductRequest $request): JsonResponse
    {
        $tenantId = (int) $request->input('tenant_id');
        $product = $this->productService->createProduct($tenantId, $request->validated());

        return response()->json([
            'data' => new ProductResource($product)
        ], 201);
    }

    public function update(UpdateProductRequest $request, int $id): JsonResponse
    {
        $tenantId = (int) $request->input('tenant_id');
        $product = $this->productService->updateProduct($tenantId, $id, $request->validated());

        return response()->json([
            'data' => new ProductResource($product)
        ], 200);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $tenantId = (int) $request->input('tenant_id');
        $this->productService->deleteProduct($tenantId, $id);

        return response()->json([
            'message' => 'Produk berhasil dihapus (soft delete).'
        ], 200);
    }
}