const HEX_RED_START = 1;
const HEX_GREEN_START = 3;
const HEX_BLUE_START = 5;
const HEX_PAIR_LENGTH = 2;
const HEX_BASE = 16;

// Index of the level a value falls in
export function findLevelIndex(levels, value) {
    let levelIndex = 0;

    for (const [index, level] of levels.entries()) {
        if (value >= level.min) {
            levelIndex = index;
        }
    }

    return levelIndex;
}

// Marker position on a scale bar, from 0 to 1
export function getScalePosition(levels, value) {
    const levelIndex = findLevelIndex(levels, value);
    const level = levels[levelIndex];
    const cappedValue = Math.min(Math.max(value, level.min), level.max);
    const placeInsideLevel = (cappedValue - level.min) / (level.max - level.min + 1);

    return (levelIndex + placeInsideLevel) / levels.length;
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

// Colour of a scale bar at a value, for a bar with two or three colours
export function getScaleColor(levels, value, colors) {
    const fraction = getScalePosition(levels, value);
    const stepCount = colors.length - 1;
    const scaledPosition = fraction * stepCount;
    const stepIndex = Math.min(Math.floor(scaledPosition), stepCount - 1);
    const fractionInsideStep = scaledPosition - stepIndex;

    const startColor = colors[stepIndex];
    const endColor = colors[stepIndex + 1];

    const red = mixChannel(readChannel(startColor, HEX_RED_START), readChannel(endColor, HEX_RED_START), fractionInsideStep);
    const green = mixChannel(readChannel(startColor, HEX_GREEN_START), readChannel(endColor, HEX_GREEN_START), fractionInsideStep);
    const blue = mixChannel(readChannel(startColor, HEX_BLUE_START), readChannel(endColor, HEX_BLUE_START), fractionInsideStep);

    return 'rgb(' + red + ', ' + green + ', ' + blue + ')';
}
