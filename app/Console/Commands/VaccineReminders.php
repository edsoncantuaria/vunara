<?php

namespace App\Console\Commands;

use App\Jobs\SendVaccineReminder;
use App\Models\Vaccine;
use Illuminate\Console\Command;

class VaccineReminders extends Command
{
    protected $signature = 'vunara:vaccine-reminders';

    protected $description = 'Enfileira lembretes de vacina vencendo em até 7 dias';

    public function handle(): int
    {
        $due = Vaccine::whereNull('reminded_at')
            ->whereBetween('next_due_at', [now()->subDays(30)->toDateString(), now()->addDays(7)->toDateString()])
            ->pluck('id');
        foreach ($due as $id) {
            SendVaccineReminder::dispatch($id);
        }
        $this->info($due->count().' lembrete(s) enfileirado(s).');

        return self::SUCCESS;
    }
}
