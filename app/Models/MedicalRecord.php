<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MedicalRecord extends Model
{
    protected $fillable = ['pet_id', 'vet_id', 'appointment_id', 'evolution', 'diagnosis'];

    public function pet()
    {
        return $this->belongsTo(Pet::class);
    }

    public function vet()
    {
        return $this->belongsTo(User::class, 'vet_id');
    }

    public function prescriptions()
    {
        return $this->hasMany(Prescription::class);
    }
}
