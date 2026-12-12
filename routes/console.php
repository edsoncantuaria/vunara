<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('zunna:vaccine-reminders')->dailyAt('08:00');
