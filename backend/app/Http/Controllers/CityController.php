<?php

namespace App\Http\Controllers;

use App\Models\Advisory;
use App\Models\City;
use App\Models\Forecast;
use App\Support\AqiScale;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;

class CityController extends Controller
{
    private const HOURS_OF_HISTORY = 24;

    private const HOURS_OF_FORECAST = 24;

    private const HOUR_STEP = 2;

    private const DAYS_OF_FORECAST = 4;

    private const MIDDAY_HOUR = 12;

    private const STALE_AFTER_HOURS = 3;

    // Public

    // All active cities with their latest reading
    public function getCities(): JsonResponse
    {
        $cities = City::with('latestReading')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'message' => count($cities) . ' cities found.',
            'data' => $cities,
        ], 200);
    }

    // One city with readings and its advisory
    public function getCity(int $id): JsonResponse
    {
        $city = City::with('latestReading')
            ->where('is_active', true)
            ->find($id);

        if ($city === null) {
            return response()->json([
                'success' => false,
                'message' => 'City not found.',
                'data' => null,
            ], 404);
        }

        $recentReadings = collect();
        $advisory = null;

        if ($city->latestReading !== null) {
            $oldestTime = $city->latestReading->recorded_at->copy()->subHours(self::HOURS_OF_HISTORY);

            $recentReadings = $city->readings()
                ->where('recorded_at', '>', $oldestTime)
                ->orderBy('recorded_at')
                ->get([
                    'aqi',
                    'temperature',
                    'humidity',
                    'wind_speed',
                    'recorded_at',
                ]);

            $advisory = $this->findAdvisoryFor($city->latestReading->aqi);
        }

        return response()->json([
            'success' => true,
            'message' => 'Air quality for ' . $city->name . '.',
            'data' => [
                'city' => $city,
                'readings' => $recentReadings,
                'advisory' => $advisory,
                'is_stale' => $this->isStale($city),
            ],
        ], 200);
    }

    // Hourly and daily forecast for one city
    public function getCityForecast(int $id): JsonResponse
    {
        $city = City::with('latestReading')
            ->where('is_active', true)
            ->find($id);

        if ($city === null) {
            return response()->json([
                'success' => false,
                'message' => 'City not found.',
                'data' => null,
            ], 404);
        }

        $nextDayOfForecasts = Forecast::where('city_id', $city->id)
            ->where('forecast_for', '>=', now()->startOfHour())
            ->orderBy('forecast_for')
            ->limit(self::HOURS_OF_FORECAST)
            ->get();

        $hourlyForecasts = [];

        foreach ($nextDayOfForecasts as $index => $forecast) {
            if ($index % self::HOUR_STEP === 0) {
                $hourlyForecasts[] = $forecast;
            }
        }

        $firstDay = now()->addDay()->startOfDay();
        $lastDay = now()->addDays(self::DAYS_OF_FORECAST)->endOfDay();

        $forecastsForDays = Forecast::where('city_id', $city->id)
            ->where('forecast_for', '>=', $firstDay)
            ->where('forecast_for', '<=', $lastDay)
            ->orderBy('forecast_for')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Forecast for ' . $city->name . '.',
            'data' => [
                'city' => $city,
                'hours' => $hourlyForecasts,
                'days' => $this->summariseDays($forecastsForDays),
                'is_stale' => $this->isStale($city),
            ],
        ], 200);
    }

    // Is the latest reading too old to be live
    private function isStale(City $city): bool
    {
        if ($city->latestReading === null) {
            return true;
        }

        return $city->latestReading->recorded_at->lessThan(now()->subHours(self::STALE_AFTER_HOURS));
    }

    // Advisory that covers an AQI number
    private function findAdvisoryFor(int $aqi): ?Advisory
    {
        return Advisory::where('aqi_min', '<=', $aqi)
            ->where('aqi_max', '>=', $aqi)
            ->orderBy('aqi_min')
            ->first();
    }

    // One summary row per day
    private function summariseDays(Collection $forecasts): array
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
