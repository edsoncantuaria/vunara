<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Sale extends Model
{
    protected $fillable = ['clinic_id', 'invoice_id', 'total_cents', 'items'];

    protected function casts(): array
    {
        return ['items' => 'array'];
    }
}
