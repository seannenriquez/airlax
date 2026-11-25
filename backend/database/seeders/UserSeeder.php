<?php

namespace Database\Seeders;

use App\Models\City;
use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public const ADMIN_EMAIL = 'admin@airlax.test';

    private const ADMIN_PASSWORD = 'Airlax#Admin2026';

    public const VIEWER_EMAIL = 'maria@airlax.test';

    private const VIEWER_PASSWORD = 'Airlax#User2026';

    public function run(): void
    {
        $quezonCity = City::where('name', 'Quezon City')->first();
        $makati = City::where('name', 'Makati')->first();

        User::create([
            'name' => 'Edgar Luna',
            'email' => self::ADMIN_EMAIL,
            'password' => self::ADMIN_PASSWORD,
            'role' => User::ROLE_ADMIN,
            'home_city_id' => $quezonCity->id,
            'email_verified_at' => now(),
        ]);

        User::create([
            'name' => 'Maria Santos',
            'email' => self::VIEWER_EMAIL,
            'password' => self::VIEWER_PASSWORD,
            'role' => User::ROLE_VIEWER,
            'home_city_id' => $makati->id,
            'email_verified_at' => now(),
        ]);
    }
}
