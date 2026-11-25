<?php

namespace Database\Seeders;

use App\Models\City;
use App\Models\Reading;
use App\Support\AqiScale;
use Illuminate\Database\Seeder;

class ReadingSeeder extends Seeder
{
    private const HOURS_OF_HISTORY = 24;

    private const SOURCE = 'sample';

    private const WIND_DIRECTION_DEGREES = 60;

    private const PM25_PER_AQI = 0.35;

    private const PM10_PER_AQI = 0.6;

    private const O3_PER_AQI = 0.3;

    private const NO2_PER_AQI = 0.25;

    private const CO_PER_AQI = 0.01;

    private const SO2_PER_AQI = 0.05;

    public function run(): void
    {
        $cities = City::all();
        $currentHour = now()->startOfHour();

        foreach ($cities as $city) {
            $baseAqi = SampleWeather::baseAqiFor($city->name);

            for ($hoursAgo = self::HOURS_OF_HISTORY - 1; $hoursAgo >= 0; $hoursAgo--) {
                $recordedAt = $currentHour->copy()->subHours($hoursAgo);
                $hourOfDay = $recordedAt->hour;
                $aqi = max(0, $baseAqi + SampleWeather::HOURLY_AQI_CHANGE[$hourOfDay]);

                Reading::create([
                    'city_id' => $city->id,
                    'aqi' => $aqi,
                    'category' => AqiScale::levelName($aqi),
                    'dominant_pollutant' => 'PM2.5',
                    'pm25' => round($aqi * self::PM25_PER_AQI, 1),
                    'pm10' => round($aqi * self::PM10_PER_AQI, 1),
                    'o3' => round($aqi * self::O3_PER_AQI, 1),
                    'no2' => round($aqi * self::NO2_PER_AQI, 1),
                    'co' => round($aqi * self::CO_PER_AQI, 2),
                    'so2' => round($aqi * self::SO2_PER_AQI, 1),
                    'temperature' => SampleWeather::HOURLY_TEMPERATURE[$hourOfDay],
                    'humidity' => SampleWeather::HOURLY_HUMIDITY[$hourOfDay],
                    'wind_speed' => SampleWeather::HOURLY_WIND_SPEED[$hourOfDay],
                    'wind_direction' => self::WIND_DIRECTION_DEGREES,
                    'rain_chance' => SampleWeather::HOURLY_RAIN_CHANCE[$hourOfDay],
                    'source' => self::SOURCE,
                    'recorded_at' => $recordedAt,
                ]);
            }
        }
    }
}
