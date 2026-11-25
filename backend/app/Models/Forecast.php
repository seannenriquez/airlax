<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'city_id',
    'forecast_for',
    'aqi',
    'temperature',
    'rain_chance',
    'wind_speed',
    'weather',
])]
class Forecast extends Model
{
    protected function casts(): array
    {
        return [
            'forecast_for' => 'datetime',
            'aqi' => 'integer',
            'temperature' => 'float',
            'rain_chance' => 'integer',
            'wind_speed' => 'float',
        ];
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }
}
