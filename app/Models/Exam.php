<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Exam extends Model
{
    protected $fillable = ['pet_id', 'name', 'file_path', 'mime'];

    public function pet()
    {
        return $this->belongsTo(Pet::class);
    }
}
