<?php

use Illuminate\Support\Facades\Schedule;

// Fresh readings from Open-Meteo every 2 hours
Schedule::command('airlax:fetch-readings')->everyTwoHours();
