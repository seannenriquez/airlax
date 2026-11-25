import { HIGHEST_ALERT_ABOVE, LONGEST_PLACE_NAME, LOWEST_ALERT_ABOVE, SHORTEST_PLACE_NAME } from '../constants/options.js';

const WHOLE_NUMBER_PATTERN = /^[0-9]+$/;

// Problems with a place before sending it
export function findPlaceErrors(label, alertAbove) {
    const errors = {};
    const trimmedLabel = label.trim();
    const alertText = String(alertAbove).trim();

    if (trimmedLabel === '') {
        errors.label = 'Give the place a name, like Home or School.';
    } else if (trimmedLabel.length < SHORTEST_PLACE_NAME) {
        errors.label = 'The place name needs at least 2 characters.';
    } else if (trimmedLabel.length > LONGEST_PLACE_NAME) {
        errors.label = 'Keep the place name under 60 characters.';
    }

    if (alertText === '') {
        errors.alert_above = 'Enter the AQI to alert you at.';
    } else if (!WHOLE_NUMBER_PATTERN.test(alertText)) {
        errors.alert_above = 'The alert AQI must be a whole number.';
    } else if (Number(alertText) < LOWEST_ALERT_ABOVE || Number(alertText) > HIGHEST_ALERT_ABOVE) {
        errors.alert_above = 'The alert AQI must be between 1 and 500.';
    }

    return errors;
}

// First error for each field from the server
export function readServerFieldErrors(error) {
    const fieldErrors = {};

    if (error.response && error.response.data && error.response.data.errors) {
        const serverErrors = error.response.data.errors;

        for (const fieldName of Object.keys(serverErrors)) {
            fieldErrors[fieldName] = serverErrors[fieldName][0];
        }
    }

    return fieldErrors;
}
