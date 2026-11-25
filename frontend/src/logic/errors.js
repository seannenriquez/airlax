// Exact reason a request failed
export function getErrorMessage(error) {
    if (error.response && error.response.data && error.response.data.message) {
        return error.response.data.message;
    }

    if (error.request) {
        return "Can't reach the Airlax server. Check that it is running and try again.";
    }

    return error.message;
}
