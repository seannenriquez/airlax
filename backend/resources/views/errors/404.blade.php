<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Page not found - {{ config('app.name') }}</title>
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=inter:400,500,600" rel="stylesheet">
        @vite('src/styles/main.css')
    </head>
    <body class="bg-muted-subtle">
        <main class="min-h-screen flex items-center justify-center px-4">
            <div class="w-full max-w-[440px] bg-background border border-border rounded-panel p-8">
                <a href="{{ route('home') }}" class="flex items-center gap-3">
                    <span class="w-11 h-11 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M3 8h11a3 3 0 1 0-3-3" />
                            <path d="M3 12h15a3 3 0 1 1-3 3" />
                            <path d="M3 16h7" />
                        </svg>
                    </span>
                    <span class="text-base font-semibold">{{ config('app.name') }}</span>
                </a>
                <h1 class="mt-8 text-[28px] font-semibold">Page not found</h1>
                <a href="{{ route('home') }}" class="mt-6 h-10 w-full rounded-control bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center">
                    Go to the map
                </a>
            </div>
        </main>
    </body>
</html>
