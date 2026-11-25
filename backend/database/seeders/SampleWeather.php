<?php

namespace Database\Seeders;

class SampleWeather
{
    public const DEFAULT_BASE_AQI = 70;

    public const CITY_BASE_AQI = [
        'Quezon City' => 72,
        'Manila' => 88,
        'Caloocan' => 104,
        'Valenzuela' => 112,
        'Malabon' => 96,
        'Marikina' => 54,
        'Pasig' => 68,
        'Mandaluyong' => 81,
        'Makati' => 76,
        'Pasay' => 92,
        'Taguig' => 58,
        'Parañaque' => 64,
        'Las Piñas' => 44,
        'Muntinlupa' => 38,
    ];

    public const HOURLY_AQI_CHANGE = [-14, -16, -18, -18, -16, -10, 0, 12, 18, 14, 6, 2, 0, 0, 2, 4, 10, 18, 20, 14, 6, 0, -6, -10];

    public const HOURLY_TEMPERATURE = [26, 26, 25, 25, 25, 25, 26, 27, 29, 30, 31, 32, 33, 33, 33, 32, 31, 30, 29, 28, 28, 27, 27, 26];

    public const HOURLY_HUMIDITY = [84, 85, 86, 87, 87, 86, 84, 80, 75, 71, 68, 65, 62, 61, 61, 63, 66, 70, 74, 77, 79, 81, 82, 83];

    public const HOURLY_WIND_SPEED = [6, 6, 5, 5, 5, 6, 7, 9, 10, 11, 12, 13, 14, 14, 13, 12, 11, 10, 9, 8, 8, 7, 7, 6];

    public const HOURLY_RAIN_CHANCE = [10, 10, 10, 10, 10, 10, 10, 10, 10, 15, 20, 25, 30, 40, 45, 45, 40, 30, 25, 20, 15, 10, 10, 10];

    // Starting AQI for a city
    public static function baseAqiFor(string $cityName): int
    {
        if (array_key_exists($cityName, self::CITY_BASE_AQI)) {
            return self::CITY_BASE_AQI[$cityName];
        }

        return self::DEFAULT_BASE_AQI;
    }
}
