import { AQI_LEVELS } from '../constants/aqiLevels.js';
import { TEMPERATURE_LEVELS } from '../constants/temperatureLevels.js';
import {
    AQI_SCALE_END_COLOR,
    AQI_SCALE_START_COLOR,
    TEMPERATURE_SCALE_END_COLOR,
    TEMPERATURE_SCALE_MIDDLE_COLOR,
    TEMPERATURE_SCALE_START_COLOR,
} from '../constants/colors.js';
import { findLevelIndex, getScaleColor } from './scales.js';

const AQI_SCALE_COLORS = [
    AQI_SCALE_START_COLOR,
    AQI_SCALE_END_COLOR,
];

const TEMPERATURE_SCALE_COLORS = [
    TEMPERATURE_SCALE_START_COLOR,
    TEMPERATURE_SCALE_MIDDLE_COLOR,
    TEMPERATURE_SCALE_END_COLOR,
];

// Index of the level an AQI number falls in
export function findAqiLevelIndex(aqi) {
    return findLevelIndex(AQI_LEVELS, aqi);
}

// Level for an AQI number
export function findAqiLevel(aqi) {
    return AQI_LEVELS[findAqiLevelIndex(aqi)];
}

// Colour of the AQI scale at an AQI number
export function getAqiColor(aqi) {
    return getScaleColor(AQI_LEVELS, aqi, AQI_SCALE_COLORS);
}

// Level for a temperature
export function findTemperatureLevel(temperature) {
    return TEMPERATURE_LEVELS[findLevelIndex(TEMPERATURE_LEVELS, temperature)];
}

// Colour of the temperature scale at a temperature
export function getTemperatureColor(temperature) {
    return getScaleColor(TEMPERATURE_LEVELS, temperature, TEMPERATURE_SCALE_COLORS);
}
