<?php

use Illuminate\Support\Facades\Route;

// React app for every page that is not the API
Route::view('/{path?}', 'app')
    ->where('path', '^(?!api).*$')
    ->name('app');
