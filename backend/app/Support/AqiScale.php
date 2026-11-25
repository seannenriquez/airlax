<?php

namespace App\Support;

class AqiScale
{
    public const GOOD = 'Good';

    public const MODERATE = 'Moderate';

    public const UNHEALTHY_FOR_SENSITIVE_GROUPS = 'Unhealthy for sensitive groups';

    public const UNHEALTHY = 'Unhealthy';

    public const VERY_UNHEALTHY = 'Very unhealthy';

    public const HAZARDOUS = 'Hazardous';

    public const GOOD_MAX = 50;

    public const MODERATE_MAX = 100;

    public const UNHEALTHY_FOR_SENSITIVE_GROUPS_MAX = 150;

    public const UNHEALTHY_MAX = 200;

    public const VERY_UNHEALTHY_MAX = 300;

    public const SCALE_MAX = 500;

    // Level name for an AQI number
    public static function levelName(int $aqi): string
    {
        if ($aqi <= self::GOOD_MAX) {
            return self::GOOD;
        }

        if ($aqi <= self::MODERATE_MAX) {
            return self::MODERATE;
        }

        if ($aqi <= self::UNHEALTHY_FOR_SENSITIVE_GROUPS_MAX) {
            return self::UNHEALTHY_FOR_SENSITIVE_GROUPS;
        }

        if ($aqi <= self::UNHEALTHY_MAX) {
            return self::UNHEALTHY;
        }

        if ($aqi <= self::VERY_UNHEALTHY_MAX) {
            return self::VERY_UNHEALTHY;
        }

        return self::HAZARDOUS;
    }
}
