<?php

namespace App\Console\Commands;

use App\Models\City;
use App\Models\Forecast;
use App\Models\Reading;
use App\Services\OpenMeteoService;
use App\Support\AqiScale;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class FetchReadings extends Command
{
    protected $signature = 'airlax:fetch-readings';

    protected $description = 'Save the latest air quality, weather and forecast from Open-Meteo for every active city';

    private const SOURCE = 'open-meteo';

    private const TIMEZONE = 'Asia/Manila';

    private const HOUR_TEXT_LENGTH = 13;

    private const HOURS_OF_HISTORY = 24;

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

    public function handle(OpenMeteoService $openMeteo): int
    {
        $cities = City::where('is_active', true)->orderBy('id')->get();

        if (count($cities) === 0) {
            $this->info('There are no active cities to fetch.');
            return self::SUCCESS;
        }

        try {
            $airQualityResults = $openMeteo->getAirQuality($cities);
            $weatherResults = $openMeteo->getWeather($cities);
        } catch (\Throwable $e) {
            Log::warning('airlax:fetch-readings could not reach Open-Meteo: ' . $e->getMessage());
            $this->error('Could not reach Open-Meteo. The last saved readings stay in place. Reason: ' . $e->getMessage());
            return self::FAILURE;
        }

        $summaryRows = [];

        foreach ($cities as $index => $city) {
            $airQuality = $airQualityResults[$index];
            $weather = $weatherResults[$index];

            if ($airQuality['current']['us_aqi'] === null) {
                $this->warn('No AQI for ' . $city->name . ' right now, skipped.');
                continue;
            }

            DB::beginTransaction();

            try {
                $this->saveRecentHistory($city, $airQuality, $weather);
                $reading = $this->saveReading($city, $airQuality, $weather);
                $forecastCount = $this->saveForecasts($city, $airQuality, $weather);

                DB::commit();
            } catch (\Throwable $e) {
                DB::rollBack();
                throw $e;
            }

            $summaryRows[] = [
                $city->name,
                $reading->aqi,
                $reading->dominant_pollutant,
                $reading->temperature . '°C',
                $forecastCount,
            ];
        }

        $this->table(['City', 'AQI', 'Main pollutant', 'Temperature', 'Forecast hours'], $summaryRows);
        $this->info('Saved readings for ' . count($summaryRows) . ' of ' . count($cities) . ' cities.');

        return self::SUCCESS;
    }

    // Save the current reading for one city
    private function saveReading(City $city, array $airQuality, array $weather): Reading
    {
        $currentAir = $airQuality['current'];
        $currentWeather = $weather['current'];
        $recordedAt = Carbon::parse($currentAir['time'], self::TIMEZONE);

        $reading = Reading::where('city_id', $city->id)
            ->where('recorded_at', $recordedAt)
            ->first();

        if ($reading === null) {
            $reading = new Reading();
            $reading->city_id = $city->id;
            $reading->recorded_at = $recordedAt;
        }

        $reading->aqi = $currentAir['us_aqi'];
        $reading->category = AqiScale::levelName($currentAir['us_aqi']);
        $reading->dominant_pollutant = $this->findMainPollutant($currentAir);
        $reading->pm25 = $currentAir['pm2_5'];
        $reading->pm10 = $currentAir['pm10'];
        $reading->o3 = $currentAir['ozone'];
        $reading->no2 = $currentAir['nitrogen_dioxide'];
        $reading->co = $currentAir['carbon_monoxide'];
        $reading->so2 = $currentAir['sulphur_dioxide'];
        $reading->temperature = $currentWeather['temperature_2m'];
        $reading->humidity = $currentWeather['relative_humidity_2m'];
        $reading->wind_speed = $currentWeather['wind_speed_10m'];
        $reading->wind_direction = $currentWeather['wind_direction_10m'];
        $reading->rain_chance = $this->findRainChanceNow($weather, $currentAir['time']);
        $reading->source = self::SOURCE;
        $reading->save();

        return $reading;
    }

    // Save the past 24 hours of AQI and weather
    private function saveRecentHistory(City $city, array $airQuality, array $weather): void
    {
        $currentHour = Carbon::parse($airQuality['current']['time'], self::TIMEZONE)->startOfHour();
        $oldestHour = $currentHour->copy()->subHours(self::HOURS_OF_HISTORY);

        $weatherIndexByTime = [];

        foreach ($weather['hourly']['time'] as $index => $time) {
            $weatherIndexByTime[$time] = $index;
        }

        foreach ($airQuality['hourly']['time'] as $index => $time) {
            $recordedAt = Carbon::parse($time, self::TIMEZONE);
            $aqi = $airQuality['hourly']['us_aqi'][$index];

            if ($recordedAt->lessThan($oldestHour) || $recordedAt->greaterThanOrEqualTo($currentHour) || $aqi === null) {
                continue;
            }

            $reading = Reading::where('city_id', $city->id)
                ->where('recorded_at', $recordedAt)
                ->first();

            if ($reading === null) {
                $reading = new Reading();
                $reading->city_id = $city->id;
                $reading->recorded_at = $recordedAt;
            }

            $reading->aqi = $aqi;
            $reading->category = AqiScale::levelName($aqi);
            $reading->source = self::SOURCE;

            if (array_key_exists($time, $weatherIndexByTime)) {
                $weatherIndex = $weatherIndexByTime[$time];
                $reading->temperature = $weather['hourly']['temperature_2m'][$weatherIndex];
                $reading->humidity = $weather['hourly']['relative_humidity_2m'][$weatherIndex];
                $reading->wind_speed = $weather['hourly']['wind_speed_10m'][$weatherIndex];
                $reading->rain_chance = $weather['hourly']['precipitation_probability'][$weatherIndex];
            }

            $reading->save();
        }
    }

    // Replace the upcoming forecast hours for one city
    private function saveForecasts(City $city, array $airQuality, array $weather): int
    {
        $firstHour = Carbon::parse($airQuality['current']['time'], self::TIMEZONE)->startOfHour();

        Forecast::where('city_id', $city->id)
            ->where('forecast_for', '>=', $firstHour)
            ->delete();

        $aqiByTime = [];

        foreach ($airQuality['hourly']['time'] as $index => $time) {
            $aqiByTime[$time] = $airQuality['hourly']['us_aqi'][$index];
        }

        $savedCount = 0;
        $hourlyWeather = $weather['hourly'];

        foreach ($hourlyWeather['time'] as $index => $time) {
            $forecastFor = Carbon::parse($time, self::TIMEZONE);

            if ($forecastFor->lessThan($firstHour)) {
                continue;
            }

            if (!array_key_exists($time, $aqiByTime) || $aqiByTime[$time] === null) {
                continue;
            }

            Forecast::create([
                'city_id' => $city->id,
                'forecast_for' => $forecastFor,
                'aqi' => $aqiByTime[$time],
                'temperature' => $hourlyWeather['temperature_2m'][$index],
                'rain_chance' => $hourlyWeather['precipitation_probability'][$index] ?? 0,
                'wind_speed' => $hourlyWeather['wind_speed_10m'][$index],
                'weather' => $this->weatherName($hourlyWeather['weather_code'][$index], $hourlyWeather['is_day'][$index]),
            ]);

            $savedCount = $savedCount + 1;
        }

        return $savedCount;
    }

    // Pollutant with the highest AQI
    private function findMainPollutant(array $currentAir): ?string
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
    private function findRainChanceNow(array $weather, string $currentTime): ?int
    {
        $currentHour = substr($currentTime, 0, self::HOUR_TEXT_LENGTH) . ':00';
        $index = array_search($currentHour, $weather['hourly']['time']);

        if ($index === false) {
            return null;
        }

        return $weather['hourly']['precipitation_probability'][$index];
    }

    // Our weather name from an Open-Meteo weather code
    private function weatherName(?int $weatherCode, ?int $isDay): string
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
