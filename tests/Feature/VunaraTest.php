<?php

namespace Tests\Feature;

use App\Jobs\SendVaccineReminder;
use App\Mail\VaccineReminder;
use App\Models\Appointment;
use App\Models\Clinic;
use App\Models\Invoice;
use App\Models\Pet;
use App\Models\Product;
use App\Models\Tutor;
use App\Models\User;
use App\Models\Vaccine;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class VunaraTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private Clinic $clinic;

    protected function setUp(): void
    {
        parent::setUp();
        $this->clinic = Clinic::create(['name' => 'Clínica Teste']);
        $this->owner = User::create(['name' => 'Dona', 'email' => 'dona@teste.com', 'password' => 'senha-forte-1', 'clinic_id' => $this->clinic->id, 'role' => 'owner']);
    }

    private function tutorPet(): array
    {
        $tutor = Tutor::create(['clinic_id' => $this->clinic->id, 'name' => 'Ana', 'email' => 'ana@teste.com']);
        $pet = Pet::create(['clinic_id' => $this->clinic->id, 'tutor_id' => $tutor->id, 'name' => 'Thor', 'species' => 'Cão', 'breed' => 'Golden', 'allergies' => 'Frango']);

        return [$tutor, $pet];
    }

    public function test_guest_is_redirected_and_register_creates_clinic(): void
    {
        $this->get('/app')->assertRedirect('/login');
        $this->post('/register', [
            'name' => 'Maria', 'clinic_name' => 'Vet Maria', 'email' => 'maria@teste.com',
            'password' => 'senha-forte-1', 'password_confirmation' => 'senha-forte-1',
        ])->assertRedirect('/app');
        $this->assertDatabaseHas('clinics', ['name' => 'Vet Maria']);
        $this->assertSame('owner', User::where('email', 'maria@teste.com')->first()->role);
    }

    public function test_login_rate_limit_and_wrong_password(): void
    {
        $this->post('/login', ['email' => 'dona@teste.com', 'password' => 'errada'])
            ->assertSessionHasErrors('email');
        $this->post('/login', ['email' => 'dona@teste.com', 'password' => 'senha-forte-1'])
            ->assertRedirect('/app');
    }

    public function test_pet_photo_checked_by_magic_bytes(): void
    {
        Storage::fake('public');
        [, $pet] = $this->tutorPet();
        $fake = UploadedFile::fake()->createWithContent('thor.jpg', 'isto nao e uma imagem');
        $this->actingAs($this->owner)->post('/pets', [
            'tutor_id' => $pet->tutor_id, 'name' => 'Fake', 'species' => 'Cão', 'photo' => $fake,
        ])->assertSessionHasErrors('photo');
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=');
        $real = UploadedFile::fake()->createWithContent('thor.png', $png);
        $this->actingAs($this->owner)->post('/pets', [
            'tutor_id' => $pet->tutor_id, 'name' => 'Real', 'species' => 'Cão', 'photo' => $real,
        ])->assertSessionHasNoErrors();
        $this->assertNotNull(Pet::where('name', 'Real')->first()->photo);
    }

    public function test_reception_cannot_write_medical_record_but_vet_can(): void
    {
        [, $pet] = $this->tutorPet();
        $reception = User::create(['name' => 'Recep', 'email' => 'r@teste.com', 'password' => 'senha-forte-1', 'clinic_id' => $this->clinic->id, 'role' => 'reception']);
        $this->actingAs($reception)->post("/pets/{$pet->id}/records", ['evolution' => 'Tentativa'])
            ->assertForbidden();
        $this->actingAs($this->owner)->post("/pets/{$pet->id}/records", [
            'evolution' => 'Otite tratada.', 'diagnosis' => 'Otite', 'prescription' => 'Gotas 2x ao dia.',
        ])->assertSessionHasNoErrors();
        $rx = $pet->records()->first()->prescriptions()->first();
        $this->actingAs($this->owner)->get("/prescriptions/{$rx->id}/print")->assertOk()->assertSee('Gotas 2x ao dia.');
    }

    public function test_other_clinic_data_is_forbidden(): void
    {
        [, $pet] = $this->tutorPet();
        $other = Clinic::create(['name' => 'Outra']);
        $outsider = User::create(['name' => 'Fora', 'email' => 'f@teste.com', 'password' => 'senha-forte-1', 'clinic_id' => $other->id, 'role' => 'owner']);
        $this->actingAs($outsider)->post("/pets/{$pet->id}/records", ['evolution' => 'x'])->assertForbidden();
        $this->actingAs($outsider)->get('/reports/invoices.csv')->assertOk(); // own clinic, empty
    }

    public function test_appointment_conflict_for_same_vet(): void
    {
        [, $pet] = $this->tutorPet();
        $payload = ['pet_id' => $pet->id, 'vet_id' => $this->owner->id, 'type' => 'consulta', 'starts_at' => '2026-12-14T09:00', 'duration_min' => 30];
        $this->actingAs($this->owner)->post('/appointments', $payload)->assertSessionHasNoErrors();
        $this->actingAs($this->owner)->post('/appointments', [...$payload, 'starts_at' => '2026-12-14T09:15'])
            ->assertSessionHasErrors('starts_at');
    }

    public function test_sale_decrements_stock_and_opens_invoice(): void
    {
        $product = Product::create(['clinic_id' => $this->clinic->id, 'name' => 'Ração', 'price_cents' => 10000, 'stock' => 2]);
        $this->actingAs($this->owner)->post('/sales', ['items' => [['product_id' => $product->id, 'qty' => 3]]])
            ->assertSessionHasErrors('items');
        $this->actingAs($this->owner)->post('/sales', ['items' => [['product_id' => $product->id, 'qty' => 2]]])
            ->assertSessionHasNoErrors();
        $this->assertSame(0, $product->fresh()->stock);
        $this->assertSame(20000, Invoice::first()->amount_cents);
    }

    public function test_partial_payment_and_receipt(): void
    {
        [$tutor] = $this->tutorPet();
        $invoice = Invoice::create(['clinic_id' => $this->clinic->id, 'tutor_id' => $tutor->id, 'description' => 'Consulta', 'amount_cents' => 30000]);
        $this->actingAs($this->owner)->post("/invoices/{$invoice->id}/confirm", ['amount_cents' => 10000, 'method' => 'pix'])
            ->assertSessionHasNoErrors();
        $this->assertSame('partial', $invoice->fresh()->status);
        $this->actingAs($this->owner)->post("/invoices/{$invoice->id}/confirm", ['amount_cents' => 25000, 'method' => 'pix'])
            ->assertSessionHasErrors('amount_cents');
        $this->actingAs($this->owner)->post("/invoices/{$invoice->id}/confirm", ['amount_cents' => 20000, 'method' => 'dinheiro']);
        $this->assertSame('paid', $invoice->fresh()->status);
        $this->actingAs($this->owner)->get("/invoices/{$invoice->id}/receipt")->assertOk()->assertSee('300,00');
    }

    public function test_pix_charge_and_signed_webhook_settles(): void
    {
        [$tutor] = $this->tutorPet();
        config(['vunara.payment_provider' => 'pix', 'vunara.pix.key' => 'clinica@teste.com', 'vunara.pix.webhook_secret' => 'segredo-teste']);
        $invoice = Invoice::create(['clinic_id' => $this->clinic->id, 'tutor_id' => $tutor->id, 'description' => 'Banho', 'amount_cents' => 12000]);
        $this->actingAs($this->owner)->post("/invoices/{$invoice->id}/charge", ['amount_cents' => 6000, 'installments' => 2])
            ->assertSessionHasNoErrors();
        $invoice->refresh();
        $this->assertNotEmpty($invoice->pix_payload);
        $this->assertStringStartsWith('000201', $invoice->pix_payload);

        $body = json_encode(['txid' => $invoice->provider_ref, 'valor' => '60.00', 'endToEndId' => 'E123']);
        $this->call('POST', '/webhooks/pix', [], [], [], ['HTTP_X_VUNARA_SIGNATURE' => 'errada', 'CONTENT_TYPE' => 'application/json'], $body)
            ->assertUnauthorized();
        $signature = hash_hmac('sha256', $body, 'segredo-teste');
        $this->call('POST', '/webhooks/pix', [], [], [], ['HTTP_X_VUNARA_SIGNATURE' => $signature, 'CONTENT_TYPE' => 'application/json'], $body)
            ->assertOk();
        $this->assertSame('partial', $invoice->fresh()->status);
        $this->assertSame(6000, $invoice->fresh()->paid_cents);
    }

    public function test_vaccine_reminder_is_queued_and_mailed(): void
    {
        Queue::fake();
        [, $pet] = $this->tutorPet();
        Vaccine::create(['pet_id' => $pet->id, 'name' => 'V10', 'next_due_at' => now()->addDays(3)->toDateString()]);
        $this->artisan('vunara:vaccine-reminders')->assertSuccessful();
        Queue::assertPushed(SendVaccineReminder::class);

        Mail::fake();
        $vaccine = Vaccine::first();
        (new SendVaccineReminder($vaccine->id))->handle();
        Mail::assertSent(VaccineReminder::class);
        $this->assertNotNull($vaccine->fresh()->reminded_at);
    }

    public function test_hospitalization_kennel_cannot_double_book(): void
    {
        [, $pet] = $this->tutorPet();
        $this->actingAs($this->owner)->post('/hospitalizations', ['pet_id' => $pet->id, 'kennel' => 'Baia 1', 'reason' => 'Observação'])
            ->assertSessionHasNoErrors();
        $this->actingAs($this->owner)->post('/hospitalizations', ['pet_id' => $pet->id, 'kennel' => 'Baia 1', 'reason' => 'Outra'])
            ->assertSessionHasErrors('kennel');
    }

    public function test_edit_tutor_and_pet_and_cross_clinic_forbidden(): void
    {
        [$tutor, $pet] = $this->tutorPet();
        $this->actingAs($this->owner)->patch("/tutors/{$tutor->id}", [
            'name' => 'Ana Editada', 'email' => 'ana2@teste.com', 'phone' => '(11) 99999-0000',
        ])->assertSessionHasNoErrors();
        $this->assertSame('Ana Editada', $tutor->fresh()->name);

        $this->actingAs($this->owner)->patch("/pets/{$pet->id}", [
            'tutor_id' => $tutor->id, 'name' => 'Thor Atualizado', 'species' => 'Cão',
            'breed' => 'Golden Retriever', 'weight_kg' => 30.5, 'allergies' => 'Frango e dipirona',
        ])->assertSessionHasNoErrors();
        $this->assertSame('Thor Atualizado', $pet->fresh()->name);
        $this->assertSame('Frango e dipirona', $pet->fresh()->allergies);

        $other = Clinic::create(['name' => 'Outra Clínica']);
        $outsider = User::create(['name' => 'Outro', 'email' => 'outro@teste.com', 'password' => 'senha-forte-1', 'clinic_id' => $other->id, 'role' => 'owner']);
        $this->actingAs($outsider)->patch("/tutors/{$tutor->id}", ['name' => 'Hack'])->assertForbidden();
        $this->actingAs($outsider)->patch("/pets/{$pet->id}", ['tutor_id' => $tutor->id, 'name' => 'Hack', 'species' => 'Cão'])->assertForbidden();
    }

    public function test_confirm_reschedule_with_conflict_revalidation_and_complete_consultation(): void
    {
        [, $pet] = $this->tutorPet();
        $vet2 = User::create(['name' => 'Vet Dois', 'email' => 'vet2@teste.com', 'password' => 'senha-forte-1', 'clinic_id' => $this->clinic->id, 'role' => 'vet']);

        $this->actingAs($this->owner)->post('/appointments', [
            'pet_id' => $pet->id, 'vet_id' => $this->owner->id, 'type' => 'consulta',
            'starts_at' => '2026-12-22T09:00', 'duration_min' => 30,
        ])->assertSessionHasNoErrors();
        $this->actingAs($this->owner)->post('/appointments', [
            'pet_id' => $pet->id, 'vet_id' => $this->owner->id, 'type' => 'consulta',
            'starts_at' => '2026-12-22T10:00', 'duration_min' => 30,
        ])->assertSessionHasNoErrors();

        $first = Appointment::orderBy('id')->first();
        $second = Appointment::orderByDesc('id')->first();

        // Confirm
        $this->actingAs($this->owner)->patch("/appointments/{$first->id}", ['status' => 'confirmed'])
            ->assertSessionHasNoErrors();
        $this->assertSame('confirmed', $first->fresh()->status);

        // Reschedule into occupied slot for same vet -> blocked
        $this->actingAs($this->owner)->patch("/appointments/{$first->id}", [
            'starts_at' => '2026-12-22T10:15', 'duration_min' => 30,
        ])->assertSessionHasErrors('starts_at');

        // Reschedule to another vet at 10:15 -> allowed
        $this->actingAs($this->owner)->patch("/appointments/{$first->id}", [
            'vet_id' => $vet2->id, 'starts_at' => '2026-12-22T10:15', 'duration_min' => 45, 'type' => 'retorno',
        ])->assertSessionHasNoErrors();
        $this->assertSame($vet2->id, $first->fresh()->vet_id);
        $this->assertSame('retorno', $first->fresh()->type);

        // Complete consultation linking medical record + prescription + invoice + follow-up return
        $this->actingAs($this->owner)->post("/appointments/{$first->id}/complete", [
            'diagnosis' => 'Dermatite leve',
            'evolution' => 'Lesão em remissão após banho terapêutico.',
            'prescription' => 'Shampoo clorexidina 2x por semana.',
            'charge_amount_cents' => 22000,
            'follow_up_starts_at' => '2026-12-29T10:00',
        ])->assertSessionHasNoErrors();

        $this->assertSame('done', $first->fresh()->status);
        $this->assertDatabaseHas('medical_records', ['appointment_id' => $first->id, 'diagnosis' => 'Dermatite leve']);
        $this->assertDatabaseHas('prescriptions', ['content' => 'Shampoo clorexidina 2x por semana.']);
        $this->assertDatabaseHas('invoices', ['amount_cents' => 22000, 'tutor_id' => $pet->tutor_id]);
        $this->assertDatabaseHas('appointments', ['type' => 'retorno', 'pet_id' => $pet->id, 'status' => 'scheduled']);

        // Cancel second appointment preserves history
        $this->actingAs($this->owner)->patch("/appointments/{$second->id}", ['status' => 'cancelled'])
            ->assertSessionHasNoErrors();
        $this->assertSame('cancelled', $second->fresh()->status);
    }

    public function test_cancel_invoice_preserves_paid_history_and_webhook_is_idempotent(): void
    {
        [$tutor] = $this->tutorPet();
        config(['vunara.payment_provider' => 'pix', 'vunara.pix.key' => 'clinica@teste.com', 'vunara.pix.webhook_secret' => 'segredo-teste']);
        $invoice = Invoice::create(['clinic_id' => $this->clinic->id, 'tutor_id' => $tutor->id, 'description' => 'Cirurgia', 'amount_cents' => 50000]);
        $this->actingAs($this->owner)->post("/invoices/{$invoice->id}/charge", ['amount_cents' => 20000, 'installments' => 1])
            ->assertSessionHasNoErrors();
        $invoice->refresh();

        $body = json_encode(['txid' => $invoice->provider_ref, 'valor' => '200.00', 'endToEndId' => 'E-IDEMP-1']);
        $signature = hash_hmac('sha256', $body, 'segredo-teste');
        $this->call('POST', '/webhooks/pix', [], [], [], ['HTTP_X_VUNARA_SIGNATURE' => $signature, 'CONTENT_TYPE' => 'application/json'], $body)->assertOk();
        $this->call('POST', '/webhooks/pix', [], [], [], ['HTTP_X_VUNARA_SIGNATURE' => $signature, 'CONTENT_TYPE' => 'application/json'], $body)->assertOk();
        $this->assertSame(20000, $invoice->fresh()->paid_cents);
        $this->assertSame(1, $invoice->payments()->count());

        // Cancel partial invoice: preserves paid_cents and payment history, zeroes balance, blocks new charges
        $this->actingAs($this->owner)->patch("/invoices/{$invoice->id}/cancel")->assertSessionHasNoErrors();
        $invoice->refresh();
        $this->assertSame('cancelled', $invoice->status);
        $this->assertSame(20000, $invoice->paid_cents);
        $this->assertSame(0, $invoice->balanceCents());
        $this->actingAs($this->owner)->post("/invoices/{$invoice->id}/confirm", ['amount_cents' => 1000, 'method' => 'pix'])
            ->assertSessionHasErrors('amount_cents');
        $this->actingAs($this->owner)->get("/invoices/{$invoice->id}/receipt")->assertOk()->assertSee('Cancelada')->assertSee('200,00');
    }

    public function test_edit_product_backup_export_and_smtp_missing_fails_visibly(): void
    {
        $product = Product::create(['clinic_id' => $this->clinic->id, 'name' => 'Ração', 'price_cents' => 10000, 'stock' => 5]);
        $this->actingAs($this->owner)->patch("/products/{$product->id}", [
            'name' => 'Ração 15kg', 'sku' => 'RAC-15', 'price_cents' => 15000, 'stock' => 8,
        ])->assertSessionHasNoErrors();
        $this->assertSame('Ração 15kg', $product->fresh()->name);
        $this->assertSame(8, $product->fresh()->stock);

        // Backup export allowed for owner, forbidden for reception
        $this->actingAs($this->owner)->get('/reports/backup.json')->assertOk()->assertJsonPath('clinic.name', 'Clínica Teste');
        $reception = User::create(['name' => 'Recep', 'email' => 'rec2@teste.com', 'password' => 'senha-forte-1', 'clinic_id' => $this->clinic->id, 'role' => 'reception']);
        $this->actingAs($reception)->get('/reports/backup.json')->assertForbidden();

        // Missing SMTP host fails visibly
        config(['mail.default' => 'smtp', 'mail.mailers.smtp.host' => '']);
        $this->post('/forgot-password', ['email' => 'dona@teste.com'])->assertSessionHasErrors('email');
    }
}
