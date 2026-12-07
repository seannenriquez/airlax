import apiClient from './client.js';

export const ADVISORIES_PATH = '/advisories';
export const CITIES_PATH = '/admin/cities';
export const USERS_PATH = '/users';
export const SAVED_PLACES_PATH = '/saved-places';
export const SAVED_TOWNS_PATH = '/saved-places/town';

// One page of records, with search and filter
export async function getRecords(basePath, params) {
    const response = await apiClient.get(basePath, {
        params: params,
    });

    return response.data.data;
}

// One page of recently deleted records
export async function getDeletedRecords(basePath, page) {
    const response = await apiClient.get(basePath + '/deleted', {
        params: {
            page: page,
        },
    });

    return response.data.data;
}

// Add a record
export async function createRecord(basePath, details) {
    const response = await apiClient.post(basePath, details);

    return response.data;
}

// Change a record
export async function updateRecord(basePath, recordId, details) {
    const response = await apiClient.put(basePath + '/' + recordId, details);

    return response.data;
}

// Move a record to Recently deleted
export async function deleteRecord(basePath, recordId) {
    const response = await apiClient.delete(basePath + '/' + recordId);

    return response.data;
}

// Bring a record back
export async function restoreRecord(basePath, recordId) {
    const response = await apiClient.patch(basePath + '/' + recordId + '/restore');

    return response.data;
}

// Delete a record for good
export async function forceDeleteRecord(basePath, recordId) {
    const response = await apiClient.delete(basePath + '/' + recordId + '/force');

    return response.data;
}

// History of one advisory
export async function getAdvisoryHistory(advisoryId) {
    const response = await apiClient.get(ADVISORIES_PATH + '/' + advisoryId + '/history');

    return response.data.data;
}

// Counts for the dashboard
export async function getAdminSummary() {
    const response = await apiClient.get('/admin/summary');

    return response.data.data;
}
