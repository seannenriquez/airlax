<?php

namespace App\Support;

class OpenMeteoData
{
    private const HOUR_TEXT_LENGTH = 13;

    private const FIRST_RAIN_CODE = 51;

    private const CLOUDY_CODES = [2, 3, 45, 48];

    private const POLLUTANT_NAMES = [
        'us_aqi_pm2_5' => 'PM2.5',
        'us_aqi_pm10' => 'PM10',
        'us_aqi_ozone' => 'O3',
        'us_aqi_nitrogen_dioxide' => 'NO2',
        'us_aqi_carbon_monoxide' => 'CO',
        'us_aqi_sulphur_dioxide' => 'SO2',
    ];

    // Pollutant with the highest AQI
    public static function mainPollutant(array $currentAir): ?string
    {
        $mainPollutant = null;
        $highestAqi = -1;

        foreach (self::POLLUTANT_NAMES as $field => $pollutantName) {
            $pollutantAqi = $currentAir[$field] ?? null;

            if ($pollutantAqi !== null && $pollutantAqi > $highestAqi) {
                $highestAqi = $pollutantAqi;
                $mainPollutant = $pollutantName;
            }
        }

        return $mainPollutant;
    }

    // Rain chance for the current hour
    public static function rainChanceNow(array $weather, string $currentTime): ?int
    {
        $currentHour = substr($currentTime, 0, self::HOUR_TEXT_LENGTH) . ':00';
        $index = array_search($currentHour, $weather['hourly']['time']);

        if ($index === false) {
            return null;
        }

        return $weather['hourly']['precipitation_probability'][$index];
    }

    // Our weather name from an Open-Meteo weather code
    public static function weatherName(?int $weatherCode, ?int $isDay): string
    {
        if ($weatherCode !== null && $weatherCode >= self::FIRST_RAIN_CODE) {
            return 'rain';
        }

        if (in_array($weatherCode, self::CLOUDY_CODES)) {
            return 'cloudy';
        }

        if ($isDay === 0) {
            return 'clear_night';
        }

        return 'sunny';
    }
}
