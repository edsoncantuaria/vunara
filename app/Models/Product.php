<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    protected $fillable = ['clinic_id', 'name', 'sku', 'price_cents', 'stock', 'photo'];

    public function clinic()
    {
        return $this->belongsTo(Clinic::class);
    }
}
