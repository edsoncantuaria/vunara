<?php

namespace App\Policies;

use App\Models\Clinic;
use App\Models\User;

class ClinicPolicy
{
    public function view(User $user, Clinic $clinic): bool
    {
        return $user->clinic_id === $clinic->id;
    }

    public function update(User $user, Clinic $clinic): bool
    {
        return $user->clinic_id === $clinic->id && $user->isOwner();
    }

    public function manageStaff(User $user, Clinic $clinic): bool
    {
        return $this->update($user, $clinic);
    }

    public function treat(User $user, Clinic $clinic): bool
    {
        return $user->clinic_id === $clinic->id && $user->canTreat();
    }

    public function report(User $user, Clinic $clinic): bool
    {
        return $user->clinic_id === $clinic->id && $user->canTreat();
    }
}
