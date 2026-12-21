<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('vunara:vaccine-reminders')->dailyAt('08:00');
