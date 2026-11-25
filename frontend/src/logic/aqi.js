import { AQI_LEVELS } from '../constants/aqiLevels.js';
import { AQI_SCALE_START_COLOR, AQI_SCALE_END_COLOR } from '../constants/colors.js';

const HEX_RED_START = 1;
const HEX_GREEN_START = 3;
const HEX_BLUE_START = 5;
const HEX_PAIR_LENGTH = 2;
const HEX_BASE = 16;

// Index of the level an AQI number falls in
export function findAqiLevelIndex(aqi) {
    let levelIndex = 0;

    for (const [index, level] of AQI_LEVELS.entries()) {
        if (aqi >= level.min) {
            levelIndex = index;
        }
    }

    return levelIndex;
}

// Level for an AQI number
export function findAqiLevel(aqi) {
    return AQI_LEVELS[findAqiLevelIndex(aqi)];
}

// Marker position on the scale bar, from 0 to 1
export function getScalePosition(aqi) {
    const levelIndex = findAqiLevelIndex(aqi);
    const level = AQI_LEVELS[levelIndex];
    const cappedAqi = Math.min(aqi, level.max);
    const placeInsideLevel = (cappedAqi - level.min) / (level.max - level.min + 1);

    return (levelIndex + placeInsideLevel) / AQI_LEVELS.length;
}

// Read one colour channel from a hex colour
function readChannel(hexColor, start) {
    const channelText = hexColor.slice(start, start + HEX_PAIR_LENGTH);

    return parseInt(channelText, HEX_BASE);
}

// Mix two channels by a fraction
function mixChannel(startValue, endValue, fraction) {
    return Math.round(startValue + (endValue - startValue) * fraction);
}

// Colour of the scale bar at an AQI number
export function getScaleColor(aqi) {
    const fraction = getScalePosition(aqi);

    const red = mixChannel(readChannel(AQI_SCALE_START_COLOR, HEX_RED_START), readChannel(AQI_SCALE_END_COLOR, HEX_RED_START), fraction);
    const green = mixChannel(readChannel(AQI_SCALE_START_COLOR, HEX_GREEN_START), readChannel(AQI_SCALE_END_COLOR, HEX_GREEN_START), fraction);
    const blue = mixChannel(readChannel(AQI_SCALE_START_COLOR, HEX_BLUE_START), readChannel(AQI_SCALE_END_COLOR, HEX_BLUE_START), fraction);

    return 'rgb(' + red + ', ' + green + ', ' + blue + ')';
}
