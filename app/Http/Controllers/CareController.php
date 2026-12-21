<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\Exam;
use App\Models\Hospitalization;
use App\Models\Invoice;
use App\Models\MedicalRecord;
use App\Models\Pet;
use App\Models\Tutor;
use App\Models\User;
use App\Services\PhotoUpload;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CareController extends Controller
{
    private function clinicId(Request $request): int
    {
        return $request->user()->clinic_id;
    }

    private function ownPet(Request $request, Pet $pet): Pet
    {
        abort_unless($pet->clinic_id === $this->clinicId($request), 403);

        return $pet;
    }

    private function assertNoVetConflict(int $clinicId, ?int $vetId, Carbon $start, int $duration, ?int $ignoreId = null): void
    {
        if (! $vetId) {
            return;
        }
        $clash = Appointment::where('clinic_id', $clinicId)
            ->whereIn('status', ['scheduled', 'confirmed'])
            ->where('vet_id', $vetId)
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->where('starts_at', '<', $start->copy()->addMinutes($duration))
            ->whereRaw("datetime(starts_at, '+' || duration_min || ' minutes') > ?", [$start->toDateTimeString()])
            ->exists();
        if ($clash) {
            throw ValidationException::withMessages(['starts_at' => 'Esse horário já está ocupado para o veterinário escolhido.']);
        }
    }

    private function resolveClinicVet(int $clinicId, mixed $vetId): ?int
    {
        if ($vetId === null || $vetId === '') {
            return null;
        }
        $vet = User::where('clinic_id', $clinicId)->findOrFail((int) $vetId);

        return $vet->id;
    }

    public function storeTutor(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:120', 'email' => 'nullable|email',
            'phone' => 'nullable|string|max:30', 'photo' => 'nullable|file|max:5120',
        ]);
        if ($request->hasFile('photo')) {
            $data['photo'] = PhotoUpload::store($request->file('photo'), 'tutors');
        }
        Tutor::create([...$data, 'clinic_id' => $this->clinicId($request)]);

        return back()->with('status', 'Tutor cadastrado.');
    }

    public function updateTutor(Request $request, Tutor $tutor)
    {
        abort_unless($tutor->clinic_id === $this->clinicId($request), 403);
        $data = $request->validate([
            'name' => 'required|string|max:120', 'email' => 'nullable|email',
            'phone' => 'nullable|string|max:30', 'photo' => 'nullable|file|max:5120',
        ]);
        if ($request->hasFile('photo')) {
            $data['photo'] = PhotoUpload::store($request->file('photo'), 'tutors');
        } else {
            unset($data['photo']);
        }
        $tutor->update($data);

        return back()->with('status', 'Cadastro do tutor atualizado.');
    }

    public function storePet(Request $request)
    {
        $data = $request->validate([
            'tutor_id' => 'required|integer', 'name' => 'required|string|max:80',
            'species' => 'required|string|max:40', 'breed' => 'nullable|string|max:80',
            'weight_kg' => 'nullable|numeric|min:0|max:300',
            'allergies' => 'nullable|string|max:500', 'birth_date' => 'nullable|date',
            'photo' => 'nullable|file|max:5120',
        ]);
        $tutor = Tutor::where('clinic_id', $this->clinicId($request))->findOrFail($data['tutor_id']);
        if ($request->hasFile('photo')) {
            $data['photo'] = PhotoUpload::store($request->file('photo'), 'pets');
        }
        Pet::create([...$data, 'clinic_id' => $this->clinicId($request), 'tutor_id' => $tutor->id]);

        return back()->with('status', 'Pet cadastrado com prontuário aberto.');
    }

    public function updatePet(Request $request, Pet $pet)
    {
        $this->ownPet($request, $pet);
        $data = $request->validate([
            'tutor_id' => 'required|integer', 'name' => 'required|string|max:80',
            'species' => 'required|string|max:40', 'breed' => 'nullable|string|max:80',
            'weight_kg' => 'nullable|numeric|min:0|max:300',
            'allergies' => 'nullable|string|max:500', 'birth_date' => 'nullable|date',
            'photo' => 'nullable|file|max:5120',
        ]);
        $tutor = Tutor::where('clinic_id', $this->clinicId($request))->findOrFail($data['tutor_id']);
        if ($request->hasFile('photo')) {
            $data['photo'] = PhotoUpload::store($request->file('photo'), 'pets');
        } else {
            unset($data['photo']);
        }
        $pet->update([...$data, 'tutor_id' => $tutor->id]);

        return back()->with('status', 'Cadastro do pet atualizado.');
    }

    public function storeVaccine(Request $request, Pet $pet)
    {
        $this->ownPet($request, $pet);
        $data = $request->validate([
            'name' => 'required|string|max:80', 'applied_at' => 'nullable|date',
            'next_due_at' => 'required|date',
        ]);
        $pet->vaccines()->create($data);

        return back()->with('status', 'Vacina registrada; o tutor recebe lembrete por e-mail perto do vencimento.');
    }

    public function storeAppointment(Request $request)
    {
        $data = $request->validate([
            'pet_id' => 'required|integer', 'vet_id' => 'nullable|integer',
            'type' => 'required|in:consulta,retorno,banho_tosa,cirurgia',
            'starts_at' => 'required|date', 'duration_min' => 'nullable|integer|min:10|max:480',
            'notes' => 'nullable|string|max:500',
        ]);
        $clinicId = $this->clinicId($request);
        $pet = Pet::where('clinic_id', $clinicId)->findOrFail($data['pet_id']);
        $vetId = $this->resolveClinicVet($clinicId, $data['vet_id'] ?? null);
        $start = Carbon::parse($data['starts_at']);
        $duration = $data['duration_min'] ?? 30;
        $this->assertNoVetConflict($clinicId, $vetId, $start, $duration);
        Appointment::create([
            ...$data,
            'clinic_id' => $clinicId,
            'pet_id' => $pet->id,
            'vet_id' => $vetId,
            'duration_min' => $duration,
        ]);

        return back()->with('status', 'Horário reservado na agenda.');
    }

    public function updateAppointment(Request $request, Appointment $appointment)
    {
        $clinicId = $this->clinicId($request);
        abort_unless($appointment->clinic_id === $clinicId, 403);
        $data = $request->validate([
            'status' => 'sometimes|in:scheduled,confirmed,done,cancelled,no_show',
            'vet_id' => 'sometimes|nullable|integer',
            'type' => 'sometimes|in:consulta,retorno,banho_tosa,cirurgia',
            'starts_at' => 'sometimes|date',
            'duration_min' => 'sometimes|integer|min:10|max:480',
            'notes' => 'sometimes|nullable|string|max:500',
        ]);

        if (array_key_exists('vet_id', $data)) {
            $data['vet_id'] = $this->resolveClinicVet($clinicId, $data['vet_id']);
        }

        $nextStatus = $data['status'] ?? $appointment->status;
        $nextVetId = array_key_exists('vet_id', $data) ? $data['vet_id'] : $appointment->vet_id;
        $nextStart = isset($data['starts_at']) ? Carbon::parse($data['starts_at']) : $appointment->starts_at;
        $nextDuration = $data['duration_min'] ?? $appointment->duration_min;

        if (in_array($nextStatus, ['scheduled', 'confirmed'], true)) {
            $this->assertNoVetConflict($clinicId, $nextVetId, $nextStart, $nextDuration, $appointment->id);
        }

        $rescheduled = isset($data['starts_at']) || array_key_exists('vet_id', $data) || isset($data['type']) || isset($data['duration_min']);
        $appointment->update($data);

        return back()->with('status', $rescheduled ? 'Agendamento remarcado.' : 'Agenda atualizada.');
    }

    /**
     * Conclude appointment: marks done, optionally writes medical record + prescription,
     * opens a linked invoice and schedules a follow-up return if requested.
     */
    public function completeAppointment(Request $request, Appointment $appointment)
    {
        $clinicId = $this->clinicId($request);
        abort_unless($appointment->clinic_id === $clinicId, 403);
        $data = $request->validate([
            'diagnosis' => 'nullable|string|max:300',
            'evolution' => 'nullable|string|max:5000',
            'prescription' => 'nullable|string|max:5000',
            'charge_amount_cents' => 'nullable|integer|min:0',
            'charge_description' => 'nullable|string|max:200',
            'follow_up_starts_at' => 'nullable|date',
        ]);

        $wantsClinical = ! empty($data['evolution']) || ! empty($data['diagnosis']) || ! empty($data['prescription']);
        if ($wantsClinical && ! $request->user()->can('treat', $request->user()->clinic)) {
            abort(403);
        }

        $appointment->load('pet');
        $followUpStart = ! empty($data['follow_up_starts_at']) ? Carbon::parse($data['follow_up_starts_at']) : null;
        if ($followUpStart) {
            $this->assertNoVetConflict($clinicId, $appointment->vet_id, $followUpStart, 30);
        }

        $invoiceId = null;
        DB::transaction(function () use ($request, $appointment, $data, $wantsClinical, $followUpStart, $clinicId, &$invoiceId) {
            $appointment->update(['status' => 'done']);

            if ($wantsClinical && ! empty($data['evolution'])) {
                $record = MedicalRecord::create([
                    'pet_id' => $appointment->pet_id,
                    'vet_id' => $request->user()->id,
                    'appointment_id' => $appointment->id,
                    'diagnosis' => $data['diagnosis'] ?? null,
                    'evolution' => $data['evolution'],
                ]);
                if (! empty($data['prescription'])) {
                    $record->prescriptions()->create(['content' => $data['prescription']]);
                }
            }

            if (! empty($data['charge_amount_cents']) && $data['charge_amount_cents'] > 0) {
                $desc = ($data['charge_description'] ?? null)
                    ?: (($data['diagnosis'] ?? null ?: ucfirst(str_replace('_', ' ', $appointment->type))).' — '.$appointment->pet->name);
                $invoice = Invoice::create([
                    'clinic_id' => $clinicId,
                    'tutor_id' => $appointment->pet->tutor_id,
                    'description' => $desc,
                    'amount_cents' => $data['charge_amount_cents'],
                ]);
                $invoiceId = $invoice->id;
            }

            if ($followUpStart) {
                Appointment::create([
                    'clinic_id' => $clinicId,
                    'pet_id' => $appointment->pet_id,
                    'vet_id' => $appointment->vet_id,
                    'type' => 'retorno',
                    'starts_at' => $followUpStart,
                    'duration_min' => 30,
                    'notes' => 'Retorno de '.$appointment->pet->name,
                ]);
            }
        });

        $msg = 'Atendimento concluído';
        if ($invoiceId) {
            $msg .= '; fatura #'.$invoiceId.' aberta em Cobranças';
        }
        if ($followUpStart) {
            $msg .= ' e retorno agendado';
        }

        return back()->with('status', $msg.'.');
    }

    public function storeRecord(Request $request, Pet $pet)
    {
        $this->ownPet($request, $pet);
        abort_unless($request->user()->can('treat', $request->user()->clinic), 403);
        $data = $request->validate([
            'evolution' => 'required|string|max:5000', 'diagnosis' => 'nullable|string|max:300',
            'prescription' => 'nullable|string|max:5000', 'appointment_id' => 'nullable|integer',
        ]);
        $record = MedicalRecord::create([
            'pet_id' => $pet->id, 'vet_id' => $request->user()->id,
            'appointment_id' => $data['appointment_id'] ?? null,
            'evolution' => $data['evolution'], 'diagnosis' => $data['diagnosis'] ?? null,
        ]);
        if (! empty($data['prescription'])) {
            $record->prescriptions()->create(['content' => $data['prescription']]);
        }

        return back()->with('status', 'Evolução registrada no prontuário.');
    }

    public function storeExam(Request $request, Pet $pet)
    {
        $this->ownPet($request, $pet);
        $data = $request->validate(['name' => 'required|string|max:120', 'file' => 'required|file|max:20480']);
        $file = $request->file('file');
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($file->getRealPath());
        $allowed = ['application/pdf' => 'pdf', 'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
        if (! isset($allowed[$mime])) {
            throw ValidationException::withMessages(['file' => 'Anexe PDF ou imagem (JPEG, PNG, WebP).']);
        }
        $path = $file->storeAs('exams', bin2hex(random_bytes(12)).'.'.$allowed[$mime], 'public');
        Exam::create(['pet_id' => $pet->id, 'name' => $data['name'], 'file_path' => $path, 'mime' => $mime]);

        return back()->with('status', 'Exame anexado ao prontuário.');
    }

    public function storeHospitalization(Request $request)
    {
        $data = $request->validate([
            'pet_id' => 'required|integer', 'kennel' => 'required|string|max:40',
            'reason' => 'required|string|max:300',
        ]);
        $pet = Pet::where('clinic_id', $this->clinicId($request))->findOrFail($data['pet_id']);
        $busy = Hospitalization::where('clinic_id', $this->clinicId($request))
            ->where('kennel', $data['kennel'])->where('status', 'admitted')->exists();
        if ($busy) {
            throw ValidationException::withMessages(['kennel' => 'Essa baia já está ocupada.']);
        }
        Hospitalization::create([...$data, 'clinic_id' => $this->clinicId($request), 'pet_id' => $pet->id, 'admitted_at' => now()]);

        return back()->with('status', 'Internação registrada na baia '.$data['kennel'].'.');
    }

    public function discharge(Request $request, Hospitalization $hospitalization)
    {
        abort_unless($hospitalization->clinic_id === $this->clinicId($request), 403);
        $hospitalization->update(['status' => 'discharged', 'discharged_at' => now()]);

        return back()->with('status', 'Alta registrada.');
    }
}
