<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Tutor extends Model
{
    protected $fillable = ['clinic_id', 'name', 'email', 'phone', 'photo'];

    public function pets()
    {
        return $this->hasMany(Pet::class);
    }

    public function clinic()
    {
        return $this->belongsTo(Clinic::class);
    }
}
