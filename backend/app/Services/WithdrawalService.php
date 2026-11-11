<?php

namespace App\Services;

use App\Models\TenantBalance;
use App\Models\TenantBalanceLedger;
use App\Models\Withdrawal;
use App\Models\WithdrawalApproval;
use App\Services\LedgerService;
use App\Services\AuditLogService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

class WithdrawalService
{
    public function __construct(
        protected LedgerService $ledgerService
    ) {}

    public function getBalance(int $tenantId): TenantBalance
    {
        return TenantBalance::firstOrCreate(
            ['tenant_id' => $tenantId],
            ['available_balance' => 0.00, 'held_balance' => 0.00]
        );
    }

    public function getLedgers(int $tenantId): Collection
    {
        return TenantBalanceLedger::where('tenant_id', $tenantId)
            ->orderBy('created_at', 'desc')
            ->get();
    }

    public function getWithdrawalsForTenant(int $tenantId): Collection
    {
        return Withdrawal::where('tenant_id', $tenantId)
            ->orderBy('created_at', 'desc')
            ->get();
    }

    public function getAllWithdrawals(?string $status = null): Collection
    {
        $query = Withdrawal::with('tenant')->orderBy('created_at', 'desc');

        if ($status) {
            $query->where('status', $status);
        }

        return $query->get();
    }

    /**
     * Pengajuan withdrawal oleh Tenant dengan SELECT FOR UPDATE & Penahanan Saldo.
     */
    public function requestWithdrawal(int $tenantId, string $idempotencyKey, float $amount, string $destinationInfo): Withdrawal
    {
        // Cek Idempotency Key (Mencegah ajuan ganda)
        $existing = Withdrawal::where('idempotency_key', $idempotencyKey)->first();
        if ($existing) {
            return $existing;
        }

        // Mencegah lebih dari 1 ajuan PENDING per tenant 
        $pendingCount = Withdrawal::where('tenant_id', $tenantId)
            ->where('status', 'PENDING')
            ->count();

        if ($pendingCount > 0) {
            throw ValidationException::withMessages([
                'amount' => ['Anda masih memiliki pengajuan pencairan dana yang berstatus PENDING.']
            ]);
        }

        return DB::transaction(function () use ($tenantId, $idempotencyKey, $amount, $destinationInfo) {
            // Penguncian Baris Database (SELECT FOR UPDATE) untuk cegah race condition
            /** @var TenantBalance $balance */
            $balance = TenantBalance::where('tenant_id', $tenantId)
                ->lockForUpdate()
                ->first();

            if (!$balance || (float)$balance->available_balance < $amount) {
                throw ValidationException::withMessages([
                    'amount' => ['Saldo tersedia tidak mencukupi untuk melakukan pengajuan pencairan dana.']
                ]);
            }

            // Pindahkan saldo tersedia ke saldo ditahan
            $balance->available_balance = (float)$balance->available_balance - $amount;
            $balance->held_balance = (float)$balance->held_balance + $amount;
            $balance->save();

            // Buat record withdrawal
            $withdrawal = Withdrawal::create([
                'tenant_id' => $tenantId,
                'amount' => $amount,
                'status' => 'PENDING',
                'idempotency_key' => $idempotencyKey,
                'destination_info' => $destinationInfo,
            ]);

            // Catat ke ledger mutasi (WITHDRAWAL_HOLD)
            $this->ledgerService->record(
                tenantId: $tenantId,
                entryType: 'WITHDRAWAL_HOLD',
                amount: $amount,
                balanceAfter: (float)$balance->available_balance,
                referenceType: 'Withdrawal',
                referenceId: $withdrawal->id
            );

            // Audit Trail
            AuditLogService::log(
                action: 'REQUEST_WITHDRAWAL',
                entityType: 'Withdrawal',
                entityId: $withdrawal->id,
                newValue: $withdrawal->toArray()
            );

            return $withdrawal;
        });
    }

    /**
     * Admin Approve Withdrawal.
     */
    public function approveWithdrawal(int $adminId, int $withdrawalId): Withdrawal
    {
        return DB::transaction(function () use ($adminId, $withdrawalId) {
            // Optimistic locking / Conditional update status PENDING -> APPROVED
            $updated = Withdrawal::where('id', $withdrawalId)
                ->where('status', 'PENDING')
                ->update(['status' => 'APPROVED']);

            if (!$updated) {
                throw new ConflictHttpException('Pengajuan withdrawal tidak dalam status PENDING atau telah diproses oleh sesi lain.');
            }

            $withdrawal = Withdrawal::findOrFail($withdrawalId);

            WithdrawalApproval::create([
                'withdrawal_id' => $withdrawal->id,
                'admin_id' => $adminId,
                'decision' => 'APPROVED',
            ]);

            AuditLogService::log(
                action: 'APPROVE_WITHDRAWAL',
                entityType: 'Withdrawal',
                entityId: $withdrawal->id
            );

            return $withdrawal;
        });
    }

