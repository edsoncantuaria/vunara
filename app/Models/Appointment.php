<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Appointment extends Model
{
    protected $fillable = ['clinic_id', 'pet_id', 'vet_id', 'type', 'starts_at', 'duration_min', 'status', 'notes'];

    public function pet()
    {
        return $this->belongsTo(Pet::class);
    }

    public function vet()
    {
        return $this->belongsTo(User::class, 'vet_id');
    }

    protected function casts(): array
    {
        return ['starts_at' => 'datetime'];
    }
}
