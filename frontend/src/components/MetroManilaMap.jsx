import {
    BAY_WATER_PATH,
    COASTLINE_PATH,
    LAKE_SHORE_PATH,
    LAKE_WATER_PATH,
    MAP_HEIGHT,
    MAP_WIDTH,
    RIVER_PATH,
    getLeftPercent,
    getTopPercent,
} from '../logic/mapProjection.js';
import { MAP_COASTLINE_COLOR, MAP_LABEL_COLOR, MAP_RIVER_COLOR, MAP_WATER_COLOR } from '../constants/colors.js';

const BAY_LABEL_X = 40;
const BAY_LABEL_Y = 330;
const LAKE_LABEL_X = 330;
const LAKE_LABEL_Y = 560;
const MAP_LABEL_SIZE = 10;
const MAP_LABEL_SPACING = 2;
const RIVER_WIDTH = 3;
const COASTLINE_WIDTH = 1;

// Text shown on a city marker
function getMarkerLabel(city, layer) {
    const reading = city.latest_reading;

    if (reading === null || reading === undefined) {
        return '–';
    }

    if (layer === 'temperature') {
        return Math.round(reading.temperature) + '°';
    }

    if (layer === 'wind') {
        return String(Math.round(reading.wind_speed));
    }

    return String(reading.aqi);
}

// Name read out by screen readers
function getMarkerDescription(city, layer) {
    const label = getMarkerLabel(city, layer);

    if (layer === 'temperature') {
        return city.name + ', ' + label + 'C';
    }

    if (layer === 'wind') {
        return city.name + ', wind ' + label + ' km/h';
    }

    return city.name + ', AQI ' + label;
}

function MetroManilaMap({ cities, selectedCityId, layer, zoom, onPickCity }) {
    let zoomOrigin = 'center';

    for (const city of cities) {
        if (city.id === selectedCityId) {
            zoomOrigin = getLeftPercent(city.longitude) + '% ' + getTopPercent(city.latitude) + '%';
        }
    }

    return (
        <div
            className="map-zoom absolute inset-0"
            style={{
                transform: 'scale(' + zoom + ')',
                transformOrigin: zoomOrigin,
            }}
        >
            <svg
                viewBox={'0 0 ' + MAP_WIDTH + ' ' + MAP_HEIGHT}
                className="absolute inset-0 w-full h-full"
                role="img"
                aria-label="Map of Metro Manila with a reading for each city"
            >
                <path d={BAY_WATER_PATH} fill={MAP_WATER_COLOR} />
                <path d={LAKE_WATER_PATH} fill={MAP_WATER_COLOR} />
                <path d={COASTLINE_PATH} fill="none" stroke={MAP_COASTLINE_COLOR} strokeWidth={COASTLINE_WIDTH} />
                <path d={LAKE_SHORE_PATH} fill="none" stroke={MAP_COASTLINE_COLOR} strokeWidth={COASTLINE_WIDTH} />
                <path d={RIVER_PATH} fill="none" stroke={MAP_RIVER_COLOR} strokeWidth={RIVER_WIDTH} strokeLinecap="round" />
                <text x={BAY_LABEL_X} y={BAY_LABEL_Y} fill={MAP_LABEL_COLOR} fontSize={MAP_LABEL_SIZE} letterSpacing={MAP_LABEL_SPACING}>
                    MANILA BAY
                </text>
                <text x={LAKE_LABEL_X} y={LAKE_LABEL_Y} fill={MAP_LABEL_COLOR} fontSize={MAP_LABEL_SIZE} letterSpacing={MAP_LABEL_SPACING}>
                    LAGUNA DE BAY
                </text>
            </svg>
            {cities.map(function renderMarker(city) {
                const isSelected = city.id === selectedCityId;
                let markerClass = 'w-[34px] h-[34px] text-xs bg-background text-foreground border-avatar';

                if (isSelected) {
                    markerClass = 'w-14 h-14 text-xl bg-primary text-primary-foreground border-primary z-10';
                }

                return (
                    <button
                        key={city.id}
                        type="button"
                        onClick={function pickThisCity() {
                            onPickCity(city);
                        }}
                        aria-label={getMarkerDescription(city, layer)}
                        aria-pressed={isSelected}
                        className={'absolute -translate-x-1/2 -translate-y-1/2 rounded-full border font-medium tabular-nums flex items-center justify-center ' + markerClass}
                        style={{
                            left: getLeftPercent(city.longitude) + '%',
                            top: getTopPercent(city.latitude) + '%',
                        }}
                    >
                        {getMarkerLabel(city, layer)}
                    </button>
                );
            })}
        </div>
    );
}

export default MetroManilaMap;