    /**
     * Admin Reject Withdrawal (Pelepasan Saldo Ditahan).
     */
    public function rejectWithdrawal(int $adminId, int $withdrawalId, ?string $reason): Withdrawal
    {
        return DB::transaction(function () use ($adminId, $withdrawalId, $reason) {
            $withdrawal = Withdrawal::where('id', $withdrawalId)
                ->where('status', 'PENDING')
                ->lockForUpdate()
                ->first();

            if (!$withdrawal) {
                throw new ConflictHttpException('Pengajuan withdrawal tidak dapat ditolak karena status bukan PENDING.');
            }

            $withdrawal->status = 'REJECTED';
            $withdrawal->save();

            // Lepas saldo ditahan kembali ke saldo tersedia
            /** @var TenantBalance $balance */
            $balance = TenantBalance::where('tenant_id', $withdrawal->tenant_id)
                ->lockForUpdate()
                ->first();

            $balance->held_balance = max(0.00, (float)$balance->held_balance - (float)$withdrawal->amount);
            $balance->available_balance = (float)$balance->available_balance + (float)$withdrawal->amount;
            $balance->save();

            WithdrawalApproval::create([
                'withdrawal_id' => $withdrawal->id,
                'admin_id' => $adminId,
                'decision' => 'REJECTED',
                'reason' => $reason,
            ]);

            // Ledger WITHDRAWAL_RELEASE
            $this->ledgerService->record(
                tenantId: $withdrawal->tenant_id,
                entryType: 'WITHDRAWAL_RELEASE',
                amount: (float)$withdrawal->amount,
                balanceAfter: (float)$balance->available_balance,
                referenceType: 'Withdrawal',
                referenceId: $withdrawal->id
            );

            AuditLogService::log(
                action: 'REJECT_WITHDRAWAL',
                entityType: 'Withdrawal',
                entityId: $withdrawal->id,
                newValue: ['reason' => $reason]
            );

            return $withdrawal;
        });
    }

    /**
     * Admin Complete Withdrawal (Pelunasan Pembayaran Manual).
     */
    public function completeWithdrawal(int $adminId, int $withdrawalId, string $paymentReference): Withdrawal
    {
        return DB::transaction(function () use ($adminId, $withdrawalId, $paymentReference) {
            $withdrawal = Withdrawal::where('id', $withdrawalId)
                ->whereIn('status', ['PENDING', 'APPROVED'])
                ->lockForUpdate()
                ->first();

            if (!$withdrawal) {
                throw new ConflictHttpException('Pengajuan withdrawal tidak valid untuk diselesaikan.');
            }

            $withdrawal->status = 'COMPLETED';
            $withdrawal->payment_reference = $paymentReference;
            $withdrawal->save();

            // Potong saldo ditahan (dana keluar permanen)
            /** @var TenantBalance $balance */
            $balance = TenantBalance::where('tenant_id', $withdrawal->tenant_id)
                ->lockForUpdate()
                ->first();

            $balance->held_balance = max(0.00, (float)$balance->held_balance - (float)$withdrawal->amount);
            $balance->save();

            WithdrawalApproval::create([
                'withdrawal_id' => $withdrawal->id,
                'admin_id' => $adminId,
                'decision' => 'COMPLETED',
                'reason' => "Payment Reference: {$paymentReference}",
            ]);

            // Ledger WITHDRAWAL_PAID
            $this->ledgerService->record(
                tenantId: $withdrawal->tenant_id,
                entryType: 'WITHDRAWAL_PAID',
                amount: (float)$withdrawal->amount,
                balanceAfter: (float)$balance->available_balance,
                referenceType: 'Withdrawal',
                referenceId: $withdrawal->id
            );

            AuditLogService::log(
                action: 'COMPLETE_WITHDRAWAL',
                entityType: 'Withdrawal',
                entityId: $withdrawal->id,
                newValue: ['payment_reference' => $paymentReference]
            );

            return $withdrawal;
        });
    }
}