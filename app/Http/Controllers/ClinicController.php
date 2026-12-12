<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\PhotoUpload;
use Illuminate\Http\Request;

class ClinicController extends Controller
{
    public function update(Request $request)
    {
        $clinic = $request->user()->clinic;
        abort_unless($request->user()->can('update', $clinic), 403);
        $data = $request->validate([
            'name' => 'required|string|max:120', 'phone' => 'nullable|string|max:30',
            'address' => 'nullable|string|max:200', 'photo' => 'nullable|file|max:5120',
        ]);
        if ($request->hasFile('photo')) {
            $data['photo'] = PhotoUpload::store($request->file('photo'), 'clinics');
        }
        $clinic->update($data);

        return back()->with('status', 'Dados da clínica atualizados.');
    }

    public function storeStaff(Request $request)
    {
        $clinic = $request->user()->clinic;
        abort_unless($request->user()->can('manageStaff', $clinic), 403);
        $data = $request->validate([
            'name' => 'required|string|max:120', 'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8', 'role' => 'required|in:vet,reception',
        ]);
        User::create([...$data, 'clinic_id' => $clinic->id]);

        return back()->with('status', 'Pessoa adicionada à equipe.');
    }

    public function locale(Request $request)
    {
        $data = $request->validate(['locale' => 'required|in:pt-BR,en,es']);
        $request->user()->update($data);

        return back();
    }
}
