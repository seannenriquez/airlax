<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'city_id',
    'aqi',
    'category',
    'dominant_pollutant',
    'pm25',
    'pm10',
    'o3',
    'no2',
    'co',
    'so2',
    'temperature',
    'humidity',
    'wind_speed',
    'wind_direction',
    'rain_chance',
    'source',
    'recorded_at',
])]
class Reading extends Model
{
    protected function casts(): array
    {
        return [
            'aqi' => 'integer',
            'pm25' => 'float',
            'pm10' => 'float',
            'o3' => 'float',
            'no2' => 'float',
            'co' => 'float',
            'so2' => 'float',
            'temperature' => 'float',
            'humidity' => 'integer',
            'wind_speed' => 'float',
            'wind_direction' => 'integer',
            'rain_chance' => 'integer',
            'recorded_at' => 'datetime',
        ];
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }
}
