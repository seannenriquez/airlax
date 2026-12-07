<?php

namespace App\Http\Controllers;

use App\Models\Advisory;
use App\Models\City;
use App\Models\Forecast;
use App\Support\ForecastDays;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Artisan;

class CityController extends Controller
{
    private const HOURS_OF_HISTORY = 24;

    private const HOURS_OF_FORECAST = 24;

    private const HOUR_STEP = 2;

    private const DAYS_OF_FORECAST = 4;

    private const STALE_AFTER_HOURS = 3;

    // Public

    // All active cities with their latest reading
    public function getCities(): JsonResponse
    {
        $cities = City::with('latestReading')
            ->where('is_active', true)
            ->where('is_featured', true)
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

            $advisory = Advisory::findForAqi($city->latestReading->aqi);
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

    // Fetch new readings for one city from Open-Meteo, then return it
    public function refreshCity(int $id): JsonResponse
    {
        $city = City::where('is_active', true)->find($id);

        if ($city === null) {
            return response()->json([
                'success' => false,
                'message' => 'City not found.',
                'data' => null,
            ], 404);
        }

        Artisan::call('airlax:fetch-readings', ['--city' => $city->id]);

        return $this->getCity($city->id);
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
                'days' => ForecastDays::summarise($forecastsForDays),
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
}
