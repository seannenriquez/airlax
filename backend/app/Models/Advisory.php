<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Fillable([
    'title',
    'aqi_min',
    'aqi_max',
    'advice',
    'created_by',
    'updated_by',
])]
class Advisory extends Model
{
    use SoftDeletes;

    protected function casts(): array
    {
        return [
            'aqi_min' => 'integer',
            'aqi_max' => 'integer',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by')->withTrashed();
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by')->withTrashed();
    }

    public function changes(): HasMany
    {
        return $this->hasMany(AdvisoryChange::class);
    }

    // Advisories whose AQI range shares a number with this range
    public static function findOverlapping(int $aqiMin, int $aqiMax, ?int $ignoredId = null): Collection
    {
        $query = self::where('aqi_min', '<=', $aqiMax)
            ->where('aqi_max', '>=', $aqiMin);

        if ($ignoredId !== null) {
            $query->where('id', '!=', $ignoredId);
        }

        return $query->orderBy('aqi_min')->get();
    }

    // Advisory that covers an AQI number
    public static function findForAqi(int $aqi): ?Advisory
    {
        return self::where('aqi_min', '<=', $aqi)
            ->where('aqi_max', '>=', $aqi)
            ->orderBy('aqi_min')
            ->first();
    }
}
