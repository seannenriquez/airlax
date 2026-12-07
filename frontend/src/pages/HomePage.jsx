import { useContext, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AppLayout from '../components/AppLayout.jsx';
import MetroManilaMap from '../components/MetroManilaMap.jsx';
import CitySearch from '../components/CitySearch.jsx';
import SavePlaceButton from '../components/SavePlaceButton.jsx';
import AdvisoryCard from '../components/AdvisoryCard.jsx';
import StatisticsCard from '../components/StatisticsCard.jsx';
import StatusMessage from '../components/StatusMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonBlock, SkeletonPanel, SkeletonStatistics } from '../components/Skeleton.jsx';
import { MinusIcon, PlusIcon } from '../components/Icons.jsx';
import CurrentUserContext from '../logic/currentUserContext.js';
import { getCities, getCity } from '../api/cities.js';
import { getPlaceConditions } from '../api/places.js';
import { buildPlaceAddress, buildPlaceQuery, readPlaceFromAddress } from '../logic/places.js';
import { pickStartingCity } from '../logic/cities.js';
import { getErrorMessage } from '../logic/errors.js';
import DataSourceNote from '../components/DataSourceNote.jsx';
import { MAP_LAYERS } from '../constants/options.js';
import { LARGEST_ZOOM, SMALLEST_ZOOM, STARTING_ZOOM } from '../constants/map.js';

const ZOOM_STEP = 1;
const SEARCHED_PLACE_OPTION = 'searched';
const COORDINATE_DECIMALS = 4;
const ZOOM_ICON_SIZE = 18;

function HomePage() {
    const { currentUser } = useContext(CurrentUserContext);
    const [searchParams, setSearchParams] = useSearchParams();

    const [cities, setCities] = useState([]);
    const [isLoadingCities, setIsLoadingCities] = useState(true);
    const [citiesError, setCitiesError] = useState('');

    const [cityResult, setCityResult] = useState({
        selectionKey: null,
        details: null,
        errorMessage: '',
    });

    const [mapLayer, setMapLayer] = useState('aqi');
    const [zoom, setZoom] = useState(STARTING_ZOOM);

    let homeCityId = null;

    if (currentUser !== null) {
        homeCityId = currentUser.home_city_id;
    }

    const requestedCityId = Number(searchParams.get('city'));
    const selectedCity = pickStartingCity(cities, requestedCityId, homeCityId);
    const selectedCityId = selectedCity === null ? null : selectedCity.id;
    const searchedPlace = readPlaceFromAddress(searchParams);
    let shownPlace = selectedCity;
    let selectionKey = selectedCityId === null ? null : 'city:' + selectedCityId;

    if (searchedPlace !== null) {
        shownPlace = searchedPlace;
        selectionKey = 'place:' + searchedPlace.latitude + ',' + searchedPlace.longitude;
    }

    // Load cities
    useEffect(function loadCities() {
        getCities()
            .then(function saveCities(loadedCities) {
                setCities(loadedCities);
            })
            .catch(function showError(error) {
                setCitiesError(getErrorMessage(error));
            })
            .finally(function stopLoading() {
                setIsLoadingCities(false);
            });
    }, []);

    // Load the chosen city or searched place
    useEffect(function loadSelectedPlace() {
        if (selectionKey === null) {
            return;
        }

        let isStillSelected = true;
        let request;

        if (searchedPlace !== null) {
            request = getPlaceConditions(searchedPlace);
        } else {
            request = getCity(selectedCityId);
        }

        request
            .then(function saveDetails(details) {
                if (isStillSelected) {
                    setCityResult({
                        selectionKey: selectionKey,
                        details: details,
                        errorMessage: '',
                    });
                }
            })
            .catch(function showError(error) {
                if (isStillSelected) {
                    setCityResult({
                        selectionKey: selectionKey,
                        details: null,
                        errorMessage: getErrorMessage(error),
                    });
                }
            });

        return function forgetOldRequest() {
            isStillSelected = false;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectionKey]);

    function pickCity(city) {
        setSearchParams({ city: String(city.id) });
    }

    function pickPlace(place) {
        setSearchParams(buildPlaceAddress(place));
    }

    function pickCityById(event) {
        if (event.target.value === SEARCHED_PLACE_OPTION) {
            return;
        }

        setSearchParams({ city: event.target.value });
    }

    function zoomIn() {
        const nextZoom = Math.min(LARGEST_ZOOM, zoom + ZOOM_STEP);
        setZoom(nextZoom);
    }

    function zoomOut() {
        const nextZoom = Math.max(SMALLEST_ZOOM, zoom - ZOOM_STEP);
        setZoom(nextZoom);
    }

    const isResultForSelected = selectionKey !== null && cityResult.selectionKey === selectionKey;
    const isLoadingCity = selectionKey !== null && !isResultForSelected;
    const hasDetailsForSelected = isResultForSelected && cityResult.details !== null;
    let cityError = '';
    let cityDetails = null;
    let latestReading = null;

    if (isResultForSelected) {
        cityError = cityResult.errorMessage;
    }

    if (hasDetailsForSelected) {
        cityDetails = cityResult.details;
        latestReading = cityDetails.city.latest_reading;
    }

    let forecastPath = '/forecast';
    let placeOnMap = null;

    if (searchedPlace !== null) {
        forecastPath = '/forecast?' + buildPlaceQuery(searchedPlace);
        placeOnMap = hasDetailsForSelected ? cityDetails.city : searchedPlace;
    } else if (selectedCity !== null) {
        forecastPath = '/forecast?city=' + selectedCity.id;
    }

    return (
        <AppLayout>
            <div className="lg:flex lg:h-screen">
                <section className="relative bg-muted-subtle p-4 md:p-6 lg:flex-1 lg:min-w-0 lg:p-0 lg:overflow-hidden" aria-label="Map">
                    <div className="relative z-20 mb-3 lg:absolute lg:top-5 lg:left-6 lg:right-6 lg:mb-0 lg:max-w-[340px]">
                        <CitySearch cities={cities} onPickCity={pickCity} onPickPlace={pickPlace} />
                    </div>

                    <div className="relative isolate w-full h-[420px] border border-border rounded-panel overflow-hidden bg-muted-subtle lg:absolute lg:inset-0 lg:h-auto lg:border-0 lg:rounded-none">
                        {isLoadingCities ? (
                            <div role="status" className="absolute inset-0">
                                <span className="sr-only">Loading the map</span>
                                <SkeletonBlock className="w-full h-full rounded-none" />
                            </div>
                        ) : (
                            <MetroManilaMap
                                cities={cities}
                                selectedCityId={searchedPlace === null ? selectedCityId : null}
                                searchedPlace={placeOnMap}
                                layer={mapLayer}
                                zoom={zoom}
                                onZoomChange={setZoom}
                                onPickCity={pickCity}
                            />
                        )}
                    </div>

                    <div className="relative z-20 mt-3 flex flex-wrap items-center justify-between gap-3 lg:absolute lg:bottom-6 lg:left-6 lg:right-6 lg:mt-0">
                        <div className="flex p-[3px] bg-background border border-border rounded-panel" role="group" aria-label="What the markers show">
                            {MAP_LAYERS.map(function renderLayerButton(layer) {
                                const isActive = layer.value === mapLayer;

                                return (
                                    <button
                                        key={layer.value}
                                        type="button"
                                        onClick={function chooseLayer() {
                                            setMapLayer(layer.value);
                                        }}
                                        aria-pressed={isActive}
                                        className={'h-[34px] px-3.5 rounded-[7px] text-[13px] font-medium ' + (isActive ? 'bg-primary text-primary-foreground' : 'text-foreground')}
                                    >
                                        {layer.label}
                                    </button>
                                );
                            })}
                        </div>
                        <div className="flex items-center gap-4 text-[13px] text-muted-foreground tabular-nums">
                            {shownPlace !== null ? (
                                <span className="flex gap-3.5">
                                    <span>Lat {shownPlace.latitude.toFixed(COORDINATE_DECIMALS)}</span>
                                    <span>Lon {shownPlace.longitude.toFixed(COORDINATE_DECIMALS)}</span>
                                </span>
                            ) : null}
                            <div className="flex gap-1.5">
                                <button
                                    type="button"
                                    onClick={zoomIn}
                                    disabled={zoom >= LARGEST_ZOOM}
                                    aria-label="Zoom in"
                                    className="w-[34px] h-[34px] rounded-control border border-border bg-background text-foreground flex items-center justify-center disabled:text-disabled"
                                >
                                    <PlusIcon size={ZOOM_ICON_SIZE} />
                                </button>
                                <button
                                    type="button"
                                    onClick={zoomOut}
                                    disabled={zoom <= SMALLEST_ZOOM}
                                    aria-label="Zoom out"
                                    className="w-[34px] h-[34px] rounded-control border border-border bg-background text-foreground flex items-center justify-center disabled:text-disabled"
                                >
                                    <MinusIcon size={ZOOM_ICON_SIZE} />
                                </button>
                            </div>
                        </div>
                    </div>
                </section>

                <aside className="bg-background border-t border-border p-4 md:p-6 flex flex-col gap-4 lg:w-[440px] lg:shrink-0 lg:border-t-0 lg:border-l lg:overflow-y-auto">
                    <div>
                        <h1 className="sr-only md:not-sr-only text-[22px] font-semibold">Weather Air Advisory</h1>
                        {latestReading !== null ? (
                            <div className="md:mt-1">
                                <DataSourceNote reading={latestReading} isStale={cityDetails.is_stale} />
                            </div>
                        ) : null}
                        {cities.length > 0 ? (
                            <div className="flex items-end gap-2 mt-3.5">
                                <label className="flex flex-col gap-1.5 flex-1 min-w-0 text-xs font-medium">
                                    Location
                                    <select
                                        value={searchedPlace !== null ? SEARCHED_PLACE_OPTION : (selectedCityId === null ? '' : String(selectedCityId))}
                                        onChange={pickCityById}
                                        className="h-10 px-3 border border-border rounded-control bg-background text-sm font-normal"
                                    >
                                        {searchedPlace !== null ? <option value={SEARCHED_PLACE_OPTION}>{searchedPlace.name}</option> : null}
                                        {cities.map(function renderOption(city) {
                                            return <option key={city.id} value={city.id}>{city.name}</option>;
                                        })}
                                    </select>
                                </label>
                                {searchedPlace === null ? <SavePlaceButton city={selectedCity} /> : null}
                            </div>
                        ) : null}
                    </div>

                    {isLoadingCities ? (
                        <div className="flex flex-col gap-4">
                            <SkeletonStatistics label="Loading air quality" />
                            <div className="md:order-first">
                                <SkeletonPanel label="Loading the advisory" />
                            </div>
                        </div>
                    ) : null}
                    {citiesError !== '' ? <StatusMessage kind="error">{citiesError}</StatusMessage> : null}
                    {!isLoadingCities && citiesError === '' && cities.length === 0 ? (
                        <EmptyState message="No cities are being tracked yet." />
                    ) : null}

                    {isLoadingCity ? (
                        <div className="flex flex-col gap-4">
                            <SkeletonStatistics label={'Loading air quality for ' + shownPlace.name} />
                            <div className="md:order-first">
                                <SkeletonPanel label="Loading the advisory" />
                            </div>
                        </div>
                    ) : null}
                    {cityError !== '' ? <StatusMessage kind="error">{cityError}</StatusMessage> : null}

                    {hasDetailsForSelected && latestReading === null ? (
                        <EmptyState message={'No readings yet for ' + shownPlace.name + '.'} />
                    ) : null}

                    {hasDetailsForSelected && latestReading !== null ? (
                        <div className="flex flex-col gap-4">
                            <StatisticsCard
                                forecastPath={forecastPath}
                                reading={latestReading}
                                recentReadings={cityDetails.readings}
                                layer={mapLayer}
                            />
                            <div className="md:order-first">
                                <AdvisoryCard advisory={cityDetails.advisory} aqi={latestReading.aqi} />
                            </div>
                        </div>
                    ) : null}

                    {currentUser === null ? (
                        <div className="bg-muted-subtle border border-border rounded-panel px-[18px] py-4 flex flex-col gap-2.5">
                            <p className="text-sm leading-normal">Save your home, school or work to get advice for your own places.</p>
                            <div className="flex items-center gap-3.5">
                                <Link to="/register" className="h-10 px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium flex items-center">
                                    Create free account
                                </Link>
                                <Link to="/login" className="text-sm">Log in</Link>
                            </div>
                        </div>
                    ) : null}
                </aside>
            </div>
        </AppLayout>
    );
}

export default HomePage;
