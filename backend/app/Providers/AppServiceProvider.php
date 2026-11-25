<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    private const ACCOUNT_REQUESTS_PER_MINUTE = 10;

    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Limit account requests per address and page
        RateLimiter::for('accounts', function (Request $request) {
            return Limit::perMinute(self::ACCOUNT_REQUESTS_PER_MINUTE)->by($request->ip() . '|' . $request->path());
        });
    }
}
