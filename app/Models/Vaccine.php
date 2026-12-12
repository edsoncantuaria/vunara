<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Vaccine extends Model
{
    protected $fillable = ['pet_id', 'name', 'applied_at', 'next_due_at', 'reminded_at'];

    public function pet()
    {
        return $this->belongsTo(Pet::class);
    }

    protected function casts(): array
    {
        return ['applied_at' => 'date', 'next_due_at' => 'date', 'reminded_at' => 'datetime'];
    }
}
