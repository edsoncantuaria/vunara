<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Invoice extends Model
{
    protected $fillable = ['clinic_id', 'tutor_id', 'description', 'amount_cents', 'paid_cents', 'installments', 'status', 'provider', 'provider_ref', 'pix_payload'];

    public function tutor()
    {
        return $this->belongsTo(Tutor::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class)->latest();
    }

    public function balanceCents(): int
    {
        if ($this->status === 'cancelled') {
            return 0;
        }

        return max(0, $this->amount_cents - $this->paid_cents);
    }

    public function refreshStatus(): void
    {
        if ($this->status === 'cancelled') {
            return;
        }
        $this->status = $this->paid_cents >= $this->amount_cents ? 'paid' : ($this->paid_cents > 0 ? 'partial' : 'open');
    }
}
