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
            'table_number' => 'nullable|string|max:50',                             
            'customer_name' => 'nullable|string|max:100',                           
            'payment_status' => 'nullable|string|in:UNPAID,PAID',                  
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.order_type' => 'nullable|string|in:DINE_IN,TAKEAWAY',          
            'payment' => 'required_unless:payment_status,UNPAID|nullable|array',    
            'payment.method' => 'required_with:payment|string|in:TUNAI,DEBIT_KREDIT_EDC,QRIS_MANUAL', 
            'payment.note' => 'nullable|string',
        ];
    }
}