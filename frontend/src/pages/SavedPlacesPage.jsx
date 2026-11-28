import { useContext, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import AppLayout from '../components/AppLayout.jsx';
import PlacePopup from '../components/PlacePopup.jsx';
import ConfirmPopup from '../components/ConfirmPopup.jsx';
import Pagination from '../components/Pagination.jsx';
import StatusMessage from '../components/StatusMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonTable } from '../components/Skeleton.jsx';
import { ChevronLeftIcon, PlusIcon, SearchIcon, TrashIcon } from '../components/Icons.jsx';
import CurrentUserContext from '../logic/currentUserContext.js';
import {
    deleteSavedPlace,
    forceDeleteSavedPlace,
    getDeletedSavedPlaces,
    getSavedPlaces,
    restoreSavedPlace,
} from '../api/savedPlaces.js';
import { getCities } from '../api/cities.js';
import { getErrorMessage } from '../logic/errors.js';
import { findAqiLevel } from '../logic/aqi.js';
import { formatDate, formatDateTime } from '../logic/dates.js';

const SEARCH_DELAY = 300;
const ICON_SIZE = 18;
const SEARCH_ICON_SIZE = 16;
const FIRST_PAGE = 1;

function SavedPlacesPage() {
    const { currentUser, isCheckingUser } = useContext(CurrentUserContext);

    const [isShowingDeleted, setIsShowingDeleted] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(FIRST_PAGE);
    const [refreshCount, setRefreshCount] = useState(0);

    const [listResult, setListResult] = useState({
        requestKey: '',
        pageData: null,
        errorMessage: '',
    });
    const [deletedTotal, setDeletedTotal] = useState(0);
    const [cities, setCities] = useState([]);

    const [openPlace, setOpenPlace] = useState(undefined);
    const [confirmAction, setConfirmAction] = useState(null);
    const [isConfirming, setIsConfirming] = useState(false);
    const [confirmError, setConfirmError] = useState('');
    const [actionError, setActionError] = useState('');

    const currentUserId = currentUser === null ? null : currentUser.id;
    const requestKey = [isShowingDeleted, search, page, refreshCount].join('|');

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
        if (currentUserId === null) {
            return;
        }

        let isLatestRequest = true;
        let request;

        if (isShowingDeleted) {
            request = getDeletedSavedPlaces(page);
        } else {
            request = getSavedPlaces(search, page);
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
    }, [currentUserId, requestKey, isShowingDeleted, search, page]);

    // Count recently deleted places
    useEffect(function loadDeletedTotal() {
        if (currentUserId === null) {
            return;
        }

        getDeletedSavedPlaces(FIRST_PAGE)
            .then(function saveTotal(pageData) {
                setDeletedTotal(pageData.total);
            })
            .catch(function ignoreError() {
                setDeletedTotal(0);
            });
    }, [currentUserId, refreshCount]);

    // Load cities for the place form
    useEffect(function loadCities() {
        getCities()
            .then(function saveCities(loadedCities) {
                setCities(loadedCities);
            })
            .catch(function showError(error) {
                setActionError(getErrorMessage(error));
            });
    }, []);

    if (isCheckingUser) {
        return (
            <AppLayout>
                <main className="px-4 py-5 md:px-10 md:py-8">
                    <SkeletonTable label="Checking your account" />
                </main>
            </AppLayout>
        );
    }

    if (currentUser === null) {
        return <Navigate to={'/login?redirect=' + encodeURIComponent('/saved-places')} replace />;
    }

    const isLoading = listResult.requestKey !== requestKey;
    const pageData = isLoading ? null : listResult.pageData;
    const listError = isLoading ? '' : listResult.errorMessage;
    let places = [];

    if (pageData !== null) {
        places = pageData.data;
    }

    function refreshList() {
        setRefreshCount(refreshCount + 1);
    }

    function updateSearch(event) {
        setSearchText(event.target.value);
        setPage(FIRST_PAGE);
    }

    function switchView(showDeleted) {
        setIsShowingDeleted(showDeleted);
        setPage(FIRST_PAGE);
        setActionError('');
    }

    function askToDelete(place) {
        setConfirmError('');
        setConfirmAction({
            kind: 'delete',
            place: place,
        });
    }

    function askToDeleteForGood(place) {
        setConfirmError('');
        setConfirmAction({
            kind: 'force',
            place: place,
        });
    }

    async function runConfirmedAction() {
        setIsConfirming(true);
        setConfirmError('');

        try {
            if (confirmAction.kind === 'delete') {
                await deleteSavedPlace(confirmAction.place.id);
            } else {
                await forceDeleteSavedPlace(confirmAction.place.id);
            }

            setConfirmAction(null);
            refreshList();
        } catch (error) {
            setConfirmError(getErrorMessage(error));
        } finally {
            setIsConfirming(false);
        }
    }

    async function restorePlace(place) {
        setActionError('');

        try {
            await restoreSavedPlace(place.id);
            refreshList();
        } catch (error) {
            setActionError(getErrorMessage(error));
        }
    }

    let emptyMessage = 'No saved places yet. Use + Add place to save your home, school or work.';

    if (isShowingDeleted) {
        emptyMessage = 'Recently deleted is empty.';
    } else if (search !== '') {
        emptyMessage = 'No saved place matches “' + search + '”';
    }

    return (
        <AppLayout>
            <main className="min-h-[calc(100vh-56px)] md:min-h-screen pb-24 md:px-10 md:py-8 flex flex-col gap-4 md:gap-5">
                <div className="px-4 pt-4 md:p-0 flex flex-wrap items-center justify-between gap-3">
                    {isShowingDeleted ? (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={function goBack() {
                                    switchView(false);
                                }}
                                aria-label="Back to saved places"
                                className="w-10 h-10 border border-border rounded-control flex items-center justify-center"
                            >
                                <ChevronLeftIcon size={ICON_SIZE} />
                            </button>
                            <h1 className="text-[22px] md:text-[28px] font-semibold">Recently deleted</h1>
                        </div>
                    ) : (
                        <h1 className="sr-only md:not-sr-only text-[28px] font-semibold">Saved places</h1>
                    )}

                    {isShowingDeleted ? null : (
                        <div className="flex items-center gap-2 w-full md:w-auto">
                            <div className="relative flex-1 md:w-[280px] md:flex-none">
                                <label>
                                    <span className="sr-only">Search saved places</span>
                                    <input
                                        type="search"
                                        value={searchText}
                                        onChange={updateSearch}
                                        placeholder="Search saved places"
                                        className="w-full h-10 pl-9 pr-3 border border-border rounded-control bg-background text-sm"
                                    />
                                </label>
                                <span className="absolute left-3 top-3 text-muted-foreground pointer-events-none">
                                    <SearchIcon size={SEARCH_ICON_SIZE} />
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={function showDeleted() {
                                    switchView(true);
                                }}
                                aria-label={'Recently deleted (' + deletedTotal + ')'}
                                className="h-10 w-10 md:w-auto md:px-3.5 border border-border rounded-control text-sm font-medium flex items-center justify-center gap-1.5 whitespace-nowrap"
                            >
                                <TrashIcon size={ICON_SIZE} />
                                <span className="hidden md:inline tabular-nums">Deleted ({deletedTotal})</span>
                            </button>
                            <button
                                type="button"
                                onClick={function addPlace() {
                                    setOpenPlace(null);
                                }}
                                disabled={cities.length === 0}
                                aria-label="Add place"
                                className="h-10 w-10 md:w-auto md:px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-1.5 whitespace-nowrap disabled:bg-disabled"
                            >
                                <PlusIcon size={ICON_SIZE} />
                                <span className="hidden md:inline">Add place</span>
                            </button>
                        </div>
                    )}
                </div>

                {actionError !== '' ? <div className="px-4 md:p-0"><StatusMessage kind="error">{actionError}</StatusMessage></div> : null}
                {isLoading ? <SkeletonTable label="Loading places" /> : null}
                {listError !== '' ? <div className="px-4 md:p-0"><StatusMessage kind="error">{listError}</StatusMessage></div> : null}
                {!isLoading && listError === '' && places.length === 0 ? (
                    <EmptyState message={emptyMessage} />
                ) : null}

                {places.length > 0 ? (
                    <section className="border-y md:border border-border md:rounded-panel overflow-hidden">
                        <table className="data-table hidden md:table w-full border-collapse">
                            <thead>
                                {isShowingDeleted ? (
                                    <tr>
                                        <th className="pl-5">Place</th>
                                        <th>City</th>
                                        <th>Deleted on</th>
                                        <th className="text-right pr-5">Actions</th>
                                    </tr>
                                ) : (
                                    <tr>
                                        <th className="pl-5">Place</th>
                                        <th>City</th>
                                        <th>AQI now</th>
                                        <th>Alert me above</th>
                                        <th>Created</th>
                                        <th>Updated</th>
                                        <th className="text-right pr-5">Actions</th>
                                    </tr>
                                )}
                            </thead>
                            <tbody>
                                {places.map(function renderRow(place) {
                                    if (isShowingDeleted) {
                                        return (
                                            <tr key={place.id}>
                                                <td className="pl-5 font-medium">{place.label}</td>
                                                <td>{place.city.name}</td>
                                                <td className="tabular-nums">{formatDateTime(place.deleted_at)}</td>
                                                <td className="pr-5">
                                                    <div className="flex justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={function restoreThis() {
                                                                restorePlace(place);
                                                            }}
                                                            className="h-[34px] px-3 border border-border rounded-control text-[13px] font-medium"
                                                        >
                                                            Restore
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={function deleteThisForGood() {
                                                                askToDeleteForGood(place);
                                                            }}
                                                            className="h-[34px] px-3 rounded-control bg-primary text-primary-foreground text-[13px] font-medium whitespace-nowrap"
                                                        >
                                                            Delete for good
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    }

                                    const reading = place.city.latest_reading;

                                    return (
                                        <tr key={place.id}>
                                            <td className="pl-5 font-medium">{place.label}</td>
                                            <td>{place.city.name}</td>
                                            <td className="tabular-nums">
                                                {reading ? (
                                                    <span className="inline-flex items-center gap-1.5">
                                                        {reading.aqi}
                                                        <span className="px-1.5 py-px rounded-tag bg-muted text-xs whitespace-nowrap">{findAqiLevel(reading.aqi).name}</span>
                                                    </span>
                                                ) : 'No reading'}
                                            </td>
                                            <td className="tabular-nums">{place.alert_above}</td>
                                            <td className="tabular-nums">{formatDateTime(place.created_at)}</td>
                                            <td className="tabular-nums">{formatDateTime(place.updated_at)}</td>
                                            <td className="pr-5">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={function viewThis() {
                                                            setOpenPlace(place);
                                                        }}
                                                        className="h-[34px] px-3 border border-border rounded-control text-[13px] font-medium"
                                                    >
                                                        View
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={function deleteThis() {
                                                            askToDelete(place);
                                                        }}
                                                        aria-label={'Delete ' + place.label}
                                                        className="w-[34px] h-[34px] rounded-control bg-primary text-primary-foreground flex items-center justify-center"
                                                    >
                                                        <TrashIcon size={SEARCH_ICON_SIZE} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>

                        <ul className="md:hidden">
                            {places.map(function renderPhoneRow(place) {
                                const reading = isShowingDeleted ? null : place.city.latest_reading;

                                return (
                                    <li key={place.id} className="px-4 py-3 border-b border-muted last:border-b-0 flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="font-medium truncate">{place.label}</div>
                                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px]">
                                                <span>{place.city.name}</span>
                                                {reading ? (
                                                    <span className="px-1.5 py-px rounded-tag bg-muted text-xs tabular-nums">AQI {reading.aqi}</span>
                                                ) : null}
                                            </div>
                                            <div className="mt-1 text-xs text-muted-foreground tabular-nums">
                                                {isShowingDeleted ? 'Deleted ' + formatDate(place.deleted_at) : 'Updated ' + formatDate(place.updated_at)}
                                            </div>
                                        </div>
                                        {isShowingDeleted ? (
                                            <div className="flex shrink-0 gap-2">
                                                <button
                                                    type="button"
                                                    onClick={function restoreThis() {
                                                        restorePlace(place);
                                                    }}
                                                    className="h-[34px] px-3 border border-border rounded-control text-[13px] font-medium"
                                                >
                                                    Restore
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={function deleteThisForGood() {
                                                        askToDeleteForGood(place);
                                                    }}
                                                    aria-label={'Delete ' + place.label + ' for good'}
                                                    className="w-[34px] h-[34px] rounded-control bg-primary text-primary-foreground flex items-center justify-center"
                                                >
                                                    <TrashIcon size={SEARCH_ICON_SIZE} />
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="flex shrink-0 gap-2">
                                                <button
                                                    type="button"
                                                    onClick={function viewThis() {
                                                        setOpenPlace(place);
                                                    }}
                                                    className="h-[34px] px-3 border border-border rounded-control text-[13px] font-medium"
                                                >
                                                    View
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={function deleteThis() {
                                                        askToDelete(place);
                                                    }}
                                                    aria-label={'Delete ' + place.label}
                                                    className="w-[34px] h-[34px] rounded-control bg-primary text-primary-foreground flex items-center justify-center"
                                                >
                                                    <TrashIcon size={SEARCH_ICON_SIZE} />
                                                </button>
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                ) : null}
            </main>

            <Pagination
                pageData={pageData}
                itemName={isShowingDeleted ? 'deleted places' : 'saved places'}
                onChangePage={setPage}
            />

            {openPlace !== undefined ? (
                <PlacePopup
                    place={openPlace}
                    cities={cities}
                    onClose={function closePlace() {
                        setOpenPlace(undefined);
                    }}
                    onChanged={refreshList}
                />
            ) : null}

            {confirmAction !== null ? (
                <ConfirmPopup
                    title={confirmAction.kind === 'delete' ? 'Delete “' + confirmAction.place.label + '”?' : 'Delete “' + confirmAction.place.label + '” for good?'}
                    text={confirmAction.kind === 'delete' ? 'It moves to Recently deleted and you stop getting alerts for it.' : "This can't be undone."}
                    confirmLabel={confirmAction.kind === 'delete' ? 'Delete' : 'Delete for good'}
                    workingLabel="Deleting…"
                    isWorking={isConfirming}
                    errorMessage={confirmError}
                    onConfirm={runConfirmedAction}
                    onClose={function closeConfirm() {
                        setConfirmAction(null);
                    }}
                />
            ) : null}
        </AppLayout>
    );
}

export default SavedPlacesPage;
