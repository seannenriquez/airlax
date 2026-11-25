export const MAP_WIDTH = 460;
export const MAP_HEIGHT = 640;

const MAP_WEST_LONGITUDE = 120.90;
const MAP_NORTH_LATITUDE = 14.76;
const PIXELS_PER_LONGITUDE_DEGREE = 1721;
const PIXELS_PER_LATITUDE_DEGREE = 1778;
const PERCENT = 100;
const DECIMAL_PLACES = 1;

const MAP_EAST_LONGITUDE = 121.16;
const MAP_SOUTH_LATITUDE = 14.40;
const LAKE_NORTH_LATITUDE = 14.55;

const COASTLINE_POINTS = [
    [120.935, 14.76],
    [120.94, 14.70],
    [120.945, 14.665],
    [120.955, 14.64],
    [120.965, 14.615],
    [120.968, 14.595],
    [120.972, 14.575],
    [120.982, 14.555],
    [120.985, 14.535],
    [120.99, 14.51],
    [120.985, 14.49],
    [120.975, 14.465],
    [120.965, 14.445],
    [120.955, 14.42],
    [120.945, 14.40],
];

const LAKE_SHORE_POINTS = [
    [121.10, 14.545],
    [121.075, 14.535],
    [121.065, 14.51],
    [121.06, 14.48],
    [121.052, 14.45],
    [121.05, 14.42],
    [121.048, 14.40],
];

const PASIG_RIVER_POINTS = [
    [120.968, 14.595],
    [120.99, 14.597],
    [121.01, 14.59],
    [121.03, 14.58],
    [121.05, 14.572],
    [121.07, 14.565],
    [121.08, 14.55],
    [121.075, 14.535],
];

const MARIKINA_RIVER_POINTS = [
    [121.095, 14.72],
    [121.10, 14.66],
    [121.09, 14.62],
    [121.08, 14.57],
];

// Map x from a longitude
function longitudeToX(longitude) {
    return (longitude - MAP_WEST_LONGITUDE) * PIXELS_PER_LONGITUDE_DEGREE;
}

// Map y from a latitude
function latitudeToY(latitude) {
    return (MAP_NORTH_LATITUDE - latitude) * PIXELS_PER_LATITUDE_DEGREE;
}

// "x y" text for one point
function pointText(longitude, latitude) {
    return longitudeToX(longitude).toFixed(DECIMAL_PLACES) + ' ' + latitudeToY(latitude).toFixed(DECIMAL_PLACES);
}

// SVG line through a list of points
function buildLine(points) {
    let path = '';

    for (const [index, point] of points.entries()) {
        const command = index === 0 ? 'M' : ' L';
        path = path + command + pointText(point[0], point[1]);
    }

    return path;
}

export const COASTLINE_PATH = buildLine(COASTLINE_POINTS);

export const LAKE_SHORE_PATH = buildLine(LAKE_SHORE_POINTS);

export const RIVER_PATH = buildLine(PASIG_RIVER_POINTS) + ' ' + buildLine(MARIKINA_RIVER_POINTS);

export const BAY_WATER_PATH = COASTLINE_PATH
    + ' L' + pointText(MAP_WEST_LONGITUDE, MAP_SOUTH_LATITUDE)
    + ' L' + pointText(MAP_WEST_LONGITUDE, MAP_NORTH_LATITUDE)
    + ' Z';

export const LAKE_WATER_PATH = LAKE_SHORE_PATH
    + ' L' + pointText(MAP_EAST_LONGITUDE, MAP_SOUTH_LATITUDE)
    + ' L' + pointText(MAP_EAST_LONGITUDE, LAKE_NORTH_LATITUDE)
    + ' Z';

// Left position of a city on the map, in percent
export function getLeftPercent(longitude) {
    return (longitudeToX(longitude) / MAP_WIDTH) * PERCENT;
}

// Top position of a city on the map, in percent
export function getTopPercent(latitude) {
    return (latitudeToY(latitude) / MAP_HEIGHT) * PERCENT;
}
