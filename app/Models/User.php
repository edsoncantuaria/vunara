<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    use HasFactory, Notifiable;

    protected $fillable = ['name', 'email', 'password', 'clinic_id', 'role', 'locale'];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return ['email_verified_at' => 'datetime', 'password' => 'hashed'];
    }

    public function clinic()
    {
        return $this->belongsTo(Clinic::class);
    }

    public function isOwner(): bool
    {
        return $this->role === 'owner';
    }

    public function canTreat(): bool
    {
        return in_array($this->role, ['owner', 'vet'], true);
    }
}
