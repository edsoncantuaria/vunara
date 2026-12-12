<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    protected $fillable = ['invoice_id', 'amount_cents', 'method', 'provider', 'provider_ref'];

    public function invoice()
    {
        return $this->belongsTo(Invoice::class);
    }
}
