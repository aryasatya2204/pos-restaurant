<?php

namespace App\Http\Requests\Transaction;

use Illuminate\Foundation\Http\FormRequest;

class StoreTransactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'payment' => 'required|array',
            'payment.method' => 'required|string|in:TUNAI,DEBIT_KREDIT_EDC,QRIS_MANUAL', 
            'payment.amount_received' => 'nullable|numeric|min:0',
            'payment.note' => 'nullable|string',
        ];
    }
}