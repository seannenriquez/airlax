<?php

namespace App\Http\Controllers;

use App\Models\Advisory;
use App\Models\City;
use App\Models\Forecast;
use App\Models\Reading;
use App\Services\OpenMeteoService;
use App\Support\AqiScale;
use App\Support\ForecastDays;
use App\Support\OpenMeteoData;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class PlaceController extends Controller
{
    private const TIMEZONE = 'Asia/Manila';

    private const SOURCE = 'open-meteo';

    private const CACHE_MINUTES = 60;

    private const HOURS_OF_HISTORY = 24;

    private const HOURS_OF_FORECAST = 24;

    private const HOUR_STEP = 2;

    private const DAYS_OF_FORECAST = 4;

    private const SOUTHMOST_LATITUDE = 4.5;

    private const NORTHMOST_LATITUDE = 21.5;

    private const WESTMOST_LONGITUDE = 116;

    private const EASTMOST_LONGITUDE = 127;

    public function __construct(private OpenMeteoService $openMeteo)
    {
    }

    // Public

    // Places in the Philippines that match what was typed
    public function searchPlaces(Request $request): JsonResponse
    {
        $validatedData = $request->validate([
            'name' => [
                'required',
                'string',
                'min:2',
                'max:100',
            ],
        ], [
            'name.required' => 'Type a place to search for.',
            'name.min' => 'Type at least 2 letters to search.',
            'name.max' => 'Keep the search under 100 characters.',
        ]);

        try {
            $places = $this->openMeteo->searchPlaces($validatedData['name']);
        } catch (\Throwable $e) {
            Log::warning('Place search failed: ' . $e->getMessage());
            return $this->openMeteoUnavailable();
        }

        return response()->json([
            'success' => true,
            'message' => count($places) . ' places found for "' . $validatedData['name'] . '".',
            'data' => $places,
        ], 200);
    }

    // Air quality right now for one place
    public function getPlaceConditions(Request $request): JsonResponse
    {
        $place = $this->validatePlace($request);

        try {
            $placeData = $this->loadPlaceData($place, $request->boolean('refresh'));
        } catch (\Throwable $e) {
            Log::warning('Place conditions failed: ' . $e->getMessage());
            return $this->openMeteoUnavailable();
        }

        $reading = $this->buildCurrentReading($placeData['airQuality'], $placeData['weather']);

        return response()->json([
            'success' => true,
            'message' => 'Air quality for ' . $place['name'] . '.',
            'data' => [
                'city' => $this->describePlace($place, $reading),
                'readings' => $this->buildRecentReadings($placeData['airQuality'], $placeData['weather'], $reading),
                'advisory' => Advisory::findForAqi($reading->aqi),
                'is_stale' => false,
            ],
        ], 200);
    }

    // Hourly and daily forecast for one place
    public function getPlaceForecast(Request $request): JsonResponse
    {
        $place = $this->validatePlace($request);

        try {
            $placeData = $this->loadPlaceData($place, $request->boolean('refresh'));
        } catch (\Throwable $e) {
            Log::warning('Place forecast failed: ' . $e->getMessage());
            return $this->openMeteoUnavailable();
        }

        $reading = $this->buildCurrentReading($placeData['airQuality'], $placeData['weather']);
        $forecasts = $this->buildForecasts($placeData['airQuality'], $placeData['weather']);

        $hourlyForecasts = [];
        $forecastsForDays = [];
        $firstDay = now()->addDay()->startOfDay();
        $lastDay = now()->addDays(self::DAYS_OF_FORECAST)->endOfDay();

        foreach ($forecasts as $index => $forecast) {
            if ($index < self::HOURS_OF_FORECAST && $index % self::HOUR_STEP === 0) {
                $hourlyForecasts[] = $forecast;
            }

            if ($forecast->forecast_for->betweenIncluded($firstDay, $lastDay)) {
                $forecastsForDays[] = $forecast;
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Forecast for ' . $place['name'] . '.',
            'data' => [
                'city' => $this->describePlace($place, $reading),
                'hours' => $hourlyForecasts,
                'days' => ForecastDays::summarise($forecastsForDays),
                'is_stale' => false,
            ],
        ], 200);
    }

    // Check the place sent by the page
    private function validatePlace(Request $request): array
    {
        return $request->validate([
            'name' => [
                'required',
                'string',
                'max:100',
            ],
            'province' => [
                'nullable',
                'string',
                'max:100',
            ],
            'latitude' => [
                'required',
                'numeric',
                'between:' . self::SOUTHMOST_LATITUDE . ',' . self::NORTHMOST_LATITUDE,
            ],
            'longitude' => [
                'required',
                'numeric',
                'between:' . self::WESTMOST_LONGITUDE . ',' . self::EASTMOST_LONGITUDE,
            ],
            'refresh' => [
                'nullable',
                'boolean',
            ],
        ], [
            'name.required' => 'Choose a place first.',
            'latitude.required' => 'The place is missing its latitude.',
            'latitude.between' => 'This place is outside the Philippines.',
            'longitude.required' => 'The place is missing its longitude.',
            'longitude.between' => 'This place is outside the Philippines.',
        ]);
    }

    // Open-Meteo data for a place, kept for an hour
    private function loadPlaceData(array $place, bool $refresh): array
    {
        $cacheKey = 'place-data:' . round($place['latitude'], 3) . ',' . round($place['longitude'], 3);

        if ($refresh) {
            Cache::forget($cacheKey);
        }

        return Cache::remember($cacheKey, now()->addMinutes(self::CACHE_MINUTES), function () use ($place) {
            $location = collect([
                (object) [
                    'latitude' => $place['latitude'],
                    'longitude' => $place['longitude'],
                ],
            ]);

            return [
                'airQuality' => $this->openMeteo->getAirQuality($location)[0],
                'weather' => $this->openMeteo->getWeather($location)[0],
            ];
        });
    }

    // The reading for right now, not saved to the database
    private function buildCurrentReading(array $airQuality, array $weather): Reading
    {
        $currentAir = $airQuality['current'];
        $currentWeather = $weather['current'];

        return new Reading([
            'aqi' => $currentAir['us_aqi'],
            'category' => AqiScale::levelName($currentAir['us_aqi']),
            'dominant_pollutant' => OpenMeteoData::mainPollutant($currentAir),
            'pm25' => $currentAir['pm2_5'],
            'pm10' => $currentAir['pm10'],
            'o3' => $currentAir['ozone'],
            'no2' => $currentAir['nitrogen_dioxide'],
            'co' => $currentAir['carbon_monoxide'],
            'so2' => $currentAir['sulphur_dioxide'],
            'temperature' => $currentWeather['temperature_2m'],
            'humidity' => $currentWeather['relative_humidity_2m'],
            'wind_speed' => $currentWeather['wind_speed_10m'],
            'wind_direction' => $currentWeather['wind_direction_10m'],
            'rain_chance' => OpenMeteoData::rainChanceNow($weather, $currentAir['time']),
            'source' => self::SOURCE,
            'recorded_at' => Carbon::parse($currentAir['time'], self::TIMEZONE),
        ]);
    }

    // The past 24 hours, then now
    private function buildRecentReadings(array $airQuality, array $weather, Reading $currentReading): array
    {
        $currentHour = $currentReading->recorded_at->copy()->startOfHour();
        $oldestHour = $currentHour->copy()->subHours(self::HOURS_OF_HISTORY);
        $weatherIndexByTime = array_flip($weather['hourly']['time']);
        $readings = [];

        foreach ($airQuality['hourly']['time'] as $index => $time) {
            $recordedAt = Carbon::parse($time, self::TIMEZONE);
            $aqi = $airQuality['hourly']['us_aqi'][$index];

            if ($recordedAt->lessThan($oldestHour) || $recordedAt->greaterThanOrEqualTo($currentHour) || $aqi === null) {
                continue;
            }

            $reading = [
                'aqi' => $aqi,
                'temperature' => null,
                'humidity' => null,
                'wind_speed' => null,
                'recorded_at' => $recordedAt,
            ];

            if (array_key_exists($time, $weatherIndexByTime)) {
                $weatherIndex = $weatherIndexByTime[$time];
                $reading['temperature'] = $weather['hourly']['temperature_2m'][$weatherIndex];
                $reading['humidity'] = $weather['hourly']['relative_humidity_2m'][$weatherIndex];
                $reading['wind_speed'] = $weather['hourly']['wind_speed_10m'][$weatherIndex];
            }

            $readings[] = $reading;
        }

        $readings[] = [
            'aqi' => $currentReading->aqi,
            'temperature' => $currentReading->temperature,
            'humidity' => $currentReading->humidity,
            'wind_speed' => $currentReading->wind_speed,
            'recorded_at' => $currentReading->recorded_at,
        ];

        return $readings;
    }

    // Hourly forecasts from this hour on, not saved to the database
    private function buildForecasts(array $airQuality, array $weather): array
    {
        $firstHour = Carbon::parse($airQuality['current']['time'], self::TIMEZONE)->startOfHour();
        $aqiByTime = array_combine($airQuality['hourly']['time'], $airQuality['hourly']['us_aqi']);
        $hourlyWeather = $weather['hourly'];
        $forecasts = [];

        foreach ($hourlyWeather['time'] as $index => $time) {
            $forecastFor = Carbon::parse($time, self::TIMEZONE);

            if ($forecastFor->lessThan($firstHour) || !isset($aqiByTime[$time])) {
                continue;
            }

            $forecasts[] = new Forecast([
                'forecast_for' => $forecastFor,
                'aqi' => $aqiByTime[$time],
                'temperature' => $hourlyWeather['temperature_2m'][$index],
                'rain_chance' => $hourlyWeather['precipitation_probability'][$index] ?? 0,
                'wind_speed' => $hourlyWeather['wind_speed_10m'][$index],
                'weather' => OpenMeteoData::weatherName($hourlyWeather['weather_code'][$index], $hourlyWeather['is_day'][$index]),
            ]);
        }

        return $forecasts;
    }

    // The place in the same shape as a city
    private function describePlace(array $place, Reading $reading): array
    {
        $matchingCity = City::findNear((float) $place['latitude'], (float) $place['longitude']);

        return [
            'id' => $matchingCity?->id,
            'name' => $place['name'],
            'province' => $place['province'] ?? null,
            'latitude' => (float) $place['latitude'],
            'longitude' => (float) $place['longitude'],
            'latest_reading' => $reading,
        ];
    }

    // Open-Meteo could not be reached
    private function openMeteoUnavailable(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Could not reach Open-Meteo for this place. Try again in a minute.',
            'data' => null,
        ], 503);
    }
}
