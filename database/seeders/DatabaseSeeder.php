<?php

namespace Database\Seeders;

use App\Models\Appointment;
use App\Models\Clinic;
use App\Models\Hospitalization;
use App\Models\Invoice;
use App\Models\MedicalRecord;
use App\Models\Pet;
use App\Models\Product;
use App\Models\Tutor;
use App\Models\User;
use App\Models\Vaccine;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/** Fictional sample data, only when SEED_DEMO=1 (screenshots and tests). */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (env('SEED_DEMO') !== '1') {
            return;
        }
        $clinic = Clinic::create(['name' => 'Clínica Horizonte Vet', 'photo' => 'demo/clinica.jpg', 'phone' => '(21) 4002-8922', 'address' => 'Rua das Palmeiras, 120 — Botafogo']);
        $owner = User::create(['name' => 'Marina Duarte', 'email' => 'demo@vunara.test', 'password' => Hash::make('demo-vunara-2026'), 'clinic_id' => $clinic->id, 'role' => 'owner']);
        $vet = User::create(['name' => 'Rafael Pires', 'email' => 'vet@vunara.test', 'password' => Hash::make('demo-vunara-2026'), 'clinic_id' => $clinic->id, 'role' => 'vet']);
        User::create(['name' => 'Lúcia Mendes', 'email' => 'recepcao@vunara.test', 'password' => Hash::make('demo-vunara-2026'), 'clinic_id' => $clinic->id, 'role' => 'reception']);

        $tutors = collect([
            ['Ana Beatriz Souza', 'ana@exemplo.com', '(21) 99812-4430'],
            ['Carlos Eduardo Lima', 'carlos@exemplo.com', '(21) 98765-1020'],
            ['Fernanda Rocha', 'fernanda@exemplo.com', '(21) 97654-8890'],
            ['João Pedro Alves', 'joao@exemplo.com', '(21) 96543-2210'],
        ])->map(fn ($t) => Tutor::create(['clinic_id' => $clinic->id, 'name' => $t[0], 'email' => $t[1], 'phone' => $t[2]]));

        $pets = collect([
            ['Thor', 'Cão', 'Golden retriever', 28.4, 'Frango (coceira)', 0, 'demo/thor.jpg'],
            ['Mel', 'Gato', 'SRD', 4.1, null, 1, 'demo/mel.jpg'],
            ['Bento', 'Cão', 'Bulldog francês', 11.2, 'Dipirona', 2, 'demo/bento.jpg'],
            ['Frida', 'Gato', 'Siamês', 3.8, null, 3, 'demo/frida.jpg'],
            ['Zeca', 'Cão', 'Poodle', 6.5, null, 0, 'demo/zeca.jpg'],
        ])->map(fn ($p) => Pet::create([
            'clinic_id' => $clinic->id, 'tutor_id' => $tutors[$p[5]]->id, 'name' => $p[0],
            'species' => $p[1], 'breed' => $p[2], 'weight_kg' => $p[3], 'allergies' => $p[4],
            'photo' => $p[6], 'birth_date' => now()->subYears(3)->toDateString(),
        ]));

        Vaccine::create(['pet_id' => $pets[0]->id, 'name' => 'V10', 'applied_at' => now()->subYear()->addDays(5)->toDateString(), 'next_due_at' => now()->addDays(5)->toDateString()]);
        Vaccine::create(['pet_id' => $pets[1]->id, 'name' => 'Antirrábica', 'applied_at' => now()->subYear()->toDateString(), 'next_due_at' => now()->addDays(2)->toDateString()]);
        Vaccine::create(['pet_id' => $pets[2]->id, 'name' => 'V10', 'applied_at' => now()->subMonths(6)->toDateString(), 'next_due_at' => now()->addMonths(6)->toDateString()]);

        $today = now()->startOfDay();
        foreach ([
            [0, $vet->id, 'consulta', 9, 30], [1, $vet->id, 'retorno', 10, 30],
            [2, null, 'banho_tosa', 11, 60], [3, $owner->id, 'consulta', 14, 30],
            [4, null, 'banho_tosa', 15, 45], [0, $vet->id, 'consulta', 16, 30],
        ] as [$pet, $vetId, $type, $hour, $duration]) {
            Appointment::create([
                'clinic_id' => $clinic->id, 'pet_id' => $pets[$pet]->id, 'vet_id' => $vetId,
                'type' => $type, 'starts_at' => $today->copy()->setTime($hour, 0), 'duration_min' => $duration,
            ]);
        }
        Appointment::create(['clinic_id' => $clinic->id, 'pet_id' => $pets[1]->id, 'vet_id' => $vet->id, 'type' => 'consulta', 'starts_at' => $today->copy()->addDay()->setTime(9, 30), 'duration_min' => 30]);

        $record = MedicalRecord::create([
            'pet_id' => $pets[0]->id, 'vet_id' => $vet->id,
            'diagnosis' => 'Otite externa bilateral',
            'evolution' => 'Tutor relata coceira nas orelhas há 5 dias. Otoscopia: cerúmen escuro e hiperemia. Limpeza feita na clínica; retorno em 7 dias para reavaliação.',
        ]);
        $record->prescriptions()->create(['content' => "1) Solução otológica — 5 gotas em cada orelha, 2x ao dia, por 7 dias.\n2) Não molhar as orelhas no banho durante o tratamento.\n3) Retorno em 7 dias ou antes se houver dor."]);
        MedicalRecord::create([
            'pet_id' => $pets[1]->id, 'vet_id' => $vet->id, 'diagnosis' => 'Check-up anual',
            'evolution' => 'Peso estável, ausculta normal, dentição com tártaro leve. Recomendei profilaxia dentária e exame de sangue de rotina.',
        ]);

        Hospitalization::create(['clinic_id' => $clinic->id, 'pet_id' => $pets[2]->id, 'kennel' => 'Baia 3', 'reason' => 'Observação pós-cirúrgica (castração)', 'admitted_at' => now()->subHours(5)]);

        foreach ([
            ['Ração premium cães 10,1 kg', 'RAC-10', 28990, 14, 'demo/racao.jpg'],
            ['Areia higiênica gatos 12 kg', 'ARE-12', 7490, 32, 'demo/areia.jpg'],
            ['Antipulgas oral 10–20 kg', 'ANT-20', 15990, 8, 'demo/antipulgas.jpg'],
            ['Shampoo neutro pet 500 ml', 'SHA-500', 4290, 21, 'demo/shampoo.jpg'],
            ['Brinquedo mordedor de corda', 'BRI-01', 3490, 3, 'demo/brinquedo.jpg'],
        ] as [$name, $sku, $price, $stock, $photo]) {
            Product::create(['clinic_id' => $clinic->id, 'name' => $name, 'sku' => $sku, 'price_cents' => $price, 'stock' => $stock, 'photo' => $photo]);
        }

        $invoice = Invoice::create(['clinic_id' => $clinic->id, 'tutor_id' => $tutors[0]->id, 'description' => 'Consulta + limpeza otológica — Thor', 'amount_cents' => 32000, 'paid_cents' => 16000, 'status' => 'partial', 'installments' => 2]);
        $invoice->payments()->create(['amount_cents' => 16000, 'method' => 'pix']);
        Invoice::create(['clinic_id' => $clinic->id, 'tutor_id' => $tutors[1]->id, 'description' => 'Check-up anual — Mel', 'amount_cents' => 24000]);
    }
}
