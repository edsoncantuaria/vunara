<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CareController;
use App\Http\Controllers\ClinicController;
use App\Http\Controllers\PanelController;
use App\Http\Controllers\ShopController;
use App\Http\Controllers\WebhookController;
use Illuminate\Support\Facades\Route;

Route::get('/', [AuthController::class, 'landing']);
Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::get('/register', [AuthController::class, 'showRegister']);
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
Route::post('/forgot-password', [AuthController::class, 'forgot'])->middleware('throttle:5,1');
Route::get('/reset-password/{token}', [AuthController::class, 'showReset'])->name('password.reset');
Route::post('/reset-password', [AuthController::class, 'reset'])->middleware('throttle:10,1');

Route::post('/webhooks/pix', [WebhookController::class, 'pix']);
Route::post('/webhooks/stripe', [WebhookController::class, 'stripe']);
Route::post('/webhooks/mercadopago', [WebhookController::class, 'mercadopago']);

Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/app', [PanelController::class, 'index']);
    Route::post('/tutors', [CareController::class, 'storeTutor']);
    Route::post('/pets', [CareController::class, 'storePet']);
    Route::post('/pets/{pet}/vaccines', [CareController::class, 'storeVaccine']);
    Route::post('/pets/{pet}/records', [CareController::class, 'storeRecord']);
    Route::post('/pets/{pet}/exams', [CareController::class, 'storeExam']);
    Route::post('/appointments', [CareController::class, 'storeAppointment']);
    Route::patch('/appointments/{appointment}', [CareController::class, 'updateAppointment']);
    Route::post('/hospitalizations', [CareController::class, 'storeHospitalization']);
    Route::patch('/hospitalizations/{hospitalization}/discharge', [CareController::class, 'discharge']);
    Route::post('/products', [ShopController::class, 'storeProduct']);
    Route::post('/sales', [ShopController::class, 'sale']);
    Route::post('/invoices', [ShopController::class, 'storeInvoice']);
    Route::post('/invoices/{invoice}/charge', [ShopController::class, 'charge'])->middleware('throttle:20,1');
    Route::post('/invoices/{invoice}/confirm', [ShopController::class, 'confirm']);
    Route::get('/invoices/{invoice}/receipt', [PanelController::class, 'receipt']);
    Route::get('/prescriptions/{prescription}/print', [PanelController::class, 'prescriptionPrint']);
    Route::get('/reports/{kind}.csv', [PanelController::class, 'reportCsv']);
    Route::post('/clinic', [ClinicController::class, 'update']);
    Route::post('/staff', [ClinicController::class, 'storeStaff']);
    Route::post('/locale', [ClinicController::class, 'locale']);
});
