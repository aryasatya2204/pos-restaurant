<?php

namespace App\Services;

use App\Models\Product;
use App\Models\Transaction;
use App\Models\TransactionDetail;
use App\Models\Payment;
use App\Models\RestaurantRevenue;
use App\Models\TenantCommissionScheme;
use App\Services\RevenueSplitCalculator;
use App\Services\AuditLogService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Exception;

class TransactionService
{
    public function __construct(
        protected RevenueSplitCalculator $calculator
    ) {}

    /**
     * Memproses checkout transaksi kasir multi-tenant secara atomik.
     */
    public function createTransaction(int $cashierId, string $idempotencyKey, array $data): Transaction
    {
        // 1. Cek Idempotency Key (Mencegah transaksi ganda)
        $existingTx = Transaction::where('idempotency_key', $idempotencyKey)
            ->with(['details.tenant', 'payment', 'cashier'])
            ->first();

        if ($existingTx) {
            return $existingTx;
        }

        // 2. Jalankan 1 DB Transaction Atomik
        return DB::transaction(function () use ($cashierId, $idempotencyKey, $data) {
            $now = now();
            $today = $now->toDateString();

            // Generate Nomor Transaksi Unik: TRX-YYYYMMDD-NNNNNN
            $transactionNo = $this->generateTransactionNo($today);

            $totalTransactionAmount = 0.00;
            $preparedDetails = [];
            $tenantDailySummaries = [];

            // 3. Loop items dan validasi data server (Harga & Skema Komisi Aktif)
            foreach ($data['items'] as $item) {
                /** @var Product $product */
                $product = Product::where('is_active', true)->find($item['product_id']);

                if (!$product) {
                    throw ValidationException::withMessages([
                        'items' => ["Produk ID {$item['product_id']} tidak ditemukan atau tidak aktif."]
                    ]);
                }

                // Ambil skema komisi tenant aktif
                $commissionScheme = TenantCommissionScheme::where('tenant_id', $product->tenant_id)
                    ->where('valid_from', '<=', $today)
                    ->where(function ($q) use ($today) {
                        $q->whereNull('valid_to')->orWhere('valid_to', '>=', $today);
                    })
                    ->first();

                if (!$commissionScheme) {
                    throw ValidationException::withMessages([
                        'items' => ["Tenant '{$product->tenant_id}' belum memiliki skema komisi aktif disetujui Owner."]
                    ]);
                }

                $rate = (float) $commissionScheme->tenant_share_rate;
                $split = $this->calculator->calculateLineItem(
                    unitPrice: (float) $product->price,
                    quantity: (int) $item['quantity'],
                    tenantShareRate: $rate
                );

                $totalTransactionAmount += $split['subtotal'];

                // Siapkan snapshot detail transaksi
                $preparedDetails[] = [
                    'product_id' => $product->id,
                    'tenant_id' => $product->tenant_id,
                    'product_name_snap' => $product->name,
                    'unit_price_snap' => $product->price,
                    'hpp_snap' => $product->hpp,
                    'tenant_share_rate_snap' => $rate,
                    'quantity' => $item['quantity'],
                    'order_type' => $item['order_type'] ?? 'DINE_IN',
                    'delivery_status' => 'PENDING',
                    'subtotal' => $split['subtotal'],
                    'tenant_share_amount' => $split['tenant_share_amount'],
                    'restaurant_share_amount' => $split['restaurant_share_amount'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ];

                // Akumulasi data untuk upsert summary harian tenant
                if (!isset($tenantDailySummaries[$product->tenant_id])) {
                    $tenantDailySummaries[$product->tenant_id] = [
                        'gross_revenue' => 0.00,
                        'total_purchase' => 0.00,
                        'restaurant_revenue' => 0.00,
                        'transaction_count' => 1,
                        'items_sold' => 0,
                    ];
                }

                $tenantDailySummaries[$product->tenant_id]['gross_revenue'] += $split['subtotal'];
                $tenantDailySummaries[$product->tenant_id]['total_purchase'] += $split['tenant_share_amount'];
                $tenantDailySummaries[$product->tenant_id]['restaurant_revenue'] += $split['restaurant_share_amount'];
                $tenantDailySummaries[$product->tenant_id]['items_sold'] += $item['quantity'];
            }

            // 4. Simpan Header Transaksi
            $isUnpaid = ($data['payment_status'] ?? 'PAID') === 'UNPAID';

            $transaction = Transaction::create([
                'transaction_no' => $transactionNo,
                'cashier_id' => $cashierId,
                'table_number' => $data['table_number'] ?? null,
                'customer_name' => $data['customer_name'] ?? null,
                'transaction_date' => $now,
                'total_amount' => $totalTransactionAmount,
                'status' => $isUnpaid ? 'OPEN' : 'COMPLETED',
                'payment_status' => $isUnpaid ? 'UNPAID' : 'PAID',
                'idempotency_key' => $idempotencyKey,
            ]);

            // 5. Simpan Details Snapshot
            foreach ($preparedDetails as &$detail) {
                $detail['transaction_id'] = $transaction->id;
            }
            TransactionDetail::insert($preparedDetails);

            // 6. Simpan Payment Data
            if (!$isUnpaid) {
                $paymentData = $data['payment'];
                $amountReceived = isset($paymentData['amount_received']) ? (float)$paymentData['amount_received'] : $totalTransactionAmount;
                $changeAmount = max(0.00, $amountReceived - $totalTransactionAmount);

                Payment::create([
                    'transaction_id' => $transaction->id,
                    'method' => $paymentData['method'],
                    'amount' => $totalTransactionAmount,
                    'amount_received' => $amountReceived,
                    'change_amount' => $changeAmount,
                    'note' => $paymentData['note'] ?? null,
                ]);

                // 7. Simpan Restaurant Revenue Ledger
                $totalRestaurantShare = array_sum(array_column($preparedDetails, 'restaurant_share_amount'));
                RestaurantRevenue::create([
                    'transaction_id' => $transaction->id,
                    'source_type' => 'TRANSACTION_SPLIT',
                    'amount' => $totalRestaurantShare,
                ]);

                // 8. Upsert Atomik Tenant Daily Summaries
                foreach ($tenantDailySummaries as $tenantId => $sumData) {
                    DB::table('tenant_daily_summaries')->upsert(
                        [
                            [
                                'tenant_id' => $tenantId,
                                'summary_date' => $today,
                                'gross_revenue' => $sumData['gross_revenue'],
                                'total_purchase' => $sumData['total_purchase'],
                                'restaurant_revenue' => $sumData['restaurant_revenue'],
                                'tenant_income' => $sumData['total_purchase'], // Provisional net income
                                'transaction_count' => 1,
                                'items_sold' => $sumData['items_sold'],
                                'status' => 'OPEN',
                                'created_at' => $now,
                                'updated_at' => $now,
                            ]
                        ],
                        ['tenant_id', 'summary_date'],
                        [
                            'gross_revenue' => DB::raw("tenant_daily_summaries.gross_revenue + {$sumData['gross_revenue']}"),
                            'total_purchase' => DB::raw("tenant_daily_summaries.total_purchase + {$sumData['total_purchase']}"),
                            'restaurant_revenue' => DB::raw("tenant_daily_summaries.restaurant_revenue + {$sumData['restaurant_revenue']}"),
                            'tenant_income' => DB::raw("tenant_daily_summaries.tenant_income + {$sumData['total_purchase']}"),
                            'transaction_count' => DB::raw("tenant_daily_summaries.transaction_count + 1"),
                            'items_sold' => DB::raw("tenant_daily_summaries.items_sold + {$sumData['items_sold']}"),
                            'updated_at' => $now,
                        ]
                    );
                }   
            }

            // 9. Catat Audit Trail
            AuditLogService::log(
                action: 'CREATE_TRANSACTION',
                entityType: 'Transaction',
                entityId: $transaction->id,
                newValue: [
                    'transaction_no' => $transaction->transaction_no,
                    'total_amount' => $transaction->total_amount,
                ]
            );

            return $transaction->load(['details.tenant', 'payment', 'cashier']);
        });
    }

    /**
     * Ambil detail transaksi (Terisolasi jika diakses role Tenant).
     */
    public function getTransactionDetail(int $transactionId, ?int $tenantIdScope = null): Transaction
    {
        $query = Transaction::with(['details' => function ($q) use ($tenantIdScope) {
            if ($tenantIdScope) {
                // Scope isolasi tenant: hanya tampilkan item miliknya sendiri
                $q->where('tenant_id', $tenantIdScope);
            }
            $q->with('tenant');
        }, 'payment', 'cashier']);

        return $query->findOrFail($transactionId);
    }

    /**
     * Menambahkan item susulan (Dine-In / Takeaway) ke transaksi UNPAID yang sudah ada.
     */
    public function appendItemsToUnpaidTransaction(int $transactionId, array $items): Transaction
    {
        return DB::transaction(function () use ($transactionId, $items) {
            $transaction = Transaction::where('payment_status', 'UNPAID')->findOrFail($transactionId);
            $now = now();
            $today = $now->toDateString();
            $addedAmount = 0.00;
            $newDetails = [];

            foreach ($items as $item) {
                $product = Product::where('is_active', true)->findOrFail($item['product_id']);
                $commissionScheme = TenantCommissionScheme::where('tenant_id', $product->tenant_id)
                    ->where('valid_from', '<=', $today)
                    ->where(fn($q) => $q->whereNull('valid_to')->orWhere('valid_to', '>=', $today))
                    ->firstOrFail();

                $rate = (float) $commissionScheme->tenant_share_rate;
                $split = $this->calculator->calculateLineItem((float)$product->price, (int)$item['quantity'], $rate);
                $addedAmount += $split['subtotal'];

                $newDetails[] = [
                    'transaction_id' => $transaction->id,
                    'product_id' => $product->id,
                    'tenant_id' => $product->tenant_id,
                    'product_name_snap' => $product->name,
                    'unit_price_snap' => $product->price,
                    'hpp_snap' => $product->hpp,
                    'tenant_share_rate_snap' => $rate,
                    'quantity' => $item['quantity'],
                    'order_type' => $item['order_type'] ?? 'DINE_IN',
                    'delivery_status' => 'PENDING',
                    'subtotal' => $split['subtotal'],
                    'tenant_share_amount' => $split['tenant_share_amount'],
                    'restaurant_share_amount' => $split['restaurant_share_amount'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            TransactionDetail::insert($newDetails);
            $transaction->increment('total_amount', $addedAmount);

            return $transaction->fresh(['details.tenant', 'payment', 'cashier']);
        });
    }

    /**
     * Melunasi transaksi UNPAID dan mencatat seluruh pembagian hasil ke ledger.
     */
    public function settleUnpaidTransaction(int $transactionId, array $paymentData): Transaction
    {
        return DB::transaction(function () use ($transactionId, $paymentData) {
            $transaction = Transaction::with('details')->where('payment_status', 'UNPAID')->findOrFail($transactionId);
            $now = now();
            $today = $now->toDateString();
            $totalAmount = (float) $transaction->total_amount;

            $amountReceived = isset($paymentData['amount_received']) ? (float)$paymentData['amount_received'] : $totalAmount;
            $changeAmount = max(0.00, $amountReceived - $totalAmount);

            Payment::create([
                'transaction_id' => $transaction->id,
                'method' => $paymentData['method'],
                'amount' => $totalAmount,
                'amount_received' => $amountReceived,
                'change_amount' => $changeAmount,
                'note' => $paymentData['note'] ?? null,
            ]);

            $totalRestaurantShare = $transaction->details->sum('restaurant_share_amount');
            RestaurantRevenue::create([
                'transaction_id' => $transaction->id,
                'source_type' => 'TRANSACTION_SPLIT',
                'amount' => $totalRestaurantShare,
            ]);

            // Akumulasi summary per tenant
            $tenantGroups = $transaction->details->groupBy('tenant_id');
            foreach ($tenantGroups as $tenantId => $details) {
                $gross = $details->sum('subtotal');
                $tenantShare = $details->sum('tenant_share_amount');
                $restShare = $details->sum('restaurant_share_amount');
                $qty = $details->sum('quantity');

                DB::table('tenant_daily_summaries')->upsert(
                    [[
                        'tenant_id' => $tenantId,
                        'summary_date' => $today,
                        'gross_revenue' => $gross,
                        'total_purchase' => $tenantShare,
                        'restaurant_revenue' => $restShare,
                        'tenant_income' => $tenantShare,
                        'transaction_count' => 1,
                        'items_sold' => $qty,
                        'status' => 'OPEN',
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]],
                    ['tenant_id', 'summary_date'],
                    [
                        'gross_revenue' => DB::raw("tenant_daily_summaries.gross_revenue + {$gross}"),
                        'total_purchase' => DB::raw("tenant_daily_summaries.total_purchase + {$tenantShare}"),
                        'restaurant_revenue' => DB::raw("tenant_daily_summaries.restaurant_revenue + {$restShare}"),
                        'tenant_income' => DB::raw("tenant_daily_summaries.tenant_income + {$tenantShare}"),
                        'transaction_count' => DB::raw("tenant_daily_summaries.transaction_count + 1"),
                        'items_sold' => DB::raw("tenant_daily_summaries.items_sold + {$qty}"),
                        'updated_at' => $now,
                    ]
                );
            }

            $transaction->update([
                'status' => 'COMPLETED',
                'payment_status' => 'PAID',
            ]);

            return $transaction->fresh(['details.tenant', 'payment', 'cashier']);
        });
    }

    private function generateTransactionNo(string $dateStr): string
    {
        $dateFormatted = date('Ymd', strtotime($dateStr));
        $countToday = Transaction::whereDate('transaction_date', $dateStr)->count() + 1;
        $sequence = str_pad((string)$countToday, 6, '0', STR_PAD_LEFT);

        return "TRX-{$dateFormatted}-{$sequence}"; // TRX-YYYYMMDD-NNNNNN
    }
}
