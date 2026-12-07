import { useEffect, useState } from 'react';
import { SearchIcon } from './Icons.jsx';
import { searchPlaces } from '../api/places.js';
import { getErrorMessage } from '../logic/errors.js';

const SEARCH_ICON_SIZE = 16;
const SEARCH_DELAY = 400;
const SHORTEST_PLACE_SEARCH = 2;

function CitySearch({ cities, onPickCity, onPickPlace }) {
    const [searchText, setSearchText] = useState('');
    const [placeResult, setPlaceResult] = useState({
        searchedFor: '',
        places: [],
        errorMessage: '',
    });

    const trimmedSearch = searchText.trim();
    const lowercaseSearch = trimmedSearch.toLowerCase();
    const hasSearch = trimmedSearch !== '';
    const canSearchPlaces = onPickPlace !== undefined && trimmedSearch.length >= SHORTEST_PLACE_SEARCH;

    const matchingCities = cities.filter(function matchesSearch(city) {
        return city.name.toLowerCase().includes(lowercaseSearch);
    });

    // Search the whole Philippines after a short pause
    useEffect(function searchAfterTyping() {
        if (!canSearchPlaces) {
            return;
        }

        let isLatestSearch = true;

        const timer = setTimeout(function runSearch() {
            searchPlaces(trimmedSearch)
                .then(function savePlaces(places) {
                    if (isLatestSearch) {
                        setPlaceResult({
                            searchedFor: trimmedSearch,
                            places: places,
                            errorMessage: '',
                        });
                    }
                })
                .catch(function showError(error) {
                    if (isLatestSearch) {
                        setPlaceResult({
                            searchedFor: trimmedSearch,
                            places: [],
                            errorMessage: getErrorMessage(error),
                        });
                    }
                });
        }, SEARCH_DELAY);

        return function cancelSearch() {
            isLatestSearch = false;
            clearTimeout(timer);
        };
    }, [canSearchPlaces, trimmedSearch]);

    const isSearchingPlaces = canSearchPlaces && placeResult.searchedFor !== trimmedSearch;
    const hasPlaceResult = canSearchPlaces && placeResult.searchedFor === trimmedSearch;
    let foundPlaces = [];

    if (hasPlaceResult) {
        foundPlaces = placeResult.places;
    }

    const hasNoMatches = matchingCities.length === 0 && !isSearchingPlaces && foundPlaces.length === 0 && (!hasPlaceResult || placeResult.errorMessage === '');

    function pickCity(city) {
        setSearchText('');
        onPickCity(city);
    }

    function pickPlace(place) {
        setSearchText('');
        onPickPlace(place);
    }

    function handleKeyDown(event) {
        if (event.key === 'Escape') {
            setSearchText('');
        }
    }

    return (
        <div className="relative w-full md:max-w-[320px]">
            <label>
                <span className="sr-only">{onPickPlace ? 'Search a place in the Philippines' : 'Search a city'}</span>
                <input
                    type="search"
                    value={searchText}
                    onChange={function updateSearch(event) {
                        setSearchText(event.target.value);
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder={onPickPlace ? 'Search a city or town' : 'Search a city'}
                    className="w-full h-10 pl-9 pr-3 border border-border rounded-control bg-background text-sm"
                />
            </label>
            <span className="absolute left-3 top-3 text-muted-foreground pointer-events-none">
                <SearchIcon size={SEARCH_ICON_SIZE} />
            </span>
            {hasSearch ? (
                <div className="absolute z-20 top-[46px] left-0 right-0 max-h-[60vh] overflow-y-auto bg-background border border-border rounded-panel p-1">
                    {matchingCities.map(function renderMatch(city) {
                        return (
                            <button
                                key={city.id}
                                type="button"
                                onClick={function choose() {
                                    pickCity(city);
                                }}
                                className="w-full h-[38px] px-2.5 rounded-item flex items-center justify-between text-sm text-left hover:bg-muted"
                            >
                                <span>{city.name}</span>
                                {city.latest_reading ? (
                                    <span className="text-xs text-muted-foreground tabular-nums">AQI {city.latest_reading.aqi}</span>
                                ) : null}
                            </button>
                        );
                    })}

                    {canSearchPlaces ? (
                        <div className={matchingCities.length > 0 ? 'mt-1 pt-1 border-t border-border' : ''}>
                            <div className="px-2.5 pt-1.5 pb-1 text-xs text-muted-foreground">Other places in the Philippines</div>
                            {isSearchingPlaces ? (
                                <div role="status" className="px-2.5 py-2 text-[13px] text-muted-foreground">Searching…</div>
                            ) : null}
                            {hasPlaceResult && placeResult.errorMessage !== '' ? (
                                <div role="alert" className="px-2.5 py-2 text-[13px]">{placeResult.errorMessage}</div>
                            ) : null}
                            {foundPlaces.map(function renderPlace(place) {
                                return (
                                    <button
                                        key={place.latitude + ',' + place.longitude}
                                        type="button"
                                        onClick={function choose() {
                                            pickPlace(place);
                                        }}
                                        className="w-full min-h-[38px] px-2.5 py-1.5 rounded-item flex flex-col items-start text-left hover:bg-muted"
                                    >
                                        <span className="text-sm">{place.name}</span>
                                        <span className="text-xs text-muted-foreground">
                                            {[place.province, place.region].filter(Boolean).join(', ')}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    ) : null}

                    {hasNoMatches ? (
                        <div className="p-2.5 text-[13px] text-muted-foreground">No place matches “{trimmedSearch}”</div>
                    ) : null}
                </div>
            ) : null}
        </div>
    );
}

export default CitySearch;
