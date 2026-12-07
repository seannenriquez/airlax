import { useState } from 'react';
import { WeatherIcon } from './Icons.jsx';
import { findAqiLevel } from '../logic/aqi.js';
import { formatTime } from '../logic/dates.js';
import { WEATHER_LABELS } from '../constants/options.js';

const HOUR_WEATHER_ICON_SIZE = 26;
const DETAIL_WEATHER_ICON_SIZE = 32;

// Now or 18:00
function hourLabel(hour, index) {
    if (index === 0) {
        return 'Now';
    }

    return formatTime(hour.forecast_for);
}

function HourlyForecast({ hours }) {
    const [selectedHourId, setSelectedHourId] = useState(null);

    let selectedIndex = 0;

    for (const [index, hour] of hours.entries()) {
        if (hour.forecast_for === selectedHourId) {
            selectedIndex = index;
        }
    }

    const selectedHour = hours[selectedIndex];
    const selectedLevel = findAqiLevel(selectedHour.aqi);

    return (
        <>
            <div className="flex gap-2 overflow-x-auto mt-3.5 pb-1" role="group" aria-label="Hours">
                {hours.map(function renderHour(hour, index) {
                    const isSelected = index === selectedIndex;

                    return (
                        <button
                            key={hour.forecast_for}
                            type="button"
                            onClick={function chooseHour() {
                                setSelectedHourId(hour.forecast_for);
                            }}
                            aria-pressed={isSelected}
                            aria-label={hourLabel(hour, index) + ', ' + WEATHER_LABELS[hour.weather] + ', ' + Math.round(hour.temperature) + ' degrees, AQI ' + hour.aqi}
                            className={'flex-[1_0_76px] rounded-control px-1.5 py-3 flex flex-col items-center gap-2 border hover:bg-muted-subtle ' + (isSelected ? 'border-primary bg-muted-subtle' : 'border-border bg-background')}
                        >
                            <span className={'text-xs text-muted-foreground tabular-nums ' + (isSelected ? 'font-semibold' : '')}>
                                {hourLabel(hour, index)}
                            </span>
                            <WeatherIcon weather={hour.weather} size={HOUR_WEATHER_ICON_SIZE} />
                            <span className="text-lg font-medium tabular-nums">{Math.round(hour.temperature)}°</span>
                            <span className="text-xs text-muted-foreground tabular-nums">{hour.rain_chance}% rain</span>
                            <span className="px-1.5 py-px rounded-tag bg-muted text-xs tabular-nums whitespace-nowrap">AQI {hour.aqi}</span>
                        </button>
                    );
                })}
            </div>

            <div className="mt-4 pt-4 border-t border-border flex flex-col gap-4 md:flex-row md:items-center md:gap-8" aria-live="polite">
                <div className="flex items-center gap-3">
                    <WeatherIcon weather={selectedHour.weather} size={DETAIL_WEATHER_ICON_SIZE} />
                    <div>
                        <div className="text-base font-medium">{hourLabel(selectedHour, selectedIndex)}</div>
                        <div className="text-[13px] text-muted-foreground">{WEATHER_LABELS[selectedHour.weather]}</div>
                    </div>
                </div>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 md:flex md:gap-8 text-sm">
                    <div>
                        <dt className="text-xs text-muted-foreground">Temperature</dt>
                        <dd className="font-medium tabular-nums">{Math.round(selectedHour.temperature)}°C</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-muted-foreground">Rain chance</dt>
                        <dd className="font-medium tabular-nums">{selectedHour.rain_chance}%</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-muted-foreground">Wind</dt>
                        <dd className="font-medium tabular-nums">{Math.round(selectedHour.wind_speed)} km/h</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-muted-foreground">AQI</dt>
                        <dd className="font-medium tabular-nums flex items-center gap-1.5">
                            {selectedHour.aqi}
                            <span className="px-1.5 py-px rounded-tag bg-muted text-xs font-normal whitespace-nowrap">{selectedLevel.name}</span>
                        </dd>
                    </div>
                    <div>
                        <dt className="text-xs text-muted-foreground">Mask</dt>
                        <dd className={selectedLevel.maskNeeded ? 'font-semibold' : 'font-medium'}>{selectedLevel.forecastMask}</dd>
                    </div>
                </dl>
            </div>
        </>
    );
}

export default HourlyForecast;
