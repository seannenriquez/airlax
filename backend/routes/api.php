<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CityController;
use Illuminate\Support\Facades\Route;

// Air quality
Route::get('/cities', [CityController::class, 'getCities'])
    ->name('cities.index');

Route::get('/cities/{id}', [CityController::class, 'getCity'])
    ->where('id', '[0-9]+')
    ->name('cities.show');

Route::get('/cities/{id}/forecast', [CityController::class, 'getCityForecast'])
    ->where('id', '[0-9]+')
    ->name('cities.forecast');

// Accounts
Route::post('/register', [AuthController::class, 'register'])
    ->middleware('throttle:accounts')
    ->name('auth.register');

Route::post('/register/verify', [AuthController::class, 'verifyRegistration'])
    ->middleware('throttle:accounts')
    ->name('auth.register.verify');

Route::post('/verification-codes/resend', [AuthController::class, 'resendCode'])
    ->middleware('throttle:accounts')
    ->name('auth.codes.resend');

Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:accounts')
    ->name('auth.login');

Route::post('/forgot-password', [AuthController::class, 'sendPasswordResetCode'])
    ->middleware('throttle:accounts')
    ->name('auth.forgot-password');

Route::post('/forgot-password/verify', [AuthController::class, 'verifyPasswordResetCode'])
    ->middleware('throttle:accounts')
    ->name('auth.forgot-password.verify');

Route::post('/reset-password', [AuthController::class, 'resetPassword'])
    ->middleware('throttle:accounts')
    ->name('auth.reset-password');

// Logged in
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'getCurrentUser'])
        ->name('auth.me');

    Route::post('/logout', [AuthController::class, 'logout'])
        ->name('auth.logout');
});
