<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Hospitalization extends Model
{
    protected $fillable = ['clinic_id', 'pet_id', 'kennel', 'reason', 'admitted_at', 'discharged_at', 'status'];

    public function pet()
    {
        return $this->belongsTo(Pet::class);
    }

    protected function casts(): array
    {
        return ['admitted_at' => 'datetime', 'discharged_at' => 'datetime'];
    }
}
