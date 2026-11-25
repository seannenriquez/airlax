<?php

namespace Database\Seeders;

use App\Models\City;
use App\Models\Forecast;
use Illuminate\Database\Seeder;

class ForecastSeeder extends Seeder
{
    private const HOURS_PER_DAY = 24;

    private const DAYS_OF_FORECAST = 5;

    private const DAILY_AQI_CHANGE = [0, 8, -6, 14, -4, 4];

    private const DAILY_TEMPERATURE_CHANGE = [0, 1, -2, 0, -1, 1];

    private const DAILY_RAIN_CHANGE = [0, 25, 10, -5, 30, 0];

    private const MAXIMUM_RAIN_CHANCE = 100;

    private const RAIN_THRESHOLD = 60;

    private const CLOUD_THRESHOLD = 35;

    private const SUNRISE_HOUR = 6;

    private const SUNSET_HOUR = 18;

    public function run(): void
    {
        $cities = City::all();
        $currentHour = now()->startOfHour();
        $totalHours = self::HOURS_PER_DAY * self::DAYS_OF_FORECAST;

        foreach ($cities as $city) {
            $baseAqi = SampleWeather::baseAqiFor($city->name);

            for ($hoursAhead = 1; $hoursAhead <= $totalHours; $hoursAhead++) {
                $forecastFor = $currentHour->copy()->addHours($hoursAhead);
                $hourOfDay = $forecastFor->hour;
                $dayNumber = intdiv($hoursAhead, self::HOURS_PER_DAY);

                $aqi = max(0, $baseAqi + SampleWeather::HOURLY_AQI_CHANGE[$hourOfDay] + self::DAILY_AQI_CHANGE[$dayNumber]);
                $temperature = SampleWeather::HOURLY_TEMPERATURE[$hourOfDay] + self::DAILY_TEMPERATURE_CHANGE[$dayNumber];
                $rainChance = SampleWeather::HOURLY_RAIN_CHANCE[$hourOfDay] + self::DAILY_RAIN_CHANGE[$dayNumber];
                $rainChance = min(self::MAXIMUM_RAIN_CHANCE, max(0, $rainChance));

                Forecast::create([
                    'city_id' => $city->id,
                    'forecast_for' => $forecastFor,
                    'aqi' => $aqi,
                    'temperature' => $temperature,
                    'rain_chance' => $rainChance,
                    'wind_speed' => SampleWeather::HOURLY_WIND_SPEED[$hourOfDay],
                    'weather' => $this->weatherFor($hourOfDay, $rainChance),
                ]);
            }
        }
    }

    // Weather name for an hour
    private function weatherFor(int $hourOfDay, int $rainChance): string
    {
        if ($rainChance >= self::RAIN_THRESHOLD) {
            return 'rain';
        }

        $isNight = $hourOfDay < self::SUNRISE_HOUR || $hourOfDay >= self::SUNSET_HOUR;

        if ($isNight) {
            return 'clear_night';
        }

        if ($rainChance >= self::CLOUD_THRESHOLD) {
            return 'cloudy';
        }

        return 'sunny';
    }
}
