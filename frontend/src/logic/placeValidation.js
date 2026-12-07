import { LONGEST_PLACE_NAME, SHORTEST_PLACE_NAME } from '../constants/options.js';

// Problems with a place before sending it
export function findPlaceErrors(label) {
    const errors = {};
    const trimmedLabel = label.trim();

    if (trimmedLabel === '') {
        errors.label = 'Give the place a name, like Home or School.';
    } else if (trimmedLabel.length < SHORTEST_PLACE_NAME) {
        errors.label = 'The place name needs at least 2 characters.';
    } else if (trimmedLabel.length > LONGEST_PLACE_NAME) {
        errors.label = 'Keep the place name under 60 characters.';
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
