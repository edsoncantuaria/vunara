<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pet extends Model
{
    protected $fillable = ['clinic_id', 'tutor_id', 'name', 'species', 'breed', 'weight_kg', 'allergies', 'birth_date', 'photo'];

    public function tutor()
    {
        return $this->belongsTo(Tutor::class);
    }

    public function vaccines()
    {
        return $this->hasMany(Vaccine::class);
    }

    public function records()
    {
        return $this->hasMany(MedicalRecord::class)->latest();
    }

    public function exams()
    {
        return $this->hasMany(Exam::class)->latest();
    }

    public function appointments()
    {
        return $this->hasMany(Appointment::class)->latest('starts_at');
    }
}
