<?php

use App\Http\Controllers\AdminCityController;
use App\Http\Controllers\AdvisoryController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CityController;
use App\Http\Controllers\PlaceController;
use App\Http\Controllers\SavedPlaceController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

// Air quality
Route::get('/cities', [CityController::class, 'getCities'])
    ->name('cities.index');

Route::get('/cities/{id}', [CityController::class, 'getCity'])
    ->where('id', '[0-9]+')
    ->name('cities.show');

Route::post('/cities/{id}/refresh', [CityController::class, 'refreshCity'])
    ->where('id', '[0-9]+')
    ->middleware('throttle:place-search')
    ->name('cities.refresh');

Route::get('/cities/{id}/forecast', [CityController::class, 'getCityForecast'])
    ->where('id', '[0-9]+')
    ->name('cities.forecast');

// Any place in the Philippines
Route::get('/places/search', [PlaceController::class, 'searchPlaces'])
    ->middleware('throttle:place-search')
    ->name('places.search');

Route::get('/places/conditions', [PlaceController::class, 'getPlaceConditions'])
    ->middleware('throttle:place-search')
    ->name('places.conditions');

Route::get('/places/forecast', [PlaceController::class, 'getPlaceForecast'])
    ->middleware('throttle:place-search')
    ->name('places.forecast');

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

    // Saved places
    Route::get('/saved-places', [SavedPlaceController::class, 'getSavedPlaces'])
        ->name('saved-places.index');

    Route::get('/saved-places/city-ids', [SavedPlaceController::class, 'getSavedCityIds'])
        ->name('saved-places.city-ids');

    Route::get('/saved-places/towns', [SavedPlaceController::class, 'getSavedTowns'])
        ->name('saved-places.towns');

    Route::get('/saved-places/deleted', [SavedPlaceController::class, 'getDeletedSavedPlaces'])
        ->name('saved-places.deleted');

    Route::get('/saved-places/{id}', [SavedPlaceController::class, 'getSavedPlace'])
        ->where('id', '[0-9]+')
        ->name('saved-places.show');

    Route::post('/saved-places', [SavedPlaceController::class, 'createSavedPlace'])
        ->name('saved-places.store');

    Route::post('/saved-places/town', [SavedPlaceController::class, 'createSavedTown'])
        ->middleware('throttle:place-search')
        ->name('saved-places.store-town');

    Route::put('/saved-places/{id}', [SavedPlaceController::class, 'updateSavedPlace'])
        ->where('id', '[0-9]+')
        ->name('saved-places.update');

    Route::delete('/saved-places/{id}', [SavedPlaceController::class, 'destroySavedPlace'])
        ->where('id', '[0-9]+')
        ->name('saved-places.destroy');

    Route::patch('/saved-places/{id}/restore', [SavedPlaceController::class, 'restoreSavedPlace'])
        ->where('id', '[0-9]+')
        ->name('saved-places.restore');

    Route::delete('/saved-places/{id}/force', [SavedPlaceController::class, 'forceDeleteSavedPlace'])
        ->where('id', '[0-9]+')
        ->name('saved-places.force-delete');
});

// Admin only
Route::middleware(['auth:sanctum', 'admin'])->group(function () {
    Route::get('/admin/summary', [UserController::class, 'getAdminSummary'])
        ->name('admin.summary');

    // Advisories
    Route::get('/advisories', [AdvisoryController::class, 'getAdvisories'])
        ->name('advisories.index');

    Route::get('/advisories/deleted', [AdvisoryController::class, 'getDeletedAdvisories'])
        ->name('advisories.deleted');

    Route::get('/advisories/{id}', [AdvisoryController::class, 'getAdvisory'])
        ->where('id', '[0-9]+')
        ->name('advisories.show');

    Route::get('/advisories/{id}/history', [AdvisoryController::class, 'getAdvisoryHistory'])
        ->where('id', '[0-9]+')
        ->name('advisories.history');

    Route::post('/advisories', [AdvisoryController::class, 'createAdvisory'])
        ->name('advisories.store');

    Route::put('/advisories/{id}', [AdvisoryController::class, 'updateAdvisory'])
        ->where('id', '[0-9]+')
        ->name('advisories.update');

    Route::delete('/advisories/{id}', [AdvisoryController::class, 'destroyAdvisory'])
        ->where('id', '[0-9]+')
        ->name('advisories.destroy');

    Route::patch('/advisories/{id}/restore', [AdvisoryController::class, 'restoreAdvisory'])
        ->where('id', '[0-9]+')
        ->name('advisories.restore');

    Route::delete('/advisories/{id}/force', [AdvisoryController::class, 'forceDeleteAdvisory'])
        ->where('id', '[0-9]+')
        ->name('advisories.force-delete');

    // Cities
    Route::get('/admin/cities', [AdminCityController::class, 'getAdminCities'])
        ->name('admin.cities.index');

    Route::get('/admin/cities/deleted', [AdminCityController::class, 'getDeletedCities'])
        ->name('admin.cities.deleted');

    Route::post('/admin/cities', [AdminCityController::class, 'createCity'])
        ->name('admin.cities.store');

    Route::put('/admin/cities/{id}', [AdminCityController::class, 'updateCity'])
        ->where('id', '[0-9]+')
        ->name('admin.cities.update');

    Route::delete('/admin/cities/{id}', [AdminCityController::class, 'destroyCity'])
        ->where('id', '[0-9]+')
        ->name('admin.cities.destroy');

    Route::patch('/admin/cities/{id}/restore', [AdminCityController::class, 'restoreCity'])
        ->where('id', '[0-9]+')
        ->name('admin.cities.restore');

    Route::delete('/admin/cities/{id}/force', [AdminCityController::class, 'forceDeleteCity'])
        ->where('id', '[0-9]+')
        ->name('admin.cities.force-delete');

    // Users
    Route::get('/users', [UserController::class, 'getUsers'])
        ->name('users.index');

    Route::get('/users/deleted', [UserController::class, 'getDeletedUsers'])
        ->name('users.deleted');

    Route::post('/users', [UserController::class, 'createUser'])
        ->name('users.store');

    Route::put('/users/{id}', [UserController::class, 'updateUser'])
        ->where('id', '[0-9]+')
        ->name('users.update');

    Route::delete('/users/{id}', [UserController::class, 'destroyUser'])
        ->where('id', '[0-9]+')
        ->name('users.destroy');

    Route::patch('/users/{id}/restore', [UserController::class, 'restoreUser'])
        ->where('id', '[0-9]+')
        ->name('users.restore');

    Route::delete('/users/{id}/force', [UserController::class, 'forceDeleteUser'])
        ->where('id', '[0-9]+')
        ->name('users.force-delete');
});
