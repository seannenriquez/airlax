<?php

namespace App\Services;

use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class OpenMeteoService
{
    private const TIMEZONE = 'Asia/Manila';

    private const FORECAST_DAYS = 5;

    private const PAST_DAYS = 1;

    private const SEARCH_RESULT_COUNT = 8;

    private const COUNTRY_CODE = 'PH';

    private const AIR_QUALITY_NOW = [
        'us_aqi',
        'us_aqi_pm2_5',
        'us_aqi_pm10',
        'us_aqi_ozone',
        'us_aqi_nitrogen_dioxide',
        'us_aqi_carbon_monoxide',
        'us_aqi_sulphur_dioxide',
        'pm2_5',
        'pm10',
        'ozone',
        'nitrogen_dioxide',
        'carbon_monoxide',
        'sulphur_dioxide',
    ];

    private const AIR_QUALITY_HOURLY = [
        'us_aqi',
    ];

    private const WEATHER_NOW = [
        'temperature_2m',
        'relative_humidity_2m',
        'wind_speed_10m',
        'wind_direction_10m',
    ];

    private const WEATHER_HOURLY = [
        'temperature_2m',
        'relative_humidity_2m',
        'precipitation_probability',
        'wind_speed_10m',
        'weather_code',
        'is_day',
    ];

    // Air quality for every city, in one request
    public function getAirQuality(Collection $cities): array
    {
        return $this->askOpenMeteo(config('services.open_meteo.air_quality_url'), $cities, [
            'current' => implode(',', self::AIR_QUALITY_NOW),
            'hourly' => implode(',', self::AIR_QUALITY_HOURLY),
            'past_days' => self::PAST_DAYS,
        ]);
    }

    // Weather for every city, in one request
    public function getWeather(Collection $cities): array
    {
        return $this->askOpenMeteo(config('services.open_meteo.weather_url'), $cities, [
            'current' => implode(',', self::WEATHER_NOW),
            'hourly' => implode(',', self::WEATHER_HOURLY),
            'past_days' => self::PAST_DAYS,
        ]);
    }

    // Places in the Philippines that match a name
    public function searchPlaces(string $name): array
    {
        $response = Http::timeout(config('services.open_meteo.timeout_seconds'))->get(config('services.open_meteo.search_url'), [
            'name' => $name,
            'count' => self::SEARCH_RESULT_COUNT,
            'language' => 'en',
            'countryCode' => self::COUNTRY_CODE,
        ]);

        if ($response->failed()) {
            throw new RuntimeException('Open-Meteo search answered with status ' . $response->status() . ': ' . $response->body());
        }

        $places = [];

        foreach ($response->json('results') ?? [] as $result) {
            $places[] = [
                'name' => $result['name'],
                'province' => $result['admin2'] ?? null,
                'region' => $result['admin1'] ?? null,
                'latitude' => $result['latitude'],
                'longitude' => $result['longitude'],
            ];
        }

        return $places;
    }

    // Send one request to Open-Meteo, returns one result per city
    private function askOpenMeteo(string $url, Collection $cities, array $fields): array
    {
        $latitudes = [];
        $longitudes = [];

        foreach ($cities as $city) {
            $latitudes[] = $city->latitude;
            $longitudes[] = $city->longitude;
        }

        $response = Http::timeout(config('services.open_meteo.timeout_seconds'))->get($url, [
            'latitude' => implode(',', $latitudes),
            'longitude' => implode(',', $longitudes),
            'current' => $fields['current'],
            'hourly' => $fields['hourly'],
            'past_days' => $fields['past_days'],
            'forecast_days' => self::FORECAST_DAYS,
            'timezone' => self::TIMEZONE,
        ]);

        if ($response->failed()) {
            throw new RuntimeException('Open-Meteo answered with status ' . $response->status() . ': ' . $response->body());
        }

        $results = $response->json();

        if (array_key_exists('latitude', $results)) {
            $results = [$results];
        }

        if (count($results) !== count($cities)) {
            throw new RuntimeException('Open-Meteo sent ' . count($results) . ' results for ' . count($cities) . ' cities.');
        }

        return $results;
    }
}
