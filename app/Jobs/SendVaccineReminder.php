<?php

namespace App\Jobs;

use App\Mail\VaccineReminder;
use App\Models\Vaccine;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;

class SendVaccineReminder implements ShouldQueue
{
    use Queueable;

    public function __construct(public int $vaccineId) {}

    public function handle(): void
    {
        $vaccine = Vaccine::with('pet.tutor')->find($this->vaccineId);
        if (! $vaccine || $vaccine->reminded_at || ! $vaccine->pet->tutor->email) {
            return;
        }
        Mail::to($vaccine->pet->tutor->email)->send(new VaccineReminder($vaccine));
        $vaccine->update(['reminded_at' => now()]);
    }
}
