<?php

namespace Database\Seeders;

use App\Models\City;
use Illuminate\Database\Seeder;

class CitySeeder extends Seeder
{
    private const CITIES = [
        [
            'name' => 'Quezon City',
            'latitude' => 14.676,
            'longitude' => 121.044,
        ],
        [
            'name' => 'Manila',
            'latitude' => 14.599,
            'longitude' => 120.984,
        ],
        [
            'name' => 'Caloocan',
            'latitude' => 14.735,
            'longitude' => 121.030,
        ],
        [
            'name' => 'Valenzuela',
            'latitude' => 14.700,
            'longitude' => 120.983,
        ],
        [
            'name' => 'Malabon',
            'latitude' => 14.662,
            'longitude' => 120.957,
        ],
        [
            'name' => 'Marikina',
            'latitude' => 14.650,
            'longitude' => 121.103,
        ],
        [
            'name' => 'Pasig',
            'latitude' => 14.576,
            'longitude' => 121.085,
        ],
        [
            'name' => 'Mandaluyong',
            'latitude' => 14.582,
            'longitude' => 121.036,
        ],
        [
            'name' => 'Makati',
            'latitude' => 14.552,
            'longitude' => 121.020,
        ],
        [
            'name' => 'Pasay',
            'latitude' => 14.535,
            'longitude' => 121.000,
        ],
        [
            'name' => 'Taguig',
            'latitude' => 14.517,
            'longitude' => 121.050,
        ],
        [
            'name' => 'Parañaque',
            'latitude' => 14.479,
            'longitude' => 121.019,
        ],
        [
            'name' => 'Las Piñas',
            'latitude' => 14.445,
            'longitude' => 120.993,
        ],
        [
            'name' => 'Muntinlupa',
            'latitude' => 14.408,
            'longitude' => 121.041,
        ],
    ];

    public function run(): void
    {
        foreach (self::CITIES as $city) {
            City::create([
                'name' => $city['name'],
                'latitude' => $city['latitude'],
                'longitude' => $city['longitude'],
                'is_active' => true,
            ]);
        }
    }
}
