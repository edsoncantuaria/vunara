<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\Hospitalization;
use App\Models\Invoice;
use App\Models\Pet;
use App\Models\Prescription;
use App\Models\Product;
use App\Models\Tutor;
use App\Models\User;
use App\Models\Vaccine;
use App\Services\Payments;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PanelController extends Controller
{
    public static function photoUrl(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        return str_starts_with($path, 'demo/') ? '/'.$path : '/storage/'.$path;
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $clinicId = $user->clinic_id;
        $pets = Pet::where('clinic_id', $clinicId)->with(['tutor', 'vaccines', 'records.prescriptions', 'records.vet', 'exams'])
            ->orderBy('name')->get()->map(fn (Pet $p) => [
                'id' => $p->id, 'name' => $p->name, 'species' => $p->species, 'breed' => $p->breed,
                'weight_kg' => $p->weight_kg, 'allergies' => $p->allergies,
                'birth_date' => $p->birth_date, 'photo' => self::photoUrl($p->photo),
                'tutor' => ['id' => $p->tutor->id, 'name' => $p->tutor->name, 'phone' => $p->tutor->phone, 'email' => $p->tutor->email],
                'vaccines' => $p->vaccines->map(fn ($v) => ['id' => $v->id, 'name' => $v->name, 'applied_at' => $v->applied_at?->toDateString(), 'next_due_at' => $v->next_due_at->toDateString(), 'reminded' => (bool) $v->reminded_at]),
                'records' => $p->records->map(fn ($r) => ['id' => $r->id, 'evolution' => $r->evolution, 'diagnosis' => $r->diagnosis, 'vet' => $r->vet->name, 'at' => $r->created_at->toIso8601String(), 'prescriptions' => $r->prescriptions->map(fn ($rx) => ['id' => $rx->id, 'content' => $rx->content])]),
                'exams' => $p->exams->map(fn ($e) => ['id' => $e->id, 'name' => $e->name, 'url' => '/storage/'.$e->file_path, 'at' => $e->created_at->toDateString()]),
            ]);

        return Inertia::render('App', [
            'me' => $user->only('id', 'name', 'email', 'role', 'locale'),
            'clinic' => ['id' => $user->clinic->id, 'name' => $user->clinic->name, 'photo' => self::photoUrl($user->clinic->photo), 'phone' => $user->clinic->phone, 'address' => $user->clinic->address],
            'staff' => User::where('clinic_id', $clinicId)->orderBy('name')->get(['id', 'name', 'email', 'role']),
            'tutors' => Tutor::where('clinic_id', $clinicId)->withCount('pets')->orderBy('name')->get()
                ->map(fn ($t) => ['id' => $t->id, 'name' => $t->name, 'email' => $t->email, 'phone' => $t->phone, 'photo' => self::photoUrl($t->photo), 'pets_count' => $t->pets_count]),
            'pets' => $pets,
            'appointments' => Appointment::where('clinic_id', $clinicId)->with(['pet.tutor', 'vet'])
                ->where('starts_at', '>=', now()->subDays(7))->orderBy('starts_at')->get()
                ->map(fn ($a) => [
                    'id' => $a->id, 'pet_id' => $a->pet_id, 'pet' => $a->pet->name,
                    'photo' => self::photoUrl($a->pet->photo), 'allergies' => $a->pet->allergies,
                    'tutor' => $a->pet->tutor->name, 'vet_id' => $a->vet_id, 'vet' => $a->vet?->name,
                    'type' => $a->type, 'starts_at' => $a->starts_at->toIso8601String(),
                    'duration_min' => $a->duration_min, 'status' => $a->status, 'notes' => $a->notes,
                ]),
            'hospitalizations' => Hospitalization::where('clinic_id', $clinicId)->with('pet.tutor')->latest('admitted_at')->get()
                ->map(fn ($h) => ['id' => $h->id, 'pet_id' => $h->pet_id, 'pet' => $h->pet->name, 'photo' => self::photoUrl($h->pet->photo), 'tutor' => $h->pet->tutor->name, 'kennel' => $h->kennel, 'reason' => $h->reason, 'admitted_at' => $h->admitted_at->toIso8601String(), 'discharged_at' => $h->discharged_at?->toIso8601String(), 'status' => $h->status]),
            'products' => Product::where('clinic_id', $clinicId)->orderBy('name')->get()
                ->map(fn ($p) => ['id' => $p->id, 'name' => $p->name, 'sku' => $p->sku, 'price_cents' => $p->price_cents, 'stock' => $p->stock, 'photo' => self::photoUrl($p->photo)]),
            'invoices' => Invoice::where('clinic_id', $clinicId)->with(['tutor', 'payments'])->latest()->get()
                ->map(fn ($i) => ['id' => $i->id, 'description' => $i->description, 'tutor' => $i->tutor?->name, 'amount_cents' => $i->amount_cents, 'paid_cents' => $i->paid_cents, 'installments' => $i->installments, 'status' => $i->status, 'provider' => $i->provider, 'pix_payload' => $i->pix_payload, 'at' => $i->created_at->toDateString(), 'payments' => $i->payments->map(fn ($p) => ['id' => $p->id, 'amount_cents' => $p->amount_cents, 'method' => $p->method, 'at' => $p->created_at->toDateString()])]),
            'vaccinesDue' => Vaccine::whereHas('pet', fn ($q) => $q->where('clinic_id', $clinicId))
                ->where('next_due_at', '<=', now()->addDays(30)->toDateString())->with('pet.tutor')->orderBy('next_due_at')->get()
                ->map(fn ($v) => ['id' => $v->id, 'pet_id' => $v->pet_id, 'pet' => $v->pet->name, 'tutor' => $v->pet->tutor->name, 'name' => $v->name, 'next_due_at' => $v->next_due_at->toDateString(), 'reminded' => (bool) $v->reminded_at]),
            'paymentConfig' => [
                'provider' => Payments::provider(),
                'configured' => Payments::isConfigured(),
            ],
            'flash' => ['status' => session('status'), 'checkout_url' => session('checkout_url')],
        ]);
    }

    public function prescriptionPrint(Request $request, Prescription $prescription)
    {
        $record = $prescription->record()->with(['pet.tutor', 'vet'])->firstOrFail();
        abort_unless($record->pet->clinic_id === $request->user()->clinic_id, 403);

        return view('prescription', [
            'clinic' => $request->user()->clinic, 'record' => $record, 'prescription' => $prescription,
        ]);
    }

    public function receipt(Request $request, Invoice $invoice)
    {
        abort_unless($invoice->clinic_id === $request->user()->clinic_id, 403);

        return view('receipt', ['clinic' => $request->user()->clinic, 'invoice' => $invoice->load(['tutor', 'payments'])]);
    }

    public function reportCsv(Request $request, string $kind)
    {
        $user = $request->user();
        abort_unless($user->can('report', $user->clinic), 403);
        $rows = match ($kind) {
            'invoices' => Invoice::where('clinic_id', $user->clinic_id)->with('tutor')->get()
                ->map(fn ($i) => [$i->id, $i->created_at->toDateString(), $i->tutor?->name, $i->description, $i->amount_cents / 100, $i->paid_cents / 100, $i->status]),
            'appointments' => Appointment::where('clinic_id', $user->clinic_id)->with(['pet.tutor', 'vet'])->get()
                ->map(fn ($a) => [$a->id, $a->starts_at->toIso8601String(), $a->pet->name, $a->pet->tutor->name, $a->vet?->name, $a->type, $a->status]),
            'vaccines' => Vaccine::whereHas('pet', fn ($q) => $q->where('clinic_id', $user->clinic_id))->with('pet.tutor')->get()
                ->map(fn ($v) => [$v->pet->name, $v->pet->tutor->name, $v->name, $v->applied_at?->toDateString(), $v->next_due_at->toDateString()]),
            default => abort(404),
        };
        $csv = collect($rows)->map(fn ($r) => collect($r)->map(fn ($c) => '"'.str_replace('"', '""', (string) $c).'"')->implode(';'))->implode("\n");

        return response($csv."\n", 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="vunara-'.$kind.'.csv"',
        ]);
    }

    public function exportBackup(Request $request)
    {
        $user = $request->user();
        abort_unless($user->can('report', $user->clinic), 403);
        $clinicId = $user->clinic_id;

        $payload = [
            'exported_at' => now()->toIso8601String(),
            'clinic' => $user->clinic->only('id', 'name', 'phone', 'address'),
            'tutors' => Tutor::where('clinic_id', $clinicId)->orderBy('id')->get(['id', 'name', 'email', 'phone', 'created_at']),
            'pets' => Pet::where('clinic_id', $clinicId)->with(['vaccines', 'records.prescriptions', 'exams'])->orderBy('id')->get(),
            'appointments' => Appointment::where('clinic_id', $clinicId)->orderBy('starts_at')->get(),
            'hospitalizations' => Hospitalization::where('clinic_id', $clinicId)->orderBy('admitted_at')->get(),
            'products' => Product::where('clinic_id', $clinicId)->orderBy('id')->get(),
            'invoices' => Invoice::where('clinic_id', $clinicId)->with('payments')->orderBy('id')->get(),
        ];

        $filename = 'vunara-backup-'.now()->toDateString().'.json';

        return response()->json($payload, 200, [
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    }
}
