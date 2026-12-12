<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->foreignId('clinic_id')->nullable()->index();
            $t->string('role')->default('owner'); // owner|vet|reception
            $t->string('locale')->default('pt-BR');
        });
        Schema::create('clinics', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('photo')->nullable();
            $t->string('phone')->nullable();
            $t->string('address')->nullable();
            $t->timestamps();
        });
        Schema::create('tutors', function (Blueprint $t) {
            $t->id();
            $t->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->string('email')->nullable();
            $t->string('phone')->nullable();
            $t->string('photo')->nullable();
            $t->timestamps();
        });
        Schema::create('pets', function (Blueprint $t) {
            $t->id();
            $t->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $t->foreignId('tutor_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->string('species');
            $t->string('breed')->nullable();
            $t->decimal('weight_kg', 6, 2)->nullable();
            $t->text('allergies')->nullable();
            $t->date('birth_date')->nullable();
            $t->string('photo')->nullable();
            $t->timestamps();
        });
        Schema::create('vaccines', function (Blueprint $t) {
            $t->id();
            $t->foreignId('pet_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->date('applied_at')->nullable();
            $t->date('next_due_at');
            $t->timestamp('reminded_at')->nullable();
            $t->timestamps();
        });
        Schema::create('appointments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $t->foreignId('pet_id')->constrained()->cascadeOnDelete();
            $t->foreignId('vet_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('type'); // consulta|retorno|banho_tosa|cirurgia
            $t->dateTime('starts_at');
            $t->unsignedInteger('duration_min')->default(30);
            $t->string('status')->default('scheduled'); // scheduled|done|cancelled
            $t->text('notes')->nullable();
            $t->timestamps();
        });
        Schema::create('medical_records', function (Blueprint $t) {
            $t->id();
            $t->foreignId('pet_id')->constrained()->cascadeOnDelete();
            $t->foreignId('vet_id')->constrained('users');
            $t->foreignId('appointment_id')->nullable()->constrained()->nullOnDelete();
            $t->text('evolution');
            $t->string('diagnosis')->nullable();
            $t->timestamps();
        });
        Schema::create('prescriptions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('medical_record_id')->constrained()->cascadeOnDelete();
            $t->text('content');
            $t->timestamps();
        });
        Schema::create('exams', function (Blueprint $t) {
            $t->id();
            $t->foreignId('pet_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->string('file_path');
            $t->string('mime');
            $t->timestamps();
        });
        Schema::create('hospitalizations', function (Blueprint $t) {
            $t->id();
            $t->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $t->foreignId('pet_id')->constrained()->cascadeOnDelete();
            $t->string('kennel');
            $t->string('reason');
            $t->dateTime('admitted_at');
            $t->dateTime('discharged_at')->nullable();
            $t->string('status')->default('admitted');
            $t->timestamps();
        });
        Schema::create('products', function (Blueprint $t) {
            $t->id();
            $t->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->string('sku')->nullable();
            $t->unsignedInteger('price_cents');
            $t->integer('stock')->default(0);
            $t->string('photo')->nullable();
            $t->timestamps();
        });
        Schema::create('invoices', function (Blueprint $t) {
            $t->id();
            $t->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $t->foreignId('tutor_id')->nullable()->constrained()->nullOnDelete();
            $t->string('description');
            $t->unsignedInteger('amount_cents');
            $t->unsignedInteger('paid_cents')->default(0);
            $t->unsignedTinyInteger('installments')->default(1);
            $t->string('status')->default('open'); // open|partial|paid|cancelled
            $t->string('provider')->nullable();
            $t->string('provider_ref')->nullable();
            $t->text('pix_payload')->nullable();
            $t->timestamps();
        });
        Schema::create('payments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('invoice_id')->constrained()->cascadeOnDelete();
            $t->unsignedInteger('amount_cents');
            $t->string('method');
            $t->string('provider')->nullable();
            $t->string('provider_ref')->nullable();
            $t->timestamps();
        });
        Schema::create('sales', function (Blueprint $t) {
            $t->id();
            $t->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $t->foreignId('invoice_id')->nullable()->constrained()->nullOnDelete();
            $t->unsignedInteger('total_cents');
            $t->json('items');
            $t->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['sales', 'payments', 'invoices', 'products', 'hospitalizations', 'exams', 'prescriptions', 'medical_records', 'appointments', 'vaccines', 'pets', 'tutors', 'clinics'] as $table) {
            Schema::dropIfExists($table);
        }
        Schema::table('users', function (Blueprint $t) {
            $t->dropColumn(['clinic_id', 'role', 'locale']);
        });
    }
};
