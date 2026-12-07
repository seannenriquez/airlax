<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Fillable([
    'name',
    'latitude',
    'longitude',
    'is_active',
    'is_featured',
])]
class City extends Model
{
    use SoftDeletes;

    private const NEARBY_DEGREES = 0.01;

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
        ];
    }

    public function readings(): HasMany
    {
        return $this->hasMany(Reading::class);
    }

    public function latestReading(): HasOne
    {
        return $this->hasOne(Reading::class)->latestOfMany('recorded_at');
    }

    public function forecasts(): HasMany
    {
        return $this->hasMany(Forecast::class);
    }

    // A city or saved town within about 1 km of a point
    public static function findNear(float $latitude, float $longitude): ?City
    {
        return City::whereBetween('latitude', [$latitude - self::NEARBY_DEGREES, $latitude + self::NEARBY_DEGREES])
            ->whereBetween('longitude', [$longitude - self::NEARBY_DEGREES, $longitude + self::NEARBY_DEGREES])
            ->where('is_active', true)
            ->first();
    }
}
