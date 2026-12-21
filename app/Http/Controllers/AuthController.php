<?php

namespace App\Http\Controllers;

use App\Models\Clinic;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Inertia\Inertia;

class AuthController extends Controller
{
    public function landing()
    {
        return Inertia::render('Landing', ['user' => Auth::user()?->only('name', 'role')]);
    }

    public function showLogin()
    {
        return Inertia::render('Auth', ['mode' => 'login']);
    }

    public function showRegister()
    {
        return Inertia::render('Auth', ['mode' => 'register']);
    }

    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:120',
            'clinic_name' => 'required|string|max:120',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
            'locale' => 'nullable|in:pt-BR,en,es',
        ]);
        $user = DB::transaction(function () use ($data) {
            $clinic = Clinic::create(['name' => $data['clinic_name']]);

            return User::create([
                'name' => $data['name'], 'email' => $data['email'],
                'password' => $data['password'], 'clinic_id' => $clinic->id,
                'role' => 'owner', 'locale' => $data['locale'] ?? 'pt-BR',
            ]);
        });
        Auth::login($user);
        $request->session()->regenerate();

        return redirect('/app');
    }

    public function login(Request $request)
    {
        $data = $request->validate(['email' => 'required|email', 'password' => 'required|string']);
        if (! Auth::attempt($data, true)) {
            return back()->withErrors(['email' => 'E-mail ou senha não conferem.']);
        }
        $request->session()->regenerate();

        return redirect('/app');
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }

    public function forgot(Request $request)
    {
        $request->validate(['email' => 'required|email']);
        if (config('mail.default') === 'smtp' && empty(config('mail.mailers.smtp.host'))) {
            return back()->withErrors([
                'email' => 'SMTP não configurado no servidor. Configure MAIL_HOST e as credenciais de e-mail para enviar a recuperação de senha.',
            ]);
        }
        // Real SMTP via env; without it the mailer throws and the failure is visible.
        try {
            $status = Password::sendResetLink($request->only('email'));
        } catch (\Throwable $e) {
            return back()->withErrors([
                'email' => 'Falha ao enviar o e-mail de recuperação pelo servidor SMTP.',
            ]);
        }

        return back()->with('status', $status === Password::RESET_LINK_SENT
            ? 'Link de recuperação enviado para o e-mail informado.'
            : 'Não foi possível enviar agora. Confira o e-mail e tente novamente.');
    }

    public function showReset(string $token)
    {
        return Inertia::render('Auth', ['mode' => 'reset', 'token' => $token, 'email' => request('email')]);
    }

    public function reset(Request $request)
    {
        $request->validate([
            'token' => 'required', 'email' => 'required|email',
            'password' => 'required|string|min:8|confirmed',
        ]);
        $status = Password::reset($request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill(['password' => $password])->save();
            });
        if ($status !== Password::PASSWORD_RESET) {
            return back()->withErrors(['email' => 'Link inválido ou vencido. Peça um novo.']);
        }

        return redirect('/login')->with('status', 'Senha trocada. Entre com a nova senha.');
    }
}
