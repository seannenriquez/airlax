import { useState } from 'react';
import { findAqiLevel, findTemperatureLevel } from '../logic/aqi.js';
import { formatTime } from '../logic/dates.js';
import { TEMPERATURE_LEVELS } from '../constants/temperatureLevels.js';

const BAR_CHART_HEIGHT = 64;
const SMALLEST_BAR_HEIGHT = 2;
const LOWEST_AQI_CHART_TOP = 100;

// Bar heights for AQI, tallest bar at AQI 100 or the day's highest
function getAqiBarHeights(values) {
    const chartTop = Math.max(LOWEST_AQI_CHART_TOP, Math.max(...values));
    const heights = [];

    for (const value of values) {
        const fraction = value / chartTop;
        heights.push(Math.max(SMALLEST_BAR_HEIGHT, Math.round(fraction * BAR_CHART_HEIGHT)));
    }

    return heights;
}

// Bar heights on the same range as the temperature scale
function getTemperatureBarHeights(values) {
    const coolestTemperature = TEMPERATURE_LEVELS[0].min;
    const hottestTemperature = TEMPERATURE_LEVELS[TEMPERATURE_LEVELS.length - 1].max;
    const temperatureRange = hottestTemperature - coolestTemperature;
    const heights = [];

    for (const value of values) {
        const cappedValue = Math.min(Math.max(value, coolestTemperature), hottestTemperature);
        const fraction = (cappedValue - coolestTemperature) / temperatureRange;
        heights.push(Math.max(SMALLEST_BAR_HEIGHT, Math.round(fraction * BAR_CHART_HEIGHT)));
    }

    return heights;
}

function HistoryChart({ readings, isTemperature, title }) {
    const [chosenTime, setChosenTime] = useState(null);

    const chartReadings = readings.filter(function hasValue(reading) {
        if (isTemperature) {
            return reading.temperature !== null;
        }

        return reading.aqi !== null;
    });

    if (chartReadings.length === 0) {
        return (
            <div className="pt-3 border-t border-border">
                <div className="mb-2 text-xs text-muted-foreground">{title}</div>
                <p className="text-sm text-muted-foreground">No readings in the last 24 hours.</p>
            </div>
        );
    }

    const values = chartReadings.map(function readValue(reading) {
        return isTemperature ? reading.temperature : reading.aqi;
    });
    const barHeights = isTemperature ? getTemperatureBarHeights(values) : getAqiBarHeights(values);
    const newestIndex = chartReadings.length - 1;

    let selectedIndex = newestIndex;

    for (const [index, reading] of chartReadings.entries()) {
        if (reading.recorded_at === chosenTime) {
            selectedIndex = index;
        }
    }

    // Time, value and level for one bar
    function describeBar(index) {
        const timeText = index === newestIndex ? 'Now' : formatTime(chartReadings[index].recorded_at);

        if (isTemperature) {
            return {
                time: timeText,
                value: Math.round(values[index]) + '°C',
                level: findTemperatureLevel(values[index]).name,
            };
        }

        return {
            time: timeText,
            value: 'AQI ' + values[index],
            level: findAqiLevel(values[index]).name,
        };
    }

    // Move with the arrow keys
    function handleKeyDown(event, index) {
        let nextIndex;

        if (event.key === 'ArrowLeft') {
            nextIndex = Math.max(0, index - 1);
        } else if (event.key === 'ArrowRight') {
            nextIndex = Math.min(newestIndex, index + 1);
        } else {
            return;
        }

        event.preventDefault();
        setChosenTime(chartReadings[nextIndex].recorded_at);

        const nextButton = event.currentTarget.parentElement.children[nextIndex];
        nextButton.focus();
    }

    const selected = describeBar(selectedIndex);

    return (
        <div className="pt-3 border-t border-border">
            <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground">{title}</span>
                <span className="flex items-center gap-2 tabular-nums" aria-live="polite">
                    <span className="text-muted-foreground">{selected.time}</span>
                    <span className="font-medium">{selected.value}</span>
                    <span className="px-1.5 py-px rounded-tag bg-muted whitespace-nowrap">{selected.level}</span>
                </span>
            </div>
            <div className="flex items-end gap-[3px] h-16" role="group" aria-label={title}>
                {chartReadings.map(function renderBar(reading, index) {
                    const isSelected = index === selectedIndex;
                    const bar = describeBar(index);

                    return (
                        <button
                            key={reading.recorded_at}
                            type="button"
                            onClick={function chooseBar() {
                                setChosenTime(reading.recorded_at);
                            }}
                            onKeyDown={function moveWithKeys(event) {
                                handleKeyDown(event, index);
                            }}
                            aria-label={bar.time + ', ' + bar.value + ', ' + bar.level}
                            aria-pressed={isSelected}
                            tabIndex={isSelected ? 0 : -1}
                            className="flex-1 h-full flex items-end cursor-pointer"
                        >
                            <span
                                className={'block w-full rounded-[2px] ' + (isSelected ? 'bg-primary' : 'bg-avatar hover:bg-disabled')}
                                style={{ height: barHeights[index] + 'px' }}
                            />
                        </button>
                    );
                })}
            </div>
            <div className="flex justify-between mt-1.5 text-[11px] text-muted-foreground">
                <span>24 h ago</span>
                <span>12 h ago</span>
                <span>Now</span>
            </div>
        </div>
    );
}

export default HistoryChart;
