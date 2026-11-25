<?php

use Illuminate\Support\Facades\Route;

// Public pages
Route::view('/', 'app')->name('home');
Route::view('/forecast', 'app')->name('forecast');
Route::view('/guide', 'app')->name('guide');

// Account pages
Route::view('/login', 'app')->name('login');
Route::view('/register', 'app')->name('register');
Route::view('/forgot-password', 'app')->name('forgot-password');
Route::view('/saved-places', 'app')->name('saved-places');

// Admin pages
Route::view('/admin', 'app')->name('admin.dashboard');
Route::view('/admin/advisories', 'app')->name('admin.advisories');
Route::view('/admin/cities', 'app')->name('admin.cities');
Route::view('/admin/users', 'app')->name('admin.users');
