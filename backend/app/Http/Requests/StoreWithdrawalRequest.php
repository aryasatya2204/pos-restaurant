<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreWithdrawalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'amount' => 'required|numeric|min:1', // Nominal minimal Rp1
            'destination_info' => 'required|string|max:500', // Teks informasi rekening/tujuan
        ];
    }
}