import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { InfoIcon, RefreshIcon, SearchIcon, WeatherIcon } from './Icons.jsx';
import { searchPlaces } from '../api/places.js';
import { findAqiLevel, findTemperatureLevel, getAqiColor, getTemperatureColor } from '../logic/aqi.js';
import { getScalePosition } from '../logic/scales.js';
import { formatDateTime, formatTime } from '../logic/dates.js';
import { getErrorMessage } from '../logic/errors.js';
import { AQI_LEVELS } from '../constants/aqiLevels.js';
import { TEMPERATURE_LEVELS } from '../constants/temperatureLevels.js';
import { WEATHER_LABELS } from '../constants/options.js';
import {
    LARGEST_ZOOM, MAP_ATTRIBUTION, MAP_TILE_URL, MARKER_SIZE, METRO_MANILA_CENTER,
    SELECTED_MARKER_LAYER, SELECTED_MARKER_SIZE, SMALLEST_ZOOM, STARTING_ZOOM,
} from '../constants/map.js';

const ICON_SIZE = 16;
const REFRESH_ICON_SIZE = 14;
const PERCENT = 100;
const SEARCH_DELAY = 400;
const SHORTEST_PLACE_SEARCH = 2;
const BAR_CHART_HEIGHT = 64;
const SMALLEST_BAR_HEIGHT = 2;
const LOWEST_AQI_CHART_TOP = 100;
const HOUR_WEATHER_ICON_SIZE = 26;
const DETAIL_WEATHER_ICON_SIZE = 32;

// Text on a map marker: AQI or temperature
const markerLabel = (place, layer) => {
    const reading = place.latest_reading;

    if (!reading) {
        return '–';
    }

    return layer === 'temperature' ? `${Math.round(reading.temperature)}°` : String(reading.aqi);
};

// What screen readers say for a marker
const markerDescription = (place, layer) => (layer === 'temperature' ? `${place.name}, ${markerLabel(place, layer)}C` : `${place.name}, AQI ${markerLabel(place, layer)}`);

// One Leaflet marker in our white or black circle style
const makeMarker = (place, layer, isSelected) => L.marker([place.latitude, place.longitude], {
    icon: L.divIcon({
        className: isSelected ? 'city-marker city-marker-selected' : 'city-marker',
        html: markerLabel(place, layer),
        iconSize: isSelected ? [SELECTED_MARKER_SIZE, SELECTED_MARKER_SIZE] : [MARKER_SIZE, MARKER_SIZE],
    }),
    title: markerDescription(place, layer),
    alt: markerDescription(place, layer),
    keyboard: true,
    zIndexOffset: isSelected ? SELECTED_MARKER_LAYER : 0,
});

