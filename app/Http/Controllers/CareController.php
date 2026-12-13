<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\Exam;
use App\Models\Hospitalization;
use App\Models\MedicalRecord;
use App\Models\Pet;
use App\Models\Tutor;
use App\Services\PhotoUpload;
use Carbon\Carbon;
use Illuminate\Http\Request;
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
        $pet = Pet::where('clinic_id', $this->clinicId($request))->findOrFail($data['pet_id']);
        $start = Carbon::parse($data['starts_at']);
        $duration = $data['duration_min'] ?? 30;
        $clash = Appointment::where('clinic_id', $this->clinicId($request))
            ->where('status', 'scheduled')
            ->when($data['vet_id'] ?? null, fn ($q, $vet) => $q->where('vet_id', $vet))
            ->where('starts_at', '<', $start->copy()->addMinutes($duration))
            ->whereRaw("datetime(starts_at, '+' || duration_min || ' minutes') > ?", [$start->toDateTimeString()])
            ->exists();
        if ($clash && ($data['vet_id'] ?? null)) {
            throw ValidationException::withMessages(['starts_at' => 'Esse horário já está ocupado para o veterinário escolhido.']);
        }
        Appointment::create([...$data, 'clinic_id' => $this->clinicId($request), 'pet_id' => $pet->id, 'duration_min' => $duration]);

        return back()->with('status', 'Horário reservado na agenda.');
    }

    public function updateAppointment(Request $request, Appointment $appointment)
    {
        abort_unless($appointment->clinic_id === $this->clinicId($request), 403);
        $data = $request->validate(['status' => 'required|in:scheduled,done,cancelled']);
        $appointment->update($data);

        return back()->with('status', 'Agenda atualizada.');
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
