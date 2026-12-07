<?php

namespace App\Support;

class ForecastDays
{
    private const MIDDAY_HOUR = 12;

    // One summary row per day from hourly forecasts
    public static function summarise(iterable $forecasts): array
    {
        $forecastsByDay = [];

        foreach ($forecasts as $forecast) {
            $dayKey = $forecast->forecast_for->toDateString();
            $forecastsByDay[$dayKey][] = $forecast;
        }

        $days = [];

        foreach ($forecastsByDay as $dayKey => $forecastsForDay) {
            $highTemperature = null;
            $lowTemperature = null;
            $highestRainChance = 0;
            $highestWindSpeed = 0;
            $highestAqi = 0;
            $middayWeather = $forecastsForDay[0]->weather;

            foreach ($forecastsForDay as $forecast) {
                if ($highTemperature === null || $forecast->temperature > $highTemperature) {
                    $highTemperature = $forecast->temperature;
                }

                if ($lowTemperature === null || $forecast->temperature < $lowTemperature) {
                    $lowTemperature = $forecast->temperature;
                }

                if ($forecast->rain_chance > $highestRainChance) {
                    $highestRainChance = $forecast->rain_chance;
                }

                if ($forecast->wind_speed > $highestWindSpeed) {
                    $highestWindSpeed = $forecast->wind_speed;
                }

                if ($forecast->aqi > $highestAqi) {
                    $highestAqi = $forecast->aqi;
                }

                if ($forecast->forecast_for->hour === self::MIDDAY_HOUR) {
                    $middayWeather = $forecast->weather;
                }
            }

            $days[] = [
                'date' => $dayKey,
                'weather' => $middayWeather,
                'high' => $highTemperature,
                'low' => $lowTemperature,
                'rain_chance' => $highestRainChance,
                'wind_speed' => $highestWindSpeed,
                'aqi' => $highestAqi,
                'category' => AqiScale::levelName($highestAqi),
            ];
        }

        return $days;
    }
}