// Leaflet map with a marker for each city and the searched place
export function MetroManilaMap({ cities, savedTowns = [], selectedCityId, searchedPlace, layer, zoom, onPickCity, onPickTown, onZoomChange }) {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const markerLayerRef = useRef(null);
    const searchedLatitude = searchedPlace?.latitude ?? null;
    const searchedLongitude = searchedPlace?.longitude ?? null;

    // Create the map once
    useEffect(() => {
        const map = L.map(containerRef.current, {
            center: METRO_MANILA_CENTER,
            zoom: STARTING_ZOOM,
            minZoom: SMALLEST_ZOOM,
            maxZoom: LARGEST_ZOOM,
            zoomControl: false,
        });

        L.tileLayer(MAP_TILE_URL, { attribution: MAP_ATTRIBUTION, maxZoom: LARGEST_ZOOM, className: 'grey-map-tiles' }).addTo(map);
        map.attributionControl.setPosition('topright');
        markerLayerRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;
        map.on('zoomend', () => onZoomChange(map.getZoom()));

        return () => {
            map.remove();
            mapRef.current = null;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Draw the markers
    useEffect(() => {
        const markerLayer = markerLayerRef.current;
        markerLayer.clearLayers();

        for (const city of cities) {
            makeMarker(city, layer, city.id === selectedCityId)
                .on('click', () => onPickCity(city))
                .addTo(markerLayer);
        }

        for (const town of savedTowns) {
            if (town.id !== searchedPlace?.id) {
                makeMarker(town, layer, false)
                    .on('click', () => onPickTown(town))
                    .addTo(markerLayer);
            }
        }

        if (searchedPlace) {
            makeMarker(searchedPlace, layer, true).addTo(markerLayer);
        }
    }, [cities, savedTowns, selectedCityId, searchedPlace, layer, onPickCity, onPickTown]);

    // Move to the chosen city or searched place
    useEffect(() => {
        if (searchedLatitude !== null) {
            mapRef.current.panTo([searchedLatitude, searchedLongitude]);
            return;
        }

        const selectedCity = cities.find((city) => city.id === selectedCityId);

        if (selectedCity) {
            mapRef.current.panTo([selectedCity.latitude, selectedCity.longitude]);
        }
    }, [cities, selectedCityId, searchedLatitude, searchedLongitude]);

    // Follow the zoom buttons
    useEffect(() => {
        if (mapRef.current.getZoom() !== zoom) {
            mapRef.current.setZoom(zoom);
        }
    }, [zoom]);

    return <div ref={containerRef} className="absolute inset-0" role="region" aria-label="Map of the Philippines with a reading for each city" />;
}

// Search box: Metro Manila cities first, then any place in the Philippines
export function CitySearch({ cities, onPickCity, onPickPlace }) {
    const [searchText, setSearchText] = useState('');
    const [placeResult, setPlaceResult] = useState({ searchedFor: '', places: [], errorMessage: '' });

    const trimmedSearch = searchText.trim();
    const canSearchPlaces = Boolean(onPickPlace) && trimmedSearch.length >= SHORTEST_PLACE_SEARCH;
    const matchingCities = cities.filter((city) => city.name.toLowerCase().includes(trimmedSearch.toLowerCase()));

    // Search the whole Philippines after a short pause in typing
    useEffect(() => {
        if (!canSearchPlaces) {
            return;
        }

        let isLatestSearch = true;
        const timer = setTimeout(() => {
            searchPlaces(trimmedSearch)
                .then((places) => isLatestSearch && setPlaceResult({ searchedFor: trimmedSearch, places, errorMessage: '' }))
                .catch((error) => isLatestSearch && setPlaceResult({ searchedFor: trimmedSearch, places: [], errorMessage: getErrorMessage(error) }));
        }, SEARCH_DELAY);

        return () => {
            isLatestSearch = false;
            clearTimeout(timer);
        };
    }, [canSearchPlaces, trimmedSearch]);

    const hasPlaceResult = canSearchPlaces && placeResult.searchedFor === trimmedSearch;
    const isSearchingPlaces = canSearchPlaces && !hasPlaceResult;
    const foundPlaces = hasPlaceResult ? placeResult.places : [];
    const hasNoMatches = matchingCities.length === 0 && !isSearchingPlaces && foundPlaces.length === 0 && !placeResult.errorMessage;

    const pick = (choose, item) => {
        setSearchText('');
        choose(item);
    };

    return (
        <div className="relative w-full md:max-w-[320px]">
            <label>
                <span className="sr-only">{onPickPlace ? 'Search a place in the Philippines' : 'Search a city'}</span>
                <input
                    type="search"
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                    onKeyDown={(event) => event.key === 'Escape' && setSearchText('')}
                    placeholder={onPickPlace ? 'Search a city or town' : 'Search a city'}
                    className="w-full h-10 pl-9 pr-3 border border-border rounded-control bg-background text-sm"
                />
            </label>
            <span className="absolute left-3 top-3 text-muted-foreground pointer-events-none">
                <SearchIcon size={ICON_SIZE} />
            </span>
            {trimmedSearch && (
                <div className="absolute z-20 top-[46px] left-0 right-0 max-h-[60vh] overflow-y-auto bg-background border border-border rounded-panel p-1">
                    {matchingCities.map((city) => (
                        <button key={city.id} type="button" onClick={() => pick(onPickCity, city)} className="w-full h-[38px] px-2.5 rounded-item flex items-center justify-between text-sm text-left hover:bg-muted">
                            <span>{city.name}</span>
                            {city.latest_reading && <span className="text-xs text-muted-foreground tabular-nums">AQI {city.latest_reading.aqi}</span>}
                        </button>
                    ))}

                    {canSearchPlaces && (
                        <div className={matchingCities.length > 0 ? 'mt-1 pt-1 border-t border-border' : ''}>
                            <div className="px-2.5 pt-1.5 pb-1 text-xs text-muted-foreground">Other places in the Philippines</div>
                            {isSearchingPlaces && <div role="status" className="px-2.5 py-2 text-[13px] text-muted-foreground">Searching…</div>}
                            {hasPlaceResult && placeResult.errorMessage && <div role="alert" className="px-2.5 py-2 text-[13px]">{placeResult.errorMessage}</div>}
                            {foundPlaces.map((place) => (
                                <button key={`${place.latitude},${place.longitude}`} type="button" onClick={() => pick(onPickPlace, place)} className="w-full min-h-[38px] px-2.5 py-1.5 rounded-item flex flex-col items-start text-left hover:bg-muted">
                                    <span className="text-sm">{place.name}</span>
                                    <span className="text-xs text-muted-foreground">{[place.province, place.region].filter(Boolean).join(', ')}</span>
                                </button>
                            ))}
                        </div>
                    )}

                    {hasNoMatches && <div className="p-2.5 text-[13px] text-muted-foreground">No place matches “{trimmedSearch}”</div>}
                </div>
            )}
        </div>
    );
}

// Gradient bar with level labels and a ▼ at the current value
export function ScaleBar({ levels, value, gradientClassName, showNumbers = true }) {
    const hasMarker = value !== undefined && value !== null;
    const markerLeft = hasMarker ? `${(getScalePosition(levels, value) * PERCENT).toFixed(1)}%` : '0%';

    return (
        <div className={hasMarker ? 'relative pt-3.5' : 'relative'}>
            {hasMarker && <div className="absolute top-0 -translate-x-1/2 text-[11px] leading-none" style={{ left: markerLeft }} aria-hidden="true">▼</div>}
            <div className={`${gradientClassName} h-2.5 rounded-tag`} />
            {showNumbers && (
                <div className="grid mt-1 text-[11px] text-muted-foreground tabular-nums" style={{ gridTemplateColumns: `repeat(${levels.length}, minmax(0, 1fr))` }}>
                    {levels.map((level) => <span key={level.name}>{level.scaleLabel}</span>)}
                </div>
            )}
        </div>
    );
}

// "Updated" time with a refresh button, and a notice when the reading is old
export function DataSourceNote({ reading, isStale, onRefresh }) {
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [refreshError, setRefreshError] = useState('');

    const refresh = () => {
        setIsRefreshing(true);
        setRefreshError('');
        onRefresh()
            .catch((error) => setRefreshError(getErrorMessage(error)))
            .finally(() => setIsRefreshing(false));
    };

    return (
        <div className="flex flex-col gap-1 text-[13px] text-muted-foreground">
            <div className="flex items-center gap-1">
                <span className="tabular-nums">{isRefreshing ? 'Refreshing…' : `Updated ${formatDateTime(reading.recorded_at)}`}</span>
                {onRefresh && (
                    <button
                        type="button"
                        onClick={refresh}
                        disabled={isRefreshing}
                        aria-label="Refresh data"
                        title="Refresh data"
                        className="w-7 h-7 -my-1.5 rounded-control flex items-center justify-center hover:bg-muted hover:text-foreground disabled:text-disabled"
                    >
                        <span className={isRefreshing ? 'flex animate-spin' : 'flex'}><RefreshIcon size={REFRESH_ICON_SIZE} /></span>
                    </button>
                )}
            </div>
            {refreshError && <p role="alert" className="text-foreground">{refreshError}</p>}
            {isStale && <p role="status" className="text-foreground">Live data could not be loaded, so this is the last saved reading.</p>}
        </div>
    );
}

// The three actions for the current AQI level
export function AdvisoryCard({ advisory, aqi }) {
    const actions = advisory ? advisory.advice.split('\n').filter((line) => line.trim() !== '') : [];

    return (
        <section className="border border-border rounded-panel p-[18px] flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-medium">Advisory</h2>
                <span className="text-xs text-muted-foreground text-right">{findAqiLevel(aqi).name}</span>
            </div>
            {actions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No advisory covers AQI {aqi} yet.</p>
            ) : (
                <ol className="list-decimal pl-5 flex flex-col gap-2 text-[15px] leading-snug">
                    {actions.map((action) => <li key={action}>{action}</li>)}
                </ol>
            )}
        </section>
    );
}

// Bar heights: AQI up to 100 or the day's highest, temperature on the 16–40°C scale
const barHeights = (values, isTemperature) => {
    if (isTemperature) {
        const coolest = TEMPERATURE_LEVELS[0].min;
        const hottest = TEMPERATURE_LEVELS[TEMPERATURE_LEVELS.length - 1].max;

        return values.map((value) => {
            const fraction = (Math.min(Math.max(value, coolest), hottest) - coolest) / (hottest - coolest);
            return Math.max(SMALLEST_BAR_HEIGHT, Math.round(fraction * BAR_CHART_HEIGHT));
        });
    }

    const chartTop = Math.max(LOWEST_AQI_CHART_TOP, ...values);
    return values.map((value) => Math.max(SMALLEST_BAR_HEIGHT, Math.round((value / chartTop) * BAR_CHART_HEIGHT)));
};

// Last 24 hours as clickable bars, with the chosen bar's value in the title row
function HistoryChart({ readings, isTemperature, title }) {
    const [chosenTime, setChosenTime] = useState(null);
    const chartReadings = readings.filter((reading) => (isTemperature ? reading.temperature : reading.aqi) !== null);

    if (chartReadings.length === 0) {
        return (
            <div className="pt-3 border-t border-border">
                <div className="mb-2 text-xs text-muted-foreground">{title}</div>
                <p className="text-sm text-muted-foreground">No readings in the last 24 hours.</p>
            </div>
        );
    }

    const values = chartReadings.map((reading) => (isTemperature ? reading.temperature : reading.aqi));
    const heights = barHeights(values, isTemperature);
    const newestIndex = chartReadings.length - 1;
    const chosenIndex = chartReadings.findIndex((reading) => reading.recorded_at === chosenTime);
    const selectedIndex = chosenIndex === -1 ? newestIndex : chosenIndex;

    // Time, value and level for one bar
    const describeBar = (index) => ({
        time: index === newestIndex ? 'Now' : formatTime(chartReadings[index].recorded_at),
        value: isTemperature ? `${Math.round(values[index])}°C` : `AQI ${values[index]}`,
        level: isTemperature ? findTemperatureLevel(values[index]).name : findAqiLevel(values[index]).name,
    });

    // Move with the arrow keys
    const moveWithKeys = (event, index) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];

        if (!step) {
            return;
        }

        event.preventDefault();
        const nextIndex = Math.min(newestIndex, Math.max(0, index + step));
        setChosenTime(chartReadings[nextIndex].recorded_at);
        event.currentTarget.parentElement.children[nextIndex].focus();
    };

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
                {chartReadings.map((reading, index) => {
                    const bar = describeBar(index);
                    const isSelected = index === selectedIndex;

                    return (
                        <button
                            key={reading.recorded_at}
                            type="button"
                            onClick={() => setChosenTime(reading.recorded_at)}
                            onKeyDown={(event) => moveWithKeys(event, index)}
                            aria-label={`${bar.time}, ${bar.value}, ${bar.level}`}
                            aria-pressed={isSelected}
                            tabIndex={isSelected ? 0 : -1}
                            className="flex-1 h-full flex items-end cursor-pointer"
                        >
                            <span className={`block w-full rounded-[2px] ${isSelected ? 'bg-primary' : 'bg-avatar hover:bg-disabled'}`} style={{ height: `${heights[index]}px` }} />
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

// One small number with its label
function SmallStat({ label, value, unit }) {
    return (
        <div>
            <div className="text-xs text-muted-foreground">{label}</div>
            <div className="mt-0.5 text-[22px] font-medium tabular-nums">
                {value}
                {unit && <span className="text-xs text-muted-foreground"> {unit}</span>}
            </div>
        </div>
    );
}

// Main Statistics card, following the AQI or Temperature switch
export function StatisticsCard({ placeName, forecastPath, reading, recentReadings, layer }) {
    const isTemperature = layer === 'temperature';
    const temperatureText = `${Math.round(reading.temperature)}°C`;

    const view = isTemperature
        ? {
            bigNumber: temperatureText,
            color: getTemperatureColor(reading.temperature),
            label: findTemperatureLevel(reading.temperature).name,
            detail: `Humidity ${reading.humidity}%`,
            scaleTitle: 'Temperature scale',
            levels: TEMPERATURE_LEVELS,
            scaleValue: reading.temperature,
            gradient: 'temperature-scale-gradient',
            chartTitle: 'Temperature, last 24 hours',
        }
        : {
            bigNumber: String(reading.aqi),
            color: getAqiColor(reading.aqi),
            label: findAqiLevel(reading.aqi).name,
            detail: `Main pollutant ${reading.dominant_pollutant ?? 'unknown'}`,
            scaleTitle: 'US AQI scale',
            levels: AQI_LEVELS,
            scaleValue: reading.aqi,
            gradient: 'aqi-scale-gradient',
            chartTitle: 'AQI, last 24 hours',
        };

    return (
        <section className="border border-border rounded-panel p-[18px] flex flex-col gap-3.5">
            <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-base font-medium">Main Statistics</h2>
                <Link to={forecastPath} className="text-[13px]">Forecast →</Link>
            </div>

            <div className="flex items-center gap-3.5">
                <div className="text-[64px] leading-[0.95] font-semibold tabular-nums" style={{ color: view.color }}>{view.bigNumber}</div>
                <div className="min-w-0">
                    <div className="text-base font-semibold truncate">{placeName}</div>
                    <div className="mt-0.5 text-[13px] font-medium">{view.label}</div>
                    <div className="text-[11px] text-muted-foreground">{view.detail}</div>
                </div>
            </div>

            <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between min-h-7">
                    <span className="text-xs text-muted-foreground">{view.scaleTitle}</span>
                    {!isTemperature && (
                        <Link to="/guide" aria-label="What the AQI levels mean" title="What the AQI levels mean" className="w-7 h-7 rounded-item inline-flex items-center justify-center hover:bg-muted">
                            <InfoIcon size={ICON_SIZE} />
                        </Link>
                    )}
                </div>
                <ScaleBar levels={view.levels} value={view.scaleValue} gradientClassName={view.gradient} />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border">
                {isTemperature ? (
                    <>
                        <SmallStat label="AQI" value={reading.aqi} />
                        <SmallStat label="Rain chance" value={`${reading.rain_chance ?? '–'}%`} />
                        <SmallStat label="Wind" value={Math.round(reading.wind_speed)} unit="km/h" />
                    </>
                ) : (
                    <>
                        <SmallStat label="Temperature" value={temperatureText} />
                        <SmallStat label="Humidity" value={`${reading.humidity}%`} />
                        <SmallStat label="Wind" value={Math.round(reading.wind_speed)} unit="km/h" />
                    </>
                )}
            </div>

            <HistoryChart readings={recentReadings} isTemperature={isTemperature} title={view.chartTitle} />
        </section>
    );
}

// Now or 18:00
const hourLabel = (hour, index) => (index === 0 ? 'Now' : formatTime(hour.forecast_for));

// Next 24 hours as clickable cards with details for the chosen hour
export function HourlyForecast({ hours }) {
    const [chosenTime, setChosenTime] = useState(null);
    const chosenIndex = hours.findIndex((hour) => hour.forecast_for === chosenTime);
    const selectedIndex = chosenIndex === -1 ? 0 : chosenIndex;
    const selectedHour = hours[selectedIndex];
    const selectedLevel = findAqiLevel(selectedHour.aqi);

    const details = [
        { name: 'Temperature', value: `${Math.round(selectedHour.temperature)}°C` },
        { name: 'Rain chance', value: `${selectedHour.rain_chance}%` },
        { name: 'Wind', value: `${Math.round(selectedHour.wind_speed)} km/h` },
    ];

    return (
        <>
            <div className="flex gap-2 overflow-x-auto mt-3.5 pb-1" role="group" aria-label="Hours">
                {hours.map((hour, index) => {
                    const isSelected = index === selectedIndex;

                    return (
                        <button
                            key={hour.forecast_for}
                            type="button"
                            onClick={() => setChosenTime(hour.forecast_for)}
                            aria-pressed={isSelected}
                            aria-label={`${hourLabel(hour, index)}, ${WEATHER_LABELS[hour.weather]}, ${Math.round(hour.temperature)} degrees, AQI ${hour.aqi}`}
                            className={`flex-[1_0_76px] rounded-control px-1.5 py-3 flex flex-col items-center gap-2 border hover:bg-muted-subtle ${isSelected ? 'border-primary bg-muted-subtle' : 'border-border bg-background'}`}
                        >
                            <span className={`text-xs text-muted-foreground tabular-nums ${isSelected ? 'font-semibold' : ''}`}>{hourLabel(hour, index)}</span>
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
                    {details.map(({ name, value }) => (
                        <div key={name}>
                            <dt className="text-xs text-muted-foreground">{name}</dt>
                            <dd className="font-medium tabular-nums">{value}</dd>
                        </div>
                    ))}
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
