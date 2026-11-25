import { useEffect, useState } from 'react';
import { getDeletedRecords, getRecords } from '../api/admin.js';
import { getErrorMessage } from './errors.js';

const SEARCH_DELAY = 300;
const FIRST_PAGE = 1;
const ALL_FILTER = 'all';

// List, search, filter, pages and recently deleted for one admin table
export function useAdminList(basePath, filterName) {
    const [isShowingDeleted, setIsShowingDeleted] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState(ALL_FILTER);
    const [page, setPage] = useState(FIRST_PAGE);
    const [refreshCount, setRefreshCount] = useState(0);
    const [deletedTotal, setDeletedTotal] = useState(0);
    const [listResult, setListResult] = useState({
        requestKey: '',
        pageData: null,
        errorMessage: '',
    });

    const requestKey = [isShowingDeleted, search, filter, page, refreshCount].join('|');

    // Wait before searching
    useEffect(function waitForTyping() {
        const timer = setTimeout(function applySearch() {
            setSearch(searchText.trim());
        }, SEARCH_DELAY);

        return function cancelSearch() {
            clearTimeout(timer);
        };
    }, [searchText]);

    // Load the list
    useEffect(function loadList() {
        let isLatestRequest = true;
        let request;

        if (isShowingDeleted) {
            request = getDeletedRecords(basePath, page);
        } else {
            const params = {
                search: search,
                page: page,
            };

            if (filterName) {
                params[filterName] = filter;
            }

            request = getRecords(basePath, params);
        }

        request
            .then(function saveList(pageData) {
                if (isLatestRequest) {
                    setListResult({
                        requestKey: requestKey,
                        pageData: pageData,
                        errorMessage: '',
                    });
                }
            })
            .catch(function showError(error) {
                if (isLatestRequest) {
                    setListResult({
                        requestKey: requestKey,
                        pageData: null,
                        errorMessage: getErrorMessage(error),
                    });
                }
            });

        return function forgetOldRequest() {
            isLatestRequest = false;
        };
    }, [basePath, filterName, requestKey, isShowingDeleted, search, filter, page]);

    // Count recently deleted records
    useEffect(function loadDeletedTotal() {
        getDeletedRecords(basePath, FIRST_PAGE)
            .then(function saveTotal(pageData) {
                setDeletedTotal(pageData.total);
            })
            .catch(function ignoreError() {
                setDeletedTotal(0);
            });
    }, [basePath, refreshCount]);

    const isLoading = listResult.requestKey !== requestKey;
    const pageData = isLoading ? null : listResult.pageData;
    let records = [];

    if (pageData !== null) {
        records = pageData.data;
    }

    return {
        isShowingDeleted: isShowingDeleted,
        searchText: searchText,
        search: search,
        filter: filter,
        isFiltered: filter !== ALL_FILTER,
        deletedTotal: deletedTotal,
        isLoading: isLoading,
        pageData: pageData,
        records: records,
        listError: isLoading ? '' : listResult.errorMessage,
        updateSearch: function updateSearch(text) {
            setSearchText(text);
            setPage(FIRST_PAGE);
        },
        updateFilter: function updateFilter(value) {
            setFilter(value);
            setPage(FIRST_PAGE);
        },
        showDeleted: function showDeleted(shouldShow) {
            setIsShowingDeleted(shouldShow);
            setPage(FIRST_PAGE);
        },
        changePage: setPage,
        refresh: function refresh() {
            setRefreshCount(refreshCount + 1);
        },
    };
}
